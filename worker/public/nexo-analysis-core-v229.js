import {makeAnalyzer227} from './nexo-analysis-core-v227.js?v=229';
import {transition228} from './nexo-analysis-core-v228.js?v=229';
const color=n=>n===0?2:n<=7?0:1;
const limit=16;
const stat=(method,label,k,tail,priority)=>({method,label,length:k,sequence:tail.slice(-k),priority,n:0,days:new Set(),first:Array(15).fill(0),counts:[0,0,0],example:null});
const mature=x=>x.n>=30&&x.days.size>=8;
function add(x,s,i,k){const n=s.a[i+1];x.n++;x.days.add(s.day);x.first[n]++;x.counts[color(n)]++;x.example={s,i,k};}
function report(x){
 if(!x?.n)return null;
 const max=Math.max(...x.counts),leaders=x.counts.flatMap((k,i)=>k===max?[i]:[]),target=leaders.length===1?leaders[0]:null;
 const nums=target===null?[]:x.first.map((k,i)=>({i,k})).filter(v=>color(v.i)===target).sort((a,b)=>b.k-a.k||a.i-b.i);
 const number=nums[0]?.k>0&&(nums.length===1||nums[0].k>nums[1].k)?nums[0].i:null;
 const {s,i,k}=x.example,example={day:s.day,sequence:Array.from(s.a.slice(i-k+1,i+1)),anchor:s.times[i],next:s.a[i+1],nextTime:s.times[i+1],nextSeq:s.seq+i+1};
 return {method:x.method,label:x.label,length:x.length,sequence:x.sequence,example,limited:!mature(x),target,number,leaders,history:{n:x.n,days:x.days.size,first:x.first,hits:[x.counts]},descriptiveOnly:true};
}
// Choose a historical cohort by predeclared specificity and sample coverage,
// NOT by the largest percentage among many searched sequences. Then show the
// actual leading color/number WITHIN that cohort. No current-day or gap leakage.
export function clockLeader229(segs){
 const live=segs.at(-1);if(!live?.a.length)return null;
 const end=live.a.length-1,last=live.a[end],minute=live.minutes[end],tail=Array.from(live.a.slice(-limit)),L=tail.length;
 const all=new Map();
 const make=(id,label,k,p)=>{const key=id+':'+k;if(!all.has(key))all.set(key,stat(id,label,k,tail,p));return all.get(key);};
 const exactAnchor=make('clockAnchor229','Mesmo número e mesmo horário',1,3),
 minAnchor=make('minuteAnchor229','Mesmo número e minuto da hora (horários diferentes)',1,6),
 numAnchor=make('numAnchor229','Mesmo número em qualquer horário',1,8),
 colorAnchor=make('colorAnchor229','Mesma última cor em qualquer horário',1,9);
 for(const s of segs){
  if(s.day>=live.day)continue;
  for(let i=0;i<s.a.length-1;i++){
   const x=s.a[i],t=s.minutes[i],clock=t===minute,minuteOfHour=t%60===minute%60&&t!==minute,eq=x===last,ceq=color(x)===color(last);
   if(ceq)add(colorAnchor,s,i,1);
   if(eq){add(numAnchor,s,i,1);if(clock)add(exactAnchor,s,i,1);else if(minuteOfHour)add(minAnchor,s,i,1);}
   if(!ceq&&!clock)continue;
   let en=true,ec=true,aligned=true;
   for(let k=1;k<=Math.min(L,i+1);k++){
    const a=s.a[i-k+1],b=tail[L-k];en&&=a===b;ec&&=color(a)===color(b);
    aligned&&=t-s.minutes[i-k+1]===minute-live.minutes[end-k+1];
    if(k>=2){
     if(en){add(make('exactNumber229','Sequência numérica idêntica · qualquer horário',k,4),s,i,k);if(clock&&aligned)add(make('clockNumber229','Números idênticos · mesmo horário e ritmo de minutos',k,0),s,i,k);}
     if(ec){
      if(eq)add(make('anchorColor229','Cores iguais + mesmo número final · qualquer horário',k,5),s,i,k);
      if(clock&&aligned&&eq)add(make('clockAnchorColor229','Cores iguais + mesmo número final e horário',k,1),s,i,k);
      if(clock&&aligned)add(make('clockColor229','Cores iguais · mesmo horário e ritmo de minutos',k,2),s,i,k);
      add(make('anyColor229','Sequência de cores igual · qualquer horário',k,7),s,i,k);
     }
    }
    if(!en&&!ec)break;
   }
   if(clock)for(let k=2;k<=Math.min(L,i+1);k++){
    let match=true;for(let j=0;j<k;j++){if(s.a[i-k+1+j]!==tail[L-1-j]){match=false;break;}
     if(j>0&&s.minutes[i-k+1+j]-s.minutes[i-k+j]!==live.minutes[end-j+1]-live.minutes[end-j]){match=false;break;}}
    if(match)add(make('clockMirror229','Números espelhados · mesmo horário e ritmo invertido',k,1),s,i,k);
   }
  }
 }
 const ranked=[...all.values()].filter(x=>x.n>0).sort((a,b)=>a.priority-b.priority||b.length-a.length||b.days.size-a.days.size||b.n-a.n||a.method.localeCompare(b.method));
 // Even when no cohort passes coverage, show the observations transparently,
 // not a model prediction. Exact clock single-stone is descriptive only.
 const chosen=ranked.find(mature)||ranked[0];
 return {selected:report(chosen),exact:report(exactAnchor),currentMinute:live.times[end],matched:ranked.length};
}
export function makeAnalyzer229(){
 const run=makeAnalyzer227({augment228:segs=>({transition:transition228(segs),clockLeader:clockLeader229(segs)})});
 return (days,gaps=[])=>{const r=run(days,gaps);return r?{...r,version:229}:null;};
}
