// Experimental conditional contexts over the user's confirmed public archive.
// One real successor per observed formation; no invented outcomes or arithmetic
// extrapolation. These families are descriptive, not automatic entry signals.
import {step230 as step,distance230 as distance,signed230 as signed} from './nexo-analysis-math-v230.js?v=232';
const stepTable=Int8Array.from({length:225},(_,i)=>step(Math.floor(i/15),i%15)),distanceZero=Int8Array.from({length:15},(_,i)=>distance(i,0)),signedTable=Int8Array.from({length:225},(_,i)=>signed(Math.floor(i/15),i%15));
const step230=(a,b)=>stepTable[a*15+b],distance230=(a,b)=>distanceZero[a],signed230=(a,b)=>signedTable[a*15+b];
const color=n=>n===0?2:n<=7?0:1,mod=(x,m)=>((x%m)+m)%m,gcd=(a,b)=>b?gcd(b,a%b):a;
const lengths=[2,3,4,5,6,8,12,16];
const labels=[
 'Soma dos números','Soma módulo 15','Soma alternada','Soma de quadrados','Produto módulo 15','Amplitude numérica','Mínimo e máximo',
 'Máximo divisor comum','Divisão da soma anterior pela última pedra','Resto da divisão da soma anterior pela última pedra',
 'Números distintos','Pares não brancos','Quantidade de brancos','Composição das cores','Repetições de números vizinhos','Mudanças de cor',
 'Caminho circular total','Deslocamento circular líquido','Número de aproximações do branco','Número de afastamentos do branco',
 'Extremos de distância ao branco','Mudanças de minuto','Tempo total observado da formação','Estrutura de direção circular',
 'Número final + soma modular','Número final + composição de cores','Cor final + distância circular percorrida',
 'Soma módulo 7','Produto módulo 7','Diferença entre primeira e última pedra','Razão entre última e primeira pedra','Repetição a duas casas','Repetição a três casas','Cores repetidas a duas casas','Maior bloco consecutivo de cor','Passos entre vizinhas da roda','Mesmo sentido em passos consecutivos','Passos circulares distintos','Número final + duração da formação'
];
const F=labels.length,scopes=['any','hour','minute','exact','aligned'],scopeLabels=['Qualquer horário','Mesma hora','Mesmo minuto em horas anteriores','Mesmo HH:MM','Mesmo HH:MM e ritmo de minutos'];
export const FAMILY_COUNT231=F;
const modProduct=(a,b)=>a*b%15;
const bits=n=>{let c=0;for(;n;n&=n-1)c++;return c;};
// Scalar signatures are window aggregates, never guessed next numbers.
// All arithmetic is bounded at 16 stones. Undefined division is NaN.
function visit(s,i,callback){
 const a=s.a,m=s.minutes,end=a[i],lastC=color(end);let sum=0,alt=0,squares=0,prod=1,min=15,max=0,div=0,mask=0,even=0,white=0,c0=0,c1=0,c2=0,repeats=0,changes=0,travel=0,net=0,approach=0,away=0,wdmin=8,wdmax=0,trans=0,dir=0,prod7=1,lag2=0,lag3=0,lagColor2=0,run=0,maxRun=0,prevColor=-1,neighbors=0,sameDirection=0,prevDirection=null,stepMask=0;
 let slot=0;
 for(let k=1;k<=Math.min(16,i+1);k++){
  const v=a[i-k+1],c=color(v),w=distance230(v,0);sum+=v;alt+=(k%2?1:-1)*v;squares+=v*v;prod=modProduct(prod,v);prod7=prod7*v%7;run=c===prevColor?run+1:1;prevColor=c;maxRun=Math.max(maxRun,run);min=Math.min(min,v);max=Math.max(max,v);div=gcd(div,v);mask|=1<<v;even+=+(v>0&&v%2===0);white+=+(v===0);c0+=+(c===0);c1+=+(c===1);c2+=+(c===2);wdmin=Math.min(wdmin,w);wdmax=Math.max(wdmax,w);
  if(k>=2){const b=a[i-k+2],d=signed230(v,b),bw=distance230(b,0);repeats+=+(v===b);changes+=+(c!==color(b));travel+=Math.abs(d);net+=d;approach+=+(bw<w);away+=+(bw>w);trans+=+(m[i-k+2]!==m[i-k+1]);dir=dir*3+Math.sign(d)+1;neighbors+=+(Math.abs(d)===1);const direction=Math.sign(d);sameDirection+=+(prevDirection!==null&&direction===prevDirection);prevDirection=direction;stepMask|=1<<step230(v,b);}
  if(k>=3){lag2+=+(v===a[i-k+3]);lagColor2+=+(c===color(a[i-k+3]));}if(k>=4)lag3+=+(v===a[i-k+4]);
  if(k!==lengths[slot])continue;
  const prev=sum-end,g=end?gcd(prev,end):0,comp=c0*289+c1*17+c2;
  const vals=[sum,mod(sum,15),alt,squares,prod,max-min,min*15+max,div,end?(prev/g)*16+end/g:NaN,end?prev%end:NaN,bits(mask),even,white,comp,repeats,changes,travel,net,approach,away,wdmin*8+wdmax,trans,m[i]-m[i-k+1],dir,end*15+mod(sum,15),end*4913+comp,lastC*113+travel,mod(sum,7),prod7,end-v,v?(end/gcd(end,v))*16+v/gcd(end,v):NaN,k>=3?lag2:NaN,k>=4?lag3:NaN,k>=3?lagColor2:NaN,maxRun,neighbors,k>=3?sameDirection:NaN,bits(stepMask),end*1440+(m[i]-m[i-k+1])];
  callback(slot,k,vals);slot++;
 }
}
const event=(s,i)=>{const n=s.a[i+1];let firstWhite=0;for(let h=1;h<=4;h++){if(!firstWhite&&s.a[i+h]===0)firstWhite=h;}return {n,c:color(n),firstWhite};};
const stat=()=>({n:0,first:new Int32Array(15),colors:new Int32Array(3),white:new Int32Array(4),days:0,lastDay:'',lastEnd:-1});
function inc(x,e,day){x.n++;x.first[e.n]++;x.colors[e.c]++;if(e.firstWhite)for(let h=e.firstWhite-1;h<4;h++)x.white[h]++;if(x.lastDay!==day){x.lastDay=day;x.days++;}}
const fresh=()=>({trainMatches:0,raw:stat(),blocks:[stat(),stat(),stat()],example:null});
function counts(x){return {n:x.n,days:x.days,first:Array.from(x.first),hits:[Array.from(x.colors)],white4:Array.from(x.white)};}
const unique=arr=>{const m=Math.max(...arr);const idx=arr.flatMap((k,i)=>k===m?[i]:[]);return idx.length===1?idx[0]:null;};
const topNumber=(a,c)=>{if(c===null)return null;const m=Array.from(a,(k,i)=>color(i)===c?k:-1),n=unique(m);return n!==null&&m[n]>0?n:null;};
const daysCut=days=>[days[Math.max(1,Math.floor(days.length*.7))]||'9999',days[Math.max(2,Math.floor(days.length*.85))]||'9999'];
const stage=(day,cuts)=>day<cuts[0]?0:day<cuts[1]?1:2;
const basis=(x,c,n)=>({n:x.n,k:c===null?null:x.colors[c],numberK:n===null?null:x.first[n],days:x.days});
function summarize(x,slot,f,scope,tail,baselines){
 if(!x.raw.n)return null;
 const k=lengths[slot],train=x.blocks[0],c=unique(Array.from(train.colors)),n=topNumber(train.first,c),scopeBase=baselines[scope],baseC=unique(Array.from(scopeBase[0].colors)),baseN=topNumber(scopeBase[0].first,baseC);
 const {s,i}=x.example,history=counts(x.raw);
 // The historical white curve is from the same cohort; unlike 1st-hit color
 // totals it is cumulative. No independent probabilities are multiplied.
 return {method:'context231_'+scopes[scope]+'_'+f+'_'+k,label:labels[f]+' · '+scopeLabels[scope],group:'Novos padrões · '+scopeLabels[scope],scope:scopes[scope],length:k,sequence:tail.slice(-k),history,limited:history.n<30||history.days<8,example:{day:s.day,anchor:s.times[i],sequence:Array.from(s.a.slice(i-k+1,i+1)),next:s.a[i+1],nextTime:s.times[i+1]},
 trial:{target:c,number:n,train:basis(train,c,n),reserved:x.blocks.slice(1).map(t=>basis(t,c,n)),baselineTarget:baseC,baselineNumber:baseN,baseline:scopeBase.slice(1).map(t=>basis(t,baseC,baseN)),experimental:true}};
}
// Count only matched context of today's formation, with two chronological
// reserved blocks. Training picks descriptions by sample size/specificity;
// held-out rates never choose a winner or activate a Telegram signal.
export function context231(segs){
 const live=segs.at(-1);if(!live?.a.length)return null;
 const idx=live.a.length-1,minute=live.minutes[idx],tail=Array.from(live.a.slice(-16)),target=[],possible=[];
 visit(live,idx,(slot,k,v)=>{target[slot]=v;possible[slot]=v.map(Number.isFinite);});
 const past=[...new Set(segs.filter(s=>s.day<live.day).map(s=>s.day))],cuts=daysCut(past);
 const states=Array.from({length:scopes.length},()=>Array.from({length:lengths.length},()=>Array.from({length:F},fresh)));
 const trainEligible=Array.from({length:scopes.length},()=>Array(lengths.length).fill(0));
 const baselines=Array.from({length:scopes.length},()=>[stat(),stat(),stat()]),allBaseline=stat();
 let tested=0;for(const p of possible)if(p)tested+=p.filter(Boolean).length*scopes.length;
 for(const s of segs){if(s.day>=live.day)continue;const p=stage(s.day,cuts);
  for(let i=0;i<s.a.length-4;i++){
   const t=s.minutes[i],exact=t===minute,e=event(s,i),active=[0];inc(allBaseline,e,s.day);
   if(Math.floor(t/60)===Math.floor(minute/60))active.push(1);
   if(!exact&&t%60===minute%60)active.push(2);
   if(exact)active.push(3,4);
   // Baseline at same actual time scope, non-overlapping outcome horizons.
   for(const z of active){const b=baselines[z][p];if(s.seq+i>b.lastEnd){inc(b,e,s.day);b.lastEnd=s.seq+i+4;}}
   if(i<1)continue;
   visit(s,i,(slot,k,v)=>{
    const ref=target[slot];if(!ref)return;
    let aligned=exact;
    if(exact)for(let j=1;j<k;j++)if(s.minutes[i-j+1]-s.minutes[i-j]!==live.minutes[idx-j+1]-live.minutes[idx-j]){aligned=false;break;}
    if(p===0)for(const z of active)if(z!==4||aligned)trainEligible[z][slot]++;
    for(let f=0;f<F;f++){if(v[f]!==ref[f])continue;for(const z of active){if(z===4&&!aligned)continue;const x=states[z][slot][f],b=x.blocks[p];if(p===0)x.trainMatches++;inc(x.raw,e,s.day);x.example={s,i};if(s.seq+i-k+1>b.lastEnd){inc(b,e,s.day);b.lastEnd=s.seq+i+4;}}}
   });
  }
 }
 const previews=[],rank=[];
 for(let z=0;z<scopes.length;z++){
  const found=[];for(let j=0;j<lengths.length;j++)for(let f=0;f<F;f++){const x=states[z][j][f];if(x.raw.n&&x.blocks[0].n)found.push({x,j,f,z});}
  found.sort((a,b)=>b.x.blocks[0].days-a.x.blocks[0].days||b.x.blocks[0].n-a.x.blocks[0].n||lengths[b.j]-lengths[a.j]||a.f-b.f);
  // Different window signatures may be equivalent; show one per scope.
  const informative=v=>v.x.trainMatches<=0.8*trainEligible[z][v.j];
  const selected=found.filter(v=>informative(v)&&v.x.blocks[0].n>=30&&v.x.blocks[0].days>=8).sort((a,b)=>lengths[b.j]-lengths[a.j]||b.x.blocks[0].days-a.x.blocks[0].days||b.x.blocks[0].n-a.x.blocks[0].n||a.f-b.f)[0]||found.find(informative)||found[0];
  if(selected){const {x,j,f,z}=selected,p=summarize(x,j,f,z,tail,baselines);p.informative=informative(selected);previews.push(p);if(p.informative&&!p.limited&&p.trial.train.n>=30&&p.trial.train.days>=8)rank.push(p);}
 }
 const chosen=rank.find(x=>x.scope==='aligned')||rank.find(x=>x.scope==='exact')||null;
 return {families:F,lengths:Math.min(lengths.length,target.length),configurations:tested,prior:counts(allBaseline),trainUntil:cuts[0],reservedFrom:cuts[0],secondReservedFrom:cuts[1],patterns:previews,selected:chosen};
}
