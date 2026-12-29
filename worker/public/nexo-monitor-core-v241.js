import {decodeDay239} from './nexo-validador-core-v239.js';
const col=n=>n===0?2:n<=7?0:1;
export const color240=col;
const ring=[2,13,3,12,4,0,11,5,10,6,9,7,8,1,14],pos=Array.from({length:15},(_,i)=>ring.indexOf(i));
const mod=n=>(n%15+15)%15;
const gcd=(a,b)=>b?gcd(b,a%b):a;
const methods=[
 ['number','Números idênticos',(a,b)=>b],
 ['color','Cores idênticas',(a,b)=>col(b)],
 ['mirror','Números invertidos',(a,b)=>b,true],
 ['colorMirror','Cores invertidas',(a,b)=>col(b),true],
 ['sum','Somas consecutivas',(a,b)=>a+b],
 ['diff','Diferenças consecutivas',(a,b)=>b-a],
 ['ratio','Razões reduzidas',(a,b)=>b?((a/gcd(a,b))*16+b/gcd(a,b)):null],
 ['product','Produtos consecutivos',(a,b)=>a*b],
 ['ring','Deslocamentos na roda',(a,b)=>mod(pos[b]-pos[a])],
 ['distance','Distâncias na roda',(a,b)=>Math.min(mod(pos[b]-pos[a]),mod(pos[a]-pos[b]))]
];
const iso=(d,delta)=>new Date(Date.parse(d+'T00:00:00Z')+delta*86400000).toISOString().slice(0,10);
const weekday=d=>new Date(d+'T00:00:00Z').getUTCDay();
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function local240(epoch){const p=Object.fromEntries(fmt.formatToParts(new Date(epoch*1000)).map(x=>[x.type,x.value]));return {day:p.year+'-'+p.month+'-'+p.day,minute:+p.hour*60+ +p.minute};}
export const headKey240=h=>h?[h.seq,h.number,h.minute_epoch].join(':'):'';
export const validHead240=h=>h?.game==='blitz-double'&&Number.isSafeInteger(h.seq)&&h.seq>0&&Number.isInteger(h.number)&&h.number>=0&&h.number<=14&&Number.isSafeInteger(h.minute_epoch)&&h.minute_epoch>1600000000;
export const fresh240=(h,now=Date.now())=>validHead240(h)&&now/1000-h.minute_epoch<=150&&h.minute_epoch-now/1000<=60;
export function decode240(doc,gaps){return {day:doc.day,parts:decodeDay239(doc,gaps).map(p=>({a:Uint8Array.from(p,r=>r.n),m:Uint16Array.from(p,r=>r.m),seq:p[0].seq}))};}
const direct=id=>['number','color','mirror','colorMirror'].includes(id);
function signature(seq,[id,,fn,reverse]){
 const a=reverse?[...seq].reverse():seq;
 const out=[];for(let i=direct(id)?0:1;i<a.length;i++){const v=fn(a[i-1],a[i]);if(v===null)return null;out.push(v);}return out;
}
function matches(a,i,r){
 const [id,,fn]=r.method,first=i-r.len+1;
 for(let j=r.len-1;j>=(direct(id)?0:1);j--){const v=fn(a[first+j-1],a[first+j]),k=j-(direct(id)?0:1);if(v===null||v!==r.key[k])return false;}return true;
}
// Group candidates by terminal feature; reject whole families before comparing
// complete formations. Every surviving comparison and sample is unchanged.
function buckets(rules){
 const groups=new Map();
 for(const r of rules){const id=r.method[0],fn=r.method[2];let g=groups.get(id);if(!g){g={fn,keys:new Map()};groups.set(id,g);}const k=r.key.at(-1);let a=g.keys.get(k);if(!a){a=[];g.keys.set(k,a);}a.push(r);}
 return [...groups.values()];
}
function visit(groups,p,i,day,phase,h,minute){
 if(i===0)return;
 for(const g of groups){
  const rs=g.keys.get(g.fn(p.a[i-1],p.a[i]));if(!rs)continue;
  for(const r of rs){if(i<r.len-1||p.seq+i<r.last||(r.scope==='minute'&&Math.abs(p.m[i]-minute)>1))continue;
   if(matches(p.a,i,r)){add(r[phase],p,i,day,h,r.len);r.last=p.seq+i+h;}
  }
 }
}
function stat(h){return {n:0,days:new Set(),first:Array(15).fill(0),colors:Array.from({length:h},()=>[0,0,0]),numbers:Array.from({length:h},()=>Array(15).fill(0)),example:null};}
function add(s,p,i,day,h,len){
 s.n++;s.days.add(day);s.first[p.a[i+1]]++;let cm=0,nm=0;
 for(let j=0;j<h;j++){const n=p.a[i+j+1];cm|=1<<col(n);nm|=1<<n;for(let c=0;c<3;c++)s.colors[j][c]+=+(!!(cm&(1<<c)));for(let x=0;x<15;x++)s.numbers[j][x]+=+(!!(nm&(1<<x)));}
 s.example={day,minute:p.m[i],sequence:Array.from(p.a.slice(i-len+1,i+1)),next:p.a[i+1]};
}
function pack(s){return {n:s.n,days:s.days.size,first:s.first,colors:s.colors,numbers:s.numbers,example:s.example};}
function bound(k,n,high=false){if(!n)return high?1:0;const z=2.576,p=k/n,d=1+z*z/n,mid=(p+z*z/(2*n))/d,w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return high?Math.min(1,mid+w):Math.max(0,mid-w);}
function leader(s){const v=s.colors[0];return v[0]===v[1]?null:v[0]>v[1]?0:1;}
function number(s,c){const a=s.first.map((k,n)=>({k,n})).filter(x=>col(x.n)===c).sort((a,b)=>b.k-a.k||a.n-b.n);return a[0].k>0&&a[0].k>a[1].k?a[0].n:null;}
function usable(s,min=45,days=5){return s.n>=min&&s.days.size>=days;}
function accepted(train,test,ref,c,h){
 return usable(train)&&usable(test,30,4)&&usable(ref,30,4)&&bound(test.colors[0][c],test.n)>bound(ref.colors[0][c],ref.n,true)&&bound(test.colors[h-1][c],test.n)>bound(ref.colors[h-1][c],ref.n,true);
}
export function locate240(days,h){
 if(!validHead240(h))return null;const l=local240(h.minute_epoch),d=days.find(d=>d.day===l.day),p=d?.parts.at(-1);
 if(!p||p.seq+p.a.length-1!==h.seq||p.a.at(-1)!==h.number||p.m.at(-1)!==l.minute)return null;
 return {d,p,minute:l.minute};
}
export function analyze240(days,h){
 const live=locate240(days,h);if(!live)return null;
 const prior=days.filter(d=>d.day<live.d.day).sort((a,b)=>a.day.localeCompare(b.day)),split=prior[Math.max(0,prior.length-Math.max(4,Math.ceil(prior.length*.25)))]?.day||live.d.day;
 const tail=Array.from(live.p.a.slice(-8)),rules=[];
 for(const len of [2,3,4,5,6,8])if(tail.length>=len)for(const method of methods){const key=signature(tail.slice(-len),method);if(key)for(const scope of ['all','minute'])rules.push({len,method,key,scope,train:stat(3),test:stat(3),last:-Infinity});}
 // Only the fixed, predeclared white temporal cohort is evaluated. Same weekday
 // and +/- 1 minute, comparing complete windows, regardless of whether it hit.
 const white={train:stat(6),test:stat(6),last:-Infinity};
 const whiteRules=rules.filter(r=>r.len<=4&&r.scope==='minute').map(r=>({...r,train:stat(6),test:stat(6),last:-Infinity}));
 const groups=buckets(rules),whiteGroups=buckets(whiteRules);
 const reference={train:stat(3),test:stat(3)},refWhite={train:stat(6),test:stat(6)};
 const weekStart=iso(live.d.day,-((weekday(live.d.day)+6)%7)),previousWeekStart=iso(weekStart,-7),lastWeek=iso(live.d.day,-7);
 const weekly={previous:[],current:[],sameDay:null,exactDays:0,comparableDays:0,margin:1};
 function minuteEvidence(d){const rows=d.parts.flatMap(p=>Array.from(p.a,(n,i)=>({n,m:p.m[i]}))).filter(x=>Math.abs(x.m-live.minute)<=1);
  const exact=rows.filter(x=>x.m===live.minute);return {day:d.day,exact:exact.filter(x=>x.n===0).length,near:rows.filter(x=>x.n===0).length,recorded:exact.length};
 }
 for(const d of prior){
  const phase=d.day<split?'train':'test',sameWeekday=weekday(d.day)===weekday(live.d.day);
  if(d.day>=previousWeekStart){const ev=minuteEvidence(d);(d.day<weekStart?weekly.previous:weekly.current).push(ev);if(d.day===lastWeek)weekly.sameDay=ev;}
  if(sameWeekday){const ev=minuteEvidence(d);if(ev.recorded){weekly.comparableDays++;if(ev.exact)weekly.exactDays++;}}
  for(const p of d.parts){
   const a=p.a;
   for(let i=0;i+1<a.length;i++){
    if(i+3<a.length){
     if(i%3===0)add(reference[phase],p,i,d.day,3,1);
     visit(groups,p,i,d.day,phase,3,live.minute);
    }
    if(i+6<a.length){if(i%6===0)add(refWhite[phase],p,i,d.day,6,1);
     if(sameWeekday&&Math.abs(p.m[i]-live.minute)<=1){
      if(p.seq+i>=white.last){add(white[phase],p,i,d.day,6,1);white.last=p.seq+i+6;}
      visit(whiteGroups,p,i,d.day,phase,6,live.minute);
     }
    }
   }
  }
 }
 const nowEvidence=minuteEvidence(live.d);weekly.current.push(nowEvidence);
 const candidates=rules.filter(r=>usable(r.train)&&leader(r.train)!==null);
 // Choose from TRAIN only; the held-out days never choose the rule or number.
 candidates.sort((a,b)=>bound(b.train.colors[0][leader(b.train)],b.train.n)-bound(a.train.colors[0][leader(a.train)],a.train.n)||b.len-a.len||b.train.n-a.train.n);
 const selected=candidates[0]||null;
 let colors=null;
 if(selected){const c=leader(selected.train),n=number(selected.train,c),s=selected.test;colors={target:c,number:n,sequence:tail.slice(-selected.len),label:selected.method[1]+(selected.scope==='minute'?' · minuto ±1':''),train:pack(selected.train),test:pack(s),validated:accepted(selected.train,s,reference.test,c,3),numberValidated:n!==null&&usable(s,30,4)&&bound(s.numbers[0][n],s.n)>bound(reference.test.numbers[0][n],reference.test.n,true)};}
 weekly.repeatPairs=weekly.current.filter(c=>c.exact>0&&weekly.previous.some(p=>p.day===iso(c.day,-7)&&p.exact>0)).length;
 const wc=whiteRules.filter(r=>usable(r.train)).sort((a,b)=>bound(b.train.colors[0][2],b.train.n)-bound(a.train.colors[0][2],a.train.n)||b.len-a.len)[0];
 const ws=wc||white;
 const w={target:2,number:0,sequence:tail.slice(-(wc?.len||Math.min(4,tail.length))),label:(wc?wc.method[1]+' · ':'')+'Mesmo dia da semana · minuto ±1',train:pack(ws.train),test:pack(ws.test),validated:!!weekly.sameDay?.near&&accepted(ws.train,ws.test,refWhite.test,2,6),weekly};
 return {head:h,days:prior.length,split,tail,colors,white:w,reference:pack(reference.test),referenceWhite:pack(refWhite.test)};
}
// Observation windows never replay a stale candidate and never cross a gap.
// A skipped update can be settled only from the confirmed contiguous archive.
export function advance240(cycle,days,h){
 if(!cycle||cycle.done)return cycle;
 const loc=locate240(days,h);
 if(!loc||loc.d.day!==cycle.day||loc.p.seq>cycle.start||h.seq<cycle.start)return {...cycle,done:true,reason:'lacuna'};
 const offset=cycle.start-loc.p.seq;
 if(loc.p.a[offset]!==cycle.anchor)return {...cycle,done:true,reason:'lacuna'};
 let count=0,hit=false,exact=false;
 for(let j=1;j<=cycle.limit&&offset+j<loc.p.a.length;j++){const n=loc.p.a[offset+j];count=j;exact||=n===cycle.number;if(col(n)===cycle.target){hit=true;break;}}
 return {...cycle,count,hit,exact,done:hit||count>=cycle.limit,reason:hit?'cor':count>=cycle.limit?'fim':''};
}
export function begin240(mode,r){const v=mode==='white'?r.white:r.colors;if(!v||!v.train.n||!v.test.n)return null;return {mode,day:local240(r.head.minute_epoch).day,start:r.head.seq,anchor:r.head.number,target:v.target,number:v.number,limit:mode==='white'?6:3,count:0,hit:false,exact:false,done:false,reason:'',candidate:v};}

