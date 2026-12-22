// Owner identity: server-side Google session, immutable UID pin in existing R2.
const KEY='nexo-v160/security/owner.json';
const normalize=x=>typeof x==='string'?x.trim().toLowerCase():'';
export const ownerMode=env=>env.NX160_OWNER_MODE==='1';
export const ownerConfigured=env=>ownerMode(env)&&!!env.R2&&!!env.NEXO_MEMBROS&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalize(env.NX160_OWNER_EMAIL));
const sameEmail=(u,env)=>normalize(u.email)===normalize(env.NX160_OWNER_EMAIL);
async function readPin(env){const o=await env.R2.get(KEY);return o?await o.json():null;}
export async function pinOwner(u,env){
 if(!ownerConfigured(env)||u.verified!==true||u.provider!=='google.com'||!sameEmail(u,env)||typeof u.id!=='string'||!u.id)return false;
 let p=await readPin(env);
 if(!p){await env.R2.put(KEY,JSON.stringify({uid:u.id,project:env.NX159_PROJECT_ID}),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});p=await readPin(env);}
 return p?.uid===u.id&&p?.project===env.NX159_PROJECT_ID;
}
export const memberToken=req=>(req.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-nexo_membro=(o?[a-f0-9]{64})(?:;|$)/)?.[1];
export const memberDigest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
export async function ownerSession(req,env){
 if(!ownerConfigured(env))return null;
 const t=memberToken(req);if(!t?.startsWith('o'))return null;
 const row=await env.NEXO_MEMBROS.prepare('SELECT s.uid,s.token_hash,s.expires,u.email FROM nx159_sessions s JOIN nx159_users u ON u.uid=s.uid WHERE s.token_hash=? AND s.expires>? AND u.verified=1 AND u.blocked=0').bind(await memberDigest(t),Math.floor(Date.now()/1000)).first();
 if(!row||!sameEmail(row,env))return null;
 const p=await readPin(env);if(p?.uid!==row.uid||p?.project!==env.NX159_PROJECT_ID)return null;
 return {id:row.token_hash,uid:row.uid,expires_at:row.expires,legacy:false,owner160:true};
}

// NEXO_PASSKEY_V175: read-only check; never creates or changes the owner pin.
export async function isPinnedOwnerForPasskey(u,env){
 if(!ownerConfigured(env)||!u||!u.verified||u.blocked||!sameEmail(u,env)||typeof u.uid!=='string')return false;
 const pin=await readPin(env);return pin?.uid===u.uid&&pin?.project===env.NX159_PROJECT_ID;
}
