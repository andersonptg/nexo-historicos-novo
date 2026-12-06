import {SOCIAL_KEY} from './nexo-social-v169.js';
import {AUDIO_PREFIX,AUDIO_TTL,readChat169,decodeAudio169,pruneAudio169} from './nexo-chat-audio-v169.js'; // NEXO_V169
/* NEXO V110: authenticated, server-side community moderation. */
const enc=new TextEncoder();
const alphabet='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
const uidOk=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const idOk=x=>typeof x==='string'&&/^[-0-9A-Z_a-z]{20}$/.test(x);
const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error=(error,status=400,extra={})=>out({ok:false,error,...extra},status);
export const BAN_MS=180000;
export function moderateV110(text){
 const plain=String(text).normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200f\ufeff]/g,'').toLowerCase();
 const normalized=plain.replace(/[013457@]/g,c=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a'})[c]);
 const words=normalized.replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();
 if(/(?:https?:\/\/|www\.|t\.me\/)/i.test(plain))return 'Links não são permitidos';
 if(/\b(?:merda|caralho|porra|cacete|foda|fodase|foder|fodido|puta|puto|desgracado|arrombado|arrombada|otario|otaria|imbecil|idiota|babaca|fdp|vsf|pqp|tnc|corno|cornudo|vagabunda|vagabundo|buceta|cuzao|cuzona|retardado|retardada)\b/.test(words)||/\b(?:vai (?:se )?foder|filh[oa] da puta|vai tomar no cu|se mata|vou te matar|vai se matar|seu macaco|sua macaca)\b/.test(words))return 'Ofensa, palavrão ou ameaça';
 if(/\b(?:mande nudes|manda nudes|envie nudes|sexo explicito|vendo nudes)\b/.test(words))return 'Conteúdo sexual impróprio';
 if(/(?:([a-z])\1{15,})/i.test(plain)||/(?:\b(\w{3,})\b(?:\s+\1\b){5,})/i.test(words))return 'Flood de mensagens';
 return '';
}
export function pushIdV110(at=Date.now(),bytes=crypto.getRandomValues(new Uint8Array(12))){let s='';for(let i=0;i<8;i++){s=alphabet[at%64]+s;at=Math.floor(at/64);}return s+Array.from(bytes,b=>alphabet[b%64]).join('');}
const b64=x=>{let s='';for(const b of x)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const j64=x=>b64(enc.encode(JSON.stringify(x)));
let cached;
async function firebase(env){
 const sa=JSON.parse(env.NXCHAT_SERVICE||'null'),u=new URL(env.NXCHAT_DATABASE_URL||'');
 if(!sa||sa.project_id!==env.NX159_PROJECT_ID||typeof sa.client_email!=='string'||!sa.client_email.endsWith('.gserviceaccount.com')||typeof sa.private_key!=='string'||u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||u.pathname!=='/'||!(/^[a-z0-9-]+(?:\.[a-z0-9-]+)?\.(firebaseio\.com|firebasedatabase\.app)$/i.test(u.hostname)))throw Error('Configuração do chat indisponível');
 const keyId=sa.client_email+'|'+u.origin+'|'+(sa.private_key_id||'');
 if(!cached||cached.keyId!==keyId||cached.until<Date.now()+60000){
  const now=Math.floor(Date.now()/1000),raw=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
  const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(raw),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const input=j64({alg:'RS256',typ:'JWT'})+'.'+j64({iss:sa.client_email,scope:'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
  const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(input));
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:input+'.'+b64(new Uint8Array(sig))}),signal:AbortSignal.timeout(10000)});
  const j=await r.json();if(!r.ok||typeof j.access_token!=='string')throw Error('Autorização Firebase indisponível');cached={keyId,token:j.access_token,until:Date.now()+Math.min(3600,Number(j.expires_in)||300)*1000};
 }
 const token=cached.token;
 return async(path='',method='GET',data)=>{const r=await fetch(u.origin+'/nexoChatV1'+(path?'/'+path:'')+'.json',{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(data!==undefined?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(12000)});if(!r.ok){if(r.status===401||r.status===403)cached=null;throw Error('Firebase indisponível');}return r.json();};
}
const schemaCache=new WeakMap();
async function schema(db){if(schemaCache.has(db))return schemaCache.get(db);const job=db.batch([db.prepare('CREATE TABLE IF NOT EXISTS nx110_chat_guard (uid TEXT PRIMARY KEY, until_ms INTEGER NOT NULL DEFAULT 0, last_ms INTEGER NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT \'\')'),db.prepare('CREATE TABLE IF NOT EXISTS nx110_chat_reports (message_id TEXT NOT NULL, reporter_uid TEXT NOT NULL, author_uid TEXT NOT NULL, excerpt TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(message_id,reporter_uid))')]);schemaCache.set(db,job);try{return await job;}catch(e){schemaCache.delete(db);throw e;}}
export async function reserveV110(db,uid,reason,at){
 const until=reason?at+BAN_MS:0;
 // One atomic reservation per user across devices. A prohibited message is never published.
 const r=await db.prepare('INSERT INTO nx110_chat_guard(uid,until_ms,last_ms,reason) VALUES(?,?,?,?) ON CONFLICT(uid) DO UPDATE SET until_ms=excluded.until_ms,last_ms=excluded.last_ms,reason=excluded.reason WHERE nx110_chat_guard.until_ms<=? AND (excluded.until_ms>0 OR nx110_chat_guard.last_ms<=?) RETURNING until_ms,last_ms,reason').bind(uid,until,at,reason,at,at-4200).first();
 if(r)return {ok:!reason,until:r.until_ms,reason};
 const old=await db.prepare('SELECT until_ms,last_ms,reason FROM nx110_chat_guard WHERE uid=?').bind(uid).first();
 return {ok:false,until:old?.until_ms||0,reason:old?.until_ms>at?'Silenciamento temporário':'Aguarde alguns segundos antes de enviar novamente'};
}
export async function chatProV110(req,env,url,session,owner=false,deps={}){
 if(!session||!uidOk(session.uid)||Number(session.verified)!==1||!Number.isFinite(session.expires)||session.expires<=Math.floor(Date.now()/1000))return error('Entre novamente',401);
 if(req.method!=='POST')return error('Método inválido',405);
 if(req.headers.get('Origin')!==url.origin)return error('Origem inválida',403);
 if(!req.headers.get('Content-Type')?.startsWith('application/json'))return error('Formato inválido',415);
 let b;try{b=await readChat169(req);}catch(e){return error(e?.message==='Corpo grande'?'Dados muito grandes':'Dados inválidos',e?.message==='Corpo grande'?413:400);}
 if(!b||typeof b!=='object'||Array.isArray(b))return error('Dados inválidos');
 const db=env.NEXO_MEMBROS,uid=session.uid,action=b.action,at=Date.now();
 try{
  if(action==='names'){
   if(!Array.isArray(b.uids)||b.uids.length>60||b.uids.some(x=>!uidOk(x)))return error('Lista inválida');
   const ids=[...new Set(b.uids)];if(!ids.length)return out({ok:true,names:[]});
   const q=await db.prepare('SELECT uid,name FROM nx159_users WHERE verified=1 AND blocked=0 AND uid IN ('+ids.map(()=>'?').join(',')+')').bind(...ids).all();
   return out({ok:true,names:(q.results||[]).map(x=>({uid:x.uid,name:String(x.name||'Membro').slice(0,80)}))});
  }
  await schema(db);
  if(action==='status'){const g=await db.prepare('SELECT until_ms FROM nx110_chat_guard WHERE uid=?').bind(uid).first();return out({ok:true,until:Math.max(0,g?.until_ms||0),serverTime:at});}
  if(action==='reports'){
   if(owner!==true)return error('Acesso exclusivo do proprietário',403);
   await db.prepare('DELETE FROM nx110_chat_reports WHERE at<?').bind(at-7*86400000).run();
   const q=await db.prepare('SELECT message_id,excerpt,MAX(at) AS at,COUNT(*) AS count FROM nx110_chat_reports GROUP BY message_id,excerpt ORDER BY at DESC LIMIT 50').all();return out({ok:true,reports:q.results||[]});
  }
  if(action==='resolve'){
   if(owner!==true)return error('Acesso exclusivo do proprietário',403);if(!idOk(b.id))return error('Mensagem inválida');await db.prepare('DELETE FROM nx110_chat_reports WHERE message_id=?').bind(b.id).run();return out({ok:true});
  }
  if(action==='send-audio'){
   if(!env.R2)return error('Áudio indisponível',503);
   const preference=await env.R2.get(SOCIAL_KEY);const social=preference?await preference.json():null;
   if(social?.voiceEnabled!==true)return error('Mensagens de voz desativadas pelo ADM',403);
   const reply=b.reply||'';if(!(reply===''||idOk(reply)))return error('Resposta inválida');
   let audio;try{audio=decodeAudio169(b);}catch(e){return error(e.message,400);}
   const guard=await db.prepare('SELECT until_ms FROM nx110_chat_guard WHERE uid=?').bind(uid).first();if(guard?.until_ms>at)return error('Silenciamento temporário',429,{until:guard.until_ms,serverTime:at});
   const fb=await (deps.firebase||firebase)(env);const [enabled,banned]=await Promise.all([fb('settings/enabled'),fb('bans/'+uid)]);if(enabled===false||banned===true)return error('Chat pausado ou conta silenciada pelo ADM',403);
   const reservation=await reserveV110(db,uid,'',at);if(!reservation.ok)return error(reservation.reason,429,{until:reservation.until,serverTime:at});
   const id=pushIdV110(at),message={uid,username:session.username,owner:owner===true,text:'Mensagem de voz',kind:'audio',at:{'.sv':'timestamp'},reply,displayName:String(session.name||'Membro').slice(0,80)};
   await env.R2.put(AUDIO_PREFIX+id,audio.bytes,{httpMetadata:{contentType:audio.mime}});
   await fb('','PATCH',{['messages/'+id]:message,['limits/'+uid]:{id,at:{'.sv':'timestamp'}}});
   await pruneAudio169(env.R2,at);return out({ok:true,id});
  }
  if(action==='audio-read'){
   if(!env.R2||!idOk(b.id))return error('Áudio inválido');const fb=await (deps.firebase||firebase)(env),m=await fb('messages/'+b.id);
   if(m?.kind!=='audio'||!Number.isFinite(m.at)||m.at>at+60000||m.at<at-AUDIO_TTL)return error('Áudio indisponível ou expirado',404);
   const obj=await env.R2.get(AUDIO_PREFIX+b.id);const mime=obj?.httpMetadata?.contentType;if(!obj||!['audio/webm','audio/ogg','audio/mp4'].includes(mime))return error('Áudio indisponível',404);
   return new Response(obj.body,{headers:{'Content-Type':mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
  }
  if(action==='send'){
   const text=typeof b.text==='string'?b.text.trim():'',reply=b.reply||'';
   if(!text||text.length>400||!(reply===''||idOk(reply)))return error('Mensagem inválida');
   const reason=moderateV110(text);
   // A violation can be rejected and recorded without contacting Firebase.
   if(reason){const g=await reserveV110(db,uid,reason,at);return error(g.reason||reason,g.until>at?429:400,{until:g.until,serverTime:at});}
   const g=await db.prepare('SELECT until_ms FROM nx110_chat_guard WHERE uid=?').bind(uid).first();if(g?.until_ms>at)return error('Silenciamento temporário',429,{until:g.until_ms,serverTime:at});
   const fb=await (deps.firebase||firebase)(env);
   const [enabled,banned]=await Promise.all([fb('settings/enabled'),fb('bans/'+uid)]);
   if(enabled===false||banned===true)return error('Chat pausado ou conta silenciada pelo ADM',403);
   const reservation=await reserveV110(db,uid,'',at);if(!reservation.ok)return error(reservation.reason,429,{until:reservation.until,serverTime:at});
   const id=pushIdV110(at),message={uid,username:session.username,owner:owner===true,text,at:{'.sv':'timestamp'},reply,displayName:String(session.name||'Membro').slice(0,80)};
   await fb('','PATCH',{['messages/'+id]:message,['limits/'+uid]:{id,at:{'.sv':'timestamp'}}});
   return out({ok:true,id});
  }
  if(action==='delete'||action==='report'){
   if(!idOk(b.id))return error('Mensagem inválida');const fb=await (deps.firebase||firebase)(env),path='messages/'+b.id,m=await fb(path);
   if(!m)return action==='delete'?out({ok:true}):error('Mensagem não encontrada',404);
   if(action==='delete'){if(m.uid!==uid&&owner!==true)return error('Sem permissão',403);await fb(path,'DELETE');if(m.kind==='audio'&&env.R2)try{await env.R2.delete(AUDIO_PREFIX+b.id);}catch{}return out({ok:true});}
   if(!uidOk(m.uid)||m.uid===uid)return error('Não é possível denunciar esta mensagem');
   await db.prepare('INSERT OR IGNORE INTO nx110_chat_reports(message_id,reporter_uid,author_uid,excerpt,at) VALUES(?,?,?,?,?)').bind(b.id,uid,m.uid,String(m.text||'').slice(0,400),at).run();return out({ok:true});
  }
  return error('Ação inválida');
 }catch{return error('Comunidade temporariamente indisponível. Tente novamente.',503);}
}