// Convert the existing, durable, chronological generator index once per day.
// Current final continuous segment uses its real sequence anchor; historic
// parts need only a unique monotone index for non-overlapping windows.
export function makeIndexDays241(){
 let generation='',closed=new Map();
 return s=>{
  if(!s?.ready||!s.daySpans?.length||!Number.isSafeInteger(s.lastSeq)||!Number.isSafeInteger(s.corpusLength))return [];
  if(s.generation!==generation){generation=s.generation;closed.clear();}
  const out=[],keep=new Set(),n=s.corpusLength;
  for(let d=0;d<s.daySpans.length;d++){
   const {day,start}=s.daySpans[d],end=s.daySpans[d+1]?.start??n,current=d===s.daySpans.length-1;
   if(!Number.isInteger(start)||start<0||end>n||end<=start)throw Error('Índice temporal inválido');
   const cached=closed.get(day);
   if(!current&&cached?.start===start&&cached?.end===end){out.push(cached.value);keep.add(day);continue;}
   const parts=[];let begin=-1,prev=0;
   function finish(hi){
    if(begin<0)return;
    const first=s.ticks[begin],last=s.ticks[hi-1],lt=local240(first);
    if(lt.day!==day||local240(last).day!==day)throw Error('Data incompatível no índice');
    const a=s.corpus.slice(begin,hi),m=new Uint16Array(a.length);
    for(let j=0;j<a.length;j++){const minute=lt.minute+(s.ticks[begin+j]-first)/60;if(!Number.isInteger(minute)||minute<0||minute>1439||a[j]>14)throw Error('Pedra inválida no índice');m[j]=minute;}
    parts.push({a,m,seq:current&&hi===n?s.lastSeq-a.length+1:begin+1});begin=-1;
   }
   for(let i=start;i<end;i++){
    const a=s.corpus[i],t=s.ticks[i];
    if(a>14||!t){finish(i);prev=0;continue;}
    if(begin>=0&&(t<prev||t-prev>60))finish(i);
    if(begin<0)begin=i;
    prev=t;
   }
   finish(end);const value={day,parts};out.push(value);
   if(!current){closed.set(day,{start,end,value});keep.add(day);}
  }
  for(const k of closed.keys())if(!keep.has(k))closed.delete(k);
  return out;
 };
}
