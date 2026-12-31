import {prepareContext253,publicContext253} from './nexo-cores-fast-v253.js';
import {prepareMonitor241,publicMonitor241,warmMonitor241} from './nexo-monitor-shared-v241.js';
import {validator239} from './nexo-validador-v239.js';
import {publicAnalytics219} from './nexo-public-analytics-v219.js';
import {HOOK214,OLDHOOK214,stub214,publicHook214,telegram214,maintainGenerator214,cronGenerator214,sharedAutoRequest2143} from './nexo-gerador-telegram-v214.js';
import {mode206} from './nexo-stat206.js';
import {stat206Job,stat206Maintenance} from './adm.js';
import {liveCapturePage} from './nexo-live-capture-v188.js';
// NEXO_V158_PLATAFORMAS
import {voiceModelV1025} from "./nexo-voice-model-v1025.js";
import {platformsPublic} from "./plataformas-v158.js";
import {seasonPublic} from "./nexo-season-v105-server.js";
import {membersRoute} from "./nexo-users-v159.js";
import {localPublic117} from './nexo-local-public-v117.js'; // NEXO_PORTAL_V117
import {localHistoryIngest} from './nexo-local-history-v116.js'; // NEXO_LOCAL_HISTORIES_V116
// NEXO_INDEPENDENTE_V176
import {isolated176,shouldReturnToCloud176,queueIndependent176} from './nexo-independencia-v176.js';
import {sourceState,switchSource,localProbe,recordSource,sourceStatus} from './nexo-source-v113.js'; // NEXO_HISTORY_SOURCE_V113
// NEXO_V96_CORES_FAST
import {scheduledFree} from './nexo-free-v90.js'; // NEXO_FREE_V90
export {NexoFreeV90} from './nexo-free-v90.js';
import {scheduledHistoryPublication} from './nexo-history-pub-v146.js';
export {NexoHistoryPubV146} from './nexo-history-pub-v146.js';
import {scheduledSocialCloud} from './nexo-social-cloud-v12.js';
import {scheduledColorsCapture as scheduledBrabetCapture78} from './brabet-cores-v64.js'; // NEXO_BRABET_CAPTURE_V78
import {brabetLiveControl} from './brabet-cores-v64.js'; // NEXO_BRABET_LIVE_V74
import {brabetBrancoSync} from './brabet-branco.js';
import {enabled as cloudMainEnabled,planCloudRows} from './nexo-cloud-main-history.js';
import {effectiveLocalControl} from './nexo-local-retired.js';
import catalog from '../../catalog.json' with {type:'json'};
// NEXO_BRANCO_VIP_V1
import {brancoVipSync} from './branco-vip.js';
import {crashPublic} from './crash-v2.js';
import {fortunePublic} from './nexo-fortune-v71-server.js';
import {cloudPublic,cloudHeartbeat} from './nexo-cloud-v5.js';
export {NexoCloudCollector} from './nexo-cloud-v5.js';
import {routeAdmin,processNewRounds,resetAfterCatchup,scheduledAdmin,colorsHistoryPinV121} from './adm.js'; // NEXO_V121_COLORS_PIN
import {scheduledColorsCapture} from './adm.js';
import {processWhiteRounds,resetWhiteAfterCatchup,whiteHasActiveForecast,whiteShouldBlockLegacy,scheduledWhite} from './white.js';

// V2 preserva o prefixo EXCLUSIVO nexo-v1/. Nenhum objeto V30 e alterado.
const V17_WHITE_PAUSED=true; // Modulo Branco por Minuto suspenso sem apagar configuracoes.
const PREFIX='nexo-v1/games/';
const gameList=env=>env?.NEXO_ACTIVE_GAME==='blitz-double'?[{...catalog.games.find(x=>x.id==='brabet-double'),id:'blitz-double',platform:'Blitz',game:'Double',kind:'double',source:'Historicos Blaze (publica, terceiros)',enabled:true,precision:'minute'}]:catalog.games;
const gameById=(id,env)=>gameList(env).find(x=>x.id===id&&x.enabled);
const out=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const now=()=>Math.floor(Date.now()/1000);
const dayOf=(stamp)=>{
 const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(stamp*1000));
 const v=k=>p.find(x=>x.type===k).value;
 return `${v('year')}-${v('month')}-${v('day')}`;
};
const base=id=>PREFIX+id+'/';
const jsonGet=async(bucket,key)=>{
 const obj=await bucket.get(key);if(!obj)return null;
 try{return await obj.json();}catch{return null;}
};
const jsonPut=async(bucket,key,value)=>bucket.put(key,JSON.stringify(value),{httpMetadata:{contentType:'application/json'}});
const validRecord=(r)=>r&&typeof r.id==='string'&&/^[a-f0-9]{32}$/.test(r.id)&&
 Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&r.minute_epoch<=now()+180&&
 Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&
 (r.seq===undefined||(Number.isSafeInteger(r.seq)&&r.seq>0))&&
 r.color===(r.number===0?'white':r.number<=7?'red':'black');
