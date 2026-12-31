// Independent, read-only Cores projection. It does not call Telegram, run the
// validated model, compute the white window or mutate the primary archive.
import {maintain213,latest213,recent213} from './nexo-gerador-index-v213.js';
import {makeIndexDays241,locate240,headKey240} from '../public/nexo-monitor-core-v241.js';
import {createContext250,auditContext250,keys251,labels251} from '../public/nexo-context-v250.js';
const KEY='nexo-v253-context/latest.json',FULL='nexo-v241-monitor/latest.json',ROUTE='/v253/context-prepare';
const read=async(env,k)=>{const o=await env.R2.get(k);return o?o.json():null;};
const response=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const head=h=>({game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute_epoch});
const same=(a,b)=>!!a&&!!b&&headKey240(a)===headKey240(b);
const valid=s=>s?.transportVersion===253&&s.version===241&&s.modelVersion===243&&s.coresVersion===249&&s.contextVersion===251&&s.result?.context250?.version===250&&s.result.context250.engineVersion===251&&s.result?.cores249===null;
const caches=new WeakMap();
export function contextStub253(env){return env.NEXO_COORDINATOR?.get(env.NEXO_COORDINATOR.idFromName('nexo-cores-context-v253'));}
export async function readContext253(env,h,now=Date.now()){
 if(!env.R2||!h||!recent213(h,now))return null;
 const s=await read(env,KEY);
 return valid(s)&&same(s.result.head,h)?s:null;
}
export async function prepareContext253(req,env,st,{maintain=maintain213,latest=latest213,now=Date.now,convertFactory=makeIndexDays241,contextFactory=createContext250}={}){
 if(req.method!=='POST')return response({ok:false},405);
 const began=now(),b=await req.json().catch(()=>({})),h=await latest(env);
 if(!recent213(h,now()))return response({ok:false,status:'stale'},409);
 if(b?.head&&!same(h,b.head))return response({ok:false,status:'head-changed'},409);
 const prior=await read(env,KEY);
 if(valid(prior)&&same(prior.result.head,h))return response({ok:true,...prior});
 let s=null;
 // Cold-start indexing follows the same bounded archive routine; subsequent
 // heads reuse all previous closed days and never repeat the full UI work.
 for(let i=0;i<(b?.head?1:3);i++){s=await maintain(env,st);if(s.ready||s.error||now()-began>5000)break;}
 if(!s?.ready||s.lastSeq!==h.seq||s.lastAt!==h.minute_epoch||s.corpus[s.corpusLength-1]!==h.number)return response({ok:false,status:'indexing',rows:s?.rows||0},503);
 let c=caches.get(st);
 if(!c){c={convert:convertFactory(),context:contextFactory({keys:keys251,labels:labels251,version:251})};caches.set(st,c);}
 const hd=head(h),days=c.convert(s),live=locate240(days,hd);
 if(!live)return response({ok:false,status:'head-not-indexed'},503);
 const context=c.context(days,hd);
 if(!context||context.engineVersion!==251)return response({ok:false,status:'insufficient-history'},503);
 const p=live.p,from=Math.max(0,p.a.length-12),result={head:hd,tail:Array.from(p.a.slice(-8)),tracking:{day:live.d.day,parts:[{seq:p.seq+from,a:Array.from(p.a.slice(from)),m:Array.from(p.m.slice(from))}]},context250:context,cores249:null};
 // Seed the audit once from the last full snapshot to keep the prior record.
 // Afterwards only this single writer owns this independent audit.
 const source=valid(prior)?prior:await read(env,FULL);
 result.auditContext250=auditContext250(source?.contextVersion===251?source:null,result);
 if(!same(await latest(env),h)||!recent213(h,now()))return response({ok:false,status:'head-changed'},409);
 const snapshot={version:241,modelVersion:243,coresVersion:249,contextVersion:251,transportVersion:253,partial:true,at:now(),processingMs:now()-began,result};
 await env.R2.put(KEY,JSON.stringify(snapshot),{httpMetadata:{contentType:'application/json'}});
 return response({ok:true,...snapshot});
}
export async function publicContext253(req,env){
 if(req.method!=='GET')return response({ok:false,error:'Método inválido'},405);
 try{const s=await readContext253(env,await latest213(env));return s?response({ok:true,...s}):response({ok:false,status:'preparing'},503);}catch{return response({ok:false,status:'unavailable'},503);}
}
export async function warmContext253(env){try{const stub=contextStub253(env);if(stub)await stub.fetch('https://nexo.internal'+ROUTE,{method:'POST',body:'{}'});}catch{}}
export async function requestContext253(env,h,deadline=0,maxWaitMs=6500){
 let timer;
 try{
  const cached=await readContext253(env,h);if(cached)return cached;
  const stub=contextStub253(env);if(!stub)return null;
  const ms=Math.min(maxWaitMs,deadline?Math.max(0,deadline-Date.now()-2500):maxWaitMs);if(ms<200)return null;
  const s=await Promise.race([stub.fetch('https://nexo.internal'+ROUTE,{method:'POST',body:JSON.stringify({head:head(h)})}).then(r=>r.ok?r.json():null).catch(()=>null),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ms);})]);
  return valid(s)&&same(s.result.head,h)&&recent213(h)?s:null;
 }catch{return null;}finally{clearTimeout(timer);}
}
