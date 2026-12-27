// Descriptive conditional frequencies; all confirmed archive days, never past gaps.
export const LIMIT=256;
export const color219=n=>n===0?2:n<=7?0:1;
const METHODS=['number','color','anchor','numberMirror','colorMirror'];
const empty=()=>({n:0,days:new Set(),first:Array(15).fill(0),hits:Array.from({length:4},()=>[0,0,0])});
function record(a,arr,at,day){a.n++;a.days.add(day);a.first[arr[at]]++;let seen=0;for(let h=0;h<4;h++){seen|=1<<color219(arr[at+h]);for(let c=0;c<3;c++)if(seen&(1<<c))a.hits[h][c]++;}}
const mapped=a=>({n:a.n,days:a.days.size,first:a.first,hits:a.hits});
export function lower219(k,n){if(!n)return 0;const z=1.96,p=k/n;return (p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/(1+z*z/n);}
function combine(a,b){return {n:a.n+b.n,days:a.days.size+b.days.size,first:a.first.map((x,i)=>x+b.first[i]),hits:a.hits.map((r,h)=>r.map((x,c)=>x+b.hits[h][c]))};}
export function segments219(days,gaps){
 const out=[],cut=new Set(gaps);for(const d of [...days].sort((a,b)=>a.day.localeCompare(b.day))){
  for(const r of d.runs){if(!/^[0-9a-e]+$/.test(r.n)||!Number.isSafeInteger(r.seq))throw Error('Arquivo compacto inválido');
   const a=Uint8Array.from(r.n,x=>parseInt(x,16));let s=0;
   for(let i=0;i<a.length-1;i++)if(cut.has(r.seq+i)){out.push({day:d.day,seq:r.seq+s,a:a.slice(s,i+1),last:null});s=i+1;}
   out.push({day:d.day,seq:r.seq+s,a:a.slice(s),last:r.last});
  }
 }return out;
}
export function analyze219(days,gaps=[]){
 const segs=segments219(days,gaps),live=segs.at(-1);if(!live?.a.length)return null;
 const tail=Array.from(live.a.slice(-LIMIT)),L=tail.length,headSeq=live.seq+live.a.length-1;
 const dates=[...new Set(segs.map(s=>s.day))],split=dates[Math.max(1,Math.floor(dates.length*.8))]||'9999-12-31';
 const candidates=new Map(),base=[empty(),empty()];
 // No overlapping the current sequence or conditioning on an unresolved outcome.
 const latestAllowed=headSeq-L;
 const add=(m,k,s,at,part)=>{const id=m+':'+k;let v=candidates.get(id);if(!v){v={method:m,length:k,train:empty(),test:empty()};candidates.set(id,v);}record(part?v.test:v.train,s.a,at,s.day);};
 for(const s of segs){const a=s.a,part=+(s.day>=split),end=Math.min(a.length-5,latestAllowed-s.seq-4);
  for(let i=0;i<=end;i++){
   record(base[part],a,i+1,s.day);
   let exact=true,colors=true;
   for(let k=1;k<=Math.min(L,i+1)&&(exact||colors);k++){
    const x=a[i-k+1],y=tail[L-k];exact=exact&&x===y;colors=colors&&color219(x)===color219(y);
    if(k>=2){if(exact)add('number',k,s,i+1,part);if(colors){add('color',k,s,i+1,part);if(x===y)add('anchor',k,s,i+1,part);}}
   }
   exact=true;colors=true;
   for(let k=1;k<=Math.min(L,end-i+1)&&(exact||colors);k++){
    const x=a[i+k-1],y=tail[L-k];exact=exact&&x===y;colors=colors&&color219(x)===color219(y);
    if(k>=2){if(exact)add('numberMirror',k,s,i+k,part);if(colors)add('colorMirror',k,s,i+k,part);}
   }
  }
 }
 const full=v=>({method:v.method,length:v.length,sequence:tail.slice(-v.length),train:mapped(v.train),test:mapped(v.test),all:combine(v.train,v.test)});
 const all=[...candidates.values()].filter(v=>v.train.n+v.test.n>0),qualified=all.filter(v=>v.train.n>=100&&v.train.days.size>=8);
 const choose=white=>{
  const h=white?3:0,rank=[];
  for(const v of qualified)for(const c of white?[2]:[0,1])rank.push({v,c,score:lower219(v.train.hits[h][c],v.train.n)});
  rank.sort((a,b)=>b.score-a.score||b.v.train.n-a.v.train.n||b.v.length-a.v.length||METHODS.indexOf(a.v.method)-METHODS.indexOf(b.v.method));
  if(!rank.length)return null;
  const {v,c}=rank[0],t=v.test,b=base[1],benchmark=b.n?b.hits[h][c]/b.n:1;
  const validated=t.n>=30&&t.days.size>=3&&lower219(t.hits[h][c],t.n)>benchmark;
  return {...full(v),target:c,validated,benchmark,criteria:{train:100,test:30}};
 };
 const exact=all.filter(v=>v.method==='number').sort((a,b)=>b.length-a.length)[0];
 return {head:{seq:headSeq,number:tail.at(-1),minute:live.last},tail:tail.slice(-12),rows:segs.reduce((n,s)=>n+s.a.length,0),days:dates.length,from:dates[0],to:dates.at(-1),split,limit:LIMIT,baseline:{train:mapped(base[0]),test:mapped(base[1]),all:combine(...base)},color:choose(false),white:choose(true),exact:exact?full(exact):null,modes:METHODS.map(method=>{const v=all.filter(x=>x.method===method).sort((a,b)=>b.length-a.length)[0];return v?full(v):null;})};
}
