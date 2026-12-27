// White minute model: exact archived minutes, complete target intervals, chronological holdout.
// Color model itself stays the original V211; number frequencies are separate descriptive estimates.
import {forecast211,methodLabels211} from './nexo-stat211-analise.js';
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
  const limit=rev?Math.floor((n-j)/2):n-1-j,within=rev?x.hi[p]-j:j-x.lo[p]+1;
  const l=Math.min(m,zz[m+1+k],limit,within);if(l<2)continue;links[j]=heads[l];heads[l]=j;if(l>max)max=l;
 }return {heads,links,max};
}
export function numberEstimates213(s,f){
 if(!f?.method||!f?.length||!f?.colors||f.total<1)return null;
 const n=s.corpusLength,c=s.corpus,l=f.length,x=split(s),rev=f.method.endsWith('Mirror'),col=!f.method.startsWith('number'),anchor=f.method.startsWith('anchor');
 const m=matches(s,rev,col,x),counts=Array(15).fill(0);
 for(let len=m.max;len>=l;len--)for(let j=m.heads[len];j!==-1;j=m.links[j]){
  const at=rev?j-1:j+1,p=x.part(j);if(at<0||at>=n-l||c[at]===GAP||x.part(at)!==p)continue;
  if(anchor&&c[rev?j+l-1:j-l+1]!==c[n-l])continue;
  counts[c[at]]++;
 }
 const total=counts.reduce((a,b)=>a+b,0);
 // Exact audit against V211's selected formation, fail closed if any discrepancy.
 if(total!==f.total)return null;
 const byColor=[0,0,0];counts.forEach((v,i)=>byColor[C(i)]+=v);
 return counts.map((v,i)=>({number:i,count:v,observed:v/total,estimated:(f.colors.find(z=>z.color===NAMES[C(i)])?.estimated||0)/100*(v+1)/(byColor[C(i)]+(i===0?1:7))}));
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
export function whiteMinutes213(s,now=Date.now(),budget=3000000){
 const n=s.corpusLength,m=Math.min(s.runLength,n-1),x=split(s),empty={target:null,validated:false,reason:'Amostra insuficiente para horário do branco',rows:s.rows};
 if(m<2||x.trainEnd<3||x.hold<2)return empty;
 const group=groups(s,x),base=[Array(11).fill(0),Array(11).fill(0)],min=Math.max(25,Math.min(75,Math.ceil(Math.sqrt(s.rows)/6))),minV=Math.max(12,Math.ceil(min/3));
 const baseN=[Array(11).fill(0),Array(11).fill(0)];
 for(let rev=0;rev<2;rev++)for(let j=0;j<n;j++){
  if(x.part(j)!==0)continue;
  for(let k=1;k<=10;k++){const h=outcome(group,j,k,!!rev,n);if(h!==null){base[rev][k]+=h;baseN[rev][k]++;}}
 }
 for(let rev=0;rev<2;rev++)for(let k=1;k<=10;k++)base[rev][k]=(base[rev][k]+1)/(baseN[rev][k]+2);
 let work=0;const candidates=[],c=s.corpus;
 for(const method of METHODS){
  const rev=method.endsWith('Mirror'),col=!method.startsWith('number'),anchor=method.startsWith('anchor'),m=matches(s,rev,col,x),active=[];
  let chosen=null;
  for(let len=m.max;len>=2;len--){
   for(let j=m.heads[len];j!==-1;j=m.links[j])active.push(j);
   const a=Array.from({length:11},()=>({n:0,k:0,tn:0,tk:0,vn:0,vk:0,days:new Set(),vd:new Set()}));
   for(const j of active){if(anchor&&c[rev?j+len-1:j-len+1]!==c[n-len])continue;
    const p=x.part(j);if(p<0||j>=n-len||(rev&&j+len-1>=n-len))continue;
    for(let k=1;k<=10;k++){
     if(++work>budget)return {...empty,reason:'Análise extensa; sem estimativa parcial'};
     if(s.lastAt+k*60-now/1000<45)continue;
     const h=outcome(group,j,k,rev,n-len);if(h===null)continue;const v=a[k];v.n++;v.k+=h;
     if(p===0){v.tn++;v.tk+=h;if(h)v.days.add(x.d[j]);}else if(p===1){v.vn++;v.vk+=h;v.vd.add(x.d[j]);}
    }
   }
   const local=[];
   for(let k=1;k<=10;k++){
    const v=a[k],b=base[Number(rev)][k],low=wilson(v.tk,v.tn);
    if(baseN[Number(rev)][k]<100||v.tn<min||v.tk<5||v.days.size<3||low<=b)continue;
    local.push({method,length:len,offset:k,minute:s.lastAt+k*60,total:v.n,hits:v.k,trainTotal:v.tn,trainHits:v.tk,testTotal:v.vn,testHits:v.vk,testDays:v.vd.size,baseline:b,lower:low,learned:smooth(v.tk,v.tn,b),estimated:smooth(v.k,v.n,b)});
   }
   if(local.length)chosen=local.sort((a,b)=>(b.lower-b.baseline)-(a.lower-a.baseline)||b.trainTotal-a.trainTotal||a.offset-b.offset)[0];
  }
  if(chosen)candidates.push(chosen);
 }
 candidates.sort((a,b)=>a.length-b.length||(b.lower-b.baseline)-(a.lower-a.baseline)||b.trainTotal-a.trainTotal||a.method.localeCompare(b.method));
 const f=candidates[0];if(!f)return {...empty,reason:'Nenhum minuto superou a referência de aprendizado'};
 const testLoss=loss(f.learned,f.testHits,f.testTotal),baseLoss=loss(f.baseline,f.testHits,f.testTotal);
 const validated=f.testTotal>=minV&&f.testDays>=2&&f.testHits>=3&&f.testHits/f.testTotal>f.baseline&&testLoss<baseLoss&&f.estimated>f.baseline;
 const seq=[];for(let i=Math.max(n-f.length,n-32);i<n;i++)seq.push(s.corpus[i]);return {...f,sequence:seq,validated,target:validated?'white':null,testLoss,baseLoss,reason:validated?'Minuto confirmado no teste histórico; sem garantia':'Minuto não confirmado nos dias reservados'};
}
export const generateColors213=s=>{const f=forecast211(s);return {forecast:f,numbers:numberEstimates213(s,f)}};
export const label213=k=>methodLabels211[k]||k||'formação';
