import {decode240,analyze240,advance240,locate240,local240,headKey240,fresh240} from './nexo-monitor-core-v240.js?v=240';
import {validDay232,makePublicCache232} from './nexo-analysis-cache-v232.js?v=232';
export function makeWorker240({fetcher=fetch,send=()=>{},now=Date.now,cache=makePublicCache232()}={}){
 const api='/api/analytics-v221',docs=new Map(),decoded=new Map();let gaps=[],loaded=0,busy=false,latest=null,lastResult=null,lastKey='';
 async function get(path){const r=await fetcher(api+path,{cache:'no-cache',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
 async function archive(today){
  const revisions=new Map(),cuts=new Set();let c=null,g=null,dd=false,dg=false;
  do{const q=new URLSearchParams();if(c)q.set('cursor',c);if(g)q.set('gapsCursor',g);if(dd)q.set('daysDone','1');if(dg)q.set('gapsDone','1');
   const v=await get('/archive?'+q);if(!dd){for(const d of v.days)if(d.day<=today)revisions.set(d.day,d.revision);c=v.cursor;dd=!c;}if(!dg){v.gaps.forEach(x=>cuts.add(x));g=v.gapsCursor;dg=!g;}
  }while(!dd||!dg);
  if(!revisions.size)throw Error('Arquivo vazio');
  const keys=[...revisions.keys()].sort(),next=new Map();
  for(let i=0;i<keys.length;i+=6){await Promise.all(keys.slice(i,i+6).map(async day=>{
   const rev=revisions.get(day);let d=docs.get(day);
   if(!validDay232(d,day,rev)&&day!==today)d=await cache.read(day,rev).catch(()=>null);
   if(!validDay232(d,day,rev))d=await get('/day?day='+day+(day===today?'':'&rev='+encodeURIComponent(rev)));
   if(!validDay232(d,day,d?.revision))throw Error('Arquivo inválido');
   next.set(day,d);if(day!==today&&d.revision===rev)void cache.write(d).catch(()=>{});
  }));if(!lastResult)send({type:'progress',done:Math.min(i+6,keys.length),total:keys.length});}
  docs.clear();for(const k of keys)docs.set(k,next.get(k));gaps=[...cuts].sort((a,b)=>a-b);loaded=now();
 }
 function parts(){
  const out=[];let end=0;const gapKey=gaps.join(',');
  for(const [day,d] of [...docs.entries()].sort((a,b)=>a[0].localeCompare(b[0]))){
   let v=decoded.get(day);if(v?.doc!==d||v?.gapKey!==gapKey){v={doc:d,gapKey,value:decode240(d,gaps)};decoded.set(day,v);}
   for(const p of v.value.parts){if(p.seq<=end)throw Error('Ordem inválida');end=p.seq+p.a.length-1;}
   out.push(v.value);
  }return out;
 }
 async function drain(){
  if(busy)return;busy=true;
  try{while(latest){const req=latest;latest=null;const h=req.head,key=headKey240(h);
   try{
    if(!fresh240(h,now()))throw Error('Histórico atrasado');
    const day=local240(h.minute_epoch).day;
    if(!loaded||now()-loaded>180000||!docs.has(day))await archive(day);
    let days=parts();
    if(!locate240(days,h)){const d=await get('/day?day='+day);if(!validDay232(d,day,d?.revision))throw Error('Arquivo inválido');docs.set(day,d);days=parts();}
    if(!locate240(days,h))throw Error('Aguardando arquivo confirmado');
    if(latest)continue;
    const signature=key+'|'+gaps.join(',')+'|'+[...docs.values()].map(d=>d.revision).join('|');
    if(signature!==lastKey){lastResult=analyze240(days,h);lastKey=signature;}
    if(!lastResult||!fresh240(h,now()))throw Error('Histórico atrasado');
    send({type:'result',id:req.id,key,result:lastResult,cycle:advance240(req.cycle,days,h)});
   }catch(e){send({type:'error',id:req.id,key,message:e.message==='Histórico atrasado'?'Histórico atrasado':'Sincronizando arquivo confirmado'});}
  }}finally{busy=false;}
 }
 return {message(req){if(req?.type==='head'){latest=req;void drain();}}};
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function'){const runner=makeWorker240({send:m=>self.postMessage(m)});self.onmessage=e=>runner.message(e.data);}
