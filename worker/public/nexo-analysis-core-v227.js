import {analyze221} from './nexo-analysis-core-v221.js?v=227';
import {makeSegmentCache223} from './nexo-analysis-core-v223.js?v=227';
import {CONTEXT_LABELS223} from './nexo-analysis-white-v222.js?v=227';
import {numberFit225,estimates225} from './nexo-analysis-core-v225.js?v=227';
import {SCOPES226,eligible226,observe226,evidence226,anchor226} from './nexo-analysis-core-v226.js?v=227';
function bound(k,n,z=1.96){if(!n)return [0,1];const p=k/n,d=1+z*z/n,m=p+z*z/(2*n),w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(m-w)/d),Math.min(1,(m+w)/d)];}
// Select ONCE using the earlier period. Both chronological reserved blocks
// must independently support the chosen target on the same historical dates.
// The target is never inverted or replaced in response to a failed test.
export function stability227(v,ref,target,kind='color'){
 const test=v.ev[1],base=ref[1],dates=[...test.byDay.keys()].filter(d=>base.byDay.get(d)?.n>0).sort();
 const at=Math.floor(dates.length/2),blocks=[dates.slice(0,at),dates.slice(at)],size=kind==='number'?15:3;
 const vals=d=>kind==='number'?d.first:d.hits[0];
 const results=blocks.map(ds=>{
  let n=0,bn=0;const counts=Array(size).fill(0),baseline=Array(size).fill(0);
  for(const day of ds){
   const t=test.byDay.get(day),b=base.byDay.get(day),x=vals(t),y=vals(b);if(!x||!y)continue;
   n+=t.n;bn+=b.n;for(let i=0;i<size;i++){counts[i]+=x[i];baseline[i]+=y[i];}
  }
  const k=counts[target],bk=baseline[target],lead=counts.every((x,i)=>i===target||k>x);
  const validated=ds.length>=3&&n>=20&&bn>=40&&k>=3&&lead&&bound(k,n)[0]>bound(bk,bn)[1];
  return {days:ds.length,n,k,baseline:{n:bn,k:bk},validated};
 });
 return {validated:dates.length>=6&&results.every(x=>x.validated),blocks:results};
}
// Color and number must be explained by exactly the same historical
// formation. Independent evidence for the number is still required.
export function fitSame227(items,base,full,reference,chosen){
 const none=[null,null,null];
 if(!chosen?.validated||!chosen.stability?.validated)return none;
 const v=items.find(x=>x.method===chosen.method&&x.length===chosen.length&&eligible226(x));if(!v)return none;
 const candidates=numberFit225([v],base,full,reference),c=chosen.target,f=candidates[c];
 if(!f||c===2)return none;
 f.stability=stability227(v,reference(v),f.number,'number');
 f.validated=f.validated&&f.stability.validated;
 none[c]=f;return none;
}
export function makeAnalyzer227({augment228=null,advanced=null}={}){
 const decode=makeSegmentCache223();
 return (days,gaps=[])=>{
  const segs=decode(days,gaps),r=analyze221(days,gaps,{segments:segs,observe:observe226,extraContexts:CONTEXT_LABELS223,colorTargets:[0,1,2],strict:true,compact:true,timeAnalysis:true,trace225:true,extraTime226:SCOPES226,align226:true,eligible226,patternEvidence:advanced?.evidence||evidence226,extraPairs:advanced?.pairs,extraScalars:advanced?.scalars,validate227:stability227,numberFit:fitSame227});
  if(!r)return null;
  const enrich=s=>s?{...s,label:r.labels[s.method]||s.method}:null;
  const e=estimates225(r);
  return {version:227,head:r.head,rows:r.rows,days:r.days,configurations:r.configurations,matched:r.matched,methods:Object.keys(r.labels).length,color:enrich(r.color),numberCandidates:r.numberCandidates.map(enrich),estimates:{color:enrich(e.color),number:enrich(e.number)},patterns:r.patterns,jointWhite:r.jointWhite,clockContext:r.clockContext,anchor:anchor226(segs),...(augment228?augment228(segs,r):{})};
 };
}
