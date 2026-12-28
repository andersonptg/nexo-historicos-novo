import {analyze221,segments221} from './nexo-analysis-core-v221.js?v=223';
import {jointObserver222,CONTEXT_LABELS223} from './nexo-analysis-white-v222.js?v=223';
// Reuse validated, decoded completed archives. Only decode a changed day or gap set.
export function makeSegmentCache223(){
 const cache=new Map();
 return (days,gaps=[])=>{
  const out=[],keep=new Set(),cut=[...new Set(gaps)].sort((a,b)=>a-b);let prev=0;
  for(const d of [...days].sort((a,b)=>a.day.localeCompare(b.day))){
   if(keep.has(d.day))throw Error('Data duplicada');keep.add(d.day);
   const ranges=d.runs.map(r=>[r.seq,r.seq+r.n.length-1]);
   const signature=cut.filter(x=>ranges.some(([a,b])=>x>=a&&x<b)).join(',');
   let old=cache.get(d.day);
   if(!old||old.doc!==d||old.signature!==signature){old={doc:d,signature,segs:segments221([d],cut)};cache.set(d.day,old);}
   for(const s of old.segs){if(s.seq<=prev)throw Error('Arquivo temporal fora de ordem');out.push(s);prev=s.seq+s.a.length-1;}
  }
  for(const key of cache.keys())if(!keep.has(key))cache.delete(key);
  return out;
 };
}
const color=n=>n===0?2:n<=7?0:1;
function bound(k,n,z=2.576){if(!n)return [0,1];const p=k/n,d=1+z*z/n,m=p+z*z/(2*n),w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(m-w)/d),Math.min(1,(m+w)/d)];}
// Evaluate every qualifying method/length independently for numbers in each color.
// Never pool overlapping examples across different methods; the winning method's
// own sample is displayed. A held-out failure cannot trigger another selection.
export function numberFit223(items,baseEv,full){
 const result=[null,null,null],groups=[[1,2,3,4,5,6,7],[8,9,10,11,12,13,14]];
 for(let c=0;c<2;c++){
  const group=groups[c],rank=[],base=baseEv[0],ref=base.hits[0][c];
  if(ref<100)continue;
  for(const v of items){
   const tr=v.ev[0],n=tr.hits[0][c];if(tr.n<100||tr.days.size<8||n<40)continue;
   for(const k of group){
    if(tr.first[k]<5||tr.first[k]!==Math.max(...group.map(x=>tr.first[x])))continue;
    const score=bound(tr.first[k],n)[0]-bound(base.first[k],ref)[1];
    if(score>0)rank.push({v,k,score,n});
   }
  }
  rank.sort((a,b)=>b.score-a.score||b.n-a.n||b.v.length-a.v.length||a.v.method.localeCompare(b.v.method)||a.k-b.k);
  if(!rank.length)continue;
  const {v,k}=rank[0],s=full(v),tr=v.ev[0],t=v.ev[1],b=baseEv[1],vn=t.hits[0][c],br=b.hits[0][c];
  const validated=vn>=25&&t.days.size>=4&&br>=50&&t.first[k]>=3&&bound(t.first[k],vn)[0]>bound(b.first[k],br)[1]&&[tr,t].every(x=>x.first[k]>Math.max(...group.filter(n=>n!==k).map(n=>x.first[n])));
  result[c]={number:k,color:c,validated,method:s.method,length:s.length,sequence:s.sequence,all:{k:s.all.first[k],n:s.all.n,within:s.all.hits[0][c]},train:{k:tr.first[k],n:tr.n,within:tr.hits[0][c]},test:{k:t.first[k],n:t.n,within:vn,days:t.days.size},baseline:{k:b.first[k],n:br}};
 }
 return result;
}
export function makeAnalyzer223(){
 const decode=makeSegmentCache223();
 return (days,gaps=[])=>{
  const r=analyze221(days,gaps,{segments:decode(days,gaps),observe:jointObserver222,extraContexts:CONTEXT_LABELS223,colorTargets:[0,1,2],strict:true,compact:true,numberFit:numberFit223});
  if(!r)return null;
  // No large method table or obsolete clock distribution in the compact payload.
  return {version:223,head:r.head,rows:r.rows,days:r.days,configurations:r.configurations,matched:r.matched,labelsCount:Object.keys(r.labels).length,color:r.color,numberCandidates:r.numberCandidates,jointWhite:r.jointWhite};
 };
}
