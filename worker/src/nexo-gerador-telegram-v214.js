import {combineWhite2144} from './nexo-branco-inteligente-v2144.js';
import {isLiveWhite2144,linkWhite2144,whiteLiveStatus2144,advancePrivateWhite2144} from './nexo-branco-privado-live-v2144.js';
import {whiteControl2143,setWhiteMode2143,liveNeeded2143,auditView2143,recordShared2143,whiteAdvance2143} from './nexo-ao-vivo-v2143.js';
import {openToken as whiteToken2143} from './branco-vip.js';
// V214: one central registry, individual bot credentials and webhook/delivery namespaces.
import {maintain213,latest213,recent213,valid213,load213} from './nexo-gerador-index-v213.js';
import {generateColors214,whiteMinutes214,label214} from './nexo-gerador-modelo-v214.js';
const LEGACY='nexo-gerador-v213/config.json',REG='nexo-gerador-v214/registry.json',OWNER='nexo-v3/telegram/owner.json',STATUS='nx213/status',PREFIX='nexo-v1/games/blitz-double/';
export const HOOK214='/api/telegram/gerador-v214/',OLDHOOK214='/api/telegram/gerador-v213';
export const ADM214='/api/adm/gerador-v214';
const utf=new TextEncoder(),json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error,status=400)=>json({ok:false,error},status);
const get=async(env,k,d=null)=>{const o=await env.R2.get(k);return o?o.json():d};
const put=async(env,k,v)=>env.R2.put(k,JSON.stringify(v),{httpMetadata:{contentType:'application/json'}});
const b64=a=>btoa(String.fromCharCode(...a)),un64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
const ids=x=>typeof x==='string'&&/^[1-9][0-9]{4,19}$/.test(x);
const botIds=x=>typeof x==='string'&&/^\d{5,15}$/.test(x);
export const stub214=env=>env.NEXO_COORDINATOR?.get(env.NEXO_COORDINATOR.idFromName('nexo-gerador-telegram-v213'));
async function key(env){const s=env.NEXO_BOT_ENCRYPTION_KEY;if(typeof s!=='string'||s.length<32)throw Error('Secret de criptografia não configurado');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',utf.encode(s)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
async function seal(env,token){const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode('NEXO-GERADOR-V213')},await key(env),utf.encode(token));return {iv:b64(iv),data:b64(new Uint8Array(data))};}
async function open(env,c){return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(c.encrypted.iv),additionalData:utf.encode('NEXO-GERADOR-V213')},await key(env),un64(c.encrypted.data)));}
function same(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0;}
async function tg(token,method,body){
 // Never surface the HTTP URL or Telegram's error (may contain credentials).
 try{const r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{}),signal:AbortSignal.timeout(9000)});const j=await r.json();if(method==='editMessageText'&&j.error_code===400&&String(j.description||'').toLowerCase().includes('message is not modified'))return true;if(!r.ok||j.ok!==true)throw Error();return j.result;}catch{throw Error('Telegram '+method+' não confirmou a operação');}
}
const normalized=c=>({...c,role:c.role==='white-live'?'white-live':'query',allowed:Array.isArray(c.allowed)?c.allowed:[],follow:[0,1,2].includes(c.follow)?c.follow:0,revision:Number(c.revision)||0});
export async function registry214(env){
 const r=await get(env,REG);
 if(r){if(r.version!==214||!Array.isArray(r.bots)||r.bots.some(c=>!botIds(c.botId)||!c.encrypted)||new Set(r.bots.map(c=>c.botId)).size!==r.bots.length)throw Error('Cadastro inválido');return {version:214,bots:r.bots.map(normalized)};}
 const legacy=await get(env,LEGACY);
 if(legacy?.encrypted){if(!botIds(legacy.botId))throw Error('Cadastro anterior inválido');return {version:214,bots:[normalized({...legacy,legacy:true})]};}
 return {version:214,bots:[]};
}
const safe=c=>({role:c.role||'query',liveTest:c.liveTest===true,enabled:c.enabled===true,username:c.username||'',botId:c.botId,allowed:c.allowed||[],follow:c.follow||0,revision:c.revision||0,webhookConfirmed:c.webhookConfirmed===true});
const status=async(env,st,r)=>({ok:true,bots:await Promise.all(r.bots.map(async c=>({...safe(c),...(isLiveWhite2144(c)?{live:await whiteLiveStatus2144(st,c,String((await get(env,OWNER))?.id||''))}: {})}))),ownerId:String((await get(env,OWNER))?.id||'')||null,index:await st.get(STATUS)??null,whiteAuto:await whiteControl2143(env).then(x=>({enabled:x.enabled,master:x.master,active:x.active})),liveAudit:await auditView2143(st)});
const change=(r,next)=>({version:214,bots:[...r.bots.filter(c=>c.botId!==next.botId),next]});
const webhookPath=c=>{try{return new URL(c.webhook).pathname}catch{return ''}};
export async function admin214(req,env,st,existingTokens){
 try{
  let r=await registry214(env);
  if(req.method==='GET')return json(await status(env,st,r));
  if(req.method!=='POST')return fail('Método inválido',405);
  const b=await req.json().catch(()=>null);
  if(!b||b.confirm!==true)return fail('Confirme a ação');
  if(b.action==='white-mode'){try{await setWhiteMode2143(env,b.enabled);return json(await status(env,st,r));}catch(e){return fail(String(e.message||'Modo não confirmado'),409);}}
  let id=String(b.botId||''),c=r.bots.find(x=>x.botId===id);
  const commit=async(next)=>{await put(env,REG,next);return json(await status(env,st,next));};
  if(b.action==='save'){
   const token=String(b.token||'').trim();
   if(!/^\d{5,15}:[A-Za-z0-9_-]{20,}$/.test(token)||token.length>256)return fail('Token inválido');
   const botId=token.split(':')[0];c=r.bots.find(x=>x.botId===botId);
   const role=b.role??c?.role??'query';if(!['query','white-live'].includes(role))return fail('Tipo de bot inválido');
   if(c&&c.role!==role)return fail('Este token já está cadastrado em outro modo. Use um bot exclusivo.',409);
   if(c?.enabled)return fail('Pause esse bot antes de atualizar o token',409);
   if((await existingTokens()).some(t=>t&&String(t).split(':')[0]===botId))return fail('Bot já usado por outro módulo do NEXO',409);
   const who=await tg(token,'getMe',{});if(who?.is_bot!==true||String(who.id)!==botId||!/^\w{5,64}$/.test(who.username||''))return fail('Identidade do bot não confirmada');
   const u=new URL(req.url);if(u.protocol!=='https:')return fail('HTTPS obrigatório');
   const webhook=u.origin+HOOK214+botId,prev=await tg(token,'getWebhookInfo',{});
   if(prev?.url&&(!c||prev.url!==c.webhook&&prev.url!==c.previousWebhook))return fail('Bot vinculado a outro webhook; nenhuma troca feita',409);
   const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
   // Store encrypted credentials in a paused record before the network side effect.
   const next=normalized({...c,enabled:false,role,...(role==='white-live'?{liveIdentity:crypto.randomUUID(),liveSince:0,liveTest:c?.liveTest===true,allowed:[],follow:0}:{}),botId,username:who.username,encrypted:await seal(env,token),secret,webhook,previousWebhook:prev?.url||c?.previousWebhook||'',webhookConfirmed:false,revision:(c?.revision||0)+1});
   r=change(r,next);await put(env,REG,r);
   await tg(token,'setWebhook',{url:webhook,secret_token:secret,allowed_updates:['message','callback_query'],drop_pending_updates:false,max_connections:1});
   const info=await tg(token,'getWebhookInfo',{});
   if(info?.url!==webhook)return fail('Webhook não confirmado. Bot permanece pausado.',409);
   return commit(change(r,{...next,webhookConfirmed:true}));
  }
  if(!c)return fail('Bot não encontrado',404);
  const next={...c,revision:c.revision+1};
  if(b.action==='configure'){
   if(isLiveWhite2144(c))return fail('Branco ao vivo usa somente o ID do proprietário e não tem Gale.',409);
   if(!Array.isArray(b.allowed)||b.allowed.length>100||b.allowed.some(x=>!ids(x))||![0,1,2].includes(b.follow))return fail('IDs ou acompanhamento inválidos (até 100 IDs adicionais por bot)');
   return commit(change(r,{...next,allowed:[...new Set(b.allowed)],follow:b.follow}));
  }
  if(b.action==='white-test'){if(!isLiveWhite2144(c)||typeof b.enabled!=='boolean')return fail('Modo de teste inválido');return commit(change(r,{...next,liveTest:b.enabled,liveSince:Date.now()}));}
  if(b.action==='off')return commit(change(r,{...next,enabled:false}));
  if(b.action==='on'||b.action==='verify'){
   const token=await open(env,c),info=await tg(token,'getWebhookInfo',{});
   if(info?.url!==c.webhook||!c.webhookConfirmed){await put(env,REG,change(r,{...next,enabled:false,webhookConfirmed:false}));return fail('Webhook não confirmado; recadastre o mesmo token com o bot pausado.',409);}
   if(b.action==='verify')return json(await status(env,st,r));
   if(!ids(String((await get(env,OWNER))?.id||''))&&(isLiveWhite2144(c)||!c.allowed.length))return fail('Vincule o ID do proprietário no NEXO ou autorize um ID adicional',409);
   return commit(change(r,{...next,enabled:true,...(isLiveWhite2144(c)?{liveSince:Date.now()}: {})}));
  }
  if(b.action==='remove'){
   if(c.enabled)return fail('Pause somente esse bot antes de remover',409);
   const token=await open(env,c),info=await tg(token,'getWebhookInfo',{});
   if(info?.url&&info.url!==c.webhook&&info.url!==c.previousWebhook)return fail('Webhook de terceiro preservado',409);
   if(info?.url&&(info.url===c.webhook||info.url===c.previousWebhook))await tg(token,'deleteWebhook',{drop_pending_updates:false});
   // Remove the central registration, not the actual BotFather bot or other modules.
   return commit({version:214,bots:r.bots.filter(x=>x.botId!==id)});
  }
  return fail('Ação inválida');
 }catch{return fail('Operação não confirmada. Consulte o token, o Secret e a conexão Telegram.',502);}
}
export async function publicHook214(req,env){
 if(req.method!=='POST')return fail('Método inválido',405);
 const path=new URL(req.url).pathname,r=await registry214(env);
 const c=path===OLDHOOK214?r.bots.find(x=>webhookPath(x)===OLDHOOK214):r.bots.find(x=>path===HOOK214+x.botId&&webhookPath(x)===path);
 if(!c||!same(req.headers.get('X-Telegram-Bot-Api-Secret-Token'),c.secret))return fail('Não autorizado',401);
 const stub=stub214(env);if(!stub)return fail('Gerador indisponível',503);
 const body=await req.text();if(body.length>65536)return fail('Corpo excessivo',413);
 return stub.fetch('https://nexo.internal/v214/telegram/'+c.botId,{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':c.secret},body});
}
const menu={inline_keyboard:[[{text:'🟠⚫ CORES',callback_data:'nx214:cores'},{text:'⚪ BRANCO',callback_data:'nx214:branco'}]]};
const go=(mode,track=false,formation=false)=>({inline_keyboard:[[{text:'Gerar análise',callback_data:'nx214:generate:'+mode}],...(track?[[{text:'Acompanhar resultado',callback_data:'nx214:track:'+mode}]]:[]),...(formation?[[{text:'Ver formação completa',callback_data:'nx214:formation:'+mode+':0'}]]:[]),[{text:'Voltar',callback_data:'nx214:menu'}]]});
const pct=v=>Number.isFinite(v)?(100*v).toFixed(2).replace('.',',')+'%':'—';
const fmt=t=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t*1000);
const names={red:'🟠 Laranja',black:'⚫ Preto',white:'⚪ Branco'};
const stone=n=>n==='…'?'…':typeof n==='number'?(n===0?'⚪':n<=7?'🟠':'⚫')+n:({red:'🟠',black:'⚫',white:'⚪'}[n]||'');
const stones=ns=>(ns||[]).map(stone).join(' ');
const latestText2142=r=>'Última pedra confirmada: '+stone(r.number)+' · '+fmt(r.minute_epoch)+' · rodada #'+r.seq;
function formationText2142(f){
 const seq=f.numberedSequence||f.sequence;
 if(!seq?.length)return 'Sem formação contínua confirmada.';
 const label=f.total>0?'Formação atual ('+f.length+' pedras, antiga → recente)':'Pedras recentes (sem correspondência suficiente)';
 return label+':\n'+stones(seq)+(f.sequenceAbbreviated?'\nTrecho inicial e final; abra a formação completa para todas as pedras.':'');
}
function methodText2142(f){
 const ms=f.methods||[];
 if(!ms.length)return '';
 return 'Métodos comparados · maior formação encontrada:\n'+ms.map(m=>label214(m.method)+': '+(m.incomplete?'análise incompleta':m.observedLength?m.observedLength+' pedras · '+m.observedTotal+' ocorrências':'sem correspondência')).join('\n');
}
export function colorText214(g,r,follow){
 const f=g.forecast,head='NEXO · CORES / BRANCO\n'+latestText2142(r);
 if(!f)return head+'\nFormação insuficiente. Sem estimativa.';
 const ranked=[...(f.colors||[])].sort((a,b)=>(b.estimated??b.percentage??0)-(a.estimated??a.percentage??0));
 const top=ranked[0],second=ranked[1],tie=!!top&&!!second&&Math.abs((top.estimated??top.percentage)-(second.estimated??second.percentage))<0.005;
 const p=ranked.map(x=>names[x.color]+' '+Number(x.estimated??x.percentage??0).toFixed(2).replace('.',',')+'%'+(x.percentage!=null?' · '+x.count+' ocorrências':'')).join('\n');
 const numbers=g.numbers?g.numbers.slice().sort((a,b)=>b.estimated-a.estimated||a.number-b.number).map(x=>stone(x.number)+' · '+pct(x.estimated)+' (n='+x.count+')').join('\n'):'Sem distribuição confirmada dos números.';
 const lead=f.validated&&f.target?'Maior estimativa histórica validada: '+names[f.target]+' · '+Number(ranked.find(x=>x.color===f.target)?.estimated??0).toFixed(2).replace('.',',')+'%':
  tie?'Empate na referência; sem previsão validada.':top?'Maior estimativa histórica (não validada): '+names[top.color]+' · '+Number(top.estimated??top.percentage??0).toFixed(2).replace('.',',')+'%':'Sem previsão validada para esta formação.';
 return [head,formationText2142(f),f.method?'Método selecionado: '+label214(f.method)+' · '+f.length+' pedras · '+(f.total||0)+' registros observados':'Nenhum método com correspondência suficiente',lead,(f.total>0?'Estimativas de cores (aprendizado):\n':'Referência geral (sem padrão histórico):\n')+p,methodText2142(f),'Distribuição descritiva dos números · não validados individualmente:\n'+numbers,'Amostras sem sobreposição: '+(f.trainTotal||0)+' aprendizado / '+(f.validationTotal||0)+' teste','Acompanhamento observacional: '+(follow+1)+' rodada(s).','Frequência histórica não garante a próxima rodada.'].filter(Boolean).join('\n\n');
}
export function whiteText214(f,r){
 const head='NEXO · BRANCO\n'+latestText2142(r);
 if(!f?.validated||f.target!=='white')return [head,f?.numberedSequence?formationText2142(f):'', 'Sem minuto validado. '+(f?.reason||'Amostra insuficiente.')].filter(Boolean).join('\n\n');
 return [head,'⚪ Minuto histórico candidato: '+fmt(f.minute),formationText2142(f),label214(f.method)+' · '+f.length+' pedras','Estimativa histórica de ao menos um zero nesse minuto: '+pct(f.estimated),'Referência geral: '+pct(f.baseline),'Teste sem janelas sobrepostas: '+f.testHits+'/'+f.testTotal,'Horário de Brasília. Sem garantia de resultado.'].join('\n\n');
}
async function formationPage2142(st,item,mode,page){
 const ref=item?.formation;
 if(!ref||!Number.isSafeInteger(ref.length)||ref.length<2||!Number.isSafeInteger(page)||page<0)return null;
 const s=await load213(st),start=ref.end-ref.length,size=80;
 const pages=Math.ceil(ref.length/size);
 if(!ref.generation||s.generation!==ref.generation||start<0||ref.end>s.corpusLength||page>=pages)return null;
 const lo=start+page*size,hi=Math.min(ref.end,lo+size),ns=Array.from(s.corpus.subarray(lo,hi));
 if(ns.some(n=>!Number.isInteger(n)||n<0||n>14))return null;
 const nav=[];
 if(page>0)nav.push({text:'Anterior',callback_data:'nx214:formation:'+mode+':'+(page-1)});
 if(page+1<pages)nav.push({text:'Próxima',callback_data:'nx214:formation:'+mode+':'+(page+1)});
 return {text:'NEXO · FORMAÇÃO ORIGINAL #' + item.seq + '\n'+(lo-start+1)+'–'+(hi-start)+' de '+ref.length+' pedras · página '+(page+1)+'/'+pages+'\n\n'+stones(ns)+'\n\nOrdem cronológica – mais antiga para mais recente.',markup:{inline_keyboard:[...(nav.length?[nav]:[]),[{text:'Gerar análise',callback_data:'nx214:generate:'+mode}],[{text:'Acompanhar resultado',callback_data:'nx214:track:'+mode}],[{text:'Voltar',callback_data:'nx214:menu'}]]}};
}
// V214.1: keep the independently indexed archive and both estimates warm.
const CACHE2141='nx214/prepared/';
const sameHead2141=(a,b)=>!!a&&!!b&&a.seq===b.seq&&a.number===b.number&&a.minute_epoch===b.minute_epoch;
const headRef2141=r=>({seq:r.seq,number:r.number,minute_epoch:r.minute_epoch});
const usable2141=(cache,head,mode,now=Date.now())=>cache?.version===2144&&sameHead2141(cache.head,head)&&
 (mode!=='branco'||!cache.result?.validated||cache.result.minute-now/1000>=30);
async function readEstimate2141(st,head,mode){
 const x=await st.get(CACHE2141+mode);
 return usable2141(x,head,mode)?x:null;
}
async function updateIndex(env,st,batches=1){
 let s,last=-1;
 for(let i=0;i<batches;i++){
  s=await maintain213(env,st);
  await st.put(STATUS,{ready:s.ready,rows:s.rows,days:s.daySpans.length,lastSeq:s.lastSeq,lastAt:s.lastAt,error:s.error,at:Date.now()});
  if(s.ready||s.rows===last||s.error)break;
  last=s.rows;
 }
 return s;
}
async function estimate2141(env,st,s,head,mode){
 const cached=await readEstimate2141(st,head,mode);if(cached)return cached;
 if(!s?.ready||s.lastSeq!==head.seq||s.lastAt!==head.minute_epoch||s.corpus[s.corpusLength-1]!==head.number||!recent213(head))return null;
 const result=mode==='cores'?generateColors214(s):whiteMinutes214(s);
 if(!sameHead2141(await latest213(env),head)||!recent213(head))return null;
 const x={version:2144,head:headRef2141(head),at:Date.now(),result};
 await st.put(CACHE2141+mode,x);return x;
}
async function getShared2143(env,st,head,allowBuild=true){
 if(!recent213(head))return null;
 let cached=await readEstimate2141(st,head,'cores');
 if(!cached&&allowBuild){
  const s=await updateIndex(env,st,1);
  cached=await estimate2141(env,st,s,head,'cores');
 }
 if(!cached||!sameHead2141(await latest213(env),head)||!recent213(head))return null;
 const f=cached.result.forecast;
 const quality=await recordShared2143(env,st,head,f);
 return {head:headRef2141(head),forecast:f,numbers:cached.result.numbers,quality};
}
export async function sharedAutoRequest2143(req,env,st){
 if(req.method!=='POST')return fail('Método inválido',405);
 const head=await latest213(env),b=await req.json().catch(()=>null);
 if(!sameHead2141(head,b)||!recent213(head))return fail('Rodada não confirmada',409);
 const result=await getShared2143(env,st,head);
 return result?json({ok:true,...result}):fail('Análise compartilhada ainda indisponível',503);
}
export async function requestSharedAuto2143(env,head){
 try{
  const stub=stub214(env);if(!stub||!head)return null;
  const r=await stub.fetch('https://nexo.internal/v214/auto-forecast',{method:'POST',body:JSON.stringify(headRef2141(head))}),j=await r.json();
  return r.ok&&j.ok&&sameHead2141(j.head,head)?j:null;
 }catch{return null;}
}
export async function maintainGenerator214(env,st,live=false){
 const r=await registry214(env),needed=await liveNeeded2143(env),privateActive=r.bots.some(c=>c.enabled&&c.webhookConfirmed);
 const whiteActive=r.bots.some(c=>isLiveWhite2144(c)&&c.enabled&&c.webhookConfirmed);
 const health=async data=>{if(whiteActive)try{await st.put('nx2144/health',{at:Date.now(),...data});}catch{}};
 if(!privateActive&&!needed)return json({ok:true,paused:true});
 const queryActive=r.bots.some(c=>!isLiveWhite2144(c)&&c.enabled&&c.webhookConfirmed);
 const runWhite=(head,candidate,isLive)=>advancePrivateWhite2144(env,st,head,candidate,isLive,async()=>(await registry214(env)).bots,
  async(c,id,text)=>tg(await open(env,c),'sendMessage',{chat_id:id,text,disable_web_page_preview:true}));
 const began=Date.now();
 const report=async(head,outcome,prepared,validated)=>{
  const old=await st.get('nx2144/health');
  const sameRound=sameHead2141(old?.head,head),keep=outcome.state==='unchanged'&&sameRound;
  await health({head:headRef2141(head),prepared,validated:validated??(keep&&old.validated===true),
   state:keep?old.state:outcome.state,reason:keep?old.reason||null:outcome.reason||null,processingMs:Date.now()-began});
 };
 try{
  const h=await latest213(env);
  let early=null;
  // First settle a confirmed round or send an ALREADY frozen and eligible minute.
  // No new statistical signal is allowed through this lane; null only records the live head.
  if(whiteActive&&recent213(h)){
   try{early=await runWhite(h,null,live);await report(h,early,null,null);}
   catch{await health({head:headRef2141(h),state:'error',reason:'preflight-error',processingMs:Date.now()-began});}
  }
  // When there is no other active consumer and Branco already has a result/observation,
  // keep its index current without doing three unused full-archive estimates.
  if(whiteActive&&!needed&&!queryActive&&early&&early.reason!=='analysis-pending'&&early.state!=='stale'){
   try{
    const s=await updateIndex(env,st,1);
    return json({ok:true,ready:s.ready,rows:s.rows,prepared:{cores:false,branco:false},whitePriority:true});
   }catch{
    const previous=await st.get(STATUS)||{};
    await st.put(STATUS,{...previous,ready:false,error:'Índice não confirmado',at:Date.now()});
    // An index failure must not erase a separately confirmed Telegram delivery.
    const recorded=await st.get('nx2144/health');
    if(recorded)await health({...recorded,indexError:true});
    return fail('Índice não confirmado',503);
   }
  }
  let s=null,shared=recent213(h)?await getShared2143(env,st,h,false):null;
  if(!shared||privateActive&&!await readEstimate2141(st,h,'branco')){
   s=await updateIndex(env,st,3);
  }
  const current=await latest213(env),prepared={cores:false,branco:false};
  if(recent213(current)){
   if(!sameHead2141(shared?.head,current))shared=null;
   if(!shared&&s?.ready){
    const cache=await estimate2141(env,st,s,current,'cores');
    if(cache)shared=await getShared2143(env,st,current,false);
   }
   prepared.cores=!!shared;
   if(privateActive){
    try{prepared.branco=!!(await readEstimate2141(st,current,'branco')||(s?.ready?await estimate2141(env,st,s,current,'branco'):null))}catch{prepared.branco=false;}
   }
   if(whiteActive){
    try{
     let combined=await st.get('nx2144/prepared');
     const alreadyHandled=early&&sameHead2141(h,current)&&early.reason!=='analysis-pending'&&early.state!=='stale';
     if(!alreadyHandled&&(combined?.version!==2144||!sameHead2141(combined?.head,current))){
      const minute=await readEstimate2141(st,current,'branco');
      const index=s?.lastSeq===current.seq?s:await load213(st);
      if(shared&&minute&&index.ready&&index.lastSeq===current.seq&&index.lastAt===current.minute_epoch&&index.corpus[index.corpusLength-1]===current.number){
       const result=combineWhite2144(index,{forecast:shared.forecast,numbers:shared.numbers},minute.result);
       if(sameHead2141(await latest213(env),current)&&recent213(current)){
        combined={version:2144,head:headRef2141(current),result};await st.put('nx2144/prepared',combined);
       }
      }
     }
     const candidate=sameHead2141(combined?.head,current)?combined.result:null;
     // If the first lane already handled this exact head, do not dispatch it twice.
     // A pending calculation can still be completed now with confirmed evidence.
     const outcome=early&&sameHead2141(h,current)&&early.reason!=='analysis-pending'&&early.state!=='stale'?early:await runWhite(current,candidate,live);
     await report(current,outcome,prepared,candidate?.validated===true);
    }catch{await health({head:headRef2141(current),prepared,state:'error'});try{await st.put('nx2144/last-error',{at:Date.now(),error:'Branco ao vivo não confirmado'});}catch{}}
   }
   if(shared){
    try{await whiteAdvance2143(env,st,current,shared.forecast,shared.quality.white,live,(token,id,text)=>tg(token,'sendMessage',{chat_id:id,text,disable_web_page_preview:true}),()=>whiteToken2143(env),
     colorText214({forecast:shared.forecast,numbers:shared.numbers},current,0).replace('NEXO · CORES / BRANCO','NEXO · BRANCO · ANÁLISE AO VIVO'),()=>latest213(env));}catch{/* white failure cannot interrupt history, Cores or private consultations */}
   }
  }else await health({state:"stale",head:current?headRef2141(current):null,prepared});
  const previous=await st.get(STATUS)||{};
  await st.put(STATUS,{...previous,prepared,preparedSeq:current?.seq??null,at:Date.now()});
  return json({ok:true,ready:s?.ready??previous.ready,rows:s?.rows??previous.rows,prepared});
 }catch{
  await health({state:'index-error'});
  const previous=await st.get(STATUS)||{};
  await st.put(STATUS,{...previous,ready:false,error:'Índice não confirmado',at:Date.now()});return fail('Índice não confirmado',503);
 }
}
export async function cronGenerator214(env,live=false){
 if(env.NEXO_ACTIVE_GAME!=='blitz-double')return;
 const r=await registry214(env);if((r.bots.some(c=>c.enabled)||await liveNeeded2143(env))&&stub214(env))await stub214(env).fetch('https://nexo.internal/v214/cron'+(live?'?live=1':''),{method:'POST'});
}
async function track214(env,item,mode){
 if(mode==='branco'&&!item.minute)return 'A análise anterior não teve minuto validado.';
 const latest=await get(env,PREFIX+'latest.json'),rows=(latest?.items||[]).filter(valid213).sort((a,b)=>a.seq-b.seq);
 const i=rows.findIndex(x=>x.seq===item.seq);
 if(i<0)return 'A rodada original não está na janela recente. Resultado não confirmado.';
 const real=rows.slice(i+1);
 let confirmed=[],prev=rows[i];
 for(const r of real){if(r.seq!==prev.seq+1||r.minute_epoch<prev.minute_epoch||r.minute_epoch-prev.minute_epoch>120||await get(env,PREFIX+'recovery-gaps/'+prev.seq+'.json'))break;confirmed.push(r);prev=r;if(mode==='cores'&&confirmed.length>=(item.follow||0)+1||mode==='branco'&&r.minute_epoch>item.minute)break;}
 if(mode==='branco'){
  if(!item.minute||!confirmed.some(x=>x.minute_epoch===item.minute))return 'Minuto ainda não confirmado ou lacuna no histórico.';
  if(!confirmed.some(x=>x.minute_epoch>item.minute))return 'Aguardando o fechamento do minuto.';
  const sameMinute=confirmed.filter(x=>x.minute_epoch===item.minute);
  return 'NEXO · RESULTADO BRANCO\nMinuto '+fmt(item.minute)+'\nPedras: '+stones(sameMinute.map(x=>x.number))+'\n'+(sameMinute.some(x=>x.number===0)?'Branco observado.':'Branco não observado.');
 }
 if(!item.target)return 'A análise anterior não teve previsão validada.';
 if(!confirmed.length)return 'Aguardando próxima rodada confirmada.';
 const labels=['Resultado direto','Rodada G1 (observação)','Rodada G2 (observação)'],lines=[];
 for(let k=0;k<confirmed.length;k++){const r=confirmed[k],hit=r.color===item.target||r.color==='white';lines.push(labels[k]+': '+stone(r.number)+' · '+(r.color===item.target?'cor indicada observada':r.color==='white'?'branco observado':'cor diferente'));if(hit)break;}
 return 'NEXO · ACOMPANHAMENTO\nAnálise #'+item.seq+' · '+names[item.target]+'\n'+lines.join('\n')+'\nAcompanhamento de resultados reais; não recomenda novas apostas.';
}
function describeWhite217(w){
 const h=w.health,labels={'analysis-pending':'Preparando análise da rodada atual','evidence-insufficient':'Sem evidência estatística suficiente','formation-ineligible':'Formação fora dos critérios de validação',stale:'Histórico sem rodada recente',error:'Falha na verificação do Branco','index-error':'Índice não confirmado','validation-required':'Aguardando validação prospectiva (sem liberação)','minute-window':'Aguardando a janela do minuto','delivery-confirmed':'Telegram confirmou envio','delivery-unconfirmed':'Telegram não confirmou envio; sem duplicar','waiting-link':'Vínculo privado ou ativação pendente','preflight-error':'Falha na verificação prioritária',observing:'Observação em andamento (sem aprovação definitiva)',scheduled:'Aguardando janela da observação',processed:'Observação processada; veja o estado de envio',done:'Observação encerrada',gap:'Lacuna: observação cancelada',unchanged:'Aguardando nova rodada'};
 if(!h)return 'Última verificação: ainda não registrada.';
 const age=Math.max(0,Math.floor((Date.now()-h.at)/1000));
 const state=age>180?'Supervisão sem confirmação recente':labels[h.reason]||labels[h.state]||'Aguardando confirmação';
 const head=h.head?'\nÚltima pedra verificada: '+h.head.number+' · rodada #'+h.head.seq:'';
 return 'Estado: '+state+'\nÚltima verificação: há '+age+' s.'+(Number.isFinite(h.processingMs)?' Processamento: '+h.processingMs+' ms.':'')+head;
}
export async function telegram214(req,env,st,botId){
 const r=await registry214(env),c=r.bots.find(x=>x.botId===botId);
 if(!c||!same(req.headers.get('X-Telegram-Bot-Api-Secret-Token'),c.secret))return fail('Não autorizado',401);
 const u=await req.json().catch(()=>null);if(!Number.isSafeInteger(u?.update_id))return json({ok:true});
 const cb=u.callback_query,msg=cb?.message||u.message,from=cb?.from||msg?.from;
 if(msg?.chat?.type!=='private'||!ids(String(from?.id||''))||String(msg.chat.id)!==String(from.id)||from.is_bot===true)return json({ok:true});
 const chat=String(from.id),owner=await get(env,OWNER),allowed=String(owner?.id||'')===chat||c.allowed.includes(chat);
 const seenKey='nx214/seen/'+botId,runsKey='nx214/runs/'+botId;
 const seen=await st.get(seenKey)||(c.legacy?await st.get('nx213/update-ids'):null)||[];if(seen.includes(u.update_id))return json({ok:true,duplicate:true});
 await st.put(seenKey,[...seen.slice(-499),u.update_id]);
 let token;try{token=await open(env,c)}catch{return json({ok:true,unconfirmed:true})}
 const send=(text,reply_markup)=>tg(token,'sendMessage',{chat_id:chat,text,disable_web_page_preview:true,...(reply_markup?{reply_markup}:{})});
 const ack=text=>cb?tg(token,'answerCallbackQuery',{callback_query_id:cb.id,text}):Promise.resolve();
 const edit=(text,reply_markup)=>cb?tg(token,'editMessageText',{chat_id:chat,message_id:msg.message_id,text,reply_markup}):send(text,reply_markup);
 try{
  if(isLiveWhite2144(c)){
   if(String(owner?.id||'')!==chat)return json({ok:true});
   if(!cb&&/^\/(start|status)(?:\s|$)/.test(msg.text||'')){
    if(/^\/start(?:\s|$)/.test(msg.text||''))await linkWhite2144(st,c,chat);
    const w=await whiteLiveStatus2144(st,c,chat);
    await send('NEXO · BRANCO AO VIVO\n'+(c.enabled?'Robô ativo':'Robô pausado no ADM')+' · '+(w.linked?'Privado confirmado':'Use /start para vincular')+'\nPróxima rodada: '+w.next.count+'/100 observações · Minutos: '+w.minute.count+'/100 observações concluídas.\n'+describeWhite217(w)+'\nO contador registra somente observações elegíveis encerradas; não mede todas as pedras. Nenhuma previsão é garantida.');
   }else if(cb)await ack('Este bot publica somente análises de Branco ao vivo.');
   return json({ok:true});
  }
  if(!allowed){if(cb)await ack('Acesso não autorizado.');else if(/^\/(start|sinais)(?:\s|$)/.test(msg.text||''))await send('Acesso restrito. Informe seu ID ao ADM NEXO: '+chat);return json({ok:true});}
  if(!c.enabled||!c.webhookConfirmed){if(cb)await ack('Gerador pausado.');else await send('Gerador pausado pelo ADM.');return json({ok:true});}
  if(!cb){if(/^\/(start|sinais)(?:\s|$)/.test(msg.text||''))await send('NEXO · Gerador inteligente\nEscolha a análise.',menu);return json({ok:true});}
  const action=String(cb.data||'').replace(/^nx213:/,'nx214:');
  if(['nx214:cores','nx214:branco','nx214:menu'].includes(action)){
   await ack('Seleção atualizada');const mode=action.split(':')[1];await edit(mode==='menu'?'Escolha a análise.':mode.toUpperCase()+'\nToque em Gerar análise após uma rodada confirmada.',mode==='menu'?menu:go(mode,true));return json({ok:true});
  }
  const pageMatch=/^nx214:formation:(cores|branco):(\d{1,7})$/.exec(action);
  if(pageMatch){
   await ack('Consultando formação…');const mode=pageMatch[1],runs=await st.get(runsKey)||{};
   const page=await formationPage2142(st,runs[chat+':'+mode],mode,Number(pageMatch[2]));
   await edit(page?.text||'Formação original indisponível. Gere uma nova análise.',page?.markup||go(mode,true));return json({ok:true});
  }
  const match=/^nx214:(generate|track):(cores|branco)$/.exec(action);
  if(!match){await ack('Comando não reconhecido');return json({ok:true});}
  await ack('Consultando histórico confirmado…');
  const mode=match[2],key=chat+':'+mode;let runs=await st.get(runsKey)||(c.legacy?await st.get('nx213/requests'):null)||{},last=runs[key];
  if(match[1]==='track'){await edit(last?await track214(env,last,mode):'Nenhuma análise anterior neste modo.',go(mode,true,(last?.formation?.length||0)>120));return json({ok:true});}
  const head=await latest213(env);
  if(!recent213(head)){await edit('Histórico atrasado ou indisponível. Aguarde uma rodada confirmada.',go(mode,true));return json({ok:true});}
  // Fast path: no archive reads/writes or recalculation for the already prepared head.
  let cached=await readEstimate2141(st,head,mode);
  const repeated=last?.seq===head.seq;
  if(repeated&&!cached){await edit('Esta rodada já foi analisada. Acompanhe o resultado ou aguarde a próxima.',go(mode,true));return json({ok:true});}
  if(!cached){
   const s=await updateIndex(env,st,1);
   if(!s.ready||s.lastSeq!==head.seq){
    await edit('Preparando histórico em segundo plano · '+s.rows.toLocaleString('pt-BR')+' pedras indexadas. Assim que concluir, toque em Gerar análise.',go(mode,true));return json({ok:true});
   }
   cached=await estimate2141(env,st,s,head,mode);
  }
  if(!cached){await edit('A rodada mudou durante a análise. Toque novamente para consultar a mais recente.',go(mode,true));return json({ok:true});}
  const result=cached.result;
  if(mode==='cores')await recordShared2143(env,st,head,result.forecast);
  const current=await latest213(env),fresh=(await registry214(env)).bots.find(x=>x.botId===botId);
  if(!fresh?.enabled||fresh.revision!==c.revision||!sameHead2141(current,head)||!recent213(current)||mode==='branco'&&result.validated&&result.minute-Date.now()/1000<30){
   await edit('A rodada ou configuração mudou. Nenhuma análise antiga foi liberada.',go(mode,true));return json({ok:true});
  }
  const f=mode==='cores'?result.forecast:result,target=f?.validated?f.target:null;
  if(!repeated){
   runs=Object.fromEntries(Object.entries(runs).filter(([k,v])=>Date.now()-v.at<86400000).slice(-300));
   runs[key]={seq:head.seq,at:Date.now(),target,minute:mode==='branco'&&target==='white'?f.minute:null,follow:c.follow,formation:f?.sequenceRef||null};await st.put(runsKey,runs);
  }else if(last.target!==target||mode==='branco'&&last.minute!==(target==='white'?f.minute:null)){
   await edit('Esta rodada já foi analisada. Acompanhe o resultado original ou aguarde a próxima.',go(mode,true));return json({ok:true});
  }
  await edit((repeated?'Esta rodada já foi analisada · mesma consulta.\n\n':'')+(mode==='cores'?colorText214(result,head,repeated?last.follow:c.follow):whiteText214(result,head)),go(mode,true,!!(f?.sequenceAbbreviated&&(repeated?last.formation?.generation:f.sequenceRef?.generation))));return json({ok:true});
 }catch{try{if(cb)await edit('Não foi possível confirmar a análise agora. Tente novamente.',menu);else await send('Não foi possível confirmar a análise agora.');}catch{}return json({ok:true,unconfirmed:true});}
}

