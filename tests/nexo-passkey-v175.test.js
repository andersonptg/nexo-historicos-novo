import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash,generateKeyPairSync,randomBytes,sign} from 'node:crypto';
import * as wa from '../worker/src/vendor/nexo-webauthn-v175.js';
import {createPasskeyRoute175} from '../worker/src/nexo-passkey-core-v175.js';
const origin='https://nexo.example.com',api='/api/membros-v159/passkey-v175/';
const b64=x=>Buffer.from(x).toString('base64url');
const digest=x=>createHash('sha256').update(x).digest();
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16BE(n);return b;};
const head=(t,n)=>n<24?Buffer.from([t*32+n]):n<256?Buffer.from([t*32+24,n]):Buffer.concat([Buffer.from([t*32+25]),u16(n)]);
function cbor(x){
 if(Buffer.isBuffer(x))return Buffer.concat([head(2,x.length),x]);
 if(typeof x==='string'){const b=Buffer.from(x);return Buffer.concat([head(3,b.length),b]);}
 if(Number.isInteger(x))return x>=0?head(0,x):head(1,-1-x);
 if(x instanceof Map)return Buffer.concat([head(5,x.size),...[...x].flatMap(([k,v])=>[cbor(k),cbor(v)])]);
 throw Error('Unsupported CBOR');
}
function authenticator(){
 const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),j=publicKey.export({format:'jwk'}),id=randomBytes(32);
 const cose=cbor(new Map([[1,2],[3,-7],[-1,1],[-2,Buffer.from(j.x,'base64url')],[-3,Buffer.from(j.y,'base64url')]]));
 const rpHash=digest('nexo.example.com');
 const base=(flags,n)=>Buffer.concat([rpHash,Buffer.from([flags]),u32(n)]);
 const meta={id:b64(id),rawId:b64(id),type:'public-key',authenticatorAttachment:'platform',clientExtensionResults:{}};
 return {id:meta.id,register(o,uv=true){
  this.handle=o.user.id;
  const a=Buffer.concat([base(uv?0x45:0x41,0),Buffer.alloc(16),u16(id.length),id,cose]);
  const cd=Buffer.from(JSON.stringify({type:'webauthn.create',challenge:o.challenge,origin,crossOrigin:false}));
  const att=cbor(new Map([['fmt','none'],['attStmt',new Map()],['authData',a]]));
  return {...meta,response:{clientDataJSON:b64(cd),attestationObject:b64(att),transports:['internal']}};
 },login(o,n=1,uv=true,clientOrigin=origin){
  const a=base(uv?0x05:0x01,n);
  const cd=Buffer.from(JSON.stringify({type:'webauthn.get',challenge:o.challenge,origin:clientOrigin,crossOrigin:false}));
  return {...meta,response:{clientDataJSON:b64(cd),authenticatorData:b64(a),signature:b64(sign('sha256',Buffer.concat([a,digest(cd)]),privateKey)),userHandle:this.handle}};
 }};
}
function fixture(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec("CREATE TABLE nx159_users(uid TEXT PRIMARY KEY,email TEXT,verified INTEGER,blocked INTEGER,username TEXT);CREATE TABLE nx159_sessions(token_hash TEXT,uid TEXT);INSERT INTO nx159_users VALUES('member','m@test.com',1,0,'member'),('owner','o@test.com',1,0,'owner');INSERT INTO nx159_sessions VALUES('hash-member','member'),('hash-owner','owner')");
 const d={prepare(sql){return{bind(...v){return {async first(){return sqlite.prepare(sql).get(...v)||null;},async all(){return {results:sqlite.prepare(sql).all(...v)};},async run(){return {meta:sqlite.prepare(sql).run(...v)};}};}};},async batch(stmts){sqlite.exec('BEGIN');try{const r=[];for(const x of stmts)r.push(await x.run());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const env={NEXO_MEMBROS:d,NX159_PROJECT_ID:'demo'};
 let ownerEnabled=true;
 const json=(b,status=200)=>Response.json(b,{status}),err=(error,status=400)=>json({ok:false,error},status);
 const ctx={json,err,session:async req=>{const u=req.headers.get('test-account');return u?{uid:u,username:u,name:u,token_hash:'hash-'+u}:null;},
 identity:async token=>['member','owner'].includes(token)?{id:token,verified:true,provider:token==='owner'?'google.com':'password',email:token[0]+'@test.com'}:null,
 claims:token=>({auth_time:Math.floor(Date.now()/1000)}),
 ownerSession:async req=>ownerEnabled&&req.headers.get('test-account')==='owner'?{uid:'owner'}:null,
 isPinnedOwner:async u=>ownerEnabled&&u.uid==='owner',
 issue:async(uid,owner,id)=>json({ok:true,uid,owner,credentialId:id})};
 const route=createPasskeyRoute175(wa);
 async function call(action,b,account=null,requestOrigin=origin){
  const url=new URL(origin+api+action),headers={'Content-Type':'application/json',Origin:requestOrigin};if(account)headers['test-account']=account;
  const res=await route(new Request(url,{method:'POST',headers,body:JSON.stringify(b)}),env,url,ctx);
  return {status:res.status,...await res.json()};
 }
 async function register(account,auth=authenticator()){
  const o=await call('register-options',{token:account},account);assert.equal(o.status,200,JSON.stringify(o));assert.equal(o.options.authenticatorSelection.userVerification,'required');
  const r=await call('register-verify',{flow:o.flow,credential:auth.register(o.options)},account);assert.equal(r.status,200,JSON.stringify(r));return auth;
 }
 return {sqlite,call,register,disableOwner:()=>{ownerEnabled=false;}};
}
test('V175 real WebAuthn registration + signed authentication + replay rejection',async()=>{
 const f=fixture();try{
  const a=await f.register('member');
  const opt=await f.call('login-options',{hint:a.id});
  assert.equal(opt.options.userVerification,'required');
  const payload={flow:opt.flow,credential:a.login(opt.options)};
  const first=await f.call('login-verify',payload);assert.equal(first.status,200,JSON.stringify(first));assert.equal(first.uid,'member');assert.equal(first.owner,false);
  assert.equal((await f.call('login-verify',payload)).status,401);
  const o=await f.call('login-options',{});const again=await f.call('login-verify',{flow:o.flow,credential:a.login(o.options,2)});assert.equal(again.status,200);
 }finally{f.sqlite.close();}
});
test('V175 owner only with current owner pin, member cannot bind owner credential',async()=>{
 const f=fixture();try{
  const a=await f.register('owner');
  const o=await f.call('login-options',{hint:a.id});
  assert.equal((await f.call('login-verify',{flow:o.flow,credential:a.login(o.options)})).owner,true);
  const bad=await f.call('register-options',{token:'owner'},'member');assert.equal(bad.status,401);
  f.disableOwner();const x=await f.call('login-options',{hint:a.id});
  assert.equal((await f.call('login-verify',{flow:x.flow,credential:a.login(x.options,2)})).status,403);
 }finally{f.sqlite.close();}
});
test('V175 wrong origin, no UV, incorrect signature, expired challenge, revoke and blocked user',async()=>{
 const f=fixture();try{
  assert.equal((await f.call('login-options',{},null,'https://evil.example')).status,403);
  const a=await f.register('member');
  let o=await f.call('login-options',{hint:a.id});
  assert.equal((await f.call('login-verify',{flow:o.flow,credential:a.login(o.options,1,false)})).status,401);
  o=await f.call('login-options',{hint:a.id});
  const bad=a.login(o.options);bad.response.signature=b64(randomBytes(64));
  assert.equal((await f.call('login-verify',{flow:o.flow,credential:bad})).status,401);
  o=await f.call('login-options',{hint:a.id});
  assert.equal((await f.call('login-verify',{flow:o.flow,credential:a.login(o.options,1,true,'https://evil.example')})).status,401);
  o=await f.call('login-options',{hint:a.id});f.sqlite.exec('UPDATE nx175_challenges SET expires=0');
  assert.equal((await f.call('login-verify',{flow:o.flow,credential:a.login(o.options)})).status,401);
  f.sqlite.exec("UPDATE nx159_users SET blocked=1 WHERE uid='member'");o=await f.call('login-options',{hint:a.id});assert.equal((await f.call('login-verify',{flow:o.flow,credential:a.login(o.options)})).status,401);
  f.sqlite.exec("UPDATE nx159_users SET blocked=0 WHERE uid='member'");assert.equal((await f.call('status',{hint:a.id},'member')).registeredHere,true);
  assert.equal((await f.call('revoke',{token:'member',confirm:true},'member')).status,200);
  o=await f.call('login-options',{hint:a.id});assert.equal((await f.call('login-verify',{flow:o.flow,credential:a.login(o.options)})).status,401);
 }finally{f.sqlite.close();}
});
test('V175 credential registration requires verification and is tied to the login account',async()=>{
 const f=fixture();try{
  const a=authenticator();let o=await f.call('register-options',{token:'member'},'member');
  assert.equal((await f.call('register-verify',{flow:o.flow,credential:a.register(o.options,false)},'member')).status,400);
  o=await f.call('register-options',{token:'member'},'member');
  assert.equal((await f.call('register-verify',{flow:o.flow,credential:a.register(o.options)},'owner')).status,401);
  assert.equal((await f.call('register-verify',{flow:o.flow,credential:a.register(o.options)},'member')).status,401);
 }finally{f.sqlite.close();}
});
test('V175 actual owner helper never creates or changes the existing R2 pin',async()=>{
 const {isPinnedOwnerForPasskey}=await import('../worker/src/nexo-owner-v160.js');
 const env={NX160_OWNER_MODE:'1',NX160_OWNER_EMAIL:'owner@example.com',NX159_PROJECT_ID:'demo',NEXO_MEMBROS:{},R2:{get:async()=>({json:async()=>({uid:'owner',project:'demo'})}),put:async()=>{throw Error('Owner pin must never be changed');}}};
 assert.equal(await isPinnedOwnerForPasskey({uid:'owner',email:'owner@example.com',verified:1,blocked:0},env),true);
 assert.equal(await isPinnedOwnerForPasskey({uid:'member',email:'owner@example.com',verified:1,blocked:0},env),false);
 assert.equal(await isPinnedOwnerForPasskey({uid:'owner',email:'other@example.com',verified:1,blocked:0},env),false);
 assert.equal(await isPinnedOwnerForPasskey({uid:'owner',email:'owner@example.com',verified:1,blocked:1},env),false);
 assert.equal(await isPinnedOwnerForPasskey({uid:'owner',email:'owner@example.com',verified:1,blocked:0},{...env,NX160_OWNER_MODE:'0'}),false);
});
