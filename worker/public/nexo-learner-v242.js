// Independent next-round learner. All models train on completed past days,
// select on later days, and test on a third, untouched chronological partition.
import {color240 as col,locate240,local240} from './nexo-monitor-core-v241.js';
const WHEEL=[2,13,3,12,4,0,11,5,10,6,9,7,8,1,14],POS=Array.from({length:15},(_,n)=>WHEEL.indexOf(n));
const mod=x=>(x%15+15)%15,gcd=(a,b)=>b?gcd(b,a%b):a;
const names=['Última pedra','Números exatos · 2','Números exatos · 3','Cores · 2','Cores · 4','Cores · 6','Paridade · 3','Somas · 2 transições','Diferenças · 2 transições','Produtos · última transição','Razão reduzida','Roda · deslocamentos','Roda · distâncias','Minuto exato','Minuto + pedra','Dia da semana + faixa de hora','Final do minuto + cor','Distância desde branco','Repetições da cor','Faixa de 5 minutos','Espelho de diferenças','Espelho de cores','Distribuição das últimas 6','Combinação ponderada'];
const lens=[1,2,3,2,4,6,3,3,3,2,2,3,3,1,1,1,1,1,1,1,3,4,6,6];
const MIX=names.length-1,MIN=40,UNIFORM=[7/15,7/15,1/15],pri=24;
const count=()=>new Uint32Array(16);
const wk=d=>new Date(d+'T00:00:00Z').getUTCDay();
function keys(a,i,m,weekday,since,run){
 const x=a[i],y=a[i-1],z=a[i-2],c=col(x),cy=y===undefined?-1:col(y),cz=z===undefined?-1:col(z);
 const code=(len,base,fn)=>{if(i+1<len)return -1;let k=0;for(let j=i-len+1;j<=i;j++)k=k*base+fn(a[j]);return k;};
 const d1=y===undefined?-1:mod(POS[x]-POS[y]),d2=z===undefined?-1:mod(POS[y]-POS[z]);
 const diff1=y===undefined?-1:x-y+14,diff2=z===undefined?-1:y-z+14;
 let breadth=-1;if(i>=5){let black=0,white=0;for(let j=i-5;j<=i;j++){black+=+(col(a[j])===1);white+=+(a[j]===0);}breadth=black*7+white;}
 return [x,i>=1?y*15+x:-1,i>=2?(z*15+y)*15+x:-1,i>=1?cy*3+c:-1,code(4,3,col),code(6,3,col),code(3,2,n=>n%2),
  i>=2?(z+y)*29+y+x:-1,i>=2?diff2*29+diff1:-1,i>=1?y*x:-1,
  i>=1&&x?(y/gcd(y,x))*16+x/gcd(y,x):-1,
  i>=2?d2*15+d1:-1,i>=2?Math.min(d2,15-d2)*8+Math.min(d1,15-d1):-1,
  m,m*15+x,weekday*24+Math.floor(m/60),(m%10)*3+c,since, c*9+Math.min(8,run),Math.floor(m/5),
  i>=2?Math.min(diff2*29+diff1,(28-diff1)*29+28-diff2):-1,
  i>=3?Math.min(code(4,3,col),col(a[i])*27+col(a[i-1])*9+col(a[i-2])*3+col(a[i-3])):-1,breadth];
}
function walk(days,cb){
 for(const d of days){const weekday=wk(d.day);for(const p of d.parts){let since=12,run=0,prev=-1;for(let i=0;i+1<p.a.length;i++){const c=col(p.a[i]);since=c===2?0:Math.min(12,since+1);run=c===prev?run+1:1;prev=c;cb(keys(p.a,i,p.m[i],weekday,since,run),p.a[i+1],d.day);}}}
}
function currentKeys(live){const p=live.p,i=p.a.length-1,c=col(p.a[i]);let since=0,run=0,j=i;for(;j>=0&&p.a[j]!==0&&since<12;j--)since++;if(j<0)since=12;for(let j=i;j>=0&&col(p.a[j])===c&&run<8;j--)run++;return keys(p.a,i,p.m[i],wk(live.d.day),since,run);}
function best(a,start,end){let top=-1,max=-1,tie=false;for(let i=start;i<end;i++){if(a[i]>max+1e-10){top=i;max=a[i];tie=false;}else if(Math.abs(a[i]-max)<1e-10)tie=true;}return tie?null:top;}
function choices(p){let a=0,b=0;for(let n=1;n<=7;n++)a+=p[n];for(let n=8;n<=14;n++)b+=p[n];return {color:Math.abs(a-b)<1e-10?null:a>b?0:1,number:best(p,0,15),distribution:[a,b,p[0]]};}
function probability(row,base){if(!row||row[15]<MIN)return null;const n=row[15],p=new Float64Array(15);for(let j=0;j<15;j++)p[j]=(row[j]+pri*base[j])/(n+pri);return p;}
function candidates(tables,k,base){
 const out=new Array(names.length);let total=0,used=0,mix=new Float64Array(15),support=0;
 for(let j=0;j<MIX;j++){const row=k[j]<0?null:tables[j].get(k[j]),p=probability(row,base);if(!p)continue;out[j]={...choices(p),p,n:row[15]};const w=Math.min(1,Math.sqrt(row[15]/240));for(let n=0;n<15;n++)mix[n]+=w*p[n];total+=w;used++;support=Math.max(support,row[15]);}
 if(used>=3){for(let n=0;n<15;n++)mix[n]/=total;out[MIX]={...choices(mix),p:mix,n:support};}
 return out;
}
function metric(){return {n:0,hit:0,baseHit:0,days:new Set(),byDay:new Map(),brier:0,brierBase:0};}
function measure(s,v,base,target,actual,day){if(!v||v[target]===null)return;const n=target==='color'?col(actual):actual,dist=target==='color'?v.distribution:v.p,ref=target==='color'?base.distribution:base.p;
 const hit=+(v[target]===n),baseHit=+(base[target]===n);s.n++;s.hit+=hit;s.baseHit+=baseHit;s.days.add(day);const q=s.byDay.get(day)||[0,0,0];q[0]++;q[1]+=hit;q[2]+=baseHit;s.byDay.set(day,q);for(let i=0;i<dist.length;i++){const y=+(i===n);s.brier+=(dist[i]-y)**2;s.brierBase+=(ref[i]-y)**2;}}
