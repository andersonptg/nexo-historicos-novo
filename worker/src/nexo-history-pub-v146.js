/* NEXO V146 — ADM only. Isolated scheduled Telegram publication. */
const ROOT='nexo-history-pub-v146/';
const API='/api/adm/history-publication-v146';
const HISTORY='https://nexo-historicos-novo.nexopro.workers.dev/';
const GROUP_KEYS=['nexo-v3/telegram/groups.json','nexo-branco-vip/v1/groups.json','nexo-brabet-cores/v64/telegram/groups.json','nexo-brabet-branco/v1/groups.json'];
const ROBOTS=['blitz-cores','blitz-branco','brabet-cores','brabet-branco'];
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function slot(t=Date.now()){const p=Object.fromEntries(fmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;}
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(message,status=400)=>json({ok:false,error:message},status);
const cap=(x,n)=>String(x??'').trim().slice(0,n);
const idOK=x=>typeof x==='string'&&/^-[1-9]\d{3,19}$/.test(x);
const chatOK=c=>c&&idOK(String(c.id))&&['group','supergroup','channel'].includes(c.type);
const adminOK=(m,c)=>m?.status==='creator'||(m?.status==='administrator'&&(c.type!=='channel'||m.can_post_messages===true));
const fresh=()=>({rev:0,bot:null,secret:null,offset:0,chats:{},dest:[],message:'📊 NEXO HISTÓRICO PRO\n\nConsulte os resultados registrados e conheça nossas comunidades. Histórico informativo, sem garantia de resultados. 18+.',historyName:'📊 ACESSAR HISTÓRICO PRO',links:[],hours:[],enabled:false,authorized:false,removePrevious:true,pin:false,media:null,logs:[],posts:{},slots:{},lastAttempt:{}});
const safe=s=>{const {secret,offset,slots,lastAttempt,...out}=s;return out;};
const enc=new TextEncoder();
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s);};
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(env){const secret=env.NEXO_BOT_ENCRYPTION_KEY||env.NEXO_BRANCO_KEY||'';if(secret.length<32)throw Error('Secret de criptografia NEXO indisponível (mínimo 32 caracteres).');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('NEXO-HISTORY-V146:'+secret)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
async function seal(env,token){const iv=crypto.getRandomValues(new Uint8Array(12));return {iv:b64(iv),data:b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(env),enc.encode(token))))};}
async function open(env,s){return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(s.iv)},await key(env),bytes(s.data)));}
class TGError extends Error{constructor(code){super('Telegram recusou a operação (HTTP '+code+').');this.code=code;}}
// NEXO_V146_3_TELEGRAM
// NEXO_V146_4_DIAGNOSTICO
async function tg(token,method,data={}){
 const readOnly=['getMe','getWebhookInfo','getChat','getChatMember'].includes(method);
 const useGet=['getMe','getWebhookInfo'].includes(method);
 const attempts=readOnly?2:1;
 for(let i=0;i<attempts;i++){
  let stage='preparacao';
  let status=0;
  try{
   const options={
    method:useGet?'GET':'POST',
    redirect:'manual',
    signal:AbortSignal.timeout(readOnly?20000:15000)
   };
   if(!useGet){
    if(data instanceof FormData)options.body=data;
    else{
     options.headers={'Content-Type':'application/json'};
     options.body=JSON.stringify(data);
    }
   }
   stage='conexao';
   const r=await fetch('https://api.telegram.org/bot'+token+'/'+method,options);
   status=r.status;
   if(!r.ok)throw new TGError(status);
   stage='resposta JSON';
   const j=await r.json();
   if(!j?.ok)throw new TGError(Number(j?.error_code)||status);
   return j.result;
  }catch(e){
   if(e instanceof TGError&&e.code<500)throw e;
   if(i+1<attempts)continue;
   if(e instanceof TGError)throw e;
   const m=String(e?.message||'');
   let reason='Erro interno de transporte';
   if(/different request|I\/O context/i.test(m))reason='Contexto de execucao';
   else if(/timeout|timed out|abort/i.test(m))reason='Tempo limite';
   else if(/TLS|SSL|certificate/i.test(m))reason='Falha TLS';
   else if(/DNS|resolve hostname/i.test(m))reason='Falha DNS';
   else if(/network|connection/i.test(m))reason='Falha de rede';
   else if(stage==='resposta JSON')reason='Resposta nao JSON';
   throw Error('Telegram '+method+': '+stage+' / '+reason+' / HTTP '+status);
  }
 }
}
export function groupLink(raw){let u;try{u=new URL(String(raw).trim())}catch{throw Error('Link Telegram inválido.');}if(u.protocol!=='https:'||u.hostname!=='t.me'||u.port||u.username||u.password||u.search||u.hash)throw Error('Use um link https://t.me/ de grupo ou convite.');const m=u.pathname.match(/^\/(?:([A-Za-z][A-Za-z0-9_]{4,31})|\+([A-Za-z0-9_-]{8,100})|joinchat\/([A-Za-z0-9_-]{8,100}))\/?$/);if(!m||['joinchat','share','proxy','socks','login','addstickers','addemoji','boost'].includes((m[1]||'').toLowerCase()))throw Error('Link de grupo inválido.');return {url:'https://t.me/'+(m[1]||'+'+(m[2]||m[3])),username:m[1]?'@'+m[1]:null};}
export function keyboard(s){const rows=[[{text:s.historyName,url:HISTORY}]];const links=s.links.filter(x=>x.enabled);for(let i=0;i<links.length;i+=2)rows.push(links.slice(i,i+2).map(x=>({text:x.name,url:x.url})));return {inline_keyboard:rows};}
export function config(s,b){if(b.rev!==s.rev)throw Error('Configuração mudou. Atualize o painel.');const message=String(b.message??'').trim(),historyName=String(b.historyName??'').trim();if(!message||message.length>900||!historyName||historyName.length>64)throw Error('Texto de 1 a 900 caracteres; nome do botão até 64.');if(!Array.isArray(b.links)||b.links.length>30)throw Error('Até 30 links de migração.');const urls=new Set();const links=b.links.map(x=>{const l=groupLink(x.url),name=String(x.name??'').trim();if(!name||name.length>64||urls.has(l.url.toLowerCase())||typeof x.enabled!=='boolean')throw Error('Grupo de migração inválido ou duplicado.');urls.add(l.url.toLowerCase());return {name,url:l.url,enabled:x.enabled};});if(!Array.isArray(b.hours)||b.hours.length>12||new Set(b.hours).size!==b.hours.length||b.hours.some(h=>typeof h!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h)))throw Error('Até 12 horários distintos, no formato HH:MM.');if(!Array.isArray(b.dest)||b.dest.length>10||new Set(b.dest).size!==b.dest.length||b.dest.some(x=>!idOK(x)||!s.chats[x]?.admin))throw Error('Selecione até 10 grupos autorizados.');for(const k of ['enabled','authorized','removePrevious','pin'])if(typeof b[k]!=='boolean')throw Error('Configuração inválida.');if(b.enabled&&(!s.bot||!b.authorized||!b.dest.length||!b.hours.length))throw Error('Configure robô, destinos, autorização e horários.');return {...s,message,historyName,links,hours:[...b.hours].sort(),dest:b.dest,enabled:b.enabled,authorized:b.authorized,removePrevious:b.removePrevious,pin:b.pin,rev:s.rev+1};}
function log(s,type,detail){s.logs.unshift({at:Date.now(),type,detail:cap(detail,180)});s.logs=s.logs.slice(0,80);}
function chat(s,c,m){if(!chatOK(c))return;const id=String(c.id);if(!s.chats[id]&&Object.keys(s.chats).length>=150)return;s.chats[id]={id,name:cap(c.title||c.username||id,120),type:c.type,admin:adminOK(m,c),username:cap(c.username,32)};}
async function verify(s,token,id){const c=await tg(token,'getChat',{chat_id:id});if(!chatOK(c))throw Error('Destino não é grupo ou canal.');const m=await tg(token,'getChatMember',{chat_id:c.id,user_id:s.bot.id});chat(s,c,m);return s.chats[String(c.id)];}
async function readGroups(env){const all=new Map();for(const k of GROUP_KEYS){const o=await env.R2.get(k);if(!o)continue;const a=await o.json();if(!Array.isArray(a))continue;for(const x of a){const id=String(x.id||x.chatId||'');if(idOK(id))all.set(id,{id,name:cap(x.name||x.title||id,120)});}}return [...all.values()].slice(0,100);}
const MAX=5*1024*1024;
const MIME=new Set(['image/jpeg','image/png','application/pdf','text/plain','application/zip','application/octet-stream','image/webp','video/mp4']);
function mediaData(b){if(typeof b.data!=='string'||b.data.length>Math.ceil(MAX/3)*4+4||!/^[A-Za-z0-9+/]+={0,2}$/.test(b.data)||!['photo','document'].includes(b.kind))throw Error('Arquivo inválido ou maior que 5 MB.');const a=bytes(b.data);if(!a.length||a.length>MAX)throw Error('Arquivo inválido ou maior que 5 MB.');const mime=String(b.mime||'application/octet-stream');if(!MIME.has(mime))throw Error('Formato não suportado. Use JPG, PNG, PDF, TXT, ZIP, WEBP ou MP4.');if(b.kind==='photo'&&!((mime==='image/jpeg'&&a[0]===255&&a[1]===216&&a[2]===255)||(mime==='image/png'&&a.slice(0,8).join(',')==='137,80,78,71,13,10,26,10')))throw Error('Foto inválida. Use JPG ou PNG.');const name=cap(b.name,120).replace(/[^\w.\- ]/g,'_')||'arquivo';return {a,mime,name,kind:b.kind};}
export class NexoHistoryPubV146{
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.tail=Promise.resolve();}
 fetch(req){const work=this.tail.then(()=>this.handle(req));this.tail=work.catch(()=>{});return work;}
 async handle(req){try{let s=await this.ctx.storage.get('state')||fresh();const save=()=>this.ctx.storage.put('state',s);const p=new URL(req.url).pathname;
  if(p==='/state'&&req.method==='GET')return json({ok:true,state:safe(s)});
  if(req.method!=='POST')return fail('Método inválido',405);
  if(p==='/tick'){const at=slot();if(!s.enabled||!s.authorized||!s.hours.includes(at.slice(-5))||!s.secret)return json({ok:true});const token=await open(this.env,s.secret);await this.publish(s,token,save,at);return json({ok:true});}
  const b=await req.json().catch(()=>null);if(!b)return fail('JSON inválido');
  if(p==='/token'){const token=String(b.token||'').trim();if(!/^\d{5,15}:[A-Za-z0-9_-]{20,100}$/.test(token)||b.exclusive!==true)throw Error('Use um bot novo e exclusivo.');if(s.enabled)throw Error('Pause a agenda antes de trocar o token.');if([this.env.NEXO_TELEGRAM_BOT_TOKEN,this.env.NEXO_BRANCO_BOT_TOKEN,this.env.NEXO_BRABET_BOT_TOKEN].some(t=>typeof t==='string'&&t.split(':')[0]===token.split(':')[0]))throw Error('Este bot já está em uso no NEXO.');const me=await tg(token,'getMe'),hook=await tg(token,'getWebhookInfo');if(!me?.is_bot||hook?.url)throw Error('Use um bot exclusivo sem webhook ativo.');if(s.bot&&s.bot.id!==me.id){s.chats={};s.dest=[];s.posts={};s.slots={};s.lastAttempt={};s.offset=0;}s.bot={id:me.id,username:cap(me.username,50)};s.secret=await seal(this.env,token);s.rev++;await save();return json({ok:true,state:safe(s)});}
  if(p==='/config'){s=config(s,b);await save();return json({ok:true,state:safe(s)});}
  if(p==='/media'){if(b.rev!==s.rev)throw Error('Atualize o painel.');const old=s.media;if(b.remove===true)s.media=null;else{const {a,mime,name,kind}=mediaData(b),k=ROOT+'media/'+crypto.randomUUID();await this.env.R2.put(k,a,{httpMetadata:{contentType:mime}});s.media={key:k,mime,name,kind};}s.rev++;await save();if(old)await this.env.R2.delete(old.key).catch(()=>{});return json({ok:true,state:safe(s)});}
  if(!s.bot||!s.secret)throw Error('Cadastre o token do robô primeiro.');const token=await open(this.env,s.secret);
  if(p==='/refresh'){const rows=await tg(token,'getUpdates',{offset:s.offset,limit:100,timeout:0,allowed_updates:['my_chat_member']});for(const u of rows||[]){if(Number.isSafeInteger(u.update_id))s.offset=Math.max(s.offset,u.update_id+1);const e=u.my_chat_member;if(e?.new_chat_member?.user?.id===s.bot.id)chat(s,e.chat,e.new_chat_member);}await save();return json({ok:true,state:safe(s)});}
  if(p==='/import'){const candidates=await readGroups(this.env);for(const c of candidates){if(!s.chats[c.id])s.chats[c.id]={...c,admin:false,type:'',username:''};}await save();return json({ok:true,state:safe(s)});}
  if(p==='/destination'){const raw=String(b.chat||'').trim(),id=idOK(raw)?raw:groupLink(raw).username;if(!id)throw Error('Destino privado: informe ID ou detecte após adicionar o bot.');const c=await verify(s,token,id);await save();if(!c?.admin)throw Error('O novo robô precisa ser administrador deste grupo.');return json({ok:true,state:safe(s)});}
  if(p==='/lookup'){const l=groupLink(b.url);if(!l.username)throw Error('Convite privado: informe o nome manualmente.');const c=await tg(token,'getChat',{chat_id:l.username});if(!chatOK(c))throw Error('Grupo não localizado.');return json({ok:true,name:cap(c.title,64),url:l.url});}
  if(p==='/send'){if(b.confirm!==true||!s.authorized||!s.dest.length)throw Error('Salve destinos e confirme a autorização primeiro.');await this.publish(s,token,save,'manual-'+crypto.randomUUID());return json({ok:true,state:safe(s)});}
  return fail('Rota inexistente',404);
 }catch(e){return fail(e instanceof TGError?e.message:cap(e.message,180)||'Falha na operação');}}
 async publish(s,token,save,tag){const day=slot().slice(0,10);for(const k of Object.keys(s.slots))if(!k.startsWith(day))delete s.slots[k];for(const id of s.dest){const k=tag+'|'+id;if(s.slots[k]||Date.now()-(s.lastAttempt[id]||0)<60000)continue;s.slots[k]=true;s.lastAttempt[id]=Date.now();await save();try{const c=await verify(s,token,id);if(!c?.admin)throw Error('Sem permissão ADM no destino.');let method='sendMessage',data={chat_id:id,text:s.message,reply_markup:keyboard(s),link_preview_options:{is_disabled:true}};if(s.media){const o=await this.env.R2.get(s.media.key);if(!o)throw Error('Mídia indisponível.');const f=new FormData(),field=s.media.kind==='photo'?'photo':'document';f.set('chat_id',id);f.set('caption',s.message);f.set('reply_markup',JSON.stringify(keyboard(s)));f.set(field,new Blob([await o.arrayBuffer()],{type:s.media.mime}),s.media.name);method=field==='photo'?'sendPhoto':'sendDocument';data=f;}const prev=s.posts[id];log(s,'enviando',c.name);await save();const sent=await tg(token,method,data);if(!Number.isSafeInteger(sent?.message_id)||sent.message_id<=0)throw Error('Publicação sem confirmação de ID; confira o grupo.');s.posts[id]={messageId:sent.message_id,at:Date.now()};log(s,'publicado',c.name);await save();if(s.pin){try{await tg(token,'pinChatMessage',{chat_id:id,message_id:sent.message_id,disable_notification:true});}catch{log(s,'aviso','Não foi possível fixar: '+c.name);}}if(s.removePrevious&&prev?.messageId&&prev.messageId!==sent.message_id){try{await tg(token,'deleteMessage',{chat_id:id,message_id:prev.messageId});}catch{log(s,'aviso','Exclusão anterior não confirmada: '+c.name);}}await save();}catch(e){log(s,'falha',id+' · '+cap(e.message,120)+' · sem reenvio automático');await save();}}}
}
function stub(env){if(!env.NEXO_HISTORY_PUB_V146)throw Error('Binding de publicação ausente');return env.NEXO_HISTORY_PUB_V146.get(env.NEXO_HISTORY_PUB_V146.idFromName('singleton'));}
export async function historyPublicationAdmin(req,env){try{const sub=new URL(req.url).pathname.slice(API.length)||'/state';if(req.method==='POST'&&(req.headers.get('Origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')))return fail('Origem inválida',403);if(sub==='/pause-legacy'&&req.method==='POST'){const b=await req.json();if(b.confirm!==true)return fail('Confirme a pausa dos históricos fixados.');await env.R2.put(ROOT+'legacy-paused.json',JSON.stringify({paused:true}));for(const r of ROBOTS){const k='nexo-history-adm-v1/'+r+'.json';const o=await env.R2.get(k),p=o?await o.json():{};await env.R2.put(k,JSON.stringify({enabled:false,groups:Array.isArray(p.groups)?p.groups:[]}));}return json({ok:true});}if(req.method==='GET'&&sub==='/state')return stub(env).fetch('https://history-pub.internal/state');if(req.method!=='POST'||!['/token','/config','/media','/refresh','/import','/destination','/lookup','/send'].includes(sub))return fail('Rota inválida',404);const reader=req.body?.getReader();if(!reader)return fail('Corpo ausente');let size=0,parts=[];const limit=sub==='/media'?7100000:50000;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return fail('Arquivo ou requisição muito grande',413);}parts.push(value);}const payload=new Blob(parts);
const response=await stub(env).fetch('https://history-pub.internal'+sub,{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
if(sub==='/token'&&!response.ok){
 const result=await response.clone().json().catch(()=>null);
 const b=JSON.parse(await payload.text());
 if(result?.error?.startsWith('Telegram getMe:')&&/^\d{5,15}:[A-Za-z0-9_-]{20,100}$/.test(b.token||'')){
  let diagnostic;
  try{
   await tg(b.token,'getMe');
   diagnostic='Worker direto: OK';
  }catch(e){
   diagnostic='Worker direto: '+String(e.message).slice(0,160);
  }
  return fail(result.error+' | '+diagnostic,502);
 }
}
return response;}catch{return fail('Serviço de publicação indisponível.',503);}}
export async function scheduledHistoryPublication(env){if(!env.NEXO_HISTORY_PUB_V146)return;return stub(env).fetch('https://history-pub.internal/tick',{method:'POST'});}
