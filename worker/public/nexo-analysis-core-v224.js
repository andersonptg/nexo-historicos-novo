import {analyze221} from './nexo-analysis-core-v221.js?v=224';
import {makeSegmentCache223} from './nexo-analysis-core-v223.js?v=224';
import {jointObserver222,CONTEXT_LABELS223} from './nexo-analysis-white-v222.js?v=224';
const group=[[1,2,3,4,5,6,7],[8,9,10,11,12,13,14]];
function bound(k,n,z=2.576){if(!n)return [0,1];const p=k/n,d=1+z*z/n,m=p+z*z/(2*n),w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(m-w)/d),Math.min(1,(m+w)/d)];}
const leader=(x,k,g)=>x.first[k]>Math.max(...g.filter(i=>i!==k).map(i=>x.first[i]));
// Select using only older dates, compare with the corresponding clock baseline,
// and require separate-day support in reserved dates. No replacement on failure.
export function numberFit224(items,baseEv,full,reference=()=>baseEv){
 const out=[null,null,null];
 for(let c=0;c<2;c++){
  const g=group[c],rank=[];
  for(const v of items){
   if(v.length<2)continue;
   const tr=v.ev[0],r=reference(v)[0],n=tr.hits[0][c],ref=r.hits[0][c];
   if(tr.n<100||tr.days.size<8||n<40||ref<60)continue;
   for(const k of g){if(tr.first[k]<5||!leader(tr,k,g))continue;
    const score=bound(tr.first[k],n)[0]-bound(r.first[k],ref)[1];if(score>0)rank.push({v,k,n,score});
   }
  }
  rank.sort((a,b)=>b.score-a.score||b.n-a.n||b.v.length-a.v.length||a.v.method.localeCompare(b.v.method)||a.k-b.k);
  if(!rank.length)continue;
  const {v,k}=rank[0],f=full(v),tr=v.ev[0],t=v.ev[1],b=reference(v)[1],vn=t.hits[0][c],br=b.hits[0][c];
  let concordant=0;for(const [day,d] of t.byDay){const rd=b.byDay.get(day),dn=d.hits[0][c],rn=rd?.hits[0][c];if(dn>=2&&rn>=3&&d.first&&rd.first&&d.first[k]/dn>rd.first[k]/rn)concordant++;}
  const validated=vn>=25&&t.days.size>=4&&br>=30&&concordant>=3&&t.first[k]>=3&&bound(t.first[k],vn)[0]>bound(b.first[k],br)[1]&&[tr,t,f.all].every(x=>leader(x,k,g));
  out[c]={number:k,color:c,validated,method:f.method,length:f.length,scope:f.scope,sequence:f.sequence,all:{k:f.all.first[k],n:f.all.n,within:f.all.hits[0][c],first:f.all.first},test:{k:t.first[k],n:t.n,within:vn,days:t.days.size},baseline:{k:b.first[k],n:br},concordant};
 }
 return out;
}
export function makeAnalyzer224(){
 const decode=makeSegmentCache223();
 return (days,gaps=[])=>{
  const r=analyze221(days,gaps,{segments:decode(days,gaps),observe:jointObserver222,extraContexts:CONTEXT_LABELS223,colorTargets:[0,1,2],strict:true,compact:true,numberFit:numberFit224,timeAnalysis:true});
  if(!r)return null;
  const enrich=s=>s?{...s,label:r.labels[s.method]||s.method}:null;
  return {version:224,head:r.head,rows:r.rows,days:r.days,configurations:r.configurations,matched:r.matched,color:enrich(r.color),numberCandidates:r.numberCandidates.map(enrich),jointWhite:r.jointWhite,clockContext:r.clockContext};
 };
}
