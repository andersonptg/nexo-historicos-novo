// V244: causal endpoint cohorts. White within 1/2/3 is a separate event,
// never added to the next-round probability distribution used by V243.
import {color240 as color,locate240} from './nexo-monitor-core-v241.js';
const LENGTH=19,MAX=10;
let off=0;const alloc=n=>{const p=off;off+=n;return p;};
const GLOBAL=alloc(1),COLORS=alloc(3),STONE=alloc(15),
 PAIR=alloc(MAX*225),MIRROR=alloc(MAX*225),NEAR=alloc(225),
 COLORPAIR=alloc(MAX*9),HOUR=alloc(15*24),MINUTE=alloc(15*60),WEEK=alloc(15*7*24);
const SIZE=off,stoneKey=n=>STONE+n,nearKey=(a,b)=>NEAR+15*a+b;
const HYPOTHESIS=nearKey(4,11),THEORETICAL=1-(14/15)**3;
const names=['Laranja','Preto','Branco'];
const weekday=d=>new Date(d+'T00:00:00Z').getUTCDay();
function eachKey(a,i,m,w,fn){
 const b=a[i],c=color(b),hour=Math.floor(m/60);
 fn(GLOBAL);fn(COLORS+c);fn(stoneKey(b));fn(HOUR+24*b+hour);
 fn(MINUTE+60*b+m%60);fn(WEEK+168*b+w*24+hour);
 // Endpoints separated by 1..10 real rolls. Closed contexts are defined
 // exclusively by already confirmed stones, not by their successors.
 let seen=0,blocked=false;
 for(let k=1;k<=MAX&&k<=i;k++){
  const q=a[i-k],p=(k-1)*225,cc=(k-1)*9;
  fn(PAIR+p+15*q+b);fn(MIRROR+p+15*Math.min(q,b)+Math.max(q,b));
  fn(COLORPAIR+cc+3*color(q)+c);
  if(q===b)blocked=true;
  if(!blocked&&!(seen&(1<<q))){fn(nearKey(q,b));seen|=1<<q;}
 }
}
function table(){return {a:new Uint32Array(SIZE*LENGTH),days:new Uint32Array(SIZE),last:new Uint32Array(SIZE)};}
function add(t,k,n,firstWhite,day){
 const i=k*LENGTH;t.a[i]++;t.a[i+4+n]++;
 for(let h=1;h<=3;h++)if(firstWhite<=h)t.a[i+h]++;
 if(t.last[k]!==day){t.last[k]=day;t.days[k]++;}
}
function read(t,k){
 if(!t)return {n:0,hits:[0,0,0],next:Array(15).fill(0),days:0};
 const i=k*LENGTH,a=t.a;
 return {n:a[i],hits:[a[i+1],a[i+2],a[i+3]],next:Array.from(a.subarray(i+4,i+19)),days:t.days[k]};
}
function combine(...xs){const o={n:0,hits:[0,0,0],next:Array(15).fill(0),days:0};for(const x of xs){o.n+=x.n;o.days+=x.days;for(let i=0;i<3;i++)o.hits[i]+=x.hits[i];for(let i=0;i<15;i++)o.next[i]+=x.next[i];}return o;}
function subtract(a,b){return {n:a.n-b.n,hits:a.hits.map((x,i)=>x-b.hits[i]),next:a.next.map((x,i)=>x-b.next[i]),days:a.days};}
function pack(x){return {n:x.n,hits:x.hits,days:x.days};}
const rate=(x,k=2)=>x.n?x.hits[k]/x.n:null;
function bound(k,n,upper=false){if(!n)return upper?1:0;const z=2.576,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return upper?Math.min(1,m+w):Math.max(0,m-w);}
function dist(x,base){const p=base.next.map(k=>base.n?k/base.n:1/15),q=rate(base)??THEORETICAL;return {p:x.next.map((k,i)=>(k+24*p[i])/(x.n+24)),w:(x.hits[2]+24*q)/(x.n+24)};}
function loss(d,x){if(!x.n)return Infinity;return 1+d.p.reduce((s,p,i)=>s+p*p-2*p*x.next[i]/x.n,0)+d.w*d.w+(1-2*d.w)*x.hits[2]/x.n;}
function lead(a){if(!a.length)return null;const max=Math.max(...a),n=a.indexOf(max);return max&&a.lastIndexOf(max)===n?{number:n,hit:max}:null;}
function label(k){
 if(k===HYPOTHESIS)return '4 … 11 · sem 11 intermediário, até 10 pedras';
 if(k>=WEEK){const x=k-WEEK;return 'Pedra '+Math.floor(x/168)+' · dia da semana e hora';}
 if(k>=MINUTE){const x=k-MINUTE;return 'Pedra '+Math.floor(x/60)+' · minuto '+String(x%60).padStart(2,'0')+' da hora';}
 if(k>=HOUR){const x=k-HOUR;return 'Pedra '+Math.floor(x/24)+' · hora '+String(x%24).padStart(2,'0')+'h';}
 if(k>=COLORPAIR){const x=k-COLORPAIR,j=x%9;return names[Math.floor(j/3)]+' … '+names[j%3]+' · '+(1+Math.floor(x/9))+' casas de distância';}
 if(k>=NEAR){const x=k-NEAR;return Math.floor(x/15)+' … '+x%15+' · sem fechamento repetido, até 10 casas';}
 if(k>=MIRROR){const x=k-MIRROR,j=x%225;return Math.floor(j/15)+' ↔ '+j%15+' · '+(1+Math.floor(x/225))+' casas de distância';}
 if(k>=PAIR){const x=k-PAIR,j=x%225;return Math.floor(j/15)+' → '+j%15+' · '+(1+Math.floor(x/225))+' casas de distância';}
 if(k>=STONE)return 'Após a pedra '+(k-STONE);
 return 'Referência geral';
}
function empty(){return {profile:null,eleven:null,opener:null,windowRule:null,days:0,methods:8,contexts:SIZE-4};}
export function trainBoundary244(prior){
 const days=prior.slice().sort((a,b)=>a.day.localeCompare(b.day));if(days.length<18)return null;
 const hold=Math.max(5,Math.floor(days.length*.23)),sel=Math.max(5,Math.floor(days.length*.23)),fitEnd=days.length-hold-sel,testStart=days.length-hold;
 if(fitEnd<8)return null;
 const tabs=[table(),table(),table()];
 for(let d=0;d<days.length;d++){
  const q=days[d],w=weekday(q.day),t=tabs[d<fitEnd?0:d<testStart?1:2];
  for(const p of q.parts){const a=p.a;for(let i=0;i+3<a.length;i++){
   // Only a full, contiguous three-round window enters the denominator.
   const n=a[i+1],fw=n===0?1:a[i+2]===0?2:a[i+3]===0?3:4;
   eachKey(a,i,p.m[i],w,k=>add(t,k,n,fw,d+1));
  }}
 }
 const base=read(tabs[0],GLOBAL),dBase=dist(base,base);
 function describe(k,closer){
  const parts=tabs.map(t=>read(t,k)),compare=tabs.map(t=>subtract(read(t,COLORS+color(closer)),read(t,stoneKey(closer))));
  const [fit,selection,test]=parts,all=combine(...parts),ref=combine(...compare),[bFit,bSel,bTest]=compare;
  // Separate chronological test; fixed reference = other stones of the closing color.
  const eligible=fit.n>=100&&selection.n>=60&&test.n>=100&&test.days>=5;
  const validated=(k===stoneKey(11)||k===HYPOTHESIS)&&closer===11&&eligible&&rate(fit)>Math.max(rate(bFit)??1,THEORETICAL)&&rate(selection)>(rate(bSel)??1)&&
   bound(test.hits[2],test.n)>Math.max(THEORETICAL,bound(bTest.hits[2],bTest.n,true));
  const top=lead(fit.next);
  return {key:k,label:label(k),train:pack(fit),selection:pack(selection),test:pack(test),observed:pack(all),reference:pack(ref),testReference:pack(bTest),leader:top?{number:top.number,estimate:top.hit/fit.n}:null,validated,eligible};
 }
 // The white hypothesis is fixed in advance and does not choose the highest test percentage.
 const eleven=describe(stoneKey(11),11),opener=describe(HYPOTHESIS,11);
 return {predict(live){
  const p=live.p,i=p.a.length-1,n=p.a[i],keys=[];eachKey(p.a,i,p.m[i],weekday(live.d.day),k=>keys.push(k));
  // Explore all opening and closing stones and their spans, mirrors and time.
  // Select on the middle block only, with minimum coverage; test never ranks.
  let chosen=null,score=-Infinity;
  for(const k of keys){if(k<PAIR)continue;const f=read(tabs[0],k),s=read(tabs[1],k);if(f.n<100||s.n<60||s.days<4)continue;
   const gain=loss(dBase,s)-loss(dist(f,base),s);
   if(gain>score){score=gain;chosen=k;}
  }
  const exact=keys.includes(HYPOTHESIS),windowRule=n===11?(exact&&opener.train.n>=100&&opener.selection.n>=60?opener:eleven):null;
  return {profile:chosen===null?null:describe(chosen,n),eleven,opener,windowRule,days:days.length,methods:8,contexts:SIZE-4};
 }};
}
export function createBoundary244(){
 let refs=[],model=null;
 return (days,h)=>{
  const live=locate240(days,h);if(!live)return empty();
  const prior=days.filter(d=>d.day<live.d.day);
  if(prior.length!==refs.length||prior.some((d,i)=>d!==refs[i])){refs=prior;model=trainBoundary244(prior);}
  return model?model.predict(live):empty();
 };
}
export function remainingWhite244(rule,elapsed){
 const x=rule?.observed;if(!x?.n||!Array.isArray(x.hits)||elapsed<0||elapsed>=3)return null;
 const before=elapsed?x.hits[elapsed-1]:0,den=x.n-before;
 return den>0?{n:den,hit:x.hits[2]-before,rate:(x.hits[2]-before)/den}:null;
}
// Audit one time-limited observation per 11, using confirmed contiguous data.
// No bets, no Gale messages, no reopens, no simulated results.
export function advanceBoundary244(previous,result,analysis){
 const old=previous?.result?.boundary244,head=result.head,p=result.tracking?.parts?.at(-1);
 const audit={n:0,hit:0,miss:0,canceled:0,...old?.audit};let window=old?.window??null,last=old?.last??null;
 if(window){
  const i=window.anchor-p?.seq,elapsed=head.seq-window.anchor;
  const continuous=result.tracking?.day===window.day&&p&&Number.isSafeInteger(i)&&i>=0&&i<p.a.length&&p.a[i]===11&&p.seq+p.a.length-1===head.seq&&p.a.at(-1)===head.number&&elapsed>=0;
  if(!continuous){audit.canceled++;last={anchor:window.anchor,status:'canceled'};window=null;}
  else{
   const next=p.a.slice(i+1,i+1+Math.min(3,elapsed)),hit=next.indexOf(0);
   if(hit>=0||elapsed>=3){audit.n++;if(hit>=0)audit.hit++;else audit.miss++;last={anchor:window.anchor,status:hit>=0?'seen':'expired',house:hit>=0?hit+1:3};window=null;}
   else window={...window,elapsed,remaining:remainingWhite244(window.rule,elapsed)};
  }
 }
 const newHead=!previous?.result?.head||previous.result.head.seq<head.seq||!old;
 // A newer 11 may open a new observation only after the prior one ended.
 if(!window&&newHead&&head.number===11&&p?.a?.at(-1)===11&&analysis?.windowRule){
  const rule=analysis.windowRule;window={anchor:head.seq,day:result.tracking.day,elapsed:0,rule,remaining:remainingWhite244(rule,0)};
 }
 return {...analysis,window,audit,last};
}
