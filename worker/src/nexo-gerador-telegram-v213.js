import {maintain213,latest213,recent213} from './nexo-gerador-index-v213.js';
import {generateColors213,whiteMinutes213,label213} from './nexo-gerador-modelo-v213.js';
const ROOT='nexo-gerador-v213/',CFG=ROOT+'config.json',OWNER='nexo-v3/telegram/owner.json',STATUS='nx213/status',SEEN='nx213/update-ids',RUNS='nx213/requests';
export const HOOK213='/api/telegram/gerador-v213';
const utf=new TextEncoder(),json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error,status=400)=>json({ok:false,error},status);
const get=async(env,k,d=null)=>{const o=await env.R2.get(k);return o?o.json():d};
const put=async(env,k,v)=>env.R2.put(k,JSON.stringify(v),{httpMetadata:{contentType:'application/json'}});
const b64=a=>btoa(String.fromCharCode(...a)),un64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
const ids=x=>typeof x==='string'&&/^[1-9][0-9]{4,19}$/.test(x);
const cfg213=env=>get(env,CFG,{enabled:false,allowed:[],revision:0});
export const stub213=env=>env.NEXO_COORDINATOR?.get(env.NEXO_COORDINATOR.idFromName('nexo-gerador-telegram-v213'));
async function key(env){const s=env.NEXO_BOT_ENCRYPTION_KEY;if(typeof s!=='string'||s.length<32)throw Error('Secret de criptografia não configurado');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',utf.encode(s)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
async function seal(env,token){const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode('NEXO-GERADOR-V213')},await key(env),utf.encode(token));return {iv:b64(iv),data:b64(new Uint8Array(data))};}
async function open(env,c){return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(c.encrypted.iv),additionalData:utf.encode('NEXO-GERADOR-V213')},await key(env),un64(c.encrypted.data)));}
function same(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0;}
async function tg(token,method,body){
 // Never surface the HTTP URL or Telegram's error (may contain credentials).
 try{const r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{}),signal:AbortSignal.timeout(9000)});const j=await r.json();if(!r.ok||j.ok!==true)throw Error();return j.result;}catch{throw Error('Telegram '+method+' não confirmou a operação');}
}
const safe=c=>({enabled:c.enabled===true,configured:!!c.encrypted,username:c.username||'',botId:c.botId||'',allowed:c.allowed||[],revision:c.revision||0,webhookConfirmed:c.webhookConfirmed===true});
export async function admin213(req,env,st,existingTokens){
 const c=await cfg213(env),owner=await get(env,OWNER);
 if(req.method==='GET')return json({ok:true,...safe(c),ownerId:owner?.id||null,index:await st.get(STATUS)??null});
 if(req.method!=='POST')return fail('Método inválido',405);
 let b;try{b=await req.json();}catch{return fail('JSON inválido')}
 if(b?.confirm!==true)return fail('Confirme a ação');
 try{
  if(b.action==='save'){
   if(c.enabled)return fail('Pause o gerador antes de trocar o token',409);
   const token=String(b.token||'').trim();
   if(!/^\d{5,15}:[A-Za-z0-9_-]{20,}$/.test(token))return fail('Token inválido');
   const botId=token.split(':')[0];if((await existingTokens()).some(t=>t&&String(t).split(':')[0]===botId))return fail('Use um bot novo e exclusivo, não cadastrado em outro módulo',409);
   if(c.botId&&c.botId!==botId)return fail('Este gerador já tem um bot cadastrado. Remova o anterior estando pausado.',409);
   const who=await tg(token,'getMe',{});if(who?.is_bot!==true||String(who.id)!==botId)return fail('Identidade do bot não confirmada');
   const u=new URL(req.url);if(u.protocol!=='https:')return fail('HTTPS obrigatório');
   const webhook=u.origin+HOOK213,prev=await tg(token,'getWebhookInfo',{});
   if(prev?.url&&(!c.botId||prev.url!==webhook||c.webhook!==webhook))return fail('O bot possui webhook de outro sistema. Nenhuma alteração feita.',409);
   const secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
   const next={...c,enabled:false,botId,username:who.username||'',encrypted:await seal(env,token),secret,webhook,webhookConfirmed:false,revision:(c.revision||0)+1};
   await put(env,CFG,next); // disabled until verified
   await tg(token,'setWebhook',{url:webhook,secret_token:secret,allowed_updates:['message','callback_query'],drop_pending_updates:false,max_connections:4});
   const info=await tg(token,'getWebhookInfo',{});
   if(info?.url!==webhook)return fail('Webhook não confirmado. Gerador permanece pausado.',409);
   next.webhookConfirmed=true;await put(env,CFG,next);return json({ok:true,...safe(next)});
  }
  if(b.action==='access'){
   if(!Array.isArray(b.allowed)||b.allowed.length>100||b.allowed.some(x=>!ids(x)))return fail('IDs de Telegram inválidos (máximo 100)');
   const next={...c,allowed:[...new Set(b.allowed)],revision:(c.revision||0)+1};await put(env,CFG,next);return json({ok:true,...safe(next)});
  }
  if(b.action==='verify'){
   if(!c.encrypted||!c.webhookConfirmed)return fail('Cadastre e confirme novamente o bot primeiro',409);const token=await open(env,c),info=await tg(token,'getWebhookInfo',{});const okay=info?.url===c.webhook;if(!okay){const next={...c,enabled:false,webhookConfirmed:false,revision:(c.revision||0)+1};await put(env,CFG,next);return fail('Webhook não confirmado; gerador pausado.',409);}return json({ok:true,...safe(c),webhookConfirmed:true});
  }
  if(b.action==='off'){const next={...c,enabled:false,revision:(c.revision||0)+1};await put(env,CFG,next);return json({ok:true,...safe(next)});}
  if(b.action==='on'){
   if(!c.encrypted||!c.webhookConfirmed)return fail('Cadastre e confirme o bot primeiro',409);
   if(!ids(String(owner?.id||''))&&!c.allowed?.length)return fail('Autorize pelo menos um ID de Telegram antes de ligar',409);
   const token=await open(env,c),info=await tg(token,'getWebhookInfo',{});if(info?.url!==c.webhook)return fail('Webhook não confirmado',409);
   const next={...c,enabled:true,revision:(c.revision||0)+1};await put(env,CFG,next);return json({ok:true,...safe(next)});
  }
  if(b.action==='remove'){
   if(c.enabled)return fail('Pause antes de remover',409);
   if(c.encrypted){
    const token=await open(env,c),info=await tg(token,'getWebhookInfo',{});
    if(info?.url&&info.url!==c.webhook)return fail('Webhook pertence a outro sistema; preservado',409);
    if(info?.url===c.webhook)await tg(token,'deleteWebhook',{drop_pending_updates:false});
   }
   const next={enabled:false,allowed:c.allowed||[],revision:(c.revision||0)+1};await put(env,CFG,next);return json({ok:true,...safe(next)});
  }
  return fail('Ação inválida');
 }catch{ return fail('Operação não confirmada. Verifique o token, o Secret e a conexão Telegram.',502); }
}
export async function publicHook213(req,env){
 if(req.method!=='POST')return fail('Método inválido',405);
 const c=await cfg213(env);
 if(!c.encrypted||!same(req.headers.get('X-Telegram-Bot-Api-Secret-Token'),c.secret))return fail('Não autorizado',401);
 if(!stub213(env))return fail('Gerador indisponível',503);
 const body=await req.text();if(body.length>65536)return fail('Corpo excessivo',413);
 return stub213(env).fetch('https://nexo.internal/v213/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':c.secret},body});
}
const menu={inline_keyboard:[[{text:'🟠⚫ Cores',callback_data:'nx213:cores'},{text:'⚪ Branco',callback_data:'nx213:branco'}]]};
const go=mode=>({inline_keyboard:[[{text:'Gerar análise',callback_data:'nx213:generate:'+mode}],[{text:'Voltar',callback_data:'nx213:menu'}]]});
const pct=v=>Number.isFinite(v)?(100*v).toFixed(2).replace('.',',')+'%':'—';
const fmt=t=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t*1000);
const stones=ns=>(ns||[]).map(n=>n==='…'?'…':(n===0?'⚪':n<=7?'🟠':'⚫')+n).join(' ');
export function colorText213(g,r){
 const f=g.forecast;if(!f)return 'Não há formação contínua suficiente para análise.';
 const label=f.target==='black'?'⚫ Preto':f.target==='red'?'🟠 Laranja':null;
 const p=(f.colors||[]).map(x=>({red:'🟠 Laranja',black:'⚫ Preto',white:'⚪ Branco'}[x.color])+' '+Number(x.estimated??x.percentage??0).toFixed(2).replace('.',',')+'%').join('\n');
 const numbers=g.numbers?g.numbers.slice().sort((a,b)=>b.estimated-a.estimated).map(x=>x.number+' · '+pct(x.estimated)+' ('+x.count+')').join('\n'):'Sem distribuição confirmada dos números.';
 return ['NEXO · CORES', 'Última rodada: '+fmt(r.minute_epoch)+' · #'+r.seq,label&&f.validated?'Cor candidata: '+label:'Sem entrada validada para esta formação.',f.sequence?'Formação: '+f.sequence.map(v=>typeof v==='number'?stones([v]):({red:'🟠',black:'⚫',white:'⚪'}[v]||v)).join(' '):'',label213(f.method)+' · '+(f.total||0)+' ocorrências','Estimativa ajustada de cores:\n'+p,'Números (estimativa descritiva, não validados individualmente):\n'+numbers,'Aprendizado: '+(f.trainTotal||0)+' · teste: '+(f.validationTotal||0),'Frequências históricas; não garantem a próxima rodada.'].filter(Boolean).join('\n\n');
}
export function whiteText213(f,r){
 const head='NEXO · BRANCO\nÚltima rodada: '+fmt(r.minute_epoch)+' · #'+r.seq;
 if(!f?.validated||f.target!=='white')return head+'\n\nSem minuto validado. '+(f?.reason||'Aguardando formação histórica suficiente.')+'\nNão foi gerada entrada.';
 return [head,'⚪ Minuto candidato: '+fmt(f.minute),'Formação: '+stones(f.sequence),label213(f.method)+' · '+f.length+' pedras','Estimativa de ao menos um branco nesse minuto: '+pct(f.estimated),'Referência geral: '+pct(f.baseline),'Ocorrências observadas: '+f.hits+'/'+f.total,'Teste separado: '+f.testHits+'/'+f.testTotal,'Horário de Brasília. Não garante resultado; nenhum horário extra inventado.'].join('\n\n');
}
export async function maintainGenerator213(env,st){
 const c=await cfg213(env);if(!c.enabled)return json({ok:true,paused:true});
 try{const s=await maintain213(env,st);const status={ready:s.ready,rows:s.rows,days:s.daySpans.length,lastSeq:s.lastSeq,lastAt:s.lastAt,error:s.error,at:Date.now()};await st.put(STATUS,status);return json({ok:true,...status});}catch{await st.put(STATUS,{ready:false,error:'Índice não confirmado',at:Date.now()});return fail('Índice não confirmado',503);}
}
export async function cronGenerator213(env){if(env.NEXO_ACTIVE_GAME!=='blitz-double')return;const c=await cfg213(env);if(c.enabled&&stub213(env))await stub213(env).fetch('https://nexo.internal/v213/cron',{method:'POST'});}
export async function telegram213(req,env,st){
 const c=await cfg213(env);
 if(!c.encrypted||!same(req.headers.get('X-Telegram-Bot-Api-Secret-Token'),c.secret))return fail('Não autorizado',401);
 let u;try{u=await req.json()}catch{return json({ok:true})}
 if(!Number.isSafeInteger(u?.update_id))return json({ok:true});
 const cb=u.callback_query,msg=cb?.message||u.message,from=cb?.from||msg?.from;
 if(msg?.chat?.type!=='private'||!ids(String(from?.id||''))||String(msg.chat.id)!==String(from.id)||from.is_bot===true)return json({ok:true});
 const chat=String(from.id),owner=await get(env,OWNER,null),allowed=String(owner?.id||'')===chat||c.allowed?.includes(chat);
 const seen=await st.get(SEEN)||[];if(seen.includes(u.update_id))return json({ok:true,duplicate:true});
 await st.put(SEEN,[...seen.slice(-499),u.update_id]); // persist before any delivery
 let token;try{token=await open(env,c)}catch{return json({ok:true,unconfirmed:true})}
 const send=(text,reply_markup)=>tg(token,'sendMessage',{chat_id:chat,text,disable_web_page_preview:true,...(reply_markup?{reply_markup}:{})});
 const ack=text=>cb?tg(token,'answerCallbackQuery',{callback_query_id:cb.id,text}):Promise.resolve();
 const edit=(text,reply_markup)=>cb?tg(token,'editMessageText',{chat_id:chat,message_id:msg.message_id,text,reply_markup}):send(text,reply_markup);
 try{
  if(!allowed){if(cb)await ack('Acesso não autorizado.');else if(/^\/(start|sinais)(?:\s|$)/.test(msg.text||''))await send('Acesso restrito. Informe seu ID ao administrador NEXO: '+chat);return json({ok:true});}
  if(!c.enabled){if(cb)await ack('Gerador pausado.');else await send('Gerador pausado pelo ADM.');return json({ok:true});}
  if(!cb){if(/^\/(start|sinais)(?:\s|$)/.test(msg.text||''))await send('NEXO · Gerador inteligente\nEscolha a análise.',menu);return json({ok:true});}
  const action=String(cb.data||'');
  if(['nx213:cores','nx213:branco','nx213:menu'].includes(action)){
   await ack('Seleção atualizada');if(action==='nx213:menu')await edit('Escolha a análise.',menu);else{const mode=action.split(':')[1];await edit((mode==='cores'?'CORES':'BRANCO')+'\nToque em Gerar análise após uma rodada confirmada.',go(mode));}return json({ok:true});
  }
  if(!['nx213:generate:cores','nx213:generate:branco'].includes(action)){await ack('Comando não reconhecido');return json({ok:true});}
  await ack('Consultando histórico confirmado…');
  const mode=action.split(':')[2],r=await latest213(env);
  if(!recent213(r)){await send('Histórico atrasado ou indisponível. Aguarde uma nova rodada confirmada.',go(mode));return json({ok:true});}
  let recent=await st.get(RUNS)||{},last=recent[chat+':'+mode];
  if(last?.seq===r.seq){await send('Esta rodada já foi analisada no modo '+mode+'. Aguarde a próxima.',go(mode));return json({ok:true});}
  // Independent index; the other bots and main collection are never switched.
  const s=await maintain213(env,st);
  await st.put(STATUS,{ready:s.ready,rows:s.rows,days:s.daySpans.length,lastSeq:s.lastSeq,lastAt:s.lastAt,error:s.error,at:Date.now()});
  if(!s.ready||s.lastSeq!==r.seq){await send('Aguardando índice de todo o histórico disponível ('+s.rows+' pedras). Tente após atualizar.',go(mode));return json({ok:true});}
  let result,text;const cacheKey='nx213/estimate/'+mode,cache=await st.get(cacheKey);
  if(cache?.seq===r.seq&&Date.now()-cache.at<30000)result=cache.result;
  else{result=mode==='cores'?generateColors213(s):whiteMinutes213(s);await st.put(cacheKey,{seq:r.seq,at:Date.now(),result});}
  text=mode==='cores'?colorText213(result,r):whiteText213(result,r);
  const current=await latest213(env),freshCfg=await cfg213(env);
  if(!freshCfg.enabled||freshCfg.revision!==c.revision||current?.seq!==r.seq||!recent213(current)||mode==='branco'&&result.validated&&result.minute-Date.now()/1000<30){await send('A rodada ou configuração mudou durante a análise. Nenhuma entrada antiga foi liberada.',go(mode));return json({ok:true});}
  // One result for a user/mode/round, plus bounded history; no multicast.
  recent=Object.fromEntries(Object.entries(recent).filter(([k,v])=>Date.now()-v.at<86400000).slice(-300));recent[chat+':'+mode]={seq:r.seq,at:Date.now()};await st.put(RUNS,recent);
  await send(text,go(mode));return json({ok:true});
 }catch{try{await send('Não foi possível confirmar a análise agora. Tente após uma nova rodada.');}catch{}return json({ok:true,unconfirmed:true});}
}
