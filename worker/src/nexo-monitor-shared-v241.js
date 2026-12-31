// Single writer on an isolated coordinator instance. The public endpoint only
// reads a projection of confirmed public history, never calls Telegram.
import {warmContext253} from './nexo-cores-fast-v253.js';
import {maintain213,latest213,recent213} from './nexo-gerador-index-v213.js';
import {analyze240,makeIndexDays241,headKey240,locate240} from '../public/nexo-monitor-core-v241.js';
import {createLearner243,audit243,applyProspective243} from '../public/nexo-learner-v243.js';
import {auditReference246,feedbackReference247} from '../public/nexo-reference-v246.js';
import {createContext250,auditContext250,keys251,labels251,table250} from '../public/nexo-context-v250.js';
import {createCores249,auditCores249,applyAudit249} from '../public/nexo-cores-v249.js';
import {createBoundary244,advanceBoundary244} from '../public/nexo-boundary-v244.js';
const ROOT='nexo-v241-monitor/',KEY=ROOT+'latest.json',INTERNAL='/v241/monitor-prepare';
const get=async(env,key)=>{const o=await env.R2.get(key);return o?o.json():null;};
const response=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const head=h=>({game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute_epoch});
const same=(a,b)=>!!a&&!!b&&headKey240(a)===headKey240(b);
const map=new WeakMap(),learners=new WeakMap(),boundaries=new WeakMap(),cores249=new WeakMap(),context250=new WeakMap();
export function monitorStub241(env){return env.NEXO_COORDINATOR?.get(env.NEXO_COORDINATOR.idFromName('nexo-monitor-v241'));}
export async function readMonitor241(env,expected=null){
 if(!env.R2)return null;const s=await get(env,KEY);
 if(s?.version!==241||s.modelVersion!==243||!s.result||!recent213(s.result.head)||expected&&!same(s.result.head,expected))return null;
 return s;
}
export async function publicMonitor241(req,env){
 if(req.method!=='GET')return response({ok:false,error:'Método inválido'},405);
 try{const s=await readMonitor241(env);return s?response({ok:true,...s}):response({ok:false,status:'preparing'},503);}catch{return response({ok:false,status:'unavailable'},503);}
}
export async function prepareMonitor241(req,env,st,{maintain=maintain213,latest=latest213,analyze=analyze240,now=Date.now}={}){
 if(req.method!=='POST')return response({ok:false},405);
 const began=now(),b=await req.json().catch(()=>({})),h=await latest(env);
 if(!recent213(h,now()))return response({ok:false,status:'stale'},409);
 if(b?.head&&!same(b.head,h))return response({ok:false,status:'head-changed'},409);
 const previous=await get(env,KEY);
 if(previous?.version===241&&previous.modelVersion===243&&previous.boundaryVersion===244&&previous.coresVersion===249&&previous.contextVersion===251&&same(previous.result?.head,h))return response({ok:true,...previous});
 // Initial indexing is batched and never blocks the main collector. A live
 // delivery request can wait only a short bounded time.
 let s=null;
 for(let i=0;i<(b?.head?1:3);i++){s=await maintain(env,st);if(s.ready||s.error||now()-began>8000)break;}
 if(!s?.ready||s.lastSeq!==h.seq||s.lastAt!==h.minute_epoch||s.corpus[s.corpusLength-1]!==h.number)return response({ok:false,status:'indexing',rows:s?.rows||0},503);
 let convert=map.get(st);if(!convert){convert=makeIndexDays241();map.set(st,convert);}
 const days=convert(s),result=analyze(days,head(h));
 const live=locate240(days,head(h));
 if(result&&live){const p=live.p,from=Math.max(0,p.a.length-12);result.tracking={day:live.d.day,parts:[{seq:p.seq+from,a:Array.from(p.a.slice(from)),m:Array.from(p.m.slice(from))}]};}
 if(result){let learner=learners.get(st);if(!learner){learner=createLearner243();learners.set(st,learner);}result.learner243=learner(days,head(h));result.audit242=previous?.result?.audit242||null;result.audit243=same(previous?.result?.head,result.head)&&previous?.result?.audit243?previous.result.audit243:audit243(previous,result);result.learner243=applyProspective243(result.learner243,result.audit243);
  // V243 is retained, including its prospective audit and Telegram gate.
  let boundary=boundaries.get(st);if(!boundary){boundary=createBoundary244();boundaries.set(st,boundary);}
  let analysis;try{analysis=boundary(days,head(h));}catch{analysis={profile:null,eleven:null,opener:null,windowRule:null,error:'indisponível'};}
  result.boundary244=advanceBoundary244(previous,result,analysis);
  result.audit246=auditReference246(previous,result);
  result.learner243=feedbackReference247(result.learner243,result.audit246);
  let cores=cores249.get(st);if(!cores){cores=createCores249({keys:keys251,labels:labels251,version:251,tableFactory:table250});cores249.set(st,cores);}
  // A changed feature family cannot inherit V249's validation sample.
  result.auditModel250=previous?.result?.auditModel250||(previous?.contextVersion===250?previous?.result?.audit249||null:null);
  result.audit249Prior=previous?.result?.audit249Prior||(previous?.contextVersion!==251?previous?.result?.audit249||null:null);
  result.audit249=auditCores249(previous?.contextVersion===251?previous:null,result);
  try{result.cores249=applyAudit249(cores(days,head(h)),result.audit249);}catch{result.cores249=null;result.cores250Status='indisponível';}
  let contextual=context250.get(st);if(!contextual){contextual=createContext250({keys:keys251,labels:labels251,version:251});context250.set(st,contextual);}
  result.auditContextPrior250=previous?.result?.auditContextPrior250||(previous?.contextVersion!==251?previous?.result?.auditContext250||null:null);
  result.auditContext250=auditContext250(previous?.contextVersion===251?previous:null,result);
  try{result.context250=contextual(days,head(h));}catch{result.context250=null;result.context250Status='indisponível';}
 }
 if(!result||!same(await latest(env),h)||!recent213(h,now()))return response({ok:false,status:'head-changed'},409);
 const snapshot={version:241,modelVersion:243,boundaryVersion:244,referenceVersion:246,coresVersion:249,contextVersion:251,at:now(),processingMs:now()-began,result};
 // All fields are derived solely from the public history. No settings,
 // owner IDs, credentials, destinations or bot data are included.
 await env.R2.put(KEY,JSON.stringify(snapshot),{httpMetadata:{contentType:'application/json'}});
 return response({ok:true,...snapshot});
}
export async function warmMonitor241(env){
 await Promise.allSettled([warmContext253(env),(async()=>{const stub=monitorStub241(env);if(stub)await stub.fetch('https://nexo.internal'+INTERNAL,{method:'POST',body:'{}'});})()]);
}
export async function requestMonitor241(env,h,deadline=0,maxWaitMs=2200){
 try{
  const cached=await readMonitor241(env,h);if(cached)return cached;
  const stub=monitorStub241(env);if(!stub||!h)return null;
  const ms=Math.min(maxWaitMs,deadline?Math.max(0,deadline-Date.now()-2500):maxWaitMs);if(ms<200)return null;
  let timer;try{
   const result=await Promise.race([stub.fetch('https://nexo.internal'+INTERNAL,{method:'POST',body:JSON.stringify({head:head(h)})}).then(async r=>r.ok?await r.json():null).catch(()=>null),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ms);})]);
   return result?.version===241&&result.modelVersion===243&&same(result.result?.head,h)&&recent213(h)?result:null;
  }finally{clearTimeout(timer);}
 }catch{return null;}
}
// Old automatic policy and prospective gate continue to decide eligibility.
// Monitor agreement is an extra condition, never a substitute for validation.
export function agreeMonitor241(shared,snapshot,h){
 if(!shared||!h||!same(shared.head,h)||shared.forecast?.seq!==h.seq)return null;
 const r=snapshot?.version===241&&snapshot.modelVersion===243&&same(snapshot.result?.head,h)?snapshot.result:null,v=r?.learner243?.color,num=r?.learner243?.number,f=shared.forecast;
 const ref=v?.target===0?'red':v?.target===1?'black':null;
 // Never promote a purely descriptive candidate. Existing prospective and
 // time/formation gates remain additional requirements.
 const state=!r?'pending':!ref||!v.test?.n?'insufficient':!v.validated?'unvalidated':f.target&&f.target!==ref?'conflict':(!f.target||f.validated!==true)?'old-policy':'agreement';
 const matchingNumber=num?.validated&&((num.target>=1&&num.target<=7&&ref==='red')||(num.target>=8&&ref==='black'));
 const monitor241={state,seq:h.seq,reference:ref,sequence:v?.sequence||[],method:v?.method||null,number:matchingNumber?num.target:null,validated:v?.validated===true,observed:v?.test?.n||0,direct:v?.test?.n?v.test.hit/v.test.n:null,exact:matchingNumber&&num.test?.n?num.test.hit/num.test.n:null};
 return {...shared,forecast:{...f,target:state==='agreement'?f.target:null,monitor241}};
}
