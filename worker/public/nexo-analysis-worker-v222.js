import {analyze222} from './nexo-analysis-core-v222.js?v=222';
import {advanceWhite222} from './nexo-analysis-white-v222.js?v=222';
const API='/api/analytics-v221',archive=new Map();
let gaps=[],running=false,timer=0,lastRefresh=0,lastKey='',lastHead='',evidenceKey='',whitePending=null,busy=false,epoch=0;
const localDay=e=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(e*1000));
async function get(url,cache='default'){const r=await fetch(url,{cache,signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
const post=(type,data={})=>postMessage({type,...data});
async function manifest(){
 const days=new Map(),cut=new Set();let c=null,g=null,doneDays=false,doneGaps=false;
 do{
  const q=new URLSearchParams();if(c)q.set('cursor',c);if(g)q.set('gapsCursor',g);if(doneDays)q.set('daysDone','1');if(doneGaps)q.set('gapsDone','1');
  const r=await get(API+'/archive?'+q,'no-cache');
  if(!doneDays){for(const d of r.days)days.set(d.day,d.revision);c=r.cursor;doneDays=!c;}
  if(!doneGaps){for(const n of r.gaps)cut.add(n);g=r.gapsCursor;doneGaps=!g;}
 }while(!doneDays||!doneGaps);
 if(!days.size)throw Error('Arquivo vazio');return {days,gaps:[...cut]};
}
async function load(){
 const m=await manifest(),days=m.days,keys=[...days.keys()].sort();let done=0;
 const next=new Map();
 for(let i=0;i<keys.length;i+=4){
  await Promise.all(keys.slice(i,i+4).map(async day=>{
   const rev=days.get(day),old=archive.get(day);
   const d=old?.revision===rev?old:await get(API+'/day?day='+day+'&rev='+encodeURIComponent(rev));
   if(d.day!==day||!Array.isArray(d.runs))throw Error('Arquivo compactado inválido');
   next.set(day,d);done++;
  }));
  if(!lastKey)post('progress',{done,total:keys.length,rows:[...next.values()].reduce((n,d)=>n+d.total,0)});
 }
 archive.clear();for(const [k,v] of next)archive.set(k,v);gaps=m.gaps;lastRefresh=Date.now();
}
async function tick(){
 if(!running||busy)return;busy=true;const pass=epoch;
 try{
  if(!lastRefresh||Date.now()-lastRefresh>180000)await load();
  if(!running||pass!==epoch)return;
  const recent=await get('/api/history?game_id=blitz-double&limit=1','no-store'),head=recent.items?.[0],now=Math.floor(Date.now()/1000);
  if(!head||!Number.isSafeInteger(head.seq)||!Number.isSafeInteger(head.minute_epoch)||head.minute_epoch>now+60||now-head.minute_epoch>150)throw Error('Última rodada desatualizada');
  const headKey=JSON.stringify([head.seq,head.number,head.minute_epoch]);
  if(headKey!==lastHead&&running&&pass===epoch){post('pending');lastHead=headKey;}
  const day=localDay(head.minute_epoch);let d=archive.get(day),r=d?.runs.at(-1);
  if(!r||r.seq+r.n.length-1!==head.seq||r.last!==head.minute_epoch||parseInt(r.n.at(-1),16)!==head.number){d=await get(API+'/day?day='+day,'no-store');archive.set(day,d);r=d.runs.at(-1);}
  if(!r||r.seq+r.n.length-1!==head.seq||r.last!==head.minute_epoch||parseInt(r.n.at(-1),16)!==head.number)throw Error('Aguardando sincronização');
  const evidence=JSON.stringify([gaps,[...archive.values()].filter(x=>x.day!==day).map(x=>[x.day,x.revision,x.total])]);
  if(evidence!==evidenceKey){whitePending=null;evidenceKey=evidence;}
  const key=JSON.stringify([head.seq,head.number,head.minute_epoch,gaps,[...archive.values()].map(d=>[d.day,d.revision,d.total])]);
  if(key!==lastKey){const result=analyze222([...archive.values()],gaps);if(result?.head.seq!==head.seq||result.head.number!==head.number||result.head.minute!==head.minute_epoch)throw Error('Arquivo ainda não sincronizado');if(running&&pass===epoch){whitePending=advanceWhite222(whitePending,result,d,gaps,Math.floor(Date.now()/1000));result.activeWhite=whitePending;post('analysis',{result});lastKey=key;}}
  else if(running&&pass===epoch)post('current');
 }catch(e){if(running&&pass===epoch)post('error',{message:e.message==='Última rodada desatualizada'?e.message:'Aguardando confirmação e sincronização do histórico.'});}
 finally{busy=false;if(running)timer=setTimeout(tick,10000);}
}
onmessage=e=>{if(e.data?.type==='start'){if(running)return;running=true;epoch++;clearTimeout(timer);tick();}if(e.data?.type==='stop'){running=false;epoch++;clearTimeout(timer);}};
