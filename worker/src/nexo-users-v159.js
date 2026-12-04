import {readSession145} from './nexo-session-v145.js';
import {ownerMode,ownerConfigured,pinOwner,ownerSession,memberToken,memberDigest} from './nexo-owner-v160.js';
const API='/api/membros-v159', ADM='/api/adm/membros-v159';
const now=()=>Math.floor(Date.now()/1000), TTL=3600;
const json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const err=(error,status=400)=>json({ok:false,error},status);
const cookie=(s='',age=0)=>`__Host-nexo_membro=${s}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const token=memberToken;
const hex=x=>Array.from(new Uint8Array(x),b=>b.toString(16).padStart(2,'0')).join('');
const digest=memberDigest;
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const redirect=(req,path)=>new Response(null,{status:303,headers:{Location:new URL(path,req.url).href,'Cache-Control':'no-store'}});
const db=env=>env.NEXO_MEMBROS;
function config(env){return {apiKey:env.NX159_API_KEY,authDomain:env.NX159_AUTH_DOMAIN,projectId:env.NX159_PROJECT_ID,appId:env.NX159_APP_ID};}
const configured=env=>!!db(env)&&Object.values(config(env)).every(v=>typeof v==='string'&&v.length>3);
async function body(req){if(!req.headers.get('Content-Type')?.startsWith('application/json'))throw Error('Formato inválido');const s=await req.text();if(s.length>15000)throw Error('Dados excessivos');return JSON.parse(s);}
function claims(t){try{if(typeof t!=='string'||t.length>10000)return null;const a=t.split('.');if(a.length!==3)return null;const s=a[1].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(s.padEnd(Math.ceil(s.length/4)*4,'=')));}catch{return null;}}
export function validClaims(p,project,t=now()){return !!p&&p.aud===project&&p.iss==='https://securetoken.google.com/'+project&&typeof p.sub==='string'&&p.sub.length>0&&p.sub.length<=128&&Number.isFinite(p.exp)&&p.exp>t&&Number.isFinite(p.iat)&&p.iat<=t+60&&Number.isFinite(p.auth_time)&&p.auth_time<=t+60;}
async function identity(t,env){const p=claims(t);if(!validClaims(p,env.NX159_PROJECT_ID))return null;const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(env.NX159_API_KEY),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t})});if(!r.ok){if(r.status>=500||r.status===429)throw Error('Autenticação indisponível');return null;}const u=(await r.json()).users?.[0];if(!u||u.localId!==p.sub||u.disabled||!u.email)return null;return {id:u.localId,email:u.email,verified:u.emailVerified===true,provider:p.firebase?.sign_in_provider};}
export function profile(b){const name=typeof b.name==='string'?b.name.trim():'',username=typeof b.username==='string'?b.username.trim().toLowerCase():'';if(name.length<2||name.length>90||!/^[-a-z0-9_.]{3,24}$/.test(username)||b.agree!==true)return null;return {name,username};}
async function session(req,env){const t=token(req);if(!t||!db(env))return null;return db(env).prepare('SELECT s.token_hash,s.uid,s.expires,u.name,u.username,u.email FROM nx159_sessions s JOIN nx159_users u ON u.uid=s.uid WHERE s.token_hash=? AND s.expires>? AND u.verified=1 AND u.blocked=0').bind(await digest(t),now()).first();}
async function createProfile(b,u,env){const existing=await db(env).prepare('SELECT uid,blocked FROM nx159_users WHERE uid=?').bind(u.id).first();if(existing?.blocked)return err('Acesso indisponível',403);if(existing){await db(env).prepare('UPDATE nx159_users SET email=?,verified=? WHERE uid=?').bind(u.email,+u.verified,u.id).run();return null;}const p=profile(b);if(!p)return err('Complete nome, usuário e aceite de privacidade',422);try{await db(env).prepare('INSERT INTO nx159_users(uid,name,username,email,verified,created,blocked) VALUES(?,?,?,?,?,?,0)').bind(u.id,p.name,p.username,u.email,+u.verified,now()).run();}catch(e){if(String(e).includes('UNIQUE'))return err('Nome de usuário indisponível',409);throw e;}return null;}
export async function membersRoute(req,env,url){const p=url.pathname,method=req.method;
 if(ownerMode(env)){
  const adminApi=p==='/api/adm'||p.startsWith('/api/adm/');
  const adminPage=/^\/(?:adm|brabet-branco|brabet-cores|branco-vip|controle-termux|crash-studio|fortune-studio|nexo-cloud-legacy-v117|nexo-free|nexo-history-publication|nexo-local-adm-v117|nexo-manual|nexo-plataformas-adm|nexo-membros-adm|nexo-social-cloud|nexo-social)(?:\.html)?\/?$/.test(p);
  if(adminApi||adminPage){
   if(p==='/api/adm/nexo-pro-public'&&method==='GET')return json({ok:true,enabled:false,name:'',url:''});
   if(/\/(?:google-config)$/.test(p)&&method==='GET')return json({ok:true,enabled:false});
   if(/\/(?:login|google-login)$/.test(p))return err('Entre com a conta Google de proprietário no NEXO',403);
   const owner=await ownerSession(req,env);
   if(p==='/api/adm/me'&&method==='GET')return json({ok:!!owner,configured:ownerConfigured(env),expires_at:owner?.expires_at||null,renewable:false});
   if(!owner)return adminPage?redirect(req,'/historicos.html'):err('Acesso exclusivo do proprietário',401);
   if(adminApi&&method!=='GET'&&method!=='HEAD'&&req.headers.get('Origin')!==url.origin)return err('Origem inválida',403);
   if(/\/renew$/.test(p)&&method==='POST')return json({ok:true,expires_at:owner.expires_at});
   if(/\/logout$/.test(p)&&method==='POST'){await db(env).prepare('DELETE FROM nx159_sessions WHERE token_hash=?').bind(owner.id).run();return json({ok:true},200,{'Set-Cookie':cookie()});}
   if(adminPage){if(!['GET','HEAD'].includes(method))return err('Método inválido',405);const r=await env.ASSETS.fetch(req);const h=new Headers(r.headers);h.set('Cache-Control','private, no-store');return new Response(r.body,{status:r.status,headers:h});}
  }
 }
 // Preserve the V158 catalog in R2; disable its public promotional surfaces.
 if(p==='/plataforma'||p==='/plataforma.html'||p.startsWith('/api/public/plataformas-v158'))return p.startsWith('/api/')?json({ok:true,items:[],version:159}):redirect(req,'/historicos.html');
 if(p===ADM){if(method!=='GET')return err('Método inválido',405);if(!await readSession145(req,env))return err('Entre no ADM',401);if(!db(env))return err('Banco não configurado',503);const page=Math.max(0,Math.min(10000,Number.parseInt(url.searchParams.get('page')||'0',10)||0));const t=now(),d=db(env);const [summary,users,sections]=await Promise.all([d.prepare('SELECT COUNT(*) AS total,COALESCE(SUM(verified),0) AS verified,(SELECT COUNT(DISTINCT uid) FROM nx159_sessions WHERE last_seen>=? AND expires>?) AS online FROM nx159_users').bind(t-120,t).first(),d.prepare('SELECT u.name,u.username,u.email,u.verified,u.created,MAX(s.last_seen) AS last_seen,COALESCE(MAX(CASE WHEN s.last_seen>=? AND s.expires>? THEN 1 ELSE 0 END),0) AS online,(SELECT COALESCE(SUM(n),0) FROM nx159_visits WHERE uid=u.uid) AS visits FROM nx159_users u LEFT JOIN nx159_sessions s ON s.uid=u.uid GROUP BY u.uid ORDER BY u.created DESC,u.uid LIMIT 50 OFFSET ?').bind(t-120,t,page*50).all(),d.prepare('SELECT section,SUM(n) AS clicks,COUNT(DISTINCT uid) AS unique_users FROM nx159_visits GROUP BY section').all()]);return json({ok:true,summary,users:users.results,sections:sections.results,page});}
 if(p===API||p.startsWith(API+'/')){if(!configured(env))return err('Cadastro ainda não configurado',503);if(method==='POST'&&req.headers.get('Origin')!==url.origin)return err('Origem inválida',403);
 if(p===API+'/config'&&method==='GET')return json({ok:true,config:config(env)});
 if(p===API+'/me'&&method==='GET'){const s=await session(req,env);return s?json({ok:true,user:{name:s.name,username:s.username,email:s.email,owner:!!await ownerSession(req,env)}}):err('Entre novamente',401);}
 if(p===API+'/register'&&method==='POST'||p===API+'/session'&&method==='POST'){let b;try{b=await body(req)}catch{return err('Dados inválidos');}const u=await identity(b.token,env);if(!u)return err('Credencial inválida',401);const fail=await createProfile(b,u,env);if(fail)return fail;if(p.endsWith('/register'))return json({ok:true});if(!u.verified)return err('Confirme seu e-mail antes de entrar',403);const isOwner=await pinOwner(u,env);const s=(isOwner?'o':'')+random(),t=now();await db(env).batch([db(env).prepare('DELETE FROM nx159_sessions WHERE expires<=?').bind(t),db(env).prepare('INSERT INTO nx159_sessions(token_hash,uid,expires,last_seen) VALUES(?,?,?,?)').bind(await digest(s),u.id,t+TTL,t)]);return json({ok:true},200,{'Set-Cookie':cookie(s,TTL)});}
 if(p===API+'/logout'&&method==='POST'){const s=await session(req,env);if(s)await db(env).prepare('DELETE FROM nx159_sessions WHERE token_hash=?').bind(s.token_hash).run();return json({ok:true},200,{'Set-Cookie':cookie()});}
 if(p===API+'/ping'&&method==='POST'){const s=await session(req,env);if(!s)return err('Entre novamente',401);const t=now();await db(env).prepare('UPDATE nx159_sessions SET last_seen=? WHERE token_hash=? AND last_seen<?').bind(t,s.token_hash,t-45).run();return json({ok:true});}
 if(p===API+'/visit'&&method==='POST'){const s=await session(req,env);if(!s)return err('Entre novamente',401);let b;try{b=await body(req)}catch{return err('Dados inválidos');}if(b.section!=='historicos')return err('Seção inválida');const t=now();await db(env).prepare('INSERT INTO nx159_visits(uid,section,n,last_at) VALUES(?,?,1,?) ON CONFLICT(uid,section) DO UPDATE SET n=n+1,last_at=excluded.last_at WHERE nx159_visits.last_at<excluded.last_at-5').bind(s.uid,b.section,t).run();return json({ok:true});}
 return err('Rota inválida',404);}
 // The member gate does not change public data APIs or the independent ADM session.
 if(['/', '/index','/index.html','/historicos','/historicos.html'].includes(p)&&method==='GET'){
 if(!configured(env))return redirect(req,'/entrar.html');if(!await session(req,env))return redirect(req,'/entrar.html');if(p==='/'||p==='/index'||p==='/index.html')return redirect(req,'/historicos.html');const r=await env.ASSETS.fetch(req);const h=new Headers(r.headers);h.set('Cache-Control','no-store');return new Response(r.body,{status:r.status,headers:h});}
 return null;
}
