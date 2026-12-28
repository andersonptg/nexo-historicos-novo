// V221: descriptive, temporally ordered conditional frequencies, not gambling predictions.
// Historical windows always read chronologically, even when matching a reversed formation.
export const LIMIT=256;
const ALPH='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const color=n=>n===0?2:n<=7?0:1;
const parity=n=>n===0?2:n%2,range=n=>n===0?0:n<=3?1:n<=7?2:n<=10?3:4,mod3=n=>n===0?3:n%3;
const same=(a,b)=>+(a===b);
const signed=(a,b)=>b-a;
const abs=(a,b)=>Math.abs(b-a);
const sign=(a,b)=>Math.sign(b-a);
const sum=(a,b)=>a+b;
const cp=(a,b)=>+(color(a)===color(b));
const scalar=[
 ['number',n=>n],['color',color],['parity',parity],['range',range],['modulo3',mod3],['colorParity',n=>color(n)*3+parity(n)]
];
const pairs=[['difference',signed],['distance',abs],['direction',sign],['pairSum',sum],['repeatNumber',same],['repeatColor',cp]];
export const LABELS={
 number:'Números idênticos',numberMirror:'Números espelhados',color:'Cores idênticas',colorMirror:'Cores espelhadas',
 anchor:'Número inicial + cores',anchorLast:'Número final + cores',anchorBoth:'Números nas pontas + cores',
 mirrorAnchor:'Cores espelhadas + número inicial invertido',mirrorAnchorLast:'Cores espelhadas + número final invertido',mirrorAnchorBoth:'Cores espelhadas + ambas as pontas',
 parity:'Pares/ímpares (branco separado)',range:'Faixas numéricas',modulo3:'Restos da divisão por 3',colorParity:'Cores + paridade',
 difference:'Diferenças com sinal',distance:'Distâncias numéricas',direction:'Subidas, descidas e igualdade',pairSum:'Somas de pares consecutivos',repeatNumber:'Repetição entre vizinhas numéricas',repeatColor:'Mudanças/repetições de cor',
 colorCounts:'Composição de cores',windowSum:'Soma da formação',shape:'Mesma estrutura de números repetidos',shapeMirror:'Estrutura numérica espelhada',
 hour:'Mesma hora + última cor',minuteHour:'Mesmo minuto da hora + última cor',clock:'Mesmo horário + última cor',weekday:'Mesmo dia da semana + última cor',weekdayHour:'Dia da semana e hora + última cor',clockNumber:'Mesmo horário + último número',hourNumber:'Mesma hora + último número',whiteDistance:'Intervalo desde o último branco',colorStreak:'Comprimento da sequência de uma cor (8+ agrupado)',colorHour:'Formação de cores na mesma hora',colorClock:'Formação de cores no mesmo horário',colorMinute:'Formação de cores no mesmo minuto da hora',colorWeekday:'Formação de cores no mesmo dia da semana',colorWeekdayHour:'Formação de cores no dia e hora',numberHour:'Formação numérica na mesma hora',numberClock:'Formação numérica no mesmo horário',numberWeekday:'Formação numérica no mesmo dia da semana',mirrorColorHour:'Espelhamento de cores na mesma hora',mirrorNumberHour:'Espelhamento numérico na mesma hora'
};
for(const [name] of [...scalar,...pairs])if(!LABELS[name+'Mirror'])LABELS[name+'Mirror']=LABELS[name]+' · invertido';
const scalarMethods=scalar.flatMap(([name,fn])=>[{name,fn,mirror:false},{name:name+'Mirror',fn,mirror:true}]);
const pairMethods=pairs.flatMap(([name,fn])=>[{name,fn,mirror:false},{name:name+'Mirror',fn,mirror:true}]);
const contexts=['hour','minuteHour','clock','weekday','weekdayHour','clockNumber','hourNumber','whiteDistance','colorStreak'];
const timedPatterns=['colorHour','colorClock','colorMinute','colorWeekday','colorWeekdayHour','numberHour','numberClock','numberWeekday','mirrorColorHour','mirrorNumberHour'];
const patternMethods=[...scalarMethods,...pairMethods].map(x=>x.name).concat(['anchor','anchorLast','anchorBoth','mirrorAnchor','mirrorAnchorLast','mirrorAnchorBoth','shape','shapeMirror']);
const empty=()=>({n:0,days:new Set(),first:Array(15).fill(0),hits:Array.from({length:4},()=>[0,0,0]),byDay:new Map()});
const mapped=a=>({n:a.n,days:a.days.size,first:a.first,hits:a.hits});
// Packed cumulative-color mask for each confirmed successor. Compute once per
// segment instead of repeating the same four-stone scan for every match.
const preparedCache=new WeakMap();
function prepared(a){
 let out=preparedCache.get(a);if(out)return out;
 out=new Uint16Array(a.length);
 for(let i=0;i+3<a.length;i++){
  const b0=1<<color(a[i]),b1=b0|1<<color(a[i+1]),b2=b1|1<<color(a[i+2]),b3=b2|1<<color(a[i+3]);
  out[i]=b0|(b1<<3)|(b2<<6)|(b3<<9);
 }
 preparedCache.set(a,out);return out;
}
function addHits(h,m){
 const h0=h[0],h1=h[1],h2=h[2],h3=h[3];
 h0[0]+=m&1;h0[1]+=(m>>>1)&1;h0[2]+=(m>>>2)&1;
 h1[0]+=(m>>>3)&1;h1[1]+=(m>>>4)&1;h1[2]+=(m>>>5)&1;
 h2[0]+=(m>>>6)&1;h2[1]+=(m>>>7)&1;h2[2]+=(m>>>8)&1;
 h3[0]+=(m>>>9)&1;h3[1]+=(m>>>10)&1;h3[2]+=(m>>>11)&1;
}
function record(a,n,mask,day,seen,numDay=false){
 a.n++;if(a.lastDay!==day){a.days.add(day);a.lastDay=day;}a.first[n]++;addHits(a.hits,mask);
 if(seen){
  let d=a.lastDayRecord;
  if(!d||a.recordDay!==day){d=a.byDay.get(day);if(!d)a.byDay.set(day,d={n:0,hits:Array.from({length:4},()=>[0,0,0])});a.lastDayRecord=d;a.recordDay=day;}
  d.n++;if(numDay){if(!d.first)d.first=Array(15).fill(0);d.first[n]++;}addHits(d.hits,mask);
 }
}
function combined(groups){return {n:groups.reduce((n,a)=>n+a.n,0),days:new Set(groups.flatMap(a=>[...a.days])).size,first:Array.from({length:15},(_,i)=>groups.reduce((n,a)=>n+a.first[i],0)),hits:Array.from({length:4},(_,h)=>Array.from({length:3},(_,c)=>groups.reduce((n,a)=>n+a.hits[h][c],0)))};}
function bounds(k,n,z=2.576){if(!n)return [0,1];const p=k/n,d=1+z*z/n,m=p+z*z/(2*n),w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return [Math.max(0,(m-w)/d),Math.min(1,(m+w)/d)];}
function lower(k,n){return bounds(k,n)[0];}
const clockFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function clock(epoch){const p=Object.fromEntries(clockFmt.formatToParts(new Date(epoch*1000)).map(x=>[x.type,x.value]));return {day:p.year+'-'+p.month+'-'+p.day,minute:+p.hour*60+ +p.minute};}
const weekday=d=>new Date(d+'T00:00:00Z').getUTCDay();
export function segments221(days,gaps=[]){
 const out=[],cut=new Set(gaps);let prev=0;
 for(const d of [...days].sort((a,b)=>a.day.localeCompare(b.day))){
  for(const r of [...d.runs].sort((a,b)=>a.seq-b.seq)){
   if(!/^[0-9a-e]+$/.test(r.n)||!Number.isSafeInteger(r.seq)||r.seq<=prev||!Number.isSafeInteger(r.first)||!Number.isSafeInteger(r.last)||typeof r.t!=='string'||r.t.length!==r.n.length||r.t[0]!=='0')throw Error('Arquivo temporal inválido');
   const a=Uint8Array.from(r.n,x=>parseInt(x,16)),times=new Float64Array(a.length),minutes=new Uint16Array(a.length);
   let ts=r.first,s=0,local=clock(ts);
   if(local.day!==d.day)throw Error('Data do arquivo não corresponde ao horário registrado');
   for(let i=0;i<a.length;i++){
    const dt=ALPH.indexOf(r.t[i]);if(dt<0||dt>60)throw Error('Intervalo temporal inválido');
    const old=ts;ts+=dt;times[i]=ts;
    // Timezone conversion once per timestamp minute (the archive is minute precision).
    if(Math.floor(old/60)!==Math.floor(ts/60))local=clock(ts);
    if(local.day!==d.day)throw Error('Data do arquivo não corresponde ao horário registrado');
    minutes[i]=local.minute;
   }
   if(ts!==r.last)throw Error('Último horário incompatível');
   const push=end=>{out.push({day:d.day,seq:r.seq+s,a:a.slice(s,end),times:times.slice(s,end),minutes:minutes.slice(s,end)});s=end;};
   for(let i=0;i<a.length-1;i++)if(cut.has(r.seq+i))push(i+1);
   push(a.length);prev=r.seq+a.length-1;
  }
 }
 return out;
}
const distanceBucket=n=>n<=4?n:n<=8?5:n<=16?6:n<=32?7:n<=64?8:9;
const streakBucket=n=>Math.min(n,8);
function contextState(a){
 const white=new Int32Array(a.length),streak=new Uint16Array(a.length);
 let last=-1,run=0,old=-1;
 for(let i=0;i<a.length;i++){const c=color(a[i]);run=c===old?run+1:1;old=c;streak[i]=streakBucket(run);if(a[i]===0)last=i;white[i]=last<0?-1:distanceBucket(i-last);}
 return {white,streak};
}
// Windows require a preceding and following confirmed minute within the SAME continuous segment.
// Each day contributes at most once per clock interval, regardless of number of stones.
function clockWindows(segs,split,liveDay,minute){
 const windows=Array.from({length:4},(_,i)=>({start:minute+1+i*2,end:minute+2+i*2,train:{n:0,k:0},test:{n:0,k:0},all:{n:0,k:0}})).filter(w=>w.end<1440);
 const perDay=new Map();
 for(const s of segs){if(s.day>=liveDay)continue;let day=perDay.get(s.day);if(!day)perDay.set(s.day,day={eligible:new Uint8Array(1440),white:new Uint8Array(1440),bad:new Uint8Array(1440)});
  // Only count interior minutes with observed records on both sides, with no gaps.
  const m=s.minutes;if(m.length<3)continue;
  for(let i=0;i<m.length;i++){const v=m[i];if(v>m[0]&&v<m.at(-1)){day.eligible[v]=1;if(s.a[i]===0)day.white[v]=1;}}
  // Segment boundary minutes may be partial and never establish a full window.
  day.bad[m[0]]=1;day.bad[m.at(-1)]=1;
 }
 const base={train:{n:0,k:0},test:{n:0,k:0}};
 for(const [day,d] of perDay){const p=day<split?'train':'test';const ok=i=>d.eligible[i]&&!d.bad[i];
  for(let i=0;i<1439;i+=2)if(ok(i)&&ok(i+1)){base[p].n++;base[p].k+=+(d.white[i]||d.white[i+1]);}
  for(const w of windows)if(ok(w.start)&&ok(w.end)){const hit=+(d.white[w.start]||d.white[w.end]);w[p].n++;w[p].k+=hit;w.all.n++;w.all.k+=hit;}
 }
 const ranked=windows.filter(w=>w.train.n>=20).sort((a,b)=>lower(b.train.k,b.train.n)-lower(a.train.k,a.train.n)||a.start-b.start),pick=ranked[0];
 const b=base.test,benchmark=b.n?b.k/b.n:null;
 return {windows,base,selected:pick?{...pick,benchmark,validated:pick.test.n>=8&&b.n>=100&&lower(pick.test.k,pick.test.n)>bounds(b.k,b.n)[1]}:null};
}
// V224 opt-in temporal families: only the minutes actually recorded, in Brasília.
export const TIME_SCOPES224=[
 {id:'exact',label:'Mesmo horário',match:(t,m)=>t===m},
 {id:'recent',label:'Mesmo horário e 3 min anteriores',match:(t,m)=>t<=m&&t>=m-3},
 {id:'hour',label:'Mesma hora',match:(t,m)=>Math.floor(t/60)===Math.floor(m/60)},
 {id:'minute',label:'Mesmo minuto em horas anteriores',match:(t,m)=>t<m&&t%60===m%60},
 {id:'mirror',label:'Minuto espelhado na mesma hora',match:(t,m)=>{const x=m%60,r=x%10*10+Math.floor(x/10);return r<60&&r!==x&&Math.floor(t/60)===Math.floor(m/60)&&t%60===r;}}
];
export function analyze221(days,gaps=[],options={}){
 const segs=options.segments??segments221(days,gaps),live=segs.at(-1);if(!live?.a.length)return null;
 const tail=Array.from(live.a.slice(-LIMIT)),L=tail.length,last=tail.at(-1),headSeq=live.seq+live.a.length-1,liveDay=live.day,minute=live.minutes.at(-1),liveCtx=contextState(live.a),wd=weekday(liveDay);
 const dates=[...new Set(segs.map(s=>s.day))],past=dates.filter(d=>d<liveDay),split=past[Math.max(1,Math.floor(past.length*.8))]||liveDay;
 const all=Object.create(null),encounter=[],base=[empty(),empty(),empty()],baseEv=[empty(),empty(),empty()];
 // Optional V230 families. Older versions keep exactly their own methods and limits.
 const expand=(xs=[])=>xs.flatMap(({name,fn})=>[{name,fn,mirror:false,extra:true},{name:name+'Mirror',fn,mirror:true,extra:true}]);
 const newScalar=expand(options.extraScalars),newPair=expand(options.extraPairs),scalars=[...scalarMethods,...newScalar],pairwise=[...pairMethods,...newPair];
 const newNames=[...newScalar,...newPair].map(x=>x.name),patterns=[...patternMethods,...newNames];
 const scalarTables=scalars.map(m=>{
  const table=Array.from({length:15},(_,n)=>m.fn(n)),target=tail.map(n=>table[n]);
  return {...m,table,target};
 });
 const pairTables=pairwise.map(m=>{
  const table=Array.from({length:225},(_,i)=>m.fn(Math.floor(i/15),i%15)),target=[];
  for(let k=0;k<L-1;k++){const a=tail[k],b=tail[k+1];target[k]=table[(m.mirror?b*15+a:a*15+b)];}
  return {...m,table,target};
 });
 const methodLabels={...LABELS};
 for(const {name,label} of [...(options.extraScalars||[]),...(options.extraPairs||[])]){methodLabels[name]=label;methodLabels[name+'Mirror']=label+' · invertido';}
 const extraLimit=16;

 const time=options.timeAnalysis===true,extra=options.extraTime226||[],scopeData=time?[...TIME_SCOPES224,...extra].map(x=>({...x,raw:[empty(),empty(),empty()],ev:[empty(),empty()],next:0})):[],timeMethods=new Set([...patterns,'windowSum','colorCounts']),maxTimed=Math.min(32,L);
 let scopeAt=null,packed=null;
 // V226: compare the actual sequence of minute transitions. Relative timings
 // are mirrored together with the stones, never with their following outcomes.
 const aligned=(s,at,k,method)=>{
  const mirror=method.endsWith('Mirror')||method.startsWith('mirrorAnchor'),a=live.minutes,b=s.minutes,L=a.length;
  for(let j=1;j<k;j++){
   const d=mirror?a[L-j]-a[L-j-1]:a[L-k+j]-a[L-k+j-1];
   if(b[at-k+j]-b[at-k+j-1]!==d)return false;
  }
  return true;
 };

 const reference=v=>scopeData.find(x=>x.id===v.scope)?.ev||baseEv;
 const oldScopes={clock:'exact',clockNumber:'exact',colorClock:'exact',numberClock:'exact',hour:'hour',hourNumber:'hour',colorHour:'hour',numberHour:'hour',mirrorColorHour:'hour',mirrorNumberHour:'hour'};

 const maxAggregate=Math.min(L,32),targetCounts=[],targetSums=[];let bag=[0,0,0],total=0;
 for(let k=1;k<=maxAggregate;k++){const n=tail[L-k];bag[color(n)]++;total+=n;targetCounts[k]=bag.slice();targetSums[k]=total;}
 const latestAllowed=headSeq-L;
 const observer=options.observe?.({segs,live,tail,split,latestAllowed,dates,headSeq,minute});
 function addOne(method,k,s,at,p,scope,observe){
  let bucket=all[method];if(!bucket){bucket=[];all[method]=bucket;}let v=bucket[k];
  if(!v){v={method,length:k,raw:[empty(),empty(),empty()],ev:[empty(),empty()],next:0,...(scope?{scope}: {})};bucket[k]=v;encounter.push(v);}
  record(v.raw[p],s.a[at],packed[at],s.day,false);
  // V225: deterministic, latest chronological historical occurrence, never
  // selected by its outcome. Store a pointer, not a duplicate of the stones.
  if(options.trace225&&p<2&&(!v.example||s.seq+at>v.example.s.seq+v.example.at))v.example={s,at};
  if(observe&&p<2&&k>=2)observer?.match(method,k,s,at,p);
  const start=s.seq+at-k,end=s.seq+at+3;
  if(p<2&&start>=v.next){v.next=end+1;record(v.ev[p],s.a[at],packed[at],s.day,true,time);}
 }
 function add(method,k,s,at,p){
  addOne(method,k,s,at,p,time?oldScopes[method]:undefined,true);
  if(time&&k>=2&&k<=maxTimed&&timeMethods.has(method)){
   const mask=scopeAt[at-1]||0;
   for(let rest=mask;rest;rest&=rest-1){const j=31-Math.clz32(rest&-rest);
    const id=scopeData[j].id;
    addOne('t224_'+id+'_'+method,k,s,at,p,id,false);
    if(options.align226&&aligned(s,at,k,method))addOne('a226_'+id+'_'+method,k,s,at,p,id,false);
   }
  }
 }
 const shapeMap=new Int8Array(15),reverseMap=new Int8Array(15);
 let rows=0;
 for(const s of segs){
  const a=s.a,part=s.day===liveDay?2:+(s.day>=split),end=Math.min(a.length-5,latestAllowed-s.seq-4),cs=contextState(a),dayOfWeek=weekday(s.day);rows+=a.length;packed=prepared(a);
  observer?.segment(s,part,end);
  if(time){
   scopeAt=new Uint16Array(a.length);let old=-1,mask=0;
   for(let i=0;i<a.length;i++){const m=s.minutes[i];if(m!==old){old=m;mask=0;for(let j=0;j<scopeData.length;j++)if(scopeData[j].match(m,minute,s.day,liveDay))mask|=1<<j;}scopeAt[i]=mask;}
  }

  for(let i=0;i<=end;i++){
   record(base[part],a[i+1],packed[i+1],s.day,false);if(part<2&&i%4===0)record(baseEv[part],a[i+1],packed[i+1],s.day,true,time);
   if(time)for(let mask=scopeAt[i];mask;mask&=mask-1){const j=31-Math.clz32(mask&-mask);
    const q=scopeData[j];record(q.raw[part],a[i+1],packed[i+1],s.day,false);
    if(part<2&&s.seq+i+1>=q.next){q.next=s.seq+i+5;record(q.ev[part],a[i+1],packed[i+1],s.day,true,true);}
   }
   // Scalar tokens: exact, mirrored, color, parity, ranges and combinations.
   for(const {name,table,target,mirror,extra} of scalarTables){
    const max=Math.min(L,extra?extraLimit:L,mirror?end-i+1:i+1);
    for(let k=1;k<=max;k++){
     const x=a[mirror?i+k-1:i-k+1],y=tail[L-k];if(table[x]!==target[L-k])break;if(k<2)continue;
     const at=mirror?i+k:i+1;add(name,k,s,at,part);
     if(k<=16&&(name==='number'||name==='color'||name==='numberMirror'||name==='colorMirror')){
      const tm=s.minutes[at-1],h=Math.floor(tm/60)===Math.floor(minute/60),week=dayOfWeek===wd;
      if(name==='color'){if(h)add('colorHour',k,s,at,part);if(tm===minute)add('colorClock',k,s,at,part);if(tm%60===minute%60)add('colorMinute',k,s,at,part);if(week)add('colorWeekday',k,s,at,part);if(week&&h)add('colorWeekdayHour',k,s,at,part);}
      if(name==='number'){if(h)add('numberHour',k,s,at,part);if(tm===minute)add('numberClock',k,s,at,part);if(week)add('numberWeekday',k,s,at,part);}
      if(name==='colorMirror'&&h)add('mirrorColorHour',k,s,at,part);
      if(name==='numberMirror'&&h)add('mirrorNumberHour',k,s,at,part);
     }
     if(name==='color'){const first=x===y,lastEq=a[i]===last;if(first)add('anchor',k,s,at,part);if(lastEq)add('anchorLast',k,s,at,part);if(first&&lastEq)add('anchorBoth',k,s,at,part);}
     if(name==='colorMirror'){const first=a[i]===last,lastEq=x===y;if(first)add('mirrorAnchor',k,s,at,part);if(lastEq)add('mirrorAnchorLast',k,s,at,part);if(first&&lastEq)add('mirrorAnchorBoth',k,s,at,part);}
    }
   }
   // Adjacent pairs; reverse means reverse the current formation, never the outcome.
   for(const {name,table,target,mirror,extra} of pairTables){
    const max=Math.min(L,extra?extraLimit:L,mirror?end-i+1:i+1);
    for(let k=2;k<=max;k++){
     const pair=mirror?a[i+k-2]*15+a[i+k-1]:a[i-k+1]*15+a[i-k+2];
     if(table[pair]!==target[L-k])break;
     add(name,k,s,mirror?i+k:i+1,part);
    }
   }
   // Isomorphic repeated-number structure: A B B C etc, including reversed structure.
   for(const mirror of [false,true]){
    const map=shapeMap.fill(-1),reverse=reverseMap.fill(-1);const max=Math.min(L,mirror?end-i+1:i+1);
    for(let k=1;k<=max;k++){const x=a[mirror?i+k-1:i-k+1],y=tail[L-k];if((map[x]>=0&&map[x]!==y)||(reverse[y]>=0&&reverse[y]!==x))break;map[x]=y;reverse[y]=x;if(k>=2)add(mirror?'shapeMirror':'shape',k,s,mirror?i+k:i+1,part);}
   }
   let counts=[0,0,0],suma=0;
   for(let k=1;k<=Math.min(maxAggregate,i+1);k++){const x=a[i-k+1];counts[color(x)]++;suma+=x;if(k>=2){const b=targetCounts[k];if(counts[0]===b[0]&&counts[1]===b[1]&&counts[2]===b[2])add('colorCounts',k,s,i+1,part);if(suma===targetSums[k])add('windowSum',k,s,i+1,part);}}
   const t=s.minutes[i],sameColor=color(a[i])===color(last),sameHour=Math.floor(t/60)===Math.floor(minute/60),sameMinute=t%60===minute%60,exactClock=t===minute,sameWeekday=dayOfWeek===wd;
   if(sameColor){if(sameHour)add('hour',1,s,i+1,part);if(sameMinute)add('minuteHour',1,s,i+1,part);if(exactClock)add('clock',1,s,i+1,part);if(sameWeekday)add('weekday',1,s,i+1,part);if(sameWeekday&&sameHour)add('weekdayHour',1,s,i+1,part);if(cs.streak[i]===liveCtx.streak.at(-1))add('colorStreak',1,s,i+1,part);}
   if(a[i]===last){if(sameHour)add('hourNumber',1,s,i+1,part);if(exactClock)add('clockNumber',1,s,i+1,part);}
   if(cs.white[i]>=0&&cs.white[i]===liveCtx.white.at(-1))add('whiteDistance',1,s,i+1,part);
   if(options.extraContexts)for(const x of observer?.contextMatches(i)||[])add(x.method,x.length,s,i+1,part);
  }
 }
 const items=encounter,full=v=>{
  const x=v.example,example=x?{day:x.s.day,sequence:Array.from(x.s.a.slice(x.at-v.length,x.at)),anchor:x.s.times[x.at-1],next:x.s.a[x.at],nextTime:x.s.times[x.at],nextSeq:x.s.seq+x.at}:null;
  return {method:v.method,length:v.length,sequence:tail.slice(-v.length),...(v.scope?{scope:v.scope}:{}),train:mapped(v.raw[0]),test:mapped(v.raw[1]),all:combined(v.raw),evidence:{train:mapped(v.ev[0]),test:mapped(v.ev[1])},...(options.trace225?{history:combined(v.raw.slice(0,2)),example}:{})};
 };
 // Pick a single candidate/target using the old period only. Evaluate once on reserved days.
 const choose=isWhite=>{
  const h=isWhite?3:0,rank=[];
  for(const v of items){if(options.eligible226&&!options.eligible226(v))continue;const e=v.ev[0];if(e.n<100||e.days.size<8)continue;const ref=reference(v)[0];
   for(const c of isWhite?[2]:(options.colorTargets||[0,1])){
    if(time&&(v.length<2||ref.n<100||e.hits[h][c]<=Math.max(...e.hits[h].filter((_,j)=>j!==c))))continue;
    const score=lower(e.hits[h][c],e.n)-(time?bounds(ref.hits[h][c],ref.n)[1]:0);
    if(!time||score>0)rank.push({v,c,score});
   }
  }
  rank.sort((a,b)=>b.score-a.score||b.v.ev[0].n-a.v.ev[0].n||b.v.length-a.v.length||a.v.method.localeCompare(b.v.method));
  if(!rank.length)return null;
  const {v,c}=rank[0],t=v.ev[1],b=reference(v)[1],benchmark=b.n?b.hits[h][c]/b.n:1,upper=bounds(b.hits[h][c],b.n)[1];
  const concordant=[...t.byDay.entries()].filter(([day,d])=>{const bd=b.byDay.get(day);return d.n>=3&&bd?.n&&d.hits[h][c]/d.n>bd.hits[h][c]/bd.n;}).length;
  let validated=t.n>=30&&t.days.size>=4&&concordant>=3&&lower(t.hits[h][c],t.n)>upper&&(!time||b.n>=50);
  if(options.strict&& !isWhite){
   const tr=v.ev[0],ref=reference(v)[0],raw=combined(v.raw);
   validated=validated&&lower(tr.hits[h][c],tr.n)>bounds(ref.hits[h][c],ref.n)[1]&&[tr,t,raw].every(z=>z.hits[h][c]>Math.max(...z.hits[h].filter((_,j)=>j!==c)));
  }
  const stability=options.validate227?.(v,reference(v),c,'color');
  if(stability)validated=validated&&stability.validated;
  return {...full(v),target:c,benchmark,validated,concordant,...(stability?{stability}:{}),...(time?{referenceTest:mapped(b)}:{}),criteria:{train:100,test:30}};
 };
 const labels=options.extraContexts||time||newNames.length?{...methodLabels,...options.extraContexts}:LABELS;
 if(time)for(const q of scopeData)for(const method of timeMethods){
  labels['t224_'+q.id+'_'+method]=methodLabels[method]+' · '+q.label;
  if(options.align226)labels['a226_'+q.id+'_'+method]=methodLabels[method]+' · ritmo de minutos · '+q.label;
 }
 const methods=Object.keys(labels);
 const modes=options.compact?[]:methods.map(method=>{const v=items.filter(x=>x.method===method).sort((a,b)=>b.length-a.length)[0];return v?full(v):null;});
 const tested=patternMethods.length*Math.max(0,L-1)+newNames.length*Math.max(0,Math.min(extraLimit,L)-1)+2*Math.max(0,maxAggregate-1)+contexts.length+timedPatterns.length*Math.max(0,Math.min(16,L)-1)+(options.extraContexts?(observer?.contextConfigurations||0):0)+(time?scopeData.length*((timeMethods.size-newNames.length)*Math.max(0,maxTimed-1)+newNames.length*Math.max(0,Math.min(maxTimed,extraLimit)-1))*(options.align226?2:1):0);
 const colorResult=choose(false),white=options.compact?null:choose(true);
 // When not enough independent observations exist, provide clearly labelled descriptive data only.
 // Descriptive fallback: prioritize real clock matches; select on training sample only,
 // without choosing the highest percentage in held-out observations.
 const order=['exact','recent','mirror','hour','minute'];
 const timedFallback=time?items.filter(v=>v.scope&&v.length>=2&&v.raw[0].n>=30&&v.raw[0].days.size>=8).sort((a,b)=>order.indexOf(a.scope)-order.indexOf(b.scope)||b.length-a.length||b.raw[0].n-a.raw[0].n||a.method.localeCompare(b.method))[0]:null;
 const fallback=timedFallback||items.filter(v=>v.method==='color'&&(time?v.raw[0].n:v.raw.reduce((n,a)=>n+a.n,0))>=30).sort((a,b)=>b.length-a.length)[0];
 const shown=colorResult||(fallback?{...full(fallback),target:0,validated:false,benchmark:baseEv[1].n?baseEv[1].hits[0][0]/baseEv[1].n:0,descriptiveOnly:true,concordant:0}:null);
 if(shown?.descriptiveOnly)shown.target=options.colorTargets?[...options.colorTargets].sort((a,b)=>shown.all.hits[0][b]-shown.all.hits[0][a]||a-b)[0]:shown.all.hits[0][1]>shown.all.hits[0][0]?1:0;
 return {version:221,head:{seq:headSeq,number:last,minute:live.times.at(-1)},tail:tail.slice(-12),rows,days:dates.length,from:dates[0],to:liveDay,split,limit:LIMIT,maxFormation:L,configurations:tested,matched:items.length,baseline:{train:mapped(base[0]),test:mapped(base[1]),all:combined(base)},color:shown,white,exact:modes.find(v=>v?.method==='number')||null,modes,labels,clock:options.compact?null:clockWindows(segs,split,liveDay,minute),...(options.numberFit?{numberCandidates:options.numberFit(items,baseEv,full,reference,colorResult)}:{}),...(observer?{jointWhite:observer.finish()}: {}),...(options.patternEvidence?{patterns:options.patternEvidence(items,full,labels)}:{}),...(time?{clockContext:{minute,scopes:scopeData.map(q=>({id:q.id,label:q.label,all:combined(q.raw.slice(0,2))}))}}:{})};
}
