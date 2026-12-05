import {ownerMode,ownerSession} from './nexo-owner-v160.js';
/* NEXO V145: signed sliding session with individual server-side revocation. */
export const SESSION_TTL=30*24*60*60;
export const RENEW_AFTER=24*60*60;
const LEGACY_TTL=7200;
const UTF=new TextEncoder();
const now=()=>Math.floor(Date.now()/1000);
const ready=env=>typeof env.NEXO_ADM_PASSWORD==='string'&&env.NEXO_ADM_PASSWORD.length>=16;
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
async function sign(msg,env){const key=await crypto.subtle.importKey('raw',UTF.encode(env.NEXO_ADM_PASSWORD),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,UTF.encode(msg)));}
async function same(a,b){const x=new Uint8Array(await crypto.subtle.digest('SHA-256',UTF.encode(a))),y=new Uint8Array(await crypto.subtle.digest('SHA-256',UTF.encode(b)));let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;}
const revokeKey=id=>'nexo-v145/security/revoked/'+id+'.json';
const legacyKey=async(value,env)=>'nexo-v145/security/legacy-revoked/'+await sign('nexo-v145-legacy:'+value,env)+'.json';
export const sessionCookie145=(value,maxage)=>`nexo_adm_v3=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api/adm; Max-Age=${maxage}`;
export async function readSession145(req,env){
 if(ownerMode(env))return ownerSession(req,env);
 if(!ready(env)||!env.R2)return null;
 const value=(req.headers.get('Cookie')||'').match(/(?:^|;\s*)nexo_adm_v3=([^;]+)/)?.[1];if(!value)return null;
 const t=now();let m=/^v145\.([a-f0-9]{32})\.(\d{10})\.([a-f0-9]{64})$/.exec(value);
 if(m){const [,id,stamp,sig]=m,exp=Number(stamp);if(exp<=t||exp>t+SESSION_TTL+1)return null;if(!await same(sig,await sign('nexo-v145:'+id+':'+stamp,env)))return null;
  if(await env.R2.get(revokeKey(id)))return null;return {id,expires_at:exp,legacy:false};}
 // Old cookie can migrate only within its original 2-hour expiry.
 m=/^(\d{10})\.([a-f0-9]{64})$/.exec(value);if(!m)return null;
 const exp=Number(m[1]);if(exp<=t||exp>t+LEGACY_TTL+1)return null;
 if(!await same(m[2],await sign('nexo-v3:'+m[1],env)))return null;
 const migrated=(await sign('nexo-v145-migrate:'+value,env)).slice(0,32);
 if(await env.R2.get(revokeKey(migrated))||await env.R2.get(await legacyKey(value,env)))return null;
 return {id:null,expires_at:exp,legacy:true,value};
}
export async function issueSession145(env,session=null){
 if(!ready(env)||!env.R2)throw Error('Sessão indisponível');
 // Existing v145 session retains its ID so logout invalidates ALL renewed copies.
 // Old signed cookies migrate to a deterministic, secret-derived ID, avoiding a race between tabs.
 const id=session?.id||(session?.legacy?(await sign('nexo-v145-migrate:'+session.value,env)).slice(0,32):crypto.randomUUID().replaceAll('-',''));
 if(session&&await env.R2.get(revokeKey(id)))throw Error('Sessão encerrada');
 const exp=now()+SESSION_TTL,stamp=String(exp),sig=await sign('nexo-v145:'+id+':'+stamp,env);
 return {value:'v145.'+id+'.'+stamp+'.'+sig,expires_at:exp};
}
export const shouldRenew145=session=>!!session&&!session.owner160&&(session.legacy||session.expires_at<=now()+SESSION_TTL-RENEW_AFTER);
export async function revokeSession145(session,env){
 if(!session)return;
 const id=session.id||(await sign('nexo-v145-migrate:'+session.value,env)).slice(0,32);
 // Permanent tombstone: no renewal ever clears it. The object contains no credentials.
 await env.R2.put(revokeKey(id),JSON.stringify({revoked_at:now()}));
 if(session.legacy)await env.R2.put(await legacyKey(session.value,env),JSON.stringify({revoked_at:now()}));
}
