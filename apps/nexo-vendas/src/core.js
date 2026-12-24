export const now = () => Math.floor(Date.now()/1000);
export const uuid = () => crypto.randomUUID();
export const hex = a => Array.from(new Uint8Array(a), n=>n.toString(16).padStart(2,'0')).join('');
const enc = s=>new TextEncoder().encode(s);
export function b64(a){return btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
export function unb64(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
export const sha256 = s=>crypto.subtle.digest('SHA-256',enc(s));
export async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc(msg)))}
export function eq(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0}
export async function sign(key,data){const s=b64(enc(JSON.stringify(data)));return s+'.'+await hmac(key,s)}
export async function verify(key,token,type,t=now()){try{const [s,sig,extra]=token.split('.');if(extra||!eq(await hmac(key,s),sig))return null;const v=JSON.parse(new TextDecoder().decode(unb64(s)));return v.type===type&&v.exp>t?v:null}catch{return null}}
export function price(p,t=now()){return p.promo_on&&Number.isSafeInteger(p.promo)&&p.promo>0&&p.promo<=p.regular&&(!p.promo_end||p.promo_end>t)?p.promo:p.regular}
export function email(v){return typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
export function ids(v){return typeof v==='string'&&/^\d{1,16}$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>0}
export function chat(v){return typeof v==='string'&&/^-100\d{5,15}$/.test(v)&&Number.isSafeInteger(Number(v))}
export function str(v,len=120){if(typeof v!=='string'||!v.trim()||v.length>len)throw Error('Campo inválido');return v.trim()}
export function num(v,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Número inválido');return v}
export function isAdmin(m){return m?.status==='creator'||m?.status==='administrator'}
export function isMember(m){return isAdmin(m)||m?.status==='member'||(m?.status==='restricted'&&m.is_member)}
export function mpDecision(order,p,collector){
 if(!order||order.provider!=='mp'||String(p.external_reference)!==order.id||p.live_mode!==true||String(p.collector_id)!==String(collector)||p.currency_id!=='BRL'||Math.round(Number(p.transaction_amount)*100)!==order.amount||!/^\d+$/.test(String(p.id)))return 'ignore';
 if(p.status==='approved'&&Number(p.transaction_amount_refunded||0)===0)return 'paid';
 if(order.payment_id===String(p.id)&&['refunded','charged_back','cancelled'].includes(p.status)||order.payment_id===String(p.id)&&Number(p.transaction_amount_refunded||0)>0)return 'revoked';
 return 'pending'
}
export function infDecision(order,p){return order?.provider==='infinite'&&p?.success===true&&p?.paid===true&&p.amount===order.amount&&Number.isSafeInteger(p.paid_amount)&&p.paid_amount>=order.amount?'paid':'pending'}
export async function mpSignature(secret,headers,url){
 const id=url.searchParams.get('data.id'),rid=headers.get('x-request-id');
 const parts=Object.fromEntries((headers.get('x-signature')||'').split(',').map(x=>x.trim().split('=')));
 if(!id||!/^\d+$/.test(id)||!rid||!/^\d{10,16}$/.test(parts.ts||'')||!/^\w{64}$/.test(parts.v1||''))return false;
 return eq(await hmac(secret,'id:'+id+';request-id:'+rid+';ts:'+parts.ts+';'),parts.v1)
}
export async function validateTelegramJwt(token,client,keys,t=now()){
 try{
  const [a,b,c,...rest]=token.split('.');if(rest.length||!c)return null;
  const hdr=JSON.parse(new TextDecoder().decode(unb64(a))),v=JSON.parse(new TextDecoder().decode(unb64(b)));
  if(hdr.alg!=='RS256'||v.iss!=='https://oauth.telegram.org'||String(v.aud)!==String(client)||!Number.isInteger(v.exp)||v.exp<=t||!Number.isInteger(v.iat)||v.iat>t+60||v.iat<t-600||!ids(String(v.id)))return null;
  const jwk=keys.keys.find(k=>k.kid===hdr.kid&&k.kty==='RSA');if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,unb64(c),enc(a+'.'+b)))return null;
  return {id:String(v.id),name:String(v.name||v.preferred_username||'Telegram').slice(0,100)};
 }catch{return null}
}
