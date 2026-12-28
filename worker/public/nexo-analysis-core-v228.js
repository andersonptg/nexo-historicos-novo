import {makeAnalyzer227} from './nexo-analysis-core-v227.js?v=228';
const color=n=>n===0?2:n<=7?0:1;
const names=['Laranja','Preto','Branco'];
// Chronological transitions, including white. Never infer that a run must
// reverse, or that a following stone is due. Segment starts can be truncated.
function walk(s,visit){
 let c=-1,run=0,known=false,prev=-1,prevRun=0,prevKnown=false;
 for(let i=0;i<s.a.length;i++){
  const x=color(s.a[i]),before=c;if(i===0){c=x;run=1;continue;}
  const change=x!==c;
  if(change){prev=c;prevRun=run;prevKnown=known;c=x;run=1;known=true;}else run++;
  const detail=change?(prevKnown?'b:'+prev+':'+Math.min(prevRun,8)+':'+x:null):(known?'r:'+x+':'+Math.min(run,8):null),broad=(change?'b':'r')+':'+before+':'+x;
  const label=change?names[before]+' → '+names[x]+(prevKnown?' após '+(prevRun>=8?'8+':prevRun)+' pedra(s)':''):'Continuação de '+names[x]+(known?' · '+(run>=8?'8+':run)+' pedras':'');
  visit({i,change,broad,detail,label,run,prevRun});
 }
}
const stat=()=>({n:0,days:new Set(),counts:[0,0,0],first:Array(15).fill(0),example:null});
function add(v,s,x){const i=x.i,n=s.a[i+1];v.n++;v.days.add(s.day);v.counts[color(n)]++;v.first[n]++;v.example={day:s.day,time:s.times[i],sequence:Array.from(s.a.slice(Math.max(0,i-5),i+1)),next:n,nextTime:s.times[i+1]};}
export function transition228(segs){
 const live=segs.at(-1);if(!live?.a.length)return null;
 let current=null;walk(live,x=>current=x);
 if(!current||current.i!==live.a.length-1)return {kind:'insufficient',label:'Nova rodada · formação ainda curta',key:'short',n:0,days:0,counts:[0,0,0],first:Array(15).fill(0),example:null};
 const fine=stat(),broad=stat();
 for(const s of segs){if(s.day>=live.day)continue;walk(s,x=>{if(x.i>=s.a.length-1)return;if(current.detail&&x.detail===current.detail)add(fine,s,x);if(x.broad===current.broad)add(broad,s,x);});}
 const mature=v=>v.n>=30&&v.days.size>=8;
 const useFine=mature(fine)||!mature(broad)&&fine.n>0,chosen=useFine?fine:broad;
 return {kind:current.change?'change':'continue',label:current.label,key:useFine?current.detail:current.broad,match:useFine?'mesmo comprimento/ruptura':'mesma transição de cores',n:chosen.n,days:chosen.days.size,counts:chosen.counts,first:chosen.first,example:chosen.example,limited:!mature(chosen)};
}
export function makeAnalyzer228(){
 const run=makeAnalyzer227({augment228:segs=>({transition:transition228(segs)})});
 return (days,gaps=[])=>{const r=run(days,gaps);return r?{...r,version:228}:null;};
}
// Read-only latest round for opt-in background watch. Never accept anonymous
// rows or overwrite a newer confirmed head with an older snapshot.
export function canonicalHead228(data,now,previous=null){
 if(data?.game_id!=='blitz-double'||!Array.isArray(data.items)||data.ok===false)return null;
 let highest=null;const seen=new Set();
 for(const x of data.items){
  if(typeof x.id!=='string'||!x.id||seen.has(x.id)||!Number.isSafeInteger(x.seq)||x.seq<=0||!Number.isInteger(x.number)||x.number<0||x.number>14||!Number.isSafeInteger(x.minute_epoch)||x.minute_epoch>now/1000+60)return null;
  seen.add(x.id);if(!highest||x.seq>highest.seq)highest=x;
 }
 if(!highest||now/1000-highest.minute_epoch>90||previous&&highest.seq<previous.seq)return null;
 return {game:'blitz-double',seq:highest.seq,number:highest.number,minute_epoch:highest.minute_epoch};
}
