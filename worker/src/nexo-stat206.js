// NEXO V211: six variable-length detectors; V206 endpoint and delivery ID preserved.
import {newCorpus207,append207,hydrate207,persist207} from "./nexo-stat207-patterns.js";
import {markDay208,localDay208} from "./nexo-stat208-patterns.js";
import {forecast214,evidence214,auditRound214,auditStatus214} from "./nexo-stat214-analise.js";
// SQLite-backed DO storage keeps an incremental index; no per-round archive scan.
export const STAT_KEY='nexo-v206-stat/index';
export const STAT_ID='stat206';
const PREFIX='nexo-v1/games/blitz-double/';
const MIN_MATCH=10;
export const options207=s=>{const o=s?.stat207Options||{};return {maxGale:[0,1,2].includes(o.maxGale)?o.maxGale:0,showAfterPattern:o.showAfterPattern!==false,showProbability:o.showProbability!==false,showDetails:o.showDetails===true,showNextNumber:o.showNextNumber===true,showStoneAfter:o.showStoneAfter!==false,showRegistration:o.showRegistration!==false,showHistoryLink:o.showHistoryLink!==false,showCapture:o.showCapture!==false};};
// V247 defaults the newly requested compact number line to ON once. A saved V247 preference is respected.
export const options247=s=>({...options207(s),showNextNumber:s?.stat247NumberConfigured===true?options207(s).showNextNumber:true});
export function validOptions207(o){
 if(!o||typeof o!=='object'||![0,1,2].includes(o.maxGale))return false;
 return (o.showNextNumber===undefined||typeof o.showNextNumber==='boolean')&&['showAfterPattern','showProbability','showDetails','showStoneAfter','showRegistration','showHistoryLink','showCapture'].every(k=>typeof o[k]==='boolean');
}
const cycleStats207=()=>({win:0,white:0,red:0,gale1:0,gale2:0,cancelled:0});
const cycleScores=s=>s.cycles||(s.cycles=cycleStats207());
export const observationLedger250=s=>s.observation250||(s.observation250={stats:{predictions:0,exact:0,miss:0,unresolved:0},cycles:cycleStats207()});

