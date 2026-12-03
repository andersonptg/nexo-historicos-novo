import test from 'node:test';
import assert from 'node:assert/strict';
import {SESSION_TTL,RENEW_AFTER,sessionCookie145,readSession145,issueSession145,revokeSession145,shouldRenew145} from '../worker/src/nexo-session-v145.js';
const store=new Map(),env={NEXO_ADM_PASSWORD:'teste-nexo-v145-segredo-local',R2:{get:async k=>store.get(k)||null,put:async(k,v)=>store.set(k,v)}};
const req=value=>new Request('https://nexo.test/api/adm/me',{headers:value?{Cookie:'nexo_adm_v3='+value}:{}});
test('V145 visitante, prazo, renovação, adulteração, revogação, expiração e senha trocada',async()=>{
 const realNow=Date.now;let t=realNow();Date.now=()=>t;
 try{
 assert.equal(await readSession145(req(),env),null);
 const a=await issueSession145(env);const old=await readSession145(req(a.value),env);
 assert.equal(a.expires_at-Math.floor(t/1000),SESSION_TTL);assert.equal(shouldRenew145(old),false);
 assert.match(sessionCookie145(a.value,SESSION_TTL),/HttpOnly; Secure; SameSite=Strict; Path=\/api\/adm; Max-Age=2592000/);
 assert.equal(await readSession145(req(a.value.slice(0,-1)+(a.value.endsWith('0')?'1':'0')),env),null);
 t+=(RENEW_AFTER+1)*1000;const active=await readSession145(req(a.value),env);assert.equal(shouldRenew145(active),true);
 const b=await issueSession145(env,active);assert.equal((await readSession145(req(b.value),env)).id,old.id);assert.ok(b.expires_at>a.expires_at);
 const independent=await issueSession145(env);await revokeSession145(active,env);
 assert.equal(await readSession145(req(a.value),env),null);assert.equal(await readSession145(req(b.value),env),null);await assert.rejects(()=>issueSession145(env,active));assert.ok(await readSession145(req(independent.value),env));
 assert.equal(await readSession145(req(independent.value),{...env,NEXO_ADM_PASSWORD:'senha-alterada-de-teste-123'}),null);
 t+=(SESSION_TTL+1)*1000;assert.equal(await readSession145(req(independent.value),env),null);
 }finally{Date.now=realNow;}
});
test('V145 sessão anterior migra e não pode retornar após logout',async()=>{
 const t=Math.floor(Date.now()/1000)+7000;const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.NEXO_ADM_PASSWORD),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('nexo-v3:'+t))).toString('hex');const value=t+'.'+sig;
 const legacy=await readSession145(req(value),env);assert.equal(legacy.legacy,true);assert.equal(shouldRenew145(legacy),true);
 const a=await issueSession145(env,legacy),b=await issueSession145(env,legacy);assert.equal(a.value.split('.')[1],b.value.split('.')[1]);
 await revokeSession145(await readSession145(req(a.value),env),env);assert.equal(await readSession145(req(value),env),null);assert.equal(await readSession145(req(b.value),env),null);
});
