// User-supplied fixed circular order; not independently verified as the operator's
// physical layout. Calculations below are historical comparisons only.
export const RING230=Object.freeze([2,13,3,12,4,0,11,5,10,6,9,7,8,1,14]);
const POS=Object.freeze(Array.from({length:15},(_,n)=>RING230.indexOf(n)));
const color=n=>n===0?2:n<=7?0:1,mod=n=>((n%15)+15)%15;
export const step230=(a,b)=>mod(POS[b]-POS[a]);
export const signed230=(a,b)=>{const d=step230(a,b);return d<=7?d:d-15;};
export const distance230=(a,b)=>Math.abs(signed230(a,b));
export const move230=(a,d)=>RING230[mod(POS[a]+d)];
const gcd=(a,b)=>b?gcd(b,a%b):a;
// 0 divided by a nonzero value is zero. Undefined divisions are never matches,
// including 0/0; NaN intentionally cannot equal itself in the comparator.
export function ratio230(a,b){if(!b)return NaN;const g=gcd(a,b);return (a/g)*16+b/g;}
const pair=(name,label,f)=>{const table=Array.from({length:225},(_,i)=>f(Math.floor(i/15),i%15));return {name,label,fn:(a,b)=>table[a*15+b]};};
const scalar=(name,label,f)=>{const table=Array.from({length:15},(_,n)=>f(n));return {name,label,fn:n=>table[n]};};
export const PAIRS230=[
 pair('mxProduct','Multiplicação de pedras',(a,b)=>a*b),
 pair('mxRatio','Divisão (razão exata reduzida)',ratio230),
 pair('mxQuotient','Quociente inteiro',(a,b)=>b?Math.floor(a/b):NaN),
 pair('mxRemainder','Resto da divisão',(a,b)=>b?a%b:NaN),
 pair('mxGcd','Máximo divisor comum',gcd),
 pair('mxLcm','Mínimo múltiplo comum',(a,b)=>a&&b?a*b/gcd(a,b):0),
 pair('mxSquareGap','Diferença de quadrados',(a,b)=>b*b-a*a),
 pair('mxSumMod','Soma módulo 15',(a,b)=>mod(a+b)),
 pair('mxDiffMod','Diferença módulo 15',(a,b)=>mod(b-a)),
 pair('wxStep','Deslocamento circular orientado',step230),
 pair('wxDistance','Distância mínima na roda',distance230),
 pair('wxSign','Sentido do menor deslocamento',(a,b)=>Math.sign(signed230(a,b))),
 pair('wxWhiteDelta','Variação da distância ao branco',(a,b)=>distance230(b,0)-distance230(a,0)),
 pair('wxWhiteApproach','Aproximação/afastamento do branco',(a,b)=>Math.sign(distance230(b,0)-distance230(a,0))),
 pair('wxReflection','Reflexo em torno da roda',(a,b)=>mod(POS[a]+POS[b])),
 pair('wxWhiteCross','Arco orientado cruza o zero',(a,b)=>+(step230(a,0)>0&&step230(a,0)<=step230(a,b))),
 pair('wxStepColor','Deslocamento circular + cor final',(a,b)=>step230(a,b)*3+color(b)),
];
export const SCALARS230=[
 scalar('wxWhiteDistance','Distância circular até o branco',n=>distance230(n,0)),
 scalar('wxWhiteSide','Lado do branco',n=>Math.sign(signed230(0,n))),
 scalar('wxPositionParity','Paridade da posição circular',n=>POS[n]%2),
 scalar('mxMod5','Resto módulo 5',n=>n%5),
 scalar('mxMod7','Resto módulo 7',n=>n%7),
 scalar('mxDigitSum','Soma dos dígitos',n=>n<10?n:1+n%10),
 scalar('mxPrime','Números primos, zero separado',n=>n===0?2:+[2,3,5,7,11,13].includes(n))
];
// Deterministic chosen example by training coverage / specificity. Test-day
// outcomes NEVER choose a visible pattern; all displayed frequencies observed.
export function evidenceMath230(items,full,labels){
 const modes=[['Roda · qualquer horário',/^wx/],['Roda · mesmo horário e ritmo',/^a226_exact_wx/],
 ['Matemática · qualquer horário',/^mx/],['Matemática · mesmo horário e ritmo',/^a226_exact_mx/],
 ['Roda · mesmo minuto em horas anteriores',/^a226_minute_wx/],['Matemática · mesmo minuto em horas anteriores',/^a226_minute_mx/],
 ['Roda · mesmo minuto espelhado',/^a226_mirror_wx/],['Matemática · mesmo minuto espelhado',/^a226_mirror_mx/]];
 return modes.flatMap(([group,regex])=>{
  const rank=items.filter(v=>regex.test(v.method)&&v.length>=2&&v.raw[0].n>0).sort((a,b)=>b.length-a.length||b.raw[0].days.size-a.raw[0].days.size||b.raw[0].n-a.raw[0].n||a.method.localeCompare(b.method));
  const v=rank.find(x=>x.raw[0].n>=30&&x.raw[0].days.size>=8)||rank[0];if(!v)return [];
  const f=full(v);return [{group,method:f.method,length:f.length,sequence:f.sequence,history:f.history,example:f.example,label:labels[v.method],limited:v.raw[0].n<30||v.raw[0].days.size<8}];
 });
}
// Independent descriptive circular offsets using the actual neighboring
// transitions in confirmed segments. No outcome crossing a gap or current day,
// no mixing different time cohorts, and no combining their percentages.
export function wheelOffsets230(segs){
 const live=segs.at(-1);if(!live?.a.length)return null;
 const end=live.a.length-1,last=live.a[end],minute=live.minutes[end],L=Math.min(8,end),tail=Array.from(live.a.slice(-L-1));
 const steps=tail.slice(1).map((b,i)=>step230(tail[i],b));
 const stats=new Map(),mk=(scope,k,mirrored)=>{const key=[scope,k,mirrored].join(':');if(!stats.has(key))stats.set(key,{scope,k,mirrored,n:0,days:new Set(),offsets:Array(15).fill(0),example:null});return stats.get(key);};
 const priority={exact:0,minute:1,any:2};
 const add=(x,s,i)=>{x.n++;x.days.add(s.day);x.offsets[step230(s.a[i],s.a[i+1])]++;x.example={s,i};};
 for(const s of segs){if(s.day>=live.day)continue;
  for(let i=1;i<s.a.length-1;i++){
   let direct=true,aligned=true;
   const scopes=['any'];if(s.minutes[i]===minute)scopes.push('exact');else if(s.minutes[i]%60===minute%60)scopes.push('minute');
   for(let k=1;k<=Math.min(L,i);k++){
    const step=step230(s.a[i-k],s.a[i-k+1]);
    direct&&=step===steps[L-k];
    aligned&&=s.minutes[i-k+1]-s.minutes[i-k]===live.minutes[end-k+1]-live.minutes[end-k];
    if(!direct)break;
    for(const scope of scopes){if(scope==='any'||aligned)add(mk(scope,k,false),s,i);}
   }
   // Every suffix has its own reversed orientation (not only the longest).
   // The interval sequence is reversed along with the movements.
   for(let k=1;k<=Math.min(L,i);k++){
    let match=true,reverseAligned=true;
    for(let j=0;j<k;j++){
     if(step230(s.a[i-j-1],s.a[i-j])!==mod(-steps[L-k+j])){match=false;break;}
     reverseAligned&&=s.minutes[i-j]-s.minutes[i-j-1]===live.minutes[end-k+j+1]-live.minutes[end-k+j];
    }
    if(match)for(const scope of scopes){if(scope==='any'||reverseAligned)add(mk(scope,k,true),s,i);}
   }
  }
 }
 const rank=[...stats.values()].sort((a,b)=>priority[a.scope]-priority[b.scope]||b.k-a.k||Number(a.mirrored)-Number(b.mirrored)||b.days.size-a.days.size||b.n-a.n);
 const x=rank.find(x=>x.n>=30&&x.days.size>=8)||rank[0];
 const report=x=>{if(!x)return null;const mapped=Array(15).fill(0);for(let d=0;d<15;d++)mapped[move230(last,d)]=x.offsets[d];
  const {s,i}=x.example;return {scope:x.scope,length:x.k+1,mirrored:x.mirrored,n:x.n,days:x.days.size,limited:x.n<30||x.days.size<8,offsets:x.offsets,mapped,example:{day:s.day,anchor:s.times[i],sequence:Array.from(s.a.slice(i-x.k,i+1)),next:s.a[i+1]}};};
 return {order:RING230,sequence:tail,steps:tail.slice(1).map((n,i)=>signed230(tail[i],n)),selected:report(x),exact:report(rank.find(q=>q.scope==='exact'&&q.n>=30&&q.days.size>=8)||rank.find(q=>q.scope==='exact'))};
}