export const mode206=s=>s?.stat206Enabled===true?(s.botEnabled===true?'off':'stat'):s?.botEnabled===true?'legacy':'off';
export const enabled206=(s,stat)=>mode206(s)===(stat?'stat':'legacy');
const valid=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===(r.number===0?'white':r.number<=7?'red':'black');
const colors=['red','black','white'];
const indexOf=ns=>((ns[0]*15+ns[1])*15+ns[2])*3;
const order=rows=>rows.filter(valid).sort((a,b)=>a.seq-b.seq);
const fresh=()=>Math.floor(Date.now()/1000);
export const newIndex206=()=>({version:208,...newCorpus207(),daySpans:[],ready:false,requested:true,counts:new Uint32Array(15**3*3),tail:[],lastSeq:0,firstAt:null,lastAt:null,rows:0,days:0,excluded:0,breaks:0,transitions:0,lastKey:'',gapAfter:[],gapCursor:null,gapsReady:false,forecast:null,pending:null,lastEntrySeq:0,lastCloseSeq:0,signalStatus:'Aguardando nova formação.',cycles:cycleStats207(),stats:{predictions:0,exact:0,miss:0,unresolved:0},updatedAt:0});
export function observe206(s,r,breakBefore=false,day=null){
 if(!valid(r)||r.seq<=s.lastSeq)return false;
 const prev=s.tail.at(-1);
 const separated=!!(breakBefore||(prev&&(r.seq!==prev.seq+1||r.minute_epoch<prev.minute_epoch||r.minute_epoch-prev.minute_epoch>120||s.gapAfter.includes(prev.seq))));
 if(separated){s.tail=[];s.breaks++;}
 append207(s,r.number,separated);markDay208(s,day||localDay208(r.minute_epoch));
 if(s.tail.length===3){
  const i=indexOf(s.tail.map(x=>x.number))+colors.indexOf(r.color);s.counts[i]++;s.transitions++;
 }
 s.tail=[...s.tail,r].slice(-3);s.lastSeq=r.seq;s.rows++;s.firstAt??=r.minute_epoch;s.lastAt=r.minute_epoch;
 return true;
}
export function forecast206(s,min=MIN_MATCH){
 if(s.tail.length!==3)return null;
 const sequence=s.tail.map(r=>r.number),i=indexOf(sequence),counts=Array.from(s.counts.slice(i,i+3)),total=counts.reduce((a,b)=>a+b,0);
 const ranked=colors.map((color,j)=>({color,count:counts[j],percentage:total?100*counts[j]/total:null})).sort((a,b)=>b.count-a.count);
 // No arbitrary tie breaking; no claims of predictive skill from frequency alone.
 return {seq:s.lastSeq,sequence,total,colors:colors.map((color,j)=>({color,count:counts[j],percentage:total?100*counts[j]/total:null})),target:total>=min&&ranked[0].count>ranked[1].count?ranked[0].color:null,minimum:min};
}
async function read(bucket,key){const o=await bucket.get(key);return o?o.json():null;}
export async function load206(storage,skipForecast=false){
 const old=await storage.get(STAT_KEY);if(!old)return null;
 if(old.version===208){try{const hydrated=await hydrate207(storage,old);if(!skipForecast&&!['validated-v214','panel-v245'].includes(hydrated.forecast?.policy)&&hydrated.ready){hydrated.forecast=forecast214(hydrated);hydrated.signalStatus='V214: análise histórica atualizada; aguardando nova rodada.';}return hydrated;}catch(e){
  const reset=newIndex206();reset.stats=old.stats||reset.stats;reset.audit211=old.audit211||null;reset.audit214=old.audit214||null;reset.audit247=old.audit247||null;reset.audit249Sent=old.audit249Sent||null;reset.observation250=old.observation250||null;if(old.pending)(old.pending.descriptive250?observationLedger250(reset):reset).stats.unresolved++;reset.priorStats=old.priorStats||null;reset.priorStats207=old.priorStats207||null;reset.cycles=old.cycles||cycleStats207();if(old.pending)cycleScores(old.pending.descriptive250?observationLedger250(reset):reset).cancelled++;reset.error=String(e.message).slice(0,150);return reset;
 }}
 // Earlier versions have no day evidence. Rebuild while retaining evaluations.
 const reset=newIndex206();
 if(old.version===207){reset.priorStats=old.priorStats||null;reset.priorStats207={...old.stats};if(old.pending&&!old.pending.firstEvaluated)reset.priorStats207.unresolved=(reset.priorStats207.unresolved||0)+1;reset.cycles=old.cycles||cycleStats207();if(old.pending)cycleScores(old.pending.descriptive250?observationLedger250(reset):reset).cancelled++;reset.lastEntrySeq=old.lastEntrySeq||0;reset.lastCloseSeq=old.lastCloseSeq||0;}
 else {reset.priorStats={...old.stats};if(old.pending)reset.priorStats.unresolved=(reset.priorStats.unresolved||0)+1;}
 return reset;
}
export async function save206(storage,s){s.updatedAt=Date.now();await persist207(storage,STAT_KEY,s);}

