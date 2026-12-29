import {makePublicCache232,validDay232} from './nexo-analysis-cache-v232.js?v=232';
import {makeAnalyzer234} from './nexo-analysis-core-v234.js?v=234';
import {canonicalHead228} from './nexo-analysis-core-v228.js?v=231';
import {advanceWhite222} from './nexo-analysis-white-v222.js?v=231';
const API='/api/analytics-v221';
const localDay=e=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(e*1000));
const keyOf=h=>h?[h.seq,h.number,h.minute_epoch].join(':'):'';
const valid=h=>h?.game==='blitz-double'&&Number.isSafeInteger(h.seq)&&h.seq>0&&Number.isSafeInteger(h.minute_epoch)&&Number.isInteger(h.number)&&h.number>=0&&h.number<=14;
export function makeWorker234({fetcher=fetch,send=()=>{},now=Date.now,delay=setTimeout,cancel=clearTimeout,analyze=makeAnalyzer234(),persistent=makePublicCache232()}={}){
 let watching=false,watchTimer=null,watchBusy=false,watchGeneration=0;const archive=new Map();let gaps=[],running=false,busy=false,timer=null,epoch=0,head=null,lastRefresh=0,lastResultKey='',lastResult=null,evidenceKey='',whitePending=null,retryAfter=0;
 const post=(type,data={})=>send({type,...data});
 async function get(url,cache='default'){const r=await fetcher(url,{cache,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
 async function load(){
  const revisions=new Map(),cut=new Set();let c=null,g=null,doneDays=false,doneGaps=false;
  do{const q=new URLSearchParams();if(c)q.set('cursor',c);if(g)q.set('gapsCursor',g);if(doneDays)q.set('daysDone','1');if(doneGaps)q.set('gapsDone','1');
   const r=await get(API+'/archive?'+q,'no-cache');
   if(!doneDays){for(const d of r.days)revisions.set(d.day,d.revision);c=r.cursor;doneDays=!c;}
   if(!doneGaps){for(const n of r.gaps)cut.add(n);g=r.gapsCursor;doneGaps=!g;}
  }while(!doneDays||!doneGaps);
  if(!revisions.size)throw Error('Arquivo vazio');
  const keys=[...revisions.keys()].sort(),next=new Map(),today=head?localDay(head.minute_epoch):localDay(Math.floor(now()/1000));let done=0;
  // Parallel local reads before network waves. Closed days are reused only for
  // the exact archive revision reported by the server; today is never persisted.
  const local=new Map();
  await Promise.all(keys.filter(day=>day<today&&archive.get(day)?.revision!==revisions.get(day)).map(async day=>{
   const rev=revisions.get(day);try{const d=await persistent.read(day,rev);if(validDay232(d,day,rev))local.set(day,d);}catch{}
  }));
  for(let i=0;i<keys.length;i+=6){
   await Promise.all(keys.slice(i,i+6).map(async day=>{const rev=revisions.get(day),old=archive.get(day);
    const cached=old?.revision===rev?old:local.get(day);const d=cached||await (day===today?get(API+'/day?day='+day,'no-store'):get(API+'/day?day='+day+'&rev='+encodeURIComponent(rev)));
    if(d.day!==day||!Array.isArray(d.runs))throw Error('Arquivo compactado inválido');
    next.set(day,d);done++;if(!cached&&day<today&&validDay232(d,day,rev))void Promise.resolve().then(()=>persistent.write(d)).catch(()=>{});
   }));
   if(!lastResult&&running)post('progress',{done,total:keys.length});
  }
  archive.clear();for(const day of keys)archive.set(day,next.get(day));gaps=[...cut].sort((a,b)=>a-b);lastRefresh=now();
 }
 const fresh=h=>h&&now()/1000-h.minute_epoch<=150&&h.minute_epoch-now()/1000<=60;
 const same=(r,h)=>r&&r.seq+r.n.length-1===h.seq&&r.last===h.minute_epoch&&parseInt(r.n.at(-1),16)===h.number;
 function schedule(ms=0){if(!running||busy||!head)return;if(timer!==null)cancel(timer);timer=delay(()=>{timer=null;void tick();},ms);}
 async function tick(){
  if(!running||busy||!head)return;busy=true;const pass=epoch;let processed=null,failed=false;
  try{
   if(!fresh(head))throw Error('Última rodada desatualizada');
   if(!lastRefresh||now()-lastRefresh>=180000)await load();
   if(!running||pass!==epoch)return;
   const h=head;processed=keyOf(h);if(!fresh(h))throw Error('Última rodada desatualizada');
   const day=localDay(h.minute_epoch);let d=archive.get(day),r=d?.runs.at(-1);
   if(!same(r,h)){const current=await get(API+'/day?day='+day,'no-store');if(current.day!==day||!Array.isArray(current.runs))throw Error('Arquivo inválido');archive.set(day,current);d=current;r=d.runs.at(-1);}
   if(!running||pass!==epoch||keyOf(head)!==processed)return;
   if(!same(r,h))throw Error('Aguardando arquivo da rodada confirmada');
   const evidence=JSON.stringify([gaps,[...archive.values()].filter(x=>x.day!==day).map(x=>[x.day,x.revision,x.total])]);
   if(evidence!==evidenceKey){whitePending=null;evidenceKey=evidence;}
   const key=JSON.stringify([processed,gaps,[...archive.values()].map(d=>[d.day,d.revision,d.total])]);
   if(key===lastResultKey&&lastResult){retryAfter=0;post('current',{headKey:processed,result:lastResult});return;}
   let result;
   try{result=analyze([...archive.values()],gaps);}catch(e){
    // If a saved document is damaged, evict only public analysis caches and
    // fall back to the real archive on the next refresh. Never alter the source.
    archive.clear();lastRefresh=0;await Promise.resolve().then(()=>persistent.clear()).catch(()=>{});throw e;
   }
   if(!result||result.head.seq!==h.seq||result.head.number!==h.number||result.head.minute!==h.minute_epoch)throw Error('Arquivo ainda não sincronizado');
   if(!running||pass!==epoch||keyOf(head)!==processed)return;
   whitePending=advanceWhite222(whitePending,result,d,gaps,Math.floor(now()/1000));result.activeWhite=whitePending;
   lastResult=result;lastResultKey=key;retryAfter=0;post('analysis',{headKey:processed,result});
  }catch(e){
   failed=true;retryAfter=now()+1800;
   if(running&&pass===epoch)post('error',{headKey:processed||keyOf(head),message:e.message==='Última rodada desatualizada'?e.message:'Sincronizando arquivo da rodada…'});
  }finally{
   busy=false;if(running&&head&&fresh(head)){
    if(processed&&keyOf(head)!==processed)schedule(0);
    else if(failed)schedule(Math.max(0,retryAfter-now()));
    else if(pass!==epoch)schedule(0);
   }
  }
 }
 function adopt(h){if(!valid(h)||head&&h.seq<head.seq)return;const changed=keyOf(h)!==keyOf(head);head=h;
  if(changed){retryAfter=0;schedule(0);}
  else if(!busy&&timer===null&&(now()>=retryAfter&&(!lastResult||keyOf({seq:lastResult.head.seq,number:lastResult.head.number,minute_epoch:lastResult.head.minute})!==keyOf(h))||now()-lastRefresh>=180000))schedule(0);
 }
 function watch(flag){
  if(watching===flag)return;watching=flag;watchGeneration++;
  if(watchTimer!==null){cancel(watchTimer);watchTimer=null;}
  if(flag&&running&&!watchBusy)watchTimer=delay(()=>{watchTimer=null;void watchTick();},0);
 }
 async function watchTick(){
  if(!running||!watching||watchBusy)return;watchBusy=true;const pass=watchGeneration,session=epoch;
  try{
   const data=await get('/api/history?game_id=blitz-double&limit=2','no-store');
   if(!running||!watching||pass!==watchGeneration||session!==epoch)return;
   const h=canonicalHead228(data,now(),head);if(h&&keyOf(h)!==keyOf(head)){post('head-discovered',{head:h});adopt(h);}
  }catch{}finally{
   watchBusy=false;if(running&&watching&&watchTimer===null)watchTimer=delay(()=>{watchTimer=null;void watchTick();},8000);
  }
 }
 return {
  message(data){
   if(data?.type==='start'){if(!running){running=true;epoch++;retryAfter=0;schedule(0);}return;}
   if(data?.type==='stop'){watch(false);running=false;epoch++;head=null;if(timer!==null){cancel(timer);timer=null;}return;}
   if(data?.type==='background'){if(running)watch(data.enabled===true);return;}
   if(data?.type!=='head'||!running)return;
   adopt(data.head);
  }
 };
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function'){
 const runner=makeWorker234({send:m=>self.postMessage(m)});
 self.onmessage=e=>runner.message(e.data);
}