const normalize=items=>{
 const ids=new Set();return items.filter(x=>validRecord(x)&&!ids.has(x.id)&&(ids.add(x.id),true))
   .map(x=>({id:x.id,minute_epoch:x.minute_epoch,number:x.number,color:x.color,...(x.seq?{seq:x.seq}:{})}));
};
function merge(old=[], incoming=[],limit=0){
 const map=new Map();
 for(const x of [...old,...incoming])if(validRecord(x))map.set(x.id,{id:x.id,minute_epoch:x.minute_epoch,number:x.number,color:x.color,...(x.seq?{seq:x.seq}:{})});
 const result=[...map.values()].sort((a,b)=>b.minute_epoch-a.minute_epoch||(b.seq||0)-(a.seq||0)||b.id.localeCompare(a.id));
 return limit>0?result.slice(0,limit):result;
}
function tokenOK(request,env){
 const key=env.NEXO_V1_INGEST_TOKEN;
 const value=request.headers.get('Authorization')||'';
 // A chave precisa ser exclusiva do projeto novo e nao aparece no cliente web.
 return typeof key==='string'&&key.length>=32&&value===`Bearer ${key}`;
}
// V11 - chamadas internas serializadas pelo Durable Object SQLite (plano Free compatível).
// A autenticação pública continua no Worker; o DO recebe somente requisições internas.
async function v11Ingest(request,env,trusted=false,queueSignalJob=null,queuedMaxSeq=0,originMotor='termux'){
 if(!trusted&&!tokenOK(request,env))return out({error:'Credencial ausente ou invalida'},401);
 if(!env.R2)return out({error:'Binding R2 indisponivel'},503);
 let textBody;
 try{textBody=await request.text()}catch{return out({error:'Corpo indisponivel'},400)}
 if(textBody.length>130000)return out({error:'Lote acima do limite'},413);
 let payload;try{payload=JSON.parse(textBody)}catch{return out({error:'JSON invalido'},400)}
 const game=gameById(payload?.game_id,env),items=payload?.items;
 if(!game||game.kind!=='double')return out({error:'Jogo desconhecido ou nao suportado'},400);
 if(!Array.isArray(items)||items.length<1||items.length>200||items.some(x=>!validRecord(x)))return out({error:'Resultados invalidos (1 a 200)'},400);
 const rows=normalize(items),groups=new Map();
 for(const r of rows){const day=dayOf(r.minute_epoch);if(!groups.has(day))groups.set(day,[]);groups.get(day).push(r)}
 if(groups.size>5)return out({error:'Lote atravessa mais de cinco dias'},400);
  // NEXO V21: as leituras do dia e do ultimo lote sao independentes.
  // Leitura e gravação paralelas reduzem as esperas de R2 sem reconhecer
  // nada antes que TODAS as operacoes terminem. O Durable Object continua
  // serializando os lotes e a fila de Telegram permanece inalterada.
  const b=base(game.id),dayGroups=[...groups.entries()],latestKey=b+'latest.json';
  const docs=await Promise.all([
   jsonGet(env.R2,latestKey),
   ...dayGroups.map(([day])=>jsonGet(env.R2,b+`days/${day}.json`))
  ]);
  const latest=merge(docs[0]?.items||[],rows,200),stamp=now();
  const writes=dayGroups.map(([day,adds],i)=>{
   const combined=merge(docs[i+1]?.items||[],adds);
   return jsonPut(env.R2,b+`days/${day}.json`,{game_id:game.id,day,items:combined,updated_at:stamp});
  });
  writes.push(jsonPut(env.R2,latestKey,{game_id:game.id,items:latest,updated_at:stamp}));
  writes.push(jsonPut(env.R2,b+'status.json',{game_id:game.id,last_ingest:stamp,last_heartbeat:stamp,last_result:latest[0]?.minute_epoch||null,received:rows.length,motor:originMotor,source:game.source}));
  await Promise.all(writes);
 // Por seguranca, um lote antigo nao dispara sinais mesmo sem flag catchup.
 // V12: nunca transformar reconexao/atraso em uma enxurrada de sinais.
 // O horario da fonte tem precisao de MINUTO: aqui so validamos frescor,
 // nao fingimos saber quando o giro fisico terminou.
 const sourceAge=now()-Math.max(...rows.map(r=>r.minute_epoch));
 let ownerCursor=null,cursorUnavailable176=false;try{ownerCursor=await jsonGet(env.R2,'nexo-v3/runtime/game-owner/'+game.id+'.json');}catch(e){if(!isolated176(env))throw e;cursorUnavailable176=true;}
 const ingestBaseSeq=Math.max(Number(ownerCursor?.lastSeq||0),Number(queuedMaxSeq||0));
  const observed=rows.filter(r=>Number.isInteger(r.seq)&&r.seq>ingestBaseSeq);
 const seqGap=ingestBaseSeq>0&&observed.length&&Math.max(...observed.map(r=>r.seq))-ingestBaseSeq>3;
 const surge=observed.length>3;
 const catchup=payload.catchup===true||sourceAge>150||surge||seqGap;
  if(queueSignalJob&&isolated176(env)&&game.id==='blitz-double'){
    const smallGap=ingestBaseSeq>0&&observed.length>0&&Math.min(...observed.map(r=>r.seq))>ingestBaseSeq+1;
    const delivery=await queueIndependent176(env,game.id,observed,catchup||smallGap||cursorUnavailable176,queueSignalJob);
    return out({ok:true,accepted:rows.length,game_id:game.id,catchup,age_seconds:sourceAge,skipped_signal_burst:surge||!!seqGap,colorsQueue:delivery.state,colorsQueueConfirmed:delivery.confirmed});
  }
  if(queueSignalJob){
    try{
      // As pedras ja foram gravadas no R2. O job do Telegram sera duravel
      // no Durable Object antes de confirmar HTTP 200 ao Termux.
      await queueSignalJob(observed.length?{gameId:game.id,rows:observed,catchup}:null);
    }catch(e){
      console.error('NEXO V18.1: fila nao persistida:',String(e?.message||e).slice(0,140));
      return out({error:'Historico salvo, mas fila nao confirmada; repetir mesmo lote'},503);
    }
  }else{
 if(catchup){
  try{await resetAfterCatchup(env,game,rows)}catch(e){console.error('V12 catchup runtime:',String(e.message||e).slice(0,100));return out({error:'Historico salvo; falha ao redefinir estado de sinais'},503)}
   if(!V17_WHITE_PAUSED){try{await resetWhiteAfterCatchup(env,game,rows)}catch(e){console.warn('V13 branco: catchup falhou',String(e.message||e).slice(0,100))}}
 }else{
  try{
    if(!V17_WHITE_PAUSED&&await whiteShouldBlockLegacy(env))await resetAfterCatchup(env,game,rows);
    else await processNewRounds(env,game,rows);
   }catch(e){console.error('V12 rules:',String(e.message||e).slice(0,120));return out({error:'Historico salvo; falha ao processar regras'},503)}
   if(!V17_WHITE_PAUSED){try{await processWhiteRounds(env,game,rows)}catch(e){console.warn('V13 branco: processamento falhou',String(e.message||e).slice(0,130))}}
 }
   }
return out({ok:true,accepted:rows.length,game_id:game.id,catchup,age_seconds:sourceAge,skipped_signal_burst:surge||!!seqGap});

}
// NEXO V22: historico nunca expira, mas avisos nao podem virar sinais antigos.
// A idade mede a fila DO (nao os segundos oficiais da Brabet).
const V22_SIGNAL_TTL_MS=14000;
const v22IsStale=job=>!Number.isSafeInteger(job?.enqueuedAtMs)||job.enqueuedAtMs<=0||Date.now()-job.enqueuedAtMs>=V22_SIGNAL_TTL_MS;
// NEXO_V18_1_DURABLE_QUEUE: processar sinais DEPOIS do ACK R2, na ordem dos lotes.
// O job foi persistido no storage do Durable Object ANTES da resposta HTTP 200.
async function v18_1ProcessQueuedSignal(env,job,diagnostics=null,storage206=null){
 const game=gameById(job.gameId,env);
 if(!game||!Array.isArray(job.rows)||!job.rows.length)throw Error('Job de sinais invalido');
 const rows=job.rows,expired=v22IsStale(job);
 if(expired)console.warn('V22: job atrasado descartado para sinais; cursor sera recuperado',job.gameId,Math.max(...rows.map(r=>Number(r.seq)||0)));
 if(storage206&&await stat206Job(env,storage206,game,rows,job.enqueuedAtMs+V22_SIGNAL_TTL_MS,diagnostics,job.catchup||expired,254))return;
 if(job.catchup||expired){
  await resetAfterCatchup(env,game,rows);
  if(!V17_WHITE_PAUSED)await resetWhiteAfterCatchup(env,game,rows);
 }else{
  if(!V17_WHITE_PAUSED&&await whiteShouldBlockLegacy(env))await resetAfterCatchup(env,game,rows);
  else await processNewRounds(env,game,rows,job.enqueuedAtMs+V22_SIGNAL_TTL_MS,diagnostics);
  if(!V17_WHITE_PAUSED)await processWhiteRounds(env,game,rows);
 }
}