export function status206(s,settings,panel=false){return {mode:mode206(settings),ready:!!s?.ready,requested:!!s?.requested,rows:s?.rows||0,days:s?.days||0,firstAt:s?.firstAt||null,lastAt:s?.lastAt||null,lastSeq:s?.lastSeq||0,transitions:s?.transitions||0,excluded:s?.excluded||0,breaks:s?.breaks||0,forecast:panel&&s?.forecast?.policy!=='panel-v245'?null:s?.forecast||null,stats:s?.stats||{predictions:0,exact:0,miss:0,unresolved:0},updatedAt:s?.updatedAt||null,criteria:panel?null:evidence214(s),minMatches:panel?null:evidence214(s).minMatches,patternVersion:panel?245:214,options:panel?options247(settings):options207(settings),priorStats:s?.priorStats||null,priorStats207:s?.priorStats207||null,cycles:s?.cycles||cycleStats207(),audit211:s?.audit211||{count:0,exact:0,brierSum:0,baseSum:0},audit214:s?.sharedAudit2143||auditStatus214(s?.audit214),activeCycle:s?.pending?{target:s.pending.target,step:s.pending.step||0,maxGale:s.pending.options?.maxGale||0,method:s.pending.method,length:s.pending.length}:null,audit247:panel?s?.audit247||null:null,audit249Sent:panel?s?.audit249Sent||null:null,stat250Mode:settings?.stat250Mode==='acompanhamento'?'acompanhamento':'validado',observation250:panel?s?.observation250||null:null,signalStatus:s?.signalStatus||null,error:s?.error||null};}
export function settle206(s,r,session){
 const p=s.pending;if(!p)return null;
 const priorSeq=p.lastSeq??p.seq,priorMinute=p.lastMinute??p.minute_epoch;
 if(r.seq<=priorSeq)return null;
 if(p.session!==session||r.seq!==priorSeq+1||!valid(r)||r.minute_epoch<priorMinute||r.minute_epoch-priorMinute>120||s.gapAfter.includes(priorSeq)){cancel206(s);s.lastCloseSeq=r.seq;return null;}
 const exact=r.color===p.target,ledger=p.descriptive250?observationLedger250(s):s;const stats=cycleScores(ledger);
 if(!p.firstEvaluated){ledger.stats[exact?'exact':'miss']++;p.firstEvaluated=true;}
 p.lastSeq=r.seq;p.lastMinute=r.minute_epoch;p.galeStones=[...(p.galeStones||[]),{number:r.number,color:r.color}].slice(-3);
 const step=p.step||0,max=p.options?.maxGale??0;
 let type;
 if(r.color==='white'){type='win_white';stats.white++;}
 else if(exact){type=p.target==='red'?'win_red':'win_black';stats.win++;}
 else if(step<max){p.step=step+1;type='gale'+p.step;stats[type]++;return {...p,exact,type,step:p.step};}
 else{type='red';stats.red++;}
 s.pending=null;s.lastCloseSeq=r.seq;
 return {...p,exact,type,step};
}
export function cancel206(s){if(s?.pending){const ledger=s.pending.descriptive250?observationLedger250(s):s;if(!s.pending.firstEvaluated)ledger.stats.unresolved++;cycleScores(ledger).cancelled++;s.pending=null;}return s;}
export async function build206(env,storage,s,settings={}){
 if(!s||s.ready)return s;
 // Explicit source gap records: do not train across reconnections.
 if(!s.gapsReady){const page=await env.R2.list({prefix:PREFIX+'recovery-gaps/',limit:1000,...(s.gapCursor?{cursor:s.gapCursor}:{})});
  for(const o of page.objects||[]){const m=o.key.match(/\/(\d+)\.json$/);if(m)s.gapAfter.push(Number(m[1]));}
  s.gapAfter=[...new Set(s.gapAfter)];s.gapCursor=page.cursor||null;s.gapsReady=!page.truncated;
  await save206(storage,s);if(!s.gapsReady)return s;
 }
 const prefix=PREFIX+'days/';
 const page=await env.R2.list({prefix,limit:6,...(s.lastKey?{startAfter:s.lastKey}:{})});
 const keys=(page.objects||[]).map(x=>x.key).sort();
 for(const key of keys){
  if(!/^\d{4}-\d{2}-\d{2}\.json$/.test(key.slice(prefix.length))){s.lastKey=key;continue;}
  const doc=await read(env.R2,key);
  if(!doc||doc.game_id!=='blitz-double'||!Array.isArray(doc.items))throw Error('Arquivo diário inválido: '+key.slice(prefix.length));
  s.excluded+=doc.items.filter(r=>!valid(r)).length;
  for(const r of order(doc.items))observe206(s,r,false,key.slice(prefix.length,-5));
  s.days++;s.lastKey=key;
 }
 if(!page.truncated){
  const latest=await read(env.R2,PREFIX+'latest.json');
  const head=order(latest?.items||[]).at(-1);
  // A newly ingested day can appear during backfill. If latest's window cannot
  // bridge the cursor, restart rather than silently claiming full coverage.
  const appended=order(latest?.items||[]).filter(r=>r.seq>s.lastSeq);
  if(s.lastSeq&&appended.length&&appended[0].seq>s.lastSeq+1){
   const reset=newIndex206();reset.stats=s.stats;reset.audit211=s.audit211||null;reset.audit214=s.audit214||null;reset.audit247=s.audit247||null;reset.audit249Sent=s.audit249Sent||null;reset.observation250=s.observation250||null;reset.cycles=s.cycles;reset.priorStats=s.priorStats;reset.priorStats207=s.priorStats207;reset.lastEntrySeq=s.lastEntrySeq||0;reset.lastCloseSeq=s.lastCloseSeq||0;reset.error='Arquivo avançou durante indexação; reconstruindo.';await save206(storage,reset);return reset;
  }
  for(const r of appended)observe206(s,r);
  if(!s.days||!head||s.lastSeq!==head.seq){s.error='Histórico diário ou rodada recente indisponível';await save206(storage,s);return s;}
  s.ready=true;s.error=null;s.forecast=settings.panel245?null:forecast214(s);s.signalStatus='Índice pronto; aguardando nova formação confirmada.';
 }
 await save206(storage,s);return s;
}
export async function sync206(env,storage,s,session=null,breakBefore=false,settings={},analyze=true){
 if(!s?.ready)return s;
 const latest=await read(env.R2,PREFIX+'latest.json'),rows=order(latest?.items||[]).filter(r=>r.seq>s.lastSeq);
 if(rows.length&&rows[0].seq>s.lastSeq+1){
  const reset=newIndex206();reset.stats=s.stats;reset.audit211=s.audit211||null;reset.audit214=s.audit214||null;reset.audit247=s.audit247||null;reset.audit249Sent=s.audit249Sent||null;reset.observation250=s.observation250||null;reset.cycles=s.cycles;reset.priorStats=s.priorStats;reset.priorStats207=s.priorStats207;reset.lastEntrySeq=s.lastEntrySeq||0;reset.lastCloseSeq=s.lastCloseSeq||0;cancel206(s);reset.error='Janela recente não cobre o intervalo; reindexando.';await save206(storage,reset);return reset;
 }
 for(let i=0;i<rows.length;i++){if(breakBefore&&i===0)cancel206(s);else settle206(s,rows[i],session);observe206(s,rows[i],breakBefore&&i===0);}
 if(rows.length){if(analyze){s.forecast=forecast214(s);}await save206(storage,s);}
 return s;
}
// Called only for fresh confirmed job in the single coordinator, never on archive load.
export async function live206(env,storage,settings,rows,deadline,send,baselineSeq=0,catchup=false,shared=undefined,preparedState=undefined){
 let s=preparedState===undefined?await load206(storage):preparedState;
 if(!s){s=newIndex206();await save206(storage,s);return;}
 if(!s.ready)return;
 const current=order(rows).at(-1);if(!current)return;
 // A replay cannot issue another signal. Only the newest actual R2 head qualifies.
 if(current.seq<=s.lastSeq)return;
 const latest=await read(env.R2,PREFIX+'latest.json'),head=order(latest?.items||[]).at(-1);
 const incoming=order(latest?.items||[]).filter(r=>r.seq>s.lastSeq&&r.seq<=current.seq);
 if(!incoming.length||incoming[0].seq>s.lastSeq+1){s=await sync206(env,storage,s,settings.runSession,true,settings);return;}
 const opts=options207(settings);
 // If multiple rounds arrived together or a round was lost, never invent a
 // missing Gale or emit an entry/result in retrospect. Learn from the data.
 const stale=catchup||incoming.length!==1||head?.seq!==current.seq||(!deadline?false:Date.now()>=deadline)||fresh()-current.minute_epoch>150;
 const hadPending=!!s.pending;
 let outcome=null;
 for(let i=0;i<incoming.length;i++){
  const r=incoming[i];
  if(stale&&i===0){cancel206(s);if(hadPending)s.lastCloseSeq=r.seq;}
  else if(!stale){if(shared===undefined&&s.forecast?.auditSession===settings.runSession)s.audit214=auditRound214(s.audit214,s.forecast,r,localDay208(r.minute_epoch));const p=settle206(s,r,settings.runSession);if(r.seq===current.seq)outcome=p;}
  observe206(s,r,catchup&&i===0);
 }
 const anchor=Math.max(Number(s.lastEntrySeq||0),Number(s.lastCloseSeq||0));
 const freshLength=anchor?Math.max(0,current.seq-anchor):Infinity;
 s.forecast=shared===undefined?forecast214(s,freshLength):(shared?.forecast?.seq===current.seq?{...shared.forecast,shared2143:true,numberEstimates:shared.numbers||null}:null);
 if(shared!==undefined)s.sharedAudit2143=shared?.quality?.colors||(hadPending?s.sharedAudit2143:null)||{ready:false,count:0,required:100,days:0,requiredDays:3};
 const eligible=!stale&&current.seq>baselineSeq;
 const f=s.forecast;if(f){f.auditEligible=eligible;f.auditSession=settings.runSession||null;}
 // A new signal needs a confirmed pattern whose complete suffix begins AFTER
 // the previous entry. No new entry in a settlement/Gale round. A further
 // fresh round after closure is mandatory, and current heads cannot replay.
 const independent=!!f&&Number.isSafeInteger(f.length)&&current.seq-f.length+1>anchor;
 const quality=shared===undefined?auditStatus214(s.audit214):s.sharedAudit2143;
 const mayEnter=quality.ready&&eligible&&!hadPending&&!s.pending&&current.seq>Number(s.lastCloseSeq||0)&&independent&&!!f?.target&&f.target!=='white';
 if(mayEnter){
  s.pending={...f,session:settings.runSession,minute_epoch:current.minute_epoch,roundId:current.id,step:0,options:{...opts},galeStones:[],firstEvaluated:false};
  s.lastEntrySeq=current.seq;s.stats.predictions++;
  s.signalStatus='Nova formação histórica confirmada; ciclo aberto.';
 }else if(stale)s.signalStatus='Rodada agrupada, atrasada ou desatualizada; sem envio.';
 else if(hadPending||s.pending)s.signalStatus=s.pending?'Ciclo em andamento; nenhuma nova entrada.':'Ciclo encerrado; aguardando nova formação.';
 else if(freshLength<2)s.signalStatus='Aguardando novas pedras após o encerramento do ciclo.';
 else if(shared!==undefined&&f?.target==='white')s.signalStatus='Branco lidera a análise compartilhada; somente o modo Branco pode publicar.';
 else if(shared!==undefined&&!f)s.signalStatus='Aguardando análise compartilhada do gerador.';
 else if(f?.monitor241&&f.monitor241.state!=='agreement')s.signalStatus='V241: '+(f.monitor241.state==='conflict'?'Painel e motor divergem; aguardando nova formação.':f.monitor241.state==='pending'?'Aguardando painel sincronizado.':'Aguardando confirmação das análises.');
 else if(!f?.target)s.signalStatus=f?.conflict?'Formações mínimas divergem na cor. Nenhum sinal.':'Padrões comparados; aguardando recorrência e validação em dias separados.';
 else if(!quality.ready)s.signalStatus='V214: validação prospectiva '+quality.count+'/'+quality.required+'; sem disparo público até superar a referência.';
 else if(!independent)s.signalStatus='Aguardando uma sequência inteira nova, sem reutilizar a entrada anterior.';
 else s.signalStatus='Aguardando nova confirmação.';
 // Persist cursor, cycle, and configuration snapshot BEFORE side effects.
 await save206(storage,s);
 if(!eligible)return;
 if(outcome)await send(outcome.type,current,outcome,deadline);
 if(mayEnter&&(!deadline||Date.now()<deadline))await send('entry_'+f.target,current,s.pending,deadline);
}
