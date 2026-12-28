// Read-only public historical comparison. No Telegram, no private config, no stake advice.
// The 14 context fingerprints are derived from the existing jointWhite2144 analysis.
// Clock minute reversal (e.g. 23 -> 32) is an independent, predeclared comparison.
const color=n=>n===0?2:n<=7?0:1;
const LABELS=['Número final + dígito do minuto','Duas cores + dígito do minuto','Duas pedras + dígito do minuto','Soma de três + cor + dígito','Cores + distância do branco','Número + distância do branco','Número + posição no minuto','Soma de duas + posição no minuto','Cerco 4–X–11','Sucessora do 4','Antecessora do 11','Subtração após dupla igual','Soma do mesmo minuto','Formação de minutos por dígitos'];
const EXTENTS=[1,2,2,3,33,33,3,3,3,2,2,4,3,2];
const MODES=['minute','clock','mirrorMinute','mirrorClock'];
const TIME_LABELS={minute:'Mesmo minuto da hora',clock:'Mesmo horário',mirrorMinute:'Minuto invertido (dígitos)',mirrorClock:'Mesma hora e minuto invertido'};
const MAX_OFFSET=4,WHITE_FRESH=90;
export const CONTEXT_LABELS223=Object.fromEntries(LABELS.flatMap((label,i)=>[['ctx'+i+'d',label+' · contexto horário'],['ctx'+i+'m',label+' · minuto invertido']]));
const reverseMinute=m=>10*(m%10)+Math.floor(m/10);
const finiteInt=x=>Number.isSafeInteger(x);
function makeContext(s){
 const {a,minutes}=s,dist=new Uint8Array(a.length),ordinal=new Uint16Array(a.length),groupEnd=new Int32Array(a.length);let gap=32,ord=0;
 for(let i=0;i<a.length;i++){gap=a[i]===0?0:Math.min(32,gap+1);dist[i]=gap;ord=i>0&&minutes[i]===minutes[i-1]?ord+1:1;ordinal[i]=ord;}
 for(let i=a.length-1;i>=0;i--)groupEnd[i]=i+1<a.length&&minutes[i]===minutes[i+1]?groupEnd[i+1]:i;
 return {dist,ordinal,groupEnd};
}
function keys(s,ctx,i,normalizedMinute=s.minutes[i]%60){
 const a=s.a[i],b=i>=1?s.a[i-1]:null,d=i>=2?s.a[i-2]:null,e=i>=3?s.a[i-3]:null,dist=ctx.dist[i],run=i+1,o=ctx.ordinal[i],digit=normalizedMinute%10;
 const gap=dist===0?'0':dist<=3?'1-3':dist<=7?'4-7':dist<=15?'8-15':dist<=31?'16-31':'32+';
 // A boundary minute may be partial, or a white-distance may be unknown at a recovery gap.
 const known=dist<32||run>=33,ordinalKnown=s.minutes[i]!==s.minutes[0];
 return [String(a)+':'+digit,run>=2?color(b)+':'+color(a)+':'+digit:null,run>=2?b+':'+a+':'+digit:null,run>=3?(a+b+d)+':'+color(d)+':'+digit:null,
 run>=2&&known?color(b)+':'+color(a)+':'+gap:null,known?String(a)+':'+gap:null,ordinalKnown?String(a)+':'+o:null,run>=2&&ordinalKnown?(a+b)+':'+color(b)+':'+o:null,
 run>=3&&d===4&&a===11?String(b):null,run>=2&&b===4?String(a):null,run>=2&&a===11?String(b):null,
 run>=4&&d===b?String(e-a)+':'+digit:null,run>=2&&s.minutes[i]===s.minutes[i-1]?String(a+b)+':'+digit:null,
 run>=2&&a<=9&&b<=9?String(b)+':'+String(a)+':'+digit:null];
}
function relation(m,live){
 const h=Math.floor(m/60)===Math.floor(live/60),v=m%60,x=live%60,rev=reverseMinute(x),out=[];
 if(v===x){out.push('minute');if(h)out.push('clock');}
 // Palindromic digits are not another independent observation.
 if(rev<60&&rev!==x&&v===rev){out.push('mirrorMinute');if(h)out.push('mirrorClock');}
 return out;
}
function bound(k,n,z=2.576){if(!n)return [0,1];const p=k/n,d=1+z*z/n,m=p+z*z/(2*n),w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(m-w)/d),Math.min(1,(m+w)/d)];}
const stat=()=>({n:0,k:0,days:new Set(),last:-1});
function count(x,hit,day,start,end){if(start<=x.last)return;x.last=end;x.n++;x.k+=hit;x.days.add(day);}
const simple=x=>({n:x.n,k:x.k,days:x.days.size});
function prepWindows(s,c,i,allowed){
 const minute=s.minutes[i],out=[];
 // Only fully observed minute groups with a following boundary qualify.
 // For the current minute, only stones AFTER the completed formation count.
 let j=i+1;
 for(let h=0;h<=MAX_OFFSET;h++){
  const target=minute+h;if(target>=1440)break;
  while(j<s.a.length&&s.minutes[j]<target)j++;
  if(j>=s.a.length)break;
  let finish=j-1,hit=0;
  if(s.minutes[j]===target){
   finish=c.groupEnd[j];for(let z=j;z<=finish;z++)if(s.a[z]===0)hit=1;
  }else if(h!==0)break;
  const boundary=finish+1;
  if(boundary>=s.a.length||s.minutes[boundary]!==target+1||s.seq+boundary>allowed)break;
  out.push({h,hit,end:s.seq+boundary});
  // Report first white following the anchor; later windows are conditioned on no earlier white.
  if(hit)break;
  j=boundary;
 }
 return out;
}
function matches(liveKeys,histKeys){let mask=0,extent=0;for(let j=0;j<liveKeys.length;j++)if(liveKeys[j]!==null&&liveKeys[j]===histKeys[j]){mask|=1<<j;extent=Math.max(extent,EXTENTS[j]);}return {mask,extent};}
function compare(a,b){return b.score-a.score||b.train.n-a.train.n||b.length-a.length||a.h-b.h||a.method.localeCompare(b.method)||a.mode.localeCompare(b.mode);}
export function jointObserver222({live,split,latestAllowed,headSeq,minute}){
 const currentCtx=makeContext(live),liveKeys=keys(live,currentCtx,live.a.length-1),stats=new Map(),baseline=new Map();
 let active=null,lookup=null,contextMap=null;
 const rev=reverseMinute(minute%60),contextConfigurations=liveKeys.filter((key,i)=>key!==null&&live.a.length>=EXTENTS[i]).length*(rev<60&&rev!==minute%60?2:1);
 const mk=(map,id)=>{let v=map.get(id);if(!v){v={raw:[{n:0,k:0},{n:0,k:0}],ev:[stat(),stat()],mask:0};map.set(id,v);}return v;};
 const inc=(v,p,w,s,start,mask)=>{v.raw[p].n++;v.raw[p].k+=w.hit;count(v.ev[p],w.hit,s.day,start,w.end);if(p===0)v.mask|=mask;};
 return {
  contextConfigurations,contextMatches(i){return contextMap?.get(i)||[];},
  segment(s,p,end){
   active=s;lookup=new Map();contextMap=new Map();if(p>=2||end<0)return;
   const ctx=makeContext(s);
   for(let i=0;i<=end;i++){
    const modes=relation(s.minutes[i],minute);if(!modes.length)continue;
    const windows=prepWindows(s,ctx,i,latestAllowed);if(!windows.length)continue;
    const key=keys(s,ctx,i,modes[0].startsWith('mirror')?reverseMinute(s.minutes[i]%60):s.minutes[i]%60);
    const m=matches(liveKeys,key);
    for(const w of windows)for(const mode of modes){const b=mk(baseline,mode+':'+w.h);inc(b,p,w,s,s.seq+i,0);}
    if(m.mask){
     lookup.set(i,{m,modes,windows});
     const suffix=modes[0].startsWith('mirror')?'m':'d',extra=[];
     for(let j=0;j<LABELS.length;j++)if((m.mask&(1<<j))&&i+1>=EXTENTS[j]&&live.a.length>=EXTENTS[j])extra.push({method:'ctx'+j+suffix,length:EXTENTS[j]});
     if(extra.length)contextMap.set(i,extra);
    }
   }
  },
  match(method,k,s,at,p){
   if(s!==active||p>=2||k<2)return;
   const x=lookup?.get(at-1);if(!x)return;
   // Do not cross an unknown distance/context extent at the beginning of a run.
   const extent=Math.max(k,Math.min(x.m.extent,at));
   // One matching end round per method/length/time criterion; context fingerprints
   // are pooled with OR, never added or multiplied into a probability.
   for(const w of x.windows)for(const mode of x.modes){
    const id=method+':'+k+':'+mode+':'+w.h,v=mk(stats,id);inc(v,p,w,s,s.seq+at-extent,x.m.mask);
   }
  },
  finish(){
   const candidates=[];
   for(const [id,v] of stats){
    const [method,ks,mode,hs]=id.split(':'),length=+ks,h=+hs,train=v.ev[0],test=v.ev[1],b=baseline.get(mode+':'+h);
    if(!b||train.n<30||train.days.size<8||train.k<5||b.ev[0].n<100)continue;
    const low=bound(train.k,train.n)[0],upper=bound(b.ev[0].k,b.ev[0].n)[1],score=low-upper;
    if(score<=0)continue;
    candidates.push({method,length,mode,h,score,train:simple(train),test:simple(test),baseTrain:simple(b.ev[0]),baseTest:simple(b.ev[1]),all:{n:v.raw[0].n+v.raw[1].n,k:v.raw[0].k+v.raw[1].k},contexts:LABELS.filter((_,i)=>v.mask&(1<<i))});
   }
   candidates.sort(compare);
   // Single candidate selected on training only; no replacement using held-out results.
   const c=candidates[0],anchor=Math.floor(live.times.at(-1)/60)*60;
   if(!c)return {candidate:null,matchedConfigurations:stats.size,eligible:0,reason:'Sem combinação de formação, contexto e horário com amostra suficiente'};
   const {test,baseTest}=c,validated=test.n>=20&&test.days>=4&&test.k>=3&&baseTest.n>=50&&bound(test.k,test.n)[0]>bound(baseTest.k,baseTest.n)[1];
   const start=anchor+c.h*60,end=start+60;
   const proofStart=Math.max(0,live.a.length-Math.max(c.length,33)),anchorProof={seq:live.seq+proofStart,n:Array.from(live.a.slice(proofStart),n=>n.toString(16)).join(''),times:Array.from(live.times.slice(proofStart))};
   return {candidate:{...c,validated,start,end,showFrom:start-30,seq:headSeq,anchorMinute:live.times.at(-1),anchorDay:live.day,anchorProof,timeLabel:TIME_LABELS[c.mode],sequence:Array.from(live.a.slice(-c.length))},matchedConfigurations:stats.size,eligible:candidates.length,reason:validated?'Critério retrospectivo atendido':'Sem confirmação no período reservado'};
  }
 };
}
// Preserve a chosen, already validated anchor while newly confirmed stones
// remain continuous and no subsequent white has been observed. No stale replay.
const ALPH='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function verifyAnchor(w,head,day,gaps,now){
 if(!w?.validated||!head||!day||w.anchorDay!==day.day||!finiteInt(w.seq)||!finiteInt(head.seq)||head.seq<w.seq||!finiteInt(head.minute)||now-head.minute>150||head.minute-now>60||!finiteInt(w.start)||!finiteInt(w.end)||w.end!==w.start+60||w.showFrom!==w.start-30||now>=w.end||!finiteInt(w.anchorMinute)||w.start!==Math.floor(w.anchorMinute/60)*60+w.h*60||!Array.isArray(w.sequence)||w.sequence.length!==w.length||w.length<2)return false;
 const proof=w.anchorProof;if(!proof||!finiteInt(proof.seq)||typeof proof.n!=='string'||!Array.isArray(proof.times)||proof.n.length!==proof.times.length||proof.seq+proof.n.length-1!==w.seq||proof.seq>w.seq-w.length+1)return false;
 const first=proof.seq,r=day.runs.find(x=>x.seq<=first&&x.seq+x.n.length-1>=head.seq);
 if(!r||typeof r.t!=='string'||r.t.length!==r.n.length||gaps.some(g=>g>=first&&g<head.seq))return false;
 const a=first-r.seq,i=w.seq-r.seq,j=head.seq-r.seq;
 if(r.n.slice(a,i+1)!==proof.n||r.n.slice(i-w.length+1,i+1)!==w.sequence.map(n=>n.toString(16)).join('')||parseInt(r.n[j],16)!==head.number)return false;
 let t=r.first,anchor=null;
 for(let k=0;k<=j;k++){const dt=ALPH.indexOf(r.t[k]);if(dt<0||dt>60)return false;t+=dt;if(k>=a&&k<=i&&t!==proof.times[k-a])return false;if(k===i)anchor=t;}
 if(anchor!==w.anchorMinute||t!==head.minute)return false;
 // Once the target event has occurred, the pending observation is closed;
 // a white before the target minute also invalidates the conditional window.
 if(r.n.slice(i+1,j+1).includes('0'))return false;
 return true;
}
export function advanceWhite222(previous,result,day,gaps,now){
 const head=result?.head,next=result?.jointWhite?.candidate;
 for(const w of [previous,next])if(verifyAnchor(w,head,day,gaps,now))return {...w,verifiedSeq:head.seq};
 return null;
}
export function visibleWhite222(result,now){
 const w=result&&Object.hasOwn(result,'activeWhite')?result.activeWhite:result?.jointWhite?.candidate,head=result?.head;
 return !!(w?.validated&&head&&finiteInt(head.seq)&&(w.verifiedSeq??w.seq)===head.seq&&w.seq<=head.seq&&finiteInt(head.minute)&&finiteInt(w.start)&&finiteInt(w.end)&&finiteInt(w.showFrom)&&w.end===w.start+60&&w.showFrom===w.start-30&&now>=w.showFrom&&now<w.end&&now-head.minute<=WHITE_FRESH&&now>=head.minute-60);
}