export class NexoCoordinator {
 constructor(state,env){this.state=state;this.env=env;this.serial=Promise.resolve();this.nx209HistorySerial=Promise.resolve()}
  // Enfileiramento transacional: nao reconhecer uma pedra sem guardar o job.
  async v18_1Enqueue(job){
    const st=this.state.storage;
    if(job&&Array.isArray(job.rows)&&job.rows.length){
      await st.transaction(async tx=>{
        const seq=Math.max(...job.rows.map(r=>Number(r.seq)||0));
        const old=Number(await tx.get('nexo-v18-queued-max')||0);
        if(seq<=old)return;
        const next=Number(await tx.get('nexo-v18-next-job')||0)+1;
        await tx.put('nexo-v18-next-job',next);
        await tx.put('nexo-v18-queued-max',seq);
        await tx.put('nexo-v18-job/'+String(next).padStart(12,'0'),{...job,enqueuedAtMs:Date.now()});
      });
    }
    // Repetir o POST nao cria outro job; e se o agendamento anterior falhou,
    // faz nova tentativa de iniciar o processamento persistido.
    const pending=await st.list({prefix:'nexo-v18-job/',limit:1});
    if(pending.size)await st.setAlarm(Date.now()+250);
  }
  // A entrega pode levar varios segundos, mas nao bloqueia a gravacao da pedra.
  // V23: agrupar o prefixo VENCIDO. Cada lote ja foi salvo no R2 antes do ACK.
  // Uma unica recuperacao de cursor por jogo substitui N recuperacoes caras.
  // Lotes novos e frescos nao sao descartados.
  async alarm(){
   const run=this.serial.then(()=>this.signalAlarm206());
   this.serial=run.catch(()=>{});
   return run;
  }
  async signalAlarm206(){
   const st=this.state.storage;
   const jobs=await st.list({prefix:'nexo-v18-job/',limit:100});
   if(!jobs.size)return;
   const old=[];
   for(const entry of jobs.entries()){
    if(!v22IsStale(entry[1]))break;
    old.push(entry);
   }
   const first=jobs.entries().next().value;
   const started=Date.now(),batchSize=old.length||1;
   // V25: medir analise/persistencia separadamente de eventos e Telegram.
   const diagnostics={analysisMs:null,deliveryMs:null,onCaptureQueued:evt=>{
    // After durable queue write and confirmed result dispatch. Cron remains fallback.
    if(evt.gameId!=='blitz-double'||!['win_black','win_red','win_white'].includes(evt.type))return;
    const task=scheduledColorsCapture(this.env,evt).catch(()=>console.warn('V96 captura imediata: falha isolada'));
    this.state.waitUntil(task);
   }};
   const ageRef=old.length?old[0][1]:first[1];
   const age=Number(ageRef?.enqueuedAtMs)>0?Math.max(0,started-ageRef.enqueuedAtMs):null;
   try{
    if(old.length){
     const newest=new Map();
     for(const [,job] of old){
      const game=gameById(job?.gameId,this.env);
      if(!game||!Array.isArray(job.rows)||!job.rows.length)throw Error('V23 lote antigo invalido; preservado para revisao');
      const seq=Math.max(...job.rows.map(r=>Number(r.seq)||0));
      if(!Number.isSafeInteger(seq)||seq<1)throw Error('V23 sequencia invalida; fila preservada');
      const previous=newest.get(job.gameId);
      if(!previous||seq>previous.seq)newest.set(job.gameId,{game,seq,rows:job.rows});
     }
     // Recupera estado somente uma vez por jogo, sem criar sinais historicos.
     for(const {game,rows} of newest.values()){
      if(!await stat206Job(this.env,st,game,rows,0,null,true,254)){await resetAfterCatchup(this.env,game,rows);
      if(!V17_WHITE_PAUSED)await resetWhiteAfterCatchup(this.env,game,rows);}
     }
     // Nao apaga qualquer lote antes da confirmacao de recuperacao acima.
     for(let i=0;i<old.length;i+=12){
      await Promise.all(old.slice(i,i+12).map(([key])=>st.delete(key)));
     }
     console.warn('NEXO V23: lotes antigos agrupados sem sinais',old.length);
    }else{
     const [key,job]=first;
     await v18_1ProcessQueuedSignal(this.env,job,diagnostics,st);
     await st.delete(key);
    }
    try{
     const prev=await st.get('nexo-v22-metrics')||{};
     await st.put('nexo-v22-metrics',{
      processed:Number(prev.processed||0)+batchSize,
      expired:Number(prev.expired||0)+old.length,
      coalesced:Number(prev.coalesced||0)+(old.length>1?old.length:0),
      lastBatchSize:batchSize,
      lastDurationMs:Date.now()-started,
      lastQueueAgeMs:age,
      lastAnalysisMs:diagnostics.analysisMs,
      lastDeliveryMs:diagnostics.deliveryMs,
      lastAtMs:Date.now()
     });
    }catch(e){console.warn('V23 metricas:',String(e?.message||e).slice(0,80));}
    if((await st.list({prefix:'nexo-v18-job/',limit:1})).size)await st.setAlarm(Date.now()+250);
   }catch(e){
    console.error('NEXO V23: lote mantido para nova tentativa',String(e?.message||e).slice(0,160));
    await st.setAlarm(Date.now()+7000);
   }
  }
 fetch(request){
  // Telegram maintenance must not hold the serialized history ingestion path.
  if(isolated176(this.env)&&new URL(request.url).pathname==='/v11/cron'&&request.method==='POST'){
   if(!this.nx176Maintenance){
    // Stat index maintenance shares the signal/control lock, never the history lock.
    const stat=this.serial.then(()=>stat206Maintenance(this.env,this.state.storage));
    this.serial=stat.catch(e=>console.warn('V209 índice estatístico:',String(e?.message||e).slice(0,100)));
    const maintenance=(async()=>{await Promise.allSettled([stat,scheduledAdmin(this.env),this.v18_1Enqueue(null)]);})();
    this.nx176Maintenance=maintenance;
    this.state.waitUntil(maintenance.finally(()=>{if(this.nx176Maintenance===maintenance)this.nx176Maintenance=null;}));
   }
   return Promise.resolve(out({ok:true,maintenance:'independent'}));
  }
  const route=new URL(request.url).pathname;
  const isHistory=isolated176(this.env)&&['/v113/source','/v11/cloud-main-history','/v11/termux-main-history','/v11/ingest'].includes(route);
  const run=(isHistory?this.nx209HistorySerial:this.serial).then(async()=>{
   const path=route;
   if(path.startsWith('/api/adm/'))return routeAdmin(request,this.env,new URL(request.url),this.state.storage);
   if(path.startsWith('/v214/telegram/'))return telegram214(request,this.env,this.state.storage,path.slice('/v214/telegram/'.length));
   if(path==='/v214/cron')return maintainGenerator214(this.env,this.state.storage,new URL(request.url).searchParams.get('live')==='1');
   if(path==='/v214/auto-forecast')return sharedAutoRequest2143(request,this.env,this.state.storage);
   if(path==='/v241/monitor-prepare')return prepareMonitor241(request,this.env,this.state.storage);
   if(path==='/v253/context-prepare')return prepareContext253(request,this.env,this.state.storage);

   if(path==='/v11/brabet-colors-v74'&&request.method==='POST'){const b=await request.json();return brabetLiveControl(this.env,b.action,b.body,evt=>this.state.waitUntil(scheduledBrabetCapture78(this.env,evt).catch(()=>console.warn('V98 captura BRABET imediata: falha isolada'))));}
   if(path==='/v113/source'){
    try{
     const st=this.state.storage;
     if(request.method==='GET')return out({ok:true,...await sourceStatus(st)}); // NEXO_UI_V114
     if(request.method!=='POST')return out({ok:false},405);
     const b=await request.json();await switchSource(st,b?.mode);return out({ok:true,...await sourceStatus(st)});
    }catch(e){return out({ok:false,error:String(e.message||e).slice(0,160)},409);}
   }
   if(path==='/v11/cloud-main-history'||path==='/v11/termux-main-history'){
    if(!cloudMainEnabled(this.env)||this.env.NEXO_ACTIVE_GAME!=='blitz-double'||request.method!=='POST')return out({error:'Integracao cloud indisponivel'},403);
    const storage=this.state.storage,key='nexo-cloud-main-v1-pending';
    try{
     let mode=await sourceState(storage);const origin=path==='/v11/termux-main-history'?'termux':'cloud';
     const recoverCloud=isolated176(this.env)&&origin==='cloud'&&shouldReturnToCloud176(mode);
     if(origin==='cloud'&&mode.mode!=='cloud'&&!recoverCloud)return out({ok:true,added:0,skipped:'termux'});
     const payload=await request.json();
     const source=Array.isArray(payload)?payload:payload?.rows;
     if(origin==='termux'){
      mode=await localProbe(storage,mode,source);
      if(payload?.probeOnly===true)return out({ok:true,probe:true,...await sourceStatus(storage)});
      if(mode.mode!=='termux')return out({ok:true,added:0,skipped:'cloud'});
     }
     const certified=origin==='cloud'&&!Array.isArray(payload)&&payload?.certified===true;
     const complete=async (plan,actualOrigin=origin)=>{
      if(plan.gapInfo)await jsonPut(this.env.R2,'nexo-v1/games/blitz-double/recovery-gaps/'+plan.gapInfo.after_seq+'.json',plan.gapInfo);
      const queued=Number(await storage.get('nexo-v18-queued-max')||0);
      const response=await v11Ingest(new Request('https://nexo.internal/v11/ingest',{method:'POST',body:JSON.stringify({game_id:'blitz-double',items:plan.rows,catchup:plan.catchup||mode.baseline})}),this.env,true,job=>this.v18_1Enqueue(job),queued,actualOrigin==='termux'?'termux':'cloudflare');
      if(!response.ok)throw Error('Gravacao principal HTTP '+response.status);
      await storage.put('nexo-cloud-main-v1-initialized',true);
      await storage.delete(key);
      if(plan.rows.length&&typeof this.state.waitUntil==='function')this.state.waitUntil(cronGenerator214(this.env,true).catch(()=>console.warn('NEXO V214.3: preparação isolada indisponível')));
      if(plan.rows.length&&this.env.NEXO_ACTIVE_GAME==='blitz-double'&&typeof this.state.waitUntil==='function')this.state.waitUntil(warmMonitor241(this.env));
     };
     const pending=await storage.get(key);
     if(pending){await complete({...pending,catchup:true},recoverCloud?'termux':origin);}
     if(recoverCloud)mode=await switchSource(storage,'cloud');
     const [latest,owner]=await Promise.all([jsonGet(this.env.R2,base('blitz-double')+'latest.json'),jsonGet(this.env.R2,'nexo-v3/runtime/game-owner/blitz-double.json')]);
     const minimum=Math.max(Number(await storage.get('nexo-v18-queued-max')||0),Number(owner?.lastSeq||0));
     const plan=await planCloudRows(latest?.items||[],source,now(),minimum,!await storage.get('nexo-cloud-main-v1-initialized'),certified);
     if(plan.rows.length){await storage.put(key,plan);await complete(plan);}
     await recordSource(storage,mode,origin,plan.rows.length);
     return out({ok:true,added:plan.rows.length,gap:plan.gap,catchup:plan.catchup||mode.baseline,source:origin});
    }catch(e){return out({ok:false,error:String(e?.message||e).slice(0,150)},409);}
   }
   if(path==='/v11/ingest'){
      const queued=Number(await this.state.storage.get('nexo-v18-queued-max')||0);
      const response=await v11Ingest(request,this.env,true,job=>this.v18_1Enqueue(job),queued);
      if(response.ok&&typeof this.state.waitUntil==='function')this.state.waitUntil(cronGenerator214(this.env,true).catch(()=>console.warn('NEXO V214.3: preparação isolada indisponível')));
      if(response.ok&&this.env.NEXO_ACTIVE_GAME==='blitz-double'&&typeof this.state.waitUntil==='function')this.state.waitUntil(warmMonitor241(this.env));
      return response;
    }
   if(path==='/v11/queue-health'){
      const pending=await this.state.storage.list({prefix:'nexo-v18-job/',limit:100});
      const first=pending.values().next().value;
      const metrics=await this.state.storage.get('nexo-v22-metrics')||{};
      return out({ok:true,version:22,pending_jobs:pending.size,pending_capped:pending.size>=100,oldest_age_ms:first?.enqueuedAtMs?Math.max(0,Date.now()-first.enqueuedAtMs):null,processed:Number(metrics.processed||0),expired:Number(metrics.expired||0),last_duration_ms:metrics.lastDurationMs??null,last_queue_age_ms:metrics.lastQueueAgeMs??null,last_processed_at:metrics.lastAtMs??null,last_batch_size:metrics.lastBatchSize??null,last_analysis_ms:metrics.lastAnalysisMs??null,last_delivery_ms:metrics.lastDeliveryMs??null,coalesced:Number(metrics.coalesced||0)});
    }
   if(path==='/v11/cron'){await stat206Maintenance(this.env,this.state.storage).catch(()=>console.warn('V206 manutenção: falha isolada'));await Promise.allSettled(V17_WHITE_PAUSED?[scheduledAdmin(this.env)]:[scheduledAdmin(this.env),scheduledWhite(this.env)]);return out({ok:true});}
   return out({error:'Rota interna invalida'},404);
  });
  const safe=run.catch(e=>{console.error('V11 Coordinator:',String(e.message||e).slice(0,120))});
  if(isHistory)this.nx209HistorySerial=safe;else this.serial=safe;
  return run;
 }
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);const path=url.pathname;
  try{
   if(path==='/nexo-validador-v239.html'||path==='/api/adm/validador-v239'||path.startsWith('/api/adm/validador-v239/'))return await validator239(request,env);
   if(path===OLDHOOK214||path.startsWith(HOOK214))return publicHook214(request,env);
   if(path==='/api/adm/gerador-v214'||path==='/api/adm/gerador-v213'){const stub=stub214(env);if(!stub)return out({ok:false,error:'Gerador indisponível'},503);const response=await stub.fetch(request);if(path==='/api/adm/gerador-v214'&&request.method==='POST'&&response.ok&&typeof ctx?.waitUntil==='function')ctx.waitUntil(cronGenerator214(env).catch(()=>console.warn('NEXO V214.1: preparação assim que ativado indisponível')));return response;}
   if(path==='/api/public/capture-version-v188'&&request.method==='GET')return out({ok:true,visualVersion:188,revision:'188c'});
   const nx188Capture=await liveCapturePage(request,env,url);if(nx188Capture)return nx188Capture;
   if(path.startsWith("/api/nexo-voice-model-v1026/"))return await voiceModelV1025(request,url);
   const nx159Reply=await membersRoute(request,env,url);if(nx159Reply)return nx159Reply;
   const nx105Season=await seasonPublic(request,env,url);if(nx105Season)return nx105Season;
   const nx158Reply=await platformsPublic(request,env,url);if(nx158Reply)return nx158Reply;
   if(path==='/api/local-public-v117')return await localPublic117(request,env);
   if(path==='/api/local-history-v116')return await localHistoryIngest(request,env,tokenOK);
   const brabetReply=await brabetBrancoSync(request,env,url,tokenOK);if(brabetReply)return brabetReply;
   const brancoReply=await brancoVipSync(request,env,url,tokenOK);if(brancoReply)return brancoReply;
   const cloudReply=await cloudPublic(request,env,url);if(cloudReply)return cloudReply;
   const crashReply=await crashPublic(request,env,url);if(crashReply)return crashReply;
    const fortuneReply=await fortunePublic(request,env,url);if(fortuneReply)return fortuneReply;
// NEXO_REMOTE_CONTROL_V5: somente o Termux autenticado via token de ingest.
   if(path==='/api/local-control/sync' && ['GET','POST'].includes(request.method)){
     if(!tokenOK(request,env))return out({ok:false,error:'Nao autorizado'},401);
     if(!env.R2)return out({ok:false,error:'R2 indisponivel'},503);
     const key='nexo-v3/local-control/desired-v5.json';
     const desired=effectiveLocalControl(env,await jsonGet(env.R2,key));
     const remote=await jsonGet(env.R2,'nexo-v3/admin/settings.json');
     if(request.method==='POST'){
       let body;try{body=await request.json()}catch{return out({ok:false,error:'JSON invalido'},400)}
       if(!body||typeof body.motor!=='boolean'||typeof body.collector!=='boolean'||
          !Number.isSafeInteger(body.revision)||body.revision<0)return out({ok:false,error:'Status invalido'},400);
       await jsonPut(env.R2,'nexo-v3/local-control/heartbeat-v5.json',{
         at:now(),motor:body.motor,collector:body.collector,revision:body.revision});
     }
     return out({ok:true,desired:desired?.enabled ?? null,configured:!!desired,retired:desired?.retired===true,
       revision:desired?.revision||0,remoteBotEnabled:mode206(remote)!=='off'});
   }

   if(path==='/api/history-pin-cores-v121')return await colorsHistoryPinV121(request,env,tokenOK);
   // Serialize the mutually exclusive switches with confirmed-round processing.
   const serial206=path==='/api/adm/stat206'||(request.method!=='GET'&&['/api/adm/telegram/activate','/api/adm/telegram/deactivate','/api/adm/settings','/api/adm/groups/selection','/api/adm/local-control'].includes(path));
   if(serial206&&env.NEXO_COORDINATOR&&env.NEXO_ACTIVE_GAME==='blitz-double'){
    const id=env.NEXO_COORDINATOR.idFromName('nexo-blitz-double-v11');
    return env.NEXO_COORDINATOR.get(id).fetch(request);
   }
   const adminReply=await routeAdmin(request,env,url);if(adminReply)return adminReply;
   // NEXO_LOCAL_SCORE_V4: sync de placares, sem qualquer envio ao Telegram.
   if(path==='/api/local/score-sync'&&request.method==='POST'){
     if(!tokenOK(request,env))return out({ok:false,error:'Nao autorizado'},401);
     if(!env.R2)return out({ok:false,error:'R2 indisponivel'},503);
     const st=await jsonGet(env.R2,'nexo-v3/admin/settings.json');
     if(st?.botEnabled===true)return out({ok:false,error:'Desative primeiro o envio remoto de sinais'},409);
     const raw=await request.text();
     if(raw.length>30000)return out({ok:false,error:'Corpo excessivo'},413);
     let b;try{b=JSON.parse(raw)}catch{return out({ok:false,error:'JSON invalido'},400)}
     const day=dayOf(now());
     const rows=b?.scores,seq=b?.last_seq;
     if(b?.game_id!=='blitz-double'||b?.day!==day||!Number.isSafeInteger(seq)||seq<0
        ||!Array.isArray(rows)||rows.length>500)return out({ok:false,error:'Lote invalido'},400);
     const allowedData=await jsonGet(env.R2,'nexo-v3/admin/strategies-blitz-v1.json');
     if(!Array.isArray(allowedData))return out({ok:false,error:'Estrategias R2 ausentes'},409);
     const allowed=new Set(allowedData.filter(x=>x&&!x.archived).map(x=>x.id));
     const names=['entries','green','white','red','gale1','gale2'];
     const ids=new Set();
     for(const s of rows){
       if(!s||typeof s.id!=='string'||!allowed.has(s.id)||ids.has(s.id)||
         names.some(k=>!Number.isSafeInteger(s[k])||s[k]<0||s[k]>1000000))
         return out({ok:false,error:'Estrategia ou contador invalido'},400);
       ids.add(s.id);
     }
     const key='nexo-v3/local-sync/score-checkpoint-blitz.json';
     const previous=await jsonGet(env.R2,key);
     if(previous?.day===day&&Number(previous.seq)>seq)
        return out({ok:false,error:'Snapshot anterior ao ultimo publicado'},409);
     const stamp=now();
     // Registro R2 usado pelo painel administrativo, sem processar rodadas.
     await Promise.all(rows.map(s=>jsonPut(env.R2,'nexo-v3/scores/'+s.id+'.json',
         {day,entries:s.entries,green:s.green,white:s.white,red:s.red,
          gale1:s.gale1,gale2:s.gale2,updatedAt:stamp,source:'termux'})));
     await jsonPut(env.R2,key,{day,seq,updatedAt:stamp,count:rows.length});
     return out({ok:true,updated:rows.length,last_seq:seq,day});
   }

   if(path==='/api/public/preferences'&&request.method==='GET'){
    const p=await env.R2?.get('nexo-v3/admin/settings.json');let prefs={};if(p){try{prefs=await p.json()}catch{}}
    return out({showNumbers:prefs.showNumbers!==false});
   }
   if(path==='/api/health')return out({ok:true,version:'2.0.0',storage:!!env.R2,motor:cloudMainEnabled(env)?'cloudflare':'termux'});
   if(path==='/api/catalog')return out({games:gameList(env).map(({id,platform,game,kind,source,enabled,precision})=>({id,platform,game,kind,source,enabled,precision}))});
   // NEXO_V114_1_COORDINATOR_FIX
   if((path==='/api/termux-history-v113'||path==='/api/termux-probe-v114')&&request.method==='POST'){
    if(!tokenOK(request,env))
     return out({error:'Credencial ausente ou invalida'},401);

    if(!cloudMainEnabled(env)||env.NEXO_ACTIVE_GAME!=='blitz-double'||!env.NEXO_COORDINATOR)
     return out({error:'Integracao indisponivel'},503);

    const raw=await request.text();

    if(raw.length>50000)
     return out({error:'Janela muito grande'},413);

    let body;
    try{body=JSON.parse(raw)}
    catch{return out({error:'JSON invalido'},400)}

    try{
     const stub=env.NEXO_COORDINATOR.get(
      env.NEXO_COORDINATOR.idFromName('nexo-blitz-double-v11')
     );

     const payload=path==='/api/termux-probe-v114'
      ? {rows:body?.rows,probeOnly:true}
      : body;

     return await stub.fetch(
      'https://nexo.internal/v11/termux-main-history',
      {method:'POST',body:JSON.stringify(payload)}
     );

    }catch(e){
     const detail=String(e?.message||'');
     const quota=/quota|daily limit|free tier|limit exceeded/i.test(detail);
     const overloaded=e?.overloaded===true;
     const diagnostic=quota?'QUOTA_LIMIT':overloaded?'OVERLOADED':'COORDINATOR_FAILURE';

     console.warn('NEXO V114.1:',diagnostic);

     return out({
      ok:false,
      error:'Coordenador indisponivel',
      diagnostic
     },503);
    }
   }
    if(path==='/api/ingest'&&request.method==='POST'){
     if(!tokenOK(request,env))return out({error:'Credencial ausente ou invalida'},401);
      if(cloudMainEnabled(env)&&env.NEXO_ACTIVE_GAME==='blitz-double')return out({error:'Historico principal utiliza coleta Cloudflare exclusiva'},409);
     if(env.NEXO_COORDINATOR){
      const id=env.NEXO_COORDINATOR.idFromName(env.NEXO_ACTIVE_GAME==='blitz-double'?'nexo-blitz-double-v11':'nexo-brabet-double-v11');
      const stub=env.NEXO_COORDINATOR.get(id);
      return stub.fetch('https://nexo.internal/v11/ingest',{method:'POST',body:await request.text()});
     }
     // Fallback para testes unitarios e previas; no deploy V11 o binding e obrigatorio.
     return v11Ingest(request,env,true);
    }
   if(path==='/api/heartbeat'&&request.method==='POST'){
     if(!tokenOK(request,env))return out({error:'Nao autorizado'},401);
     if(!env.R2)return out({error:'R2 indisponivel'},503);
     let body;try{body=await request.json()}catch{return out({error:'JSON invalido'},400)}
     const game=gameById(body?.game_id,env);
     if(!game)return out({error:'Jogo invalido'},400);
     if(cloudMainEnabled(env)&&game.id==='blitz-double')return out({error:'Heartbeat legado nao altera status da nuvem'},409);
     const key=base(game.id)+'status.json';
     const old=await jsonGet(env.R2,key)||{};
     await jsonPut(env.R2,key,{...old,game_id:game.id,last_heartbeat:now(),motor:'termux',source:game.source});
     return out({ok:true});
   }
   if(path==='/api/days'&&request.method==='GET'){
     if(!env.R2)return out({error:'R2 nao configurado'},503);
     const id=url.searchParams.get('game_id')||env.NEXO_ACTIVE_GAME||'brabet-double';
     if(!gameById(id,env))return out({error:'Jogo nao cadastrado'},404);
     const prefix=base(id)+'days/';
     const cursor=url.searchParams.get('cursor')||undefined;
     if(cursor&&cursor.length>2000)return out({error:'Cursor invalido'},400);
     const page=await env.R2.list({prefix,limit:500,...(cursor?{cursor}:{})});
     const days=page.objects.map(x=>x.key.slice(prefix.length)).filter(x=>/^\d{4}-\d{2}-\d{2}\.json$/.test(x)).map(x=>x.slice(0,10)).sort().reverse();
     return out({game_id:id,days,cursor:page.truncated?page.cursor:null,timezone:'America/Sao_Paulo'});
   }
   if(path==='/api/status'){
     if(!env.R2)return out({error:'R2 nao configurado'},503);
     const games=await Promise.all(gameList(env).filter(x=>x.enabled).map(async g=>({
        id:g.id,platform:g.platform,game:g.game,
        status:await jsonGet(env.R2,base(g.id)+'status.json')
     })));
     return out({games,checked_at:now()});
   }
   if(path==='/api/monitor-v241')return await publicMonitor241(request,env);
   if(path==='/api/cores-context-v253')return await publicContext253(request,env);
   if(path.startsWith('/api/analytics-v219/')||path.startsWith('/api/analytics-v221/'))return await publicAnalytics219(request,env);
   // NEXO_DAY_V129: read the entire existing daily archive. No ingestion or signals.
   if(path==='/api/history-day-v129'){
     if(request.method!=='GET')return out({error:'Metodo invalido'},405);
     if(!env.R2)return out({error:'R2 indisponivel'},503);
     const id=url.searchParams.get('game_id'),day=url.searchParams.get('day');
     if(id!=='blitz-double'||!gameById(id,env))return out({error:'Jogo nao suportado'},404);
     if(!day||!/^\d{4}-\d{2}-\d{2}$/.test(day))return out({error:'Data invalida'},400);
     const parsed=new Date(day+'T00:00:00Z');
     if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==day)return out({error:'Data invalida'},400);
     const obj=await env.R2.get(base(id)+'days/'+day+'.json');
     const doc=obj?await obj.json():null;
     if(doc&&(!Array.isArray(doc.items)||doc.game_id!==id||doc.day!==day))return out({error:'Arquivo diario invalido'},503);
     const items=doc?.items||[];
     return out({game_id:id,day,items,total:items.length,archived:!!obj,updated_at:doc?.updated_at||null,source_precision:'minute'});
   }
   if(path==='/api/history'){
     if(!env.R2)return out({error:'R2 nao configurado'},503);
     const id=url.searchParams.get('game_id')||env.NEXO_ACTIVE_GAME||'brabet-double';
     if(!gameById(id,env))return out({error:'Jogo nao cadastrado'},404);
     const limit=Math.min(500,Math.max(1,Number(url.searchParams.get('limit'))||200));
     const offset=Math.min(100000,Math.max(0,Number(url.searchParams.get('offset'))||0));
     const date=url.searchParams.get('day');
     if(date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))return out({error:'Data invalida'},400);
     const key=date?base(id)+`days/${date}.json`:base(id)+'latest.json';
     const data=await jsonGet(env.R2,key);
     return out({game_id:id,day:date||null,items:(data?.items||[]).slice(offset,offset+limit),total:(data?.items||[]).length,offset,has_more:offset+limit<(data?.items||[]).length,updated_at:data?.updated_at||null,source_precision:'minute'});
   }
   if(path.startsWith('/api/'))return out({error:'Rota nao encontrada'},404);
   if(env.ASSETS)return env.ASSETS.fetch(request);
   return new Response('Assets nao configurados',{status:503});
  }catch(err){console.error('NEXO V1 erro:',String(err?.message||err).slice(0,150));return out({error:'Erro interno; consulte logs do Worker'},500)}
 },
 async scheduled(event,env,ctx){
   ctx.waitUntil(cronGenerator214(env).catch(()=>console.warn('NEXO V214: manutenção isolada indisponível')));
   if(env.NEXO_ACTIVE_GAME==='blitz-double')ctx.waitUntil(warmMonitor241(env));
   ctx.waitUntil(scheduledFree(env).catch(()=>console.warn('NEXO FREE: falha isolada no cron')));
    ctx.waitUntil(scheduledHistoryPublication(env).catch(()=>console.warn('NEXO V146: falha isolada no cron')));
   ctx.waitUntil(scheduledSocialCloud(env).catch(()=>console.warn('NEXO SOCIAL: falha isolada no cron')));
   ctx.waitUntil(scheduledColorsCapture(env).catch(()=>console.warn('Captura Cores: falha isolada no cron')));
   if(env.NEXO_BLITZ_ONLY_V119!=='1')ctx.waitUntil(scheduledBrabetCapture78(env).catch(()=>console.warn('Captura BRABET: falha isolada no cron'))); // NEXO_V119_ONLY_BLITZ
   ctx.waitUntil(cloudHeartbeat(env).catch(err=>console.warn('Cloud V5 kick:',String(err?.message||err).slice(0,90))));
   if(env.NEXO_COORDINATOR){const id=env.NEXO_COORDINATOR.idFromName(env.NEXO_ACTIVE_GAME==='blitz-double'?'nexo-blitz-double-v11':'nexo-brabet-double-v11');ctx.waitUntil(env.NEXO_COORDINATOR.get(id).fetch('https://nexo.internal/v11/cron',{method:'POST'}));}
   else ctx.waitUntil(Promise.allSettled(V17_WHITE_PAUSED?[scheduledAdmin(env)]:[scheduledAdmin(env),scheduledWhite(env)]));
  }
};
