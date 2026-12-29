// V234: compare conditional contexts on chronological, untouched days.
// This is a retrospective audit, not a rule for the roulette's next draw.
// Training maps are reused until the closed-day archive or its gaps change.
import {step230,ratio230} from './nexo-analysis-math-v230.js?v=232';
const color=n=>n===0?2:n<=7?0:1;
const mod=(n,m)=>((n%m)+m)%m;
const enc=(a,i,k,base=15,rev=false)=>{
 if(i+1<k)return NaN;let z=0;for(let j=0;j<k;j++){const n=a[i-(rev?j:k-1-j)];z=z*base+(base===3?color(n):n);}return z;
};
const steps=Int8Array.from({length:225},(_,n)=>step230(Math.floor(n/15),n%15));
const ratios=Float64Array.from({length:225},(_,n)=>ratio230(Math.floor(n/15),n%15));
const defs=[
 ['n1','Último número',1,(a,m,i)=>a[i]],
 ['n2','Dois números exatos',2,(a,m,i)=>enc(a,i,2)],
 ['n3','Três números exatos',3,(a,m,i)=>enc(a,i,3)],
 ['c2','Duas cores exatas',2,(a,m,i)=>enc(a,i,2,3)],
 ['c4','Quatro cores exatas',4,(a,m,i)=>enc(a,i,4,3)],
 ['c6','Seis cores exatas',6,(a,m,i)=>enc(a,i,6,3)],
 ['mn3','Espelhamento de três números',3,(a,m,i,w,r)=>enc(a,i,3,15,r),true],
 ['mc4','Espelhamento de quatro cores',4,(a,m,i,w,r)=>enc(a,i,4,3,r),true],
 ['hmn','Mesmo horário e número',1,(a,m,i)=>m[i]*15+a[i]],
 ['hmc','Mesmo horário e duas cores',2,(a,m,i)=>m[i]*9+enc(a,i,2,3)],
 ['minc3','Mesmo minuto da hora e três cores',3,(a,m,i)=>m[i]%60*27+enc(a,i,3,3)],
 ['minn2','Mesmo minuto da hora e dois números',2,(a,m,i)=>m[i]%60*225+enc(a,i,2)],
 ['sumc','Soma das duas pedras e cor final',2,(a,m,i)=>(a[i]+a[i-1])*3+color(a[i])],
 ['diffc','Diferença com cor final',2,(a,m,i)=>(a[i]-a[i-1])*3+color(a[i])],
 ['ratio','Fração reduzida e cor final',2,(a,m,i)=>ratios[a[i]*15+a[i-1]]*3+color(a[i])],
 ['minuteSum','Minuto + soma de pedras',2,(a,m,i)=>mod(m[i]+a[i]+a[i-1],60)*3+color(a[i])],
 ['wheel','Deslocamento circular e cor final',2,(a,m,i)=>steps[a[i-1]*15+a[i]]*3+color(a[i])],
 ['white','Distância do Branco e cor final',1,(a,m,i,w)=>w<0?NaN:Math.min(8,Math.floor(Math.log2(i-w+1)))*3+color(a[i])],
 ['whiteMinute','Distância em minutos do Branco e cor final',1,(a,m,i,w)=>w<0?NaN:Math.min(8,Math.floor(Math.log2(m[i]-m[w]+1)))*3+color(a[i])]
];
export const COLOR_CONTEXTS234=defs.length;
const ALPHA=40, MIN=40, MIN_DAYS=5;
const entry=()=>({n:0,first:new Uint32Array(15),x:new Uint32Array(3),days:0,lastDay:''});
function add(e,n,day){e.n++;e.first[n]++;e.x[color(n)]++;if(e.lastDay!==day){e.lastDay=day;e.days++;}}
function walk(segs,fn){for(const s of segs){let w=-1;for(let i=0;i<s.a.length-1;i++){if(s.a[i]===0)w=i;fn(s,i,w,s.a[i+1]);}}}
function build(segs){const base=entry(),maps=defs.map(()=>new Map());
 walk(segs,(s,i,w,next)=>{add(base,next,s.day);for(let k=0;k<defs.length;k++){const d=defs[k];if(i+1<d[2])continue;const z=d[3](s.a,s.minutes,i,w,false);if(!Number.isFinite(z))continue;let e=maps[k].get(z);if(!e)maps[k].set(z,e=entry());add(e,next,s.day);}});
 return {base,maps};
}
const mature=e=>e&&e.n>=MIN&&e.days>=MIN_DAYS;
const scores=()=>({n:0,brier:0,base:0,correct:0,baseCorrect:0,numCorrect:0,numBase:0,covered:0,days:0,wins:0,daily:new Map()});
function uniqueLeader(a){let best=-1,k=-1,tie=false;for(let j=0;j<a.length;j++){if(a[j]>k){k=a[j];best=j;tie=false;}else if(a[j]===k)tie=true;}return tie?null:best;}
function brier(p,c){return (p[0]-+(c===0))**2+(p[1]-+(c===1))**2+(p[2]-+(c===2))**2;}
function predictions(base,e){
 const pn=Array.from(base.first,k=>(k+1)/(base.n+15)),pc=[0,0,0];pn.forEach((v,j)=>pc[color(j)]+=v);
 if(!mature(e))return {pc,pn,covered:false};
 // one coherent number distribution; colors are aggregated from it
 const p=pn.map((v,j)=>(e.first[j]+ALPHA*v)/(e.n+ALPHA)),c=[0,0,0];p.forEach((v,j)=>c[color(j)]+=v);
 return {pc:c,pn:p,covered:true};
}
function evaluate(model,segs,indices){
 const base=model.base,prior=predictions(base,null),baselineColor=uniqueLeader(prior.pc),baselineN=uniqueLeader(prior.pn);
 const accum=indices.map(scores);if(!base.n)return accum;
 walk(segs,(s,i,w,next)=>{
  const c=color(next),b=brier(prior.pc,c);
  indices.forEach((k,j)=>{
   const d=defs[k],z=i+1>=d[2]?d[3](s.a,s.minutes,i,w,d[4]):NaN,e=model.maps[k].get(z),p=predictions(base,e),v=brier(p.pc,c),a=accum[j];
   a.n++;a.base+=b;a.brier+=v;a.covered+=+p.covered;a.correct+=+(uniqueLeader(p.pc)===c);a.baseCorrect+=+(baselineColor===c);
   a.numCorrect+=+(uniqueLeader(p.pn)===next);a.numBase+=+(baselineN===next);
   let day=a.daily.get(s.day);if(!day)a.daily.set(s.day,day={d:0,n:0});day.d+=b-v;day.n++;
  });
 });
 return accum.map(a=>{a.days=a.daily.size;a.wins=[...a.daily.values()].filter(x=>x.d>0).length;return a;});
}
function compact(a){return {n:a.n,days:a.days,wins:a.wins,coverage:a.n?a.covered/a.n:0,brier:a.n?a.brier/a.n:null,baseline:a.n?a.base/a.n:null,delta:a.n?(a.base-a.brier)/a.n:0,correct:a.correct,baseCorrect:a.baseCorrect,numCorrect:a.numCorrect,numBase:a.numBase};}
const passes=a=>a.n>=1000&&a.days>=4&&a.coverage>=.35&&a.delta>=.002&&a.wins>=Math.ceil(a.days*.7);
function fitted(segs){
 const dates=[...new Set(segs.map(x=>x.day))].sort(),cut1=dates[Math.floor(dates.length*.6)],cut2=dates[Math.floor(dates.length*.8)];
 const train=segs.filter(x=>x.day<cut1),select=segs.filter(x=>x.day>=cut1&&x.day<cut2),test=segs.filter(x=>x.day>=cut2);
 const model=build(train),checks=evaluate(model,select,defs.map((_,i)=>i)).map(compact);
 // Candidate locked using the first reservation; the last reservation cannot select another.
 const eligible=checks.map((x,i)=>({i,...x})).filter(passes).sort((a,b)=>b.delta-a.delta||a.i-b.i);
 const candidate=eligible[0]?.i??null,holdout=candidate===null?null:compact(evaluate(model,test,[candidate])[0]);
 const accepted=holdout!==null&&passes(holdout);
 return {trainDays:new Set(train.map(x=>x.day)).size,selectDays:new Set(select.map(x=>x.day)).size,testDays:new Set(test.map(x=>x.day)).size,cut1,cut2,candidate,accepted,holdout,checks,
  // After evaluation, fit only the selected model and prior on all closed dates.
  final:accepted?build(segs):null};
}
export function makeColorReview234(){
 let previous=[],cache=null;
 return segs=>{
  const live=segs.at(-1);if(!live?.a.length)return null;
  const closed=segs.filter(s=>s.day<live.day);
  if(!cache||closed.length!==previous.length||closed.some((s,i)=>s!==previous[i])){
   cache=fitted(closed);previous=closed;
  }
  const {candidate,accepted,holdout,checks,trainDays,selectDays,testDays,cut1,cut2,final}=cache;
  let current=null;
  if(accepted&&final){
   let w=-1,i=live.a.length-1;for(let j=i;j>=0;j--)if(live.a[j]===0){w=j;break;}
   const d=defs[candidate],z=i+1>=d[2]?d[3](live.a,live.minutes,i,w,d[4]):NaN,e=final.maps[candidate].get(z);
   if(mature(e)){
    const p=predictions(final.base,e);
    current={label:d[1],n:e.n,days:e.days,probabilities:p.pc,numberProbabilities:p.pn,counts:Array.from(e.x),first:Array.from(e.first),sequence:Array.from(live.a.slice(i-d[2]+1,i+1))};
   }
  }
  return {methods:defs.length,trainDays,selectDays,testDays,cut1,cut2,candidate:candidate===null?null:defs[candidate][1],accepted,holdout,current,checks:checks.map((x,i)=>({method:defs[i][1],...x}))};
 };
}
