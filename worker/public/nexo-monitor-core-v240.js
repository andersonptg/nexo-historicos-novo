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
 for(let j=direct(id)?0:1,k=0;j<r.len;j++,k++){const v=fn(a[first+j-1],a[first+j]);if(v===null||v!==r.key[k])return false;}return true;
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
     for(const r of rules){if(i<r.len-1||p.seq+i<r.last||(r.scope==='minute'&&Math.abs(p.m[i]-live.minute)>1))continue;
      if(matches(a,i,r)){add(r[phase],p,i,d.day,3,r.len);r.last=p.seq+i+3;}
     }
    }
    if(i+6<a.length){if(i%6===0)add(refWhite[phase],p,i,d.day,6,1);
     if(sameWeekday&&Math.abs(p.m[i]-live.minute)<=1){
      if(p.seq+i>=white.last){add(white[phase],p,i,d.day,6,1);white.last=p.seq+i+6;}
      for(const r of whiteRules)if(i>=r.len-1&&p.seq+i>=r.last&&matches(a,i,r)){add(r[phase],p,i,d.day,6,r.len);r.last=p.seq+i+6;}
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