export function lower242(k,n,upper=false){if(!n)return upper?1:0;const z=2.576,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return upper?Math.min(1,m+w):Math.max(0,m-w);}
function pass(s,kind,min=150,days=5){const uniform=kind==='color'?7/15:1/15;const consistent=[...s.byDay.values()].filter(([n,h,b])=>n>=10&&h/n>uniform&&h>b).length;return s.n>=min&&s.days.size>=days&&consistent>=Math.ceil(s.days.size*0.6)&&lower242(s.hit,s.n)>Math.max(uniform,lower242(s.baseHit,s.n,true))&&s.brier<s.brierBase;}
const pack=s=>({n:s.n,hit:s.hit,baseHit:s.baseHit,days:s.days.size,brier:s.n?s.brier/s.n:null,baselineBrier:s.n?s.brierBase/s.n:null});
function select(stats,kind,total){
 const ref=kind==='color'?7/15:1/15;
 const score=s=>(lower242(s.hit,s.n)-Math.max(ref,lower242(s.baseHit,s.n,true)))*s.n/Math.max(1,total);
 return stats.map((s,i)=>({i,s})).filter(({s})=>s.n>=150&&s.days.size>=4&&s.n>=total*.25).sort((a,b)=>score(b.s)-score(a.s)||b.s.n-a.s.n||a.i-b.i)[0]?.i??null;
}
const empty=()=>({n:0,hit:0,baseHit:0,days:new Set(),byDay:new Map(),brier:0,brierBase:0});
export function train242(prior){
 const days=prior.slice().sort((a,b)=>a.day.localeCompare(b.day));
 if(days.length<18)return null;
 const hold=Math.max(5,Math.floor(days.length*.23)),sel=Math.max(5,Math.floor(days.length*.23)),fit=days.slice(0,-hold-sel),validation=days.slice(-hold-sel,-hold),test=days.slice(-hold);
 if(fit.length<8)return null;
 const tables=Array.from({length:MIX},()=>new Map()),global=count();
 walk(fit,(keys,n)=>{global[n]++;global[15]++;for(let i=0;i<MIX;i++){if(keys[i]<0)continue;let row=tables[i].get(keys[i]);if(!row){row=count();tables[i].set(keys[i],row);}row[n]++;row[15]++;}});
 const baseP=Float64Array.from(global.slice(0,15),n=>(n+1)/(global[15]+15)),base={...choices(baseP),p:baseP};if(base.color===null)base.color=0;if(base.number===null)base.number=baseP.indexOf(Math.max(...baseP));
 const valid={color:names.map(metric),number:names.map(metric)};
 let validationTotal=0;walk(validation,(k,n,d)=>{validationTotal++;const cs=candidates(tables,k,baseP);for(let i=0;i<cs.length;i++){if(!cs[i])continue;measure(valid.color[i],cs[i],base,'color',n,d);measure(valid.number[i],cs[i],base,'number',n,d);}});
 const selected={color:select(valid.color,'color',validationTotal),number:select(valid.number,'number',validationTotal)};
 const scores={color:metric(),number:metric()},local={color:new Map(),number:new Map()};
 // The chosen methods never change based on test outcomes.
 const context=(kind,k,v)=>selected[kind]===MIX?(kind==='color'?v.color:v.number):k[selected[kind]];
 walk(test,(k,n,d)=>{
  const cs=candidates(tables,k,baseP);
  for(const kind of ['color','number']){const v=cs[selected[kind]];if(!v||v[kind]===null)continue;measure(scores[kind],v,base,kind,n,d);
   const key=context(kind,k,v);let s=local[kind].get(key);if(!s){s=empty();local[kind].set(key,s);}measure(s,v,base,kind,n,d);}
 });
 return {predict(live){
  const k=currentKeys(live),cs=candidates(tables,k,baseP),tail=Array.from(live.p.a.slice(-8)),out={};
  for(const kind of ['color','number']){const id=selected[kind],v=cs[id];if(id===null||!v||v[kind]===null){out[kind]=null;continue;}
   const s=local[kind].get(context(kind,k,v))||empty(),globalOK=pass(scores[kind],kind),localOK=pass(s,kind,100,4);
   out[kind]={target:v[kind],method:names[id],methodId:id,sequence:tail.slice(-lens[id]),train:v.n,estimate:kind==='color'?v.distribution[v.color]:v.p[v.number],validated:globalOK&&localOK,test:pack(s),overall:pack(scores[kind]),selection:pack(valid[kind][id])};
  }
  return {...out,methods:names.length,trainingDays:fit.length,selectionDays:validation.length,testDays:test.length,split:validation[0]?.day,testStart:test[0]?.day};
 }};
}
export function createLearner242(){
 let refs=[],model=null;
 return (days,h)=>{
  const live=locate240(days,h);if(!live)return null;
  const prior=days.filter(d=>d.day<live.d.day);
  if(prior.length!==refs.length||prior.some((d,i)=>d!==refs[i])){model=train242(prior);refs=prior;}
  return model?model.predict(live):{color:null,number:null,methods:names.length,trainingDays:0,selectionDays:0,testDays:0};
 };
}
// Strictly prospective. The previous published estimate is resolved once,
// only by the immediate contiguous successor; no replay or looking ahead.
export function audit242(previous,result){
 const blank=()=>({n:0,hit:0,validatedN:0,validatedHit:0});
 const old=previous?.result?.audit242,stats={color:{...blank(),...old?.color},number:{...blank(),...old?.number},methods:{color:{...old?.methods?.color},number:{...old?.methods?.number}},recent:Array.isArray(old?.recent)?old.recent.slice(-59):[],last:null};
 const h=result.head,p=previous?.result?.head,l=previous?.result?.learner242,t=result.tracking?.parts?.at(-1);
 if(p&&l&&h.seq===p.seq+1&&t&&t.seq<=p.seq&&t.seq+t.a.length-1===h.seq&&t.a[p.seq-t.seq]===p.number&&t.a.at(-1)===h.number){
  const status={source:p.seq,actual:h.number};
  for(const kind of ['color','number']){const v=l[kind];if(!v||v.target===null)continue;const s=stats[kind],hit=v.target===(kind==='color'?col(h.number):h.number);s.n++;s.hit+=+hit;if(v.validated){s.validatedN++;s.validatedHit+=+hit;}status[kind]=hit;status[kind+'Validated']=v.validated===true;status[kind==='color'?'expectedColor':'expectedNumber']=v.target;if(Number.isInteger(v.methodId)&&v.methodId>=0&&v.methodId<names.length){const by=stats.methods[kind],m={...blank(),...by[v.methodId]};m.n++;m.hit+=+hit;if(v.validated){m.validatedN++;m.validatedHit+=+hit;}by[v.methodId]=m;}}
  stats.last=status;stats.recent.push(status);
 }
 return stats;
}

// A historical winner does not stay active if a prospective series shows
// significant deterioration. This never promotes a failed historical model.
export function applyProspective242(learner,audit){
 if(!learner)return learner;
 const next={...learner};
 for(const kind of ['color','number']){const v=learner[kind];if(!v)continue;const m=audit?.methods?.[kind]?.[v.methodId],base=kind==='color'?7/15:1/15;
  if(v.validated&&m?.n>=100&&lower242(m.hit,m.n,true)<base)next[kind]={...v,validated:false,prospectiveBlocked:true};
 }
 return next;
}
