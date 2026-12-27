// White minute model: exact archived minutes, complete target intervals, chronological holdout.
// V214: rank by evidence, disjoint windows, frozen training estimates. Number frequencies remain descriptive.
import {forecast214,methodLabels214,lower214} from './nexo-stat214-analise.js';
const GAP=255,DELIM=254,NAMES=['red','black','white'],C=n=>n===GAP?GAP:n===0?2:n<=7?0:1;
const METHODS=['number','numberMirror','color','colorMirror','anchorColor','anchorColorMirror'];
function split(s){
 const n=s.corpusLength,days=[...new Set(s.daySpans.map(x=>x.day))].sort(),map=new Map(days.map((x,i)=>[x,i+1])),d=new Uint32Array(n);
 for(let i=0;i<s.daySpans.length;i++)d.fill(map.get(s.daySpans[i].day)||0,s.daySpans[i].start,s.daySpans[i+1]?.start??n);
 const completed=days.length-1,hold=Math.max(1,Math.ceil(completed*.25)),trainEnd=completed-hold;
 const part=i=>d[i]===0?-1:d[i]<=trainEnd?0:d[i]<=completed?1:2;
 const lo=[n,n,n],hi=[0,0,0];
 for(let i=0;i<n;i++){const p=part(i);if(p>=0){lo[p]=Math.min(lo[p],i);hi[p]=i+1;}}
 return {d,part,lo,hi,trainEnd,hold};
}
function z(a){const out=new Uint32Array(a.length);let l=0,r=0;for(let i=1;i<a.length;i++){let k=i<r?Math.min(out[i-l],r-i):0;while(i+k<a.length&&a[k]===a[i+k])k++;out[i]=k;if(i+k>r){l=i;r=i+k;}}return out;}
function matches(s,rev,col,x){
 const n=s.corpusLength,m=Math.min(s.runLength,n-1),c=s.corpus,project=col?C:v=>v;
 const a=new Uint8Array(m+1+n);for(let i=0;i<m;i++)a[i]=project(c[n-1-i]);a[m]=DELIM;for(let i=0;i<n;i++)a[m+1+i]=project(c[rev?i:n-1-i]);
 const zz=z(a),heads=new Int32Array(m+1),links=new Int32Array(n);heads.fill(-1);let max=0;
 for(let k=0;k<n;k++){const j=rev?k:n-1-k,p=x.part(j);if(p<0||c[j]===GAP)continue;
  const limit=rev?Math.floor((n-j-1)/2):n-1-j,within=rev?x.hi[p]-j:j-x.lo[p]+1;
  const l=Math.min(m,zz[m+1+k],limit,within);if(l<2)continue;links[j]=heads[l];heads[l]=j;if(l>max)max=l;
 }return {heads,links,max};
}
function groups(s,x){
 const n=s.corpusLength,by=new Int32Array(n);by.fill(-1);let run=0;const g=[];
 for(let i=0;i<n;i++){
  const t=s.ticks[i],p=x.part(i);if(!t||s.corpus[i]===GAP||p<0){run++;continue;}
  const last=g.at(-1);
  if(!last||last.end!==i-1||last.t!==t||last.part!==p){
   if(!last||last.end!==i-1||last.part!==p||t-last.t!==60)run++;
   g.push({t,part:p,day:x.d[i],run,start:i,end:i,white:s.corpus[i]===0});
  }else{last.end=i;if(s.corpus[i]===0)last.white=true;}
  by[i]=g.length-1;
 }
 return {g,by};
}
const rate=(k,n)=>n?k/n:0;
const wilson=(k,n)=>{if(!n)return 0;const p=k/n,z=1.96;return (p+z*z/(2*n)-z*Math.sqrt((p*(1-p)+z*z/(4*n))/n))/(1+z*z/n);};
const loss=(p,k,n)=>n?(k*(1-p)**2+(n-k)*p*p)/n:null;
const smooth=(k,n,base)=>(k+24*base)/(n+24);
function outcome(groups,j,delta,rev,limit){
 const {g,by}=groups,i=by[j];if(i<0)return null;
 const step=rev?-1:1,at=g[i+step*delta],boundary=g[i+step*(delta+1)],origin=g[i];
 // Whole target minute, including the adjoining boundary, must be observed.
 if(!at||!boundary||at.run!==origin.run||boundary.run!==origin.run||at.t-origin.t!==step*delta*60||boundary.t-at.t!==step*60||(!rev&&boundary.start>=limit))return null;
 return Number(at.white);
}
const compare214=(a,b)=>(b.lower-b.baseline)-(a.lower-a.baseline)||b.trainTotal-a.trainTotal||b.length-a.length||a.offset-b.offset||a.method.localeCompare(b.method);
export function whiteMinutes214(s,now=Date.now(),budget=3000000){
 const n=s.corpusLength,m=Math.min(s.runLength,n-1),x=split(s),empty={target:null,validated:false,reason:'Amostra insuficiente para horário do branco',rows:s.rows};
 if(m<2||x.trainEnd<4||x.hold<3)return empty;
 const group=groups(s,x),base=[Array(11).fill(0),Array(11).fill(0)],min=Math.max(30,Math.min(100,Math.ceil(Math.sqrt(s.rows)/5))),minV=Math.max(20,Math.ceil(min/2));
 const baseN=[Array(11).fill(0),Array(11).fill(0)];
 // All stones in a complete minute have exactly the same forward outcome.
 // Preserve original per-stone weighting without repeating identical queries.
 for(const g of group.g){
  if(g.part!==0)continue;
  const count=g.end-g.start+1;
  for(let k=1;k<=10;k++){const h=outcome(group,g.start,k,false,n);if(h!==null){base[0][k]+=h*count;baseN[0][k]+=count;}}
 }
 for(let rev=0;rev<2;rev++)for(let k=1;k<=10;k++)base[rev][k]=(base[rev][k]+1)/(baseN[rev][k]+2);
 let work=0;const candidates=[],c=s.corpus,matchCache=new Map();
 for(const method of METHODS){
  const rev=method.endsWith('Mirror'),col=!method.startsWith('number'),anchor=method.startsWith('anchor'),key=Number(rev)+':'+Number(col),active=[];
  let matched=matchCache.get(key);if(!matched){matched=matches(s,rev,col,x);matchCache.set(key,matched);}
  let chosen=null;
  for(let len=matched.max;len>=2;len--){
   const added=matched.heads[len]!==-1;for(let j=matched.heads[len];j!==-1;j=matched.links[j])active.push(j);
   const a=Array.from({length:11},()=>({n:0,k:0,tn:0,tk:0,vn:0,vk:0,days:new Set(),vd:new Set(),lastEnd:-1}));
   if(added)active.sort((a,b)=>a-b);
   for(const j of active){if(anchor&&c[rev?j+len-1:j-len+1]!==c[n-len])continue;
    const p=x.part(j);if(p<0||j>=n-len||(rev&&j+len-1>=n-len))continue;
    for(let k=1;k<=10;k++){
     if(++work>budget)return {...empty,reason:'Análise extensa; sem estimativa parcial'};
     if(s.lastAt+k*60-now/1000<45)continue;
     const anchorEnd=rev?j+len-1:j;
     const h=outcome(group,anchorEnd,k,false,n-len);if(h===null)continue;const v=a[k];v.n++;v.k+=h;
     const boundary=group.g[group.by[anchorEnd]+k+1];
     const start=rev?j:j-len+1,end=boundary.end;
     if(start<=v.lastEnd)continue;v.lastEnd=end;
     if(p===0){v.tn++;v.tk+=h;if(h)v.days.add(x.d[j]);}else if(p===1){v.vn++;v.vk+=h;v.vd.add(x.d[j]);}
    }
   }
   const local=[];
   for(let k=1;k<=10;k++){
    const v=a[k],b=base[0][k],low=lower214(v.tk,v.tn,Math.max(1,60*(m-1)));
    if(baseN[0][k]<100||v.tn<min||v.tk<5||v.days.size<4||low<=b)continue;
    local.push({method,length:len,offset:k,minute:s.lastAt+k*60,total:v.n,hits:v.k,trainTotal:v.tn,trainHits:v.tk,testTotal:v.vn,testHits:v.vk,testDays:v.vd.size,baseline:b,lower:low,learned:smooth(v.tk,v.tn,b),estimated:smooth(v.tk,v.tn,b)});
   }
   if(local.length){const next=local.sort(compare214)[0];if(!chosen||compare214(next,chosen)<0)chosen=next;}
  }
  if(chosen)candidates.push(chosen);
 }
 candidates.sort(compare214);
 const f=candidates[0];if(!f)return {...empty,reason:'Nenhum minuto superou a referência de aprendizado'};
 const testLoss=loss(f.learned,f.testHits,f.testTotal),baseLoss=loss(f.baseline,f.testHits,f.testTotal);
 const validated=f.testTotal>=minV&&f.testDays>=3&&f.testHits>=3&&lower214(f.testHits,f.testTotal)>f.baseline&&testLoss<baseLoss&&f.estimated>f.baseline;
 const seq=[];for(let i=Math.max(n-f.length,n-32);i<n;i++)seq.push(s.corpus[i]);return {...f,sequence:seq,...numberedFormation2142(s,f.length),validated,target:validated?'white':null,testLoss,baseLoss,reason:validated?'Minuto passou no teste histórico; sem garantia':'Minuto não confirmado nos dias reservados'};
}
export function numberedFormation2142(s,length){
 const end=s?.corpusLength||0;
 if(!Number.isSafeInteger(length)||length<2||length>Math.min(end,s.runLength||0))return {};
 // Preserve the exact newest suffix in chronological order regardless of the matching projection.
 const start=end-length,limit=120;
 const numberedSequence=length<=limit?Array.from(s.corpus.subarray(start,end)):
  [...s.corpus.subarray(start,start+60),'…',...s.corpus.subarray(end-60,end)];
 return {numberedSequence,sequenceRef:{generation:s.generation||null,end,length},sequenceAbbreviated:length>limit};
}
export function generateColors214(s){
 const raw=forecast214(s,Infinity,1800000,{allowWhite:true,privateReport:true});
 const f=raw?{...raw,...numberedFormation2142(s,raw.length)}:null,counts=f?.numberCounts,train=f?.trainNumberCounts;
 if(!counts||!train||!f.total||counts.reduce((a,b)=>a+b,0)!==f.total)return {forecast:f,numbers:null};
 const byColor=[0,0,0];train.forEach((v,n)=>byColor[C(n)]+=v);
 return {forecast:f,numbers:counts.map((v,n)=>({number:n,count:v,observed:v/f.total,estimated:f.probabilities[C(n)]*(train[n]+1)/(byColor[C(n)]+(n===0?1:7))}))};
}
export const label214=k=>methodLabels214[k]||k||'formação';

