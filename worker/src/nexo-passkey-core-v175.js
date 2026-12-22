// NEXO V175: native WebAuthn, one-shot challenges, existing member/owner sessions.
const epoch=()=>Math.floor(Date.now()/1000);
const enc=new TextEncoder();
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0));
const hash=async x=>b64(await crypto.subtle.digest('SHA-256',enc.encode(x)));
const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const idOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,1366}$/.test(x);
const keyOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const schema=[
 'CREATE TABLE IF NOT EXISTS nx175_passkeys (id TEXT PRIMARY KEY,uid TEXT NOT NULL,origin TEXT NOT NULL,project TEXT NOT NULL,public_key TEXT NOT NULL,counter INTEGER NOT NULL,transports TEXT NOT NULL,handle TEXT NOT NULL,owner INTEGER NOT NULL CHECK(owner IN (0,1)),created INTEGER NOT NULL,last_used INTEGER NOT NULL DEFAULT 0)',
 'CREATE INDEX IF NOT EXISTS nx175_passkeys_uid ON nx175_passkeys(uid,origin,project)',
 'CREATE TABLE IF NOT EXISTS nx175_challenges (id TEXT PRIMARY KEY,purpose TEXT NOT NULL,origin TEXT NOT NULL,project TEXT NOT NULL,challenge TEXT NOT NULL,uid TEXT,session_hash TEXT,owner INTEGER NOT NULL DEFAULT 0,hint TEXT,expires INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS nx175_challenges_exp ON nx175_challenges(expires)',
 'CREATE TABLE IF NOT EXISTS nx175_rate (key TEXT PRIMARY KEY,bucket INTEGER NOT NULL,n INTEGER NOT NULL)'
];
export function createPasskeyRoute175(wa){
 return async function route(req,env,url,ctx){
  const {json,err,session,identity,claims,ownerSession,isPinnedOwner,issue}=ctx;
  if(req.method!=='POST')return err('Método inválido',405);
  if(url.protocol!=='https:'||req.headers.get('Origin')!==url.origin)return err('Origem inválida',403);
  const action=url.pathname.split('/').at(-1);
  if(!['register-options','register-verify','login-options','login-verify','status','revoke'].includes(action))return err('Recurso inexistente',404);
  let b;
  try{if(!req.headers.get('Content-Type')?.startsWith('application/json'))throw Error();const raw=await req.text();if(raw.length>40000)throw Error();b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();}catch{return err('Dados inválidos',400);}
  const d=env.NEXO_MEMBROS,origin=url.origin,project=env.NX159_PROJECT_ID,rpID=url.hostname,t=epoch();
  const q=(sql,...args)=>d.prepare(sql).bind(...args);
  const first=(sql,...args)=>q(sql,...args).first();
  const all=async(sql,...args)=>(await q(sql,...args).all()).results||[];
  const validUser=uid=>first('SELECT uid,email,verified,blocked,username FROM nx159_users WHERE uid=? AND verified=1 AND blocked=0',uid);
  const handle=uid=>hash(project+'\n'+rpID+'\n'+uid);
  async function challenge(purpose,challenge,uid=null,sh=null,owner=0,hint=null){
   const id=random();
   await q('INSERT INTO nx175_challenges(id,purpose,origin,project,challenge,uid,session_hash,owner,hint,expires) VALUES(?,?,?,?,?,?,?,?,?,?)',id,purpose,origin,project,challenge,uid,sh,owner,hint,t+180).run();
   return id;
  }
  async function consume(purpose){
   if(!keyOK(b.flow))return null;
   return first('DELETE FROM nx175_challenges WHERE id=? AND purpose=? AND origin=? AND project=? AND expires>? RETURNING *',b.flow,purpose,origin,project,t);
  }
  async function recent(s){
   if(!s||typeof b.token!=='string')return null;
   const u=await identity(b.token,env),p=claims(b.token);
   return u&&u.id===s.uid&&u.verified&&p?.auth_time>=t-300&&p.auth_time<=t+60?u:null;
  }
  try{
   await d.batch(schema.map(sql=>q(sql)));
   // Bound public operations, without storing raw addresses.
   const bucket=Math.floor(t/60),rateKey=await hash(origin+'\n'+(req.headers.get('CF-Connecting-IP')||'unknown')+'\n'+bucket);
   const rate=await first('INSERT INTO nx175_rate(key,bucket,n) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET n=n+1 WHERE n<60 RETURNING n',rateKey,bucket);
   if(!rate)return err('Muitas tentativas. Aguarde um minuto.',429);
   await d.batch([q('DELETE FROM nx175_challenges WHERE expires<=?',t),q('DELETE FROM nx175_rate WHERE bucket<?',bucket-2)]);
   if(action==='login-options'){
    const hint=idOK(b.hint)?b.hint:null;
    const options=await wa.generateAuthenticationOptions({rpID,userVerification:'required',timeout:90000,allowCredentials:hint?[{id:hint}]:[]});
    const flow=await challenge('login',options.challenge,null,null,0,hint);
    return json({ok:true,flow,options});
   }
   if(action==='login-verify'){
    const f=await consume('login'),r=b.credential;
    if(!f||!idOK(r?.id)||r.id!==r.rawId||r.type!=='public-key'||(f.hint&&f.hint!==r.id))return err('Chave não confirmada. Tente novamente.',401);
    const c=await first('SELECT * FROM nx175_passkeys WHERE id=? AND origin=? AND project=?',r.id,origin,project);
    if(!c||!await validUser(c.uid)||(r.response?.userHandle!=null?r.response.userHandle!==c.handle:!f.hint))return err('Chave não confirmada. Use o login normal.',401);
    let verified;
    try{verified=await wa.verifyAuthenticationResponse({response:r,expectedChallenge:f.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{id:c.id,publicKey:bytes(c.public_key),counter:c.counter,transports:JSON.parse(c.transports)}});}catch{return err('Chave não confirmada. Use o login normal.',401);}
    if(!verified.verified)return err('Chave não confirmada.',401);
    const user=await validUser(c.uid);
    if(!user||(c.owner&&!await isPinnedOwner(user,env)))return err('Acesso indisponível.',403);
    const counter=verified.authenticationInfo.newCounter;
    if(!Number.isSafeInteger(counter)||counter<0)return err('Chave inválida.',401);
    const updated=await first('UPDATE nx175_passkeys SET counter=?,last_used=? WHERE id=? AND origin=? AND project=? AND counter=? AND EXISTS(SELECT 1 FROM nx159_users WHERE uid=nx175_passkeys.uid AND verified=1 AND blocked=0) RETURNING id',counter,t,c.id,origin,project,c.counter);
    if(!updated)return err('Chave alterada ou revogada. Entre novamente.',401);
    return issue(c.uid,!!c.owner,c.id,req,env);
   }
   const s=await session(req,env);
   if(!s)return err('Entre novamente.',401);
   if(action==='status'){
    const rows=await all('SELECT id,created,last_used FROM nx175_passkeys WHERE uid=? AND origin=? AND project=? ORDER BY created DESC',s.uid,origin,project);
    return json({ok:true,registeredHere:rows.some(x=>x.id===b.hint),count:rows.length});
   }
   if(action==='revoke'){
    if(!await recent(s))return err('Faça login normal novamente para remover as chaves.',401);
    if(b.confirm!==true)return err('Confirme a remoção.',400);
    await d.batch([q('DELETE FROM nx175_passkeys WHERE uid=? AND origin=? AND project=?',s.uid,origin,project),q('DELETE FROM nx175_challenges WHERE uid=? AND origin=? AND project=?',s.uid,origin,project),q('DELETE FROM nx159_sessions WHERE uid=? AND token_hash<>?',s.uid,s.token_hash)]);
    return json({ok:true});
   }
   if(action==='register-options'){
    const u=await recent(s);
    if(!u)return err('Faça login normal novamente para cadastrar a chave.',401);
    const owner=!!(u.provider==='google.com'&&await ownerSession(req,env)&&await isPinnedOwner({...u,uid:u.id},env));
    const existing=await all('SELECT id FROM nx175_passkeys WHERE uid=? AND origin=? AND project=?',s.uid,origin,project);
    if(existing.length>=10)return err('Limite de 10 chaves atingido. Remova as antigas.',409);
    const options=await wa.generateRegistrationOptions({rpName:'NEXO Históricos',rpID,userID:bytes(await handle(s.uid)),userName:s.username||s.uid,userDisplayName:s.name||s.username||'NEXO',attestationType:'none',timeout:90000,authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',requireResidentKey:true,userVerification:'required'},supportedAlgorithmIDs:[-7,-257],excludeCredentials:existing.map(x=>({id:x.id}))});
    return json({ok:true,options,flow:await challenge('register',options.challenge,s.uid,s.token_hash,+owner)});
   }
   const f=await consume('register'),r=b.credential;
   if(!f||f.uid!==s.uid||f.session_hash!==s.token_hash||!idOK(r?.id)||r.id!==r.rawId||r.type!=='public-key')return err('Cadastro expirado. Tente novamente.',401);
   if(f.owner&&!await ownerSession(req,env))return err('Entre novamente como proprietário.',403);
   let result;
   try{result=await wa.verifyRegistrationResponse({response:r,expectedChallenge:f.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});}catch{return err('Não foi possível validar a chave.',400);}
   if(!result.verified||!result.registrationInfo)return err('Chave não validada.',400);
   const c=result.registrationInfo.credential;
   if(c.id!==r.id||!Number.isSafeInteger(c.counter)||c.counter<0)return err('Chave inválida.',400);
   const u=await validUser(s.uid);
   if(!u||(f.owner&&!await isPinnedOwner(u,env)))return err('Acesso indisponível.',403);
   const transports=(Array.isArray(c.transports)?c.transports:[]).filter(x=>['internal','hybrid','usb','nfc','ble','smart-card'].includes(x));
   const saved=await first('INSERT INTO nx175_passkeys(id,uid,origin,project,public_key,counter,transports,handle,owner,created) SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM nx175_passkeys WHERE uid=? AND origin=? AND project=?)<10 AND EXISTS(SELECT 1 FROM nx159_users WHERE uid=? AND verified=1 AND blocked=0) ON CONFLICT(id) DO NOTHING RETURNING id',c.id,s.uid,origin,project,b64(c.publicKey),c.counter,JSON.stringify(transports),await handle(s.uid),f.owner,t,s.uid,origin,project,s.uid);
   if(!saved)return err('Chave já cadastrada ou limite atingido.',409);
   return json({ok:true,credentialId:c.id});
  }catch{return err('Desbloqueio temporariamente indisponível. Use o login normal.',503);}
 };
}
