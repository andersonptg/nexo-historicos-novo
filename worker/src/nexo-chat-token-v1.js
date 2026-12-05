// NEXO Chat V1 — signs short-lived Firebase credentials only from validated NEXO sessions.
const enc=new TextEncoder();
function b64(bytes){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
const json64=x=>b64(enc.encode(JSON.stringify(x)));
function settings(env){
  try{
    const sa=JSON.parse(env.NXCHAT_SERVICE||'null');
    const u=new URL(env.NXCHAT_DATABASE_URL||'');
    if(!sa||sa.project_id!==env.NX159_PROJECT_ID||typeof sa.client_email!=='string'||!sa.client_email.endsWith('.gserviceaccount.com')||typeof sa.private_key!=='string'||!sa.private_key.includes('BEGIN PRIVATE KEY')||u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||u.pathname!=='/'||!(/^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/i.test(u.hostname)))return null;
    // A database may use a different instance name from the project. Firebase rules remain authoritative.
    const config={apiKey:env.NX159_API_KEY,authDomain:env.NX159_AUTH_DOMAIN,projectId:env.NX159_PROJECT_ID,appId:env.NX159_APP_ID,databaseURL:u.origin};
    if(!Object.values(config).every(v=>typeof v==='string'&&v.length>3))return null;
    return {sa,config};
  }catch{return null;}
}
export async function issueChatV1(session,env,owner=false,clock=Math.floor(Date.now()/1000)){
  const opts=settings(env);
  if(!opts||!session||typeof session.uid!=='string'||session.uid.length<1||session.uid.length>128||!/^[-a-z0-9_.]{3,24}$/.test(session.username||'')||!Number.isFinite(session.expires)||session.expires<=clock+5||Number(session.verified)!==1)return null;
  try{
    const {sa,config}=opts;const until=Math.min(session.expires,clock+3600);
    const exp=Math.min(clock+300,until);
    const claims={nx_chat:true,nx_username:session.username,nx_owner:owner===true,nx_until:until*1000};
    const raw=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
    const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(raw),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
    const input=json64({alg:'RS256',typ:'JWT'})+'.'+json64({iss:sa.client_email,sub:sa.client_email,aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat:clock,exp,uid:session.uid,claims});
    const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(input));
    return {token:input+'.'+b64(new Uint8Array(sig)),config,uid:session.uid,username:session.username,owner:owner===true,expires:until*1000,exchangeBefore:exp*1000};
  }catch{return null;}
}
