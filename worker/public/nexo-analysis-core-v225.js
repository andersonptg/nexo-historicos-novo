import {analyze221,color,LABELS,TIME_SCOPES224} from './nexo-analysis-core-v221.js?v=225';
import {makeSegmentCache223} from './nexo-analysis-core-v223.js?v=225';
import {jointObserver222,CONTEXT_LABELS223} from './nexo-analysis-white-v222.js?v=225';
const groups=[[1,2,3,4,5,6,7],[8,9,10,11,12,13,14],[0]];
const win=(k,n,z=2.576)=>{if(!n)return [0,1];const p=k/n,d=1+z*z/n,m=p+z*z/(2*n),w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(m-w)/d),Math.min(1,(m+w)/d)];};
const leader=(x,k,g)=>g.every(i=>i===k||x.first[k]>x.first[i]);
// An estimate targets the exact next stone, not a conditional probability
// assuming that its color has already appeared. Select on old days only.
export function numberFit225(items,baseEv,full,reference=()=>baseEv){
 const out=[null,null,null];
 for(let c=0;c<2;c++){
  const g=groups[c],rank=[];
  for(const v of items){
   if(v.length<2)continue;const tr=v.ev[0],ref=reference(v)[0];
   if(tr.n<120||tr.days.size<8||ref.n<120)continue;
   for(const k of g){
    if(tr.first[k]<8||!leader(tr,k,g))continue;
    const score=win(tr.first[k],tr.n)[0]-win(ref.first[k],ref.n)[1];if(score>0)rank.push({v,k,score,n:tr.n});
   }
  }
  rank.sort((a,b)=>b.score-a.score||b.n-a.n||b.v.length-a.v.length||a.v.method.localeCompare(b.v.method)||a.k-b.k);
  if(!rank.length)continue;
  const {v,k}=rank[0],f=full(v),tr=v.ev[0],t=v.ev[1],b=reference(v)[1];
  let concordant=0;for(const [day,d] of t.byDay){const rd=b.byDay.get(day);if(d.n>=3&&rd?.n>=3&&d.first&&rd.first&&d.first[k]/d.n>rd.first[k]/rd.n)concordant++;}
  const h=f.history;
  const validated=t.n>=40&&t.days.size>=4&&b.n>=60&&concordant>=3&&t.first[k]>=5&&win(t.first[k],t.n)[0]>win(b.first[k],b.n)[1]&&[tr,t,h].every(x=>leader(x,k,g));
  out[c]={number:k,color:c,validated,method:f.method,length:f.length,scope:f.scope,sequence:f.sequence,example:f.example,history:h,test:{k:t.first[k],n:t.n,days:t.days.size},baseline:{k:b.first[k],n:b.n},concordant};
 }
 return out;
}
// Exact numbers, exact colors, and both reverse directions are reported
// separately. A formation is selected by length and occurrence count, not the
// outcome or by choosing the highest observed percentage.
export function patternEvidence225(items,full){
 return ['number','color','numberMirror','colorMirror'].map(method=>{
  const matches=items.filter(v=>v.method===method&&v.length>=2&&v.raw[0].n+v.raw[1].n>0).map(v=>({v,n:v.raw[0].n+v.raw[1].n,days:new Set([...v.raw[0].days,...v.raw[1].days]).size}));
  const min=method.startsWith('number')?2:10;
  matches.sort((a,b)=>b.v.length-a.v.length||b.days-a.days||b.n-a.n);
  const selected=matches.find(x=>x.n>=min&&x.days>=2)||matches[0];if(!selected)return null;
  const s=full(selected.v);return {method,length:s.length,sequence:s.sequence,history:s.history,example:s.example,label:LABELS[method],limited:selected.n<min||selected.days<2};
 }).filter(Boolean);
}
export function estimates225(r){
 const s=r.color,h=s?.history,t=s?.evidence?.test,ref=s?.referenceTest;
 // Holdout frequencies are kept separate from descriptive charts (all prior dates).
 const c=s?.target;
 if(!s?.validated||!Number.isInteger(c)||!h||!t||!ref||t.n<40||t.days<4||s.concordant<3||ref.n<50||!h.n||h.hits[0][c]<=Math.max(...h.hits[0].filter((_,i)=>i!==c))||win(t.hits[0][c],t.n)[0]<=win(ref.hits[0][c],ref.n)[1])return {color:null,number:null};
 const colorFit={target:c,k:t.hits[0][c],n:t.n,days:t.days,method:s.method,sequence:s.sequence,example:s.example};
 if(c===2)return {color:colorFit,number:{...colorFit,number:0,validated:true}};
 const f=r.numberCandidates?.[c];
 return {color:colorFit,number:f?.validated&&color(f.number)===c?{number:f.number,k:f.test.k,n:f.test.n,days:f.test.days,method:f.method,sequence:f.sequence,example:f.example,validated:true}:null};
}
export function makeAnalyzer225(){
 const decode=makeSegmentCache223();
 return (days,gaps=[])=>{
  const r=analyze221(days,gaps,{segments:decode(days,gaps),observe:jointObserver222,extraContexts:CONTEXT_LABELS223,colorTargets:[0,1,2],strict:true,compact:true,timeAnalysis:true,trace225:true,numberFit:numberFit225,patternEvidence:patternEvidence225});
  if(!r)return null;
  const enrich=s=>s?{...s,label:r.labels[s.method]||s.method}:null;
  const e=estimates225(r);
  return {version:225,head:r.head,rows:r.rows,days:r.days,configurations:r.configurations,matched:r.matched,methods:Object.keys(r.labels).length,color:enrich(r.color),numberCandidates:r.numberCandidates.map(enrich),estimates:{color:enrich(e.color),number:enrich(e.number)},patterns:r.patterns,jointWhite:r.jointWhite,clockContext:r.clockContext};
 };
}
