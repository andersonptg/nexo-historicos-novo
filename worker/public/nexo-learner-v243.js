// Independent next-round learner. All models train on completed past days,
// select on later days, and test on a third, untouched chronological partition.
import {color240 as col,locate240,local240} from './nexo-monitor-core-v241.js';
const WHEEL=[2,13,3,12,4,0,11,5,10,6,9,7,8,1,14],POS=Array.from({length:15},(_,n)=>WHEEL.indexOf(n));
const mod=x=>(x%15+15)%15,gcd=(a,b)=>b?gcd(b,a%b):a;
const names=['Última pedra','Números exatos · 2','Números exatos · 3','Cores · 2','Cores · 4','Cores · 6','Paridade · 3','Somas · 2 transições','Diferenças · 2 transições','Produtos · última transição','Razão reduzida','Roda · deslocamentos','Roda · distâncias','Minuto exato','Minuto + pedra','Dia da semana + faixa de hora','Final do minuto + cor','Distância desde branco','Repetições da cor','Faixa de 5 minutos','Espelho de diferenças','Espelho de cores','Distribuição das últimas 6','Hora + última pedra','Minuto + última cor','Dia da semana + pedra','Faixa de 15 min + pedra','Faixa de 5 min + últimas duas cores','Hora + duas últimas cores','Minuto + distância do branco','Minuto + repetição de cor','Dia da semana + faixa de 15 min','Hora + deslocamento na roda','Faixa de 30 min + três cores','Pedra + distância do branco','Combinação ponderada'];
const lens=[1,2,3,2,4,6,3,3,3,2,2,3,3,1,1,1,1,1,1,1,3,4,6,1,1,1,1,2,2,1,1,1,2,3,1,6];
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
  i>=3?Math.min(code(4,3,col),col(a[i])*27+col(a[i-1])*9+col(a[i-2])*3+col(a[i-3])):-1,breadth,
  Math.floor(m/60)*15+x,m*3+c,weekday*15+x,Math.floor(m/15)*15+x,i>=1?Math.floor(m/5)*9+cy*3+c:-1,i>=1?Math.floor(m/60)*9+cy*3+c:-1,
  m*13+since,m*27+c*9+Math.min(8,run),weekday*96+Math.floor(m/15),i>=1?Math.floor(m/60)*15+d1:-1,
  i>=2?Math.floor(m/30)*27+cz*9+cy*3+c:-1,x*13+since];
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
const KINDS=['color','number','white'];
const uniform=kind=>kind==='color'?7/15:1/15;
const lower=(k,n,upper=false)=>{if(!n)return upper?1:0;const z=2.576,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return upper?Math.min(1,m+w):Math.max(0,m-w);};
const metric=()=>({n:0,hit:0,baseHit:0,days:new Set(),byDay:new Map(),brier:0,brierBase:0});
function score(v,actual){const c=col(actual);let num=0,color=0;for(let i=0;i<15;i++)num+=(v.p[i]-+(i===actual))**2;for(let i=0;i<3;i++)color+=(v.distribution[i]-+(i===c))**2;
 return {num,color,white:(v.p[0]-+(actual===0))**2};}
const objective=x=>x.num+0.5*x.color+0.5*x.white;
function measure(s,v,base,kind,actual,day){
 const target=kind==='white'?0:v[kind];if(target===null)return;
 const n=kind==='color'?col(actual):actual,hit=+(target===n),b=kind==='white'?+(actual===0):+(base[kind]===n);
 s.n++;s.hit+=hit;s.baseHit+=b;s.days.add(day);const q=s.byDay.get(day)||[0,0,0];q[0]++;q[1]+=hit;q[2]+=b;s.byDay.set(day,q);
 const a=score(v,actual),r=score(base,actual),k=kind==='color'?'color':kind==='number'?'num':'white';s.brier+=a[k];s.brierBase+=r[k];}
function passed(s,kind,ref,min=150,days=5){
 const u=uniform(kind),refUpper=kind==='white'?lower(ref.hit,ref.n,true):lower(s.baseHit,s.n,true);
 const agrees=[...s.byDay.values()].filter(([n,h,b])=>n>=10&&h/n>u&&(kind==='white'?h/n>ref.hit/Math.max(1,ref.n):h>b)).length;
 return s.n>=min&&s.days.size>=days&&agrees>=Math.ceil(s.days.size*.6)&&lower(s.hit,s.n)>Math.max(u,refUpper)&&s.brier<s.brierBase;
}
const pack=s=>({n:s.n,hit:s.hit,baseHit:s.baseHit,days:s.days.size,brier:s.n?s.brier/s.n:null,baselineBrier:s.n?s.brierBase/s.n:null});
const whiteHigh=(v,base)=>v.p[0]>=Math.max(1/15,base.p[0])+.025;
export function train243(prior){
 const days=prior.slice().sort((a,b)=>a.day.localeCompare(b.day));if(days.length<18)return null;
 const hold=Math.max(5,Math.floor(days.length*.23)),sel=Math.max(5,Math.floor(days.length*.23)),fit=days.slice(0,-hold-sel),validation=days.slice(-hold-sel,-hold),test=days.slice(-hold);
 if(fit.length<8)return null;
 const tables=Array.from({length:MIX},()=>new Map()),global=count();
 walk(fit,(k,n)=>{global[n]++;global[15]++;for(let i=0;i<MIX;i++){if(k[i]<0)continue;let row=tables[i].get(k[i]);if(!row){row=count();tables[i].set(k[i],row);}row[n]++;row[15]++;}});
 const baseP=Float64Array.from(global.slice(0,15),n=>(n+1)/(global[15]+15)),base={...choices(baseP),p:baseP,n:global[15]};
 if(base.color===null)base.color=0;if(base.number===null)base.number=baseP.indexOf(Math.max(...baseP));
 // Full validation denominator: unavailable feature contexts fall back to
 // the training baseline. No rewarding tiny subsets or selecting on test.
 let total=0,baseLoss=0;const val=names.map(()=>({n:0,loss:0}));
 walk(validation,(k,n)=>{total++;const cs=candidates(tables,k,baseP),b=objective(score(base,n));baseLoss+=b;
  for(let i=0;i<names.length;i++){const v=cs[i];if(v){val[i].n++;val[i].loss+=objective(score(v,n));}else val[i].loss+=b;}});
 const ranked=val.map((s,i)=>({i,...s})).filter(s=>s.n>=150&&s.n>=total*.25).sort((a,b)=>a.loss-b.loss||b.n-a.n||a.i-b.i);
 const chosen=ranked[0]?.i??null,overall={color:metric(),number:metric(),white:metric()},local={color:new Map(),number:new Map(),white:new Map()},ref={n:0,hit:0},distributionLoss={n:0,loss:0,baseline:0};
 function ctx(kind,k,v){return chosen===MIX?(kind==='color'?v.color:kind==='number'?v.number:1):k[chosen];}
 walk(test,(k,n,d)=>{
  ref.n++;ref.hit+=+(n===0);
  const v=chosen===null?null:candidates(tables,k,baseP)[chosen],b=objective(score(base,n));distributionLoss.n++;distributionLoss.loss+=v?objective(score(v,n)):b;distributionLoss.baseline+=b;
  if(!v)return;
  for(const kind of KINDS){if(kind==='white'&&!whiteHigh(v,base)||kind!=='white'&&v[kind]===null)continue;
   measure(overall[kind],v,base,kind,n,d);const key=ctx(kind,k,v);let s=local[kind].get(key);if(!s){s=metric();local[kind].set(key,s);}measure(s,v,base,kind,n,d);}
 });
 return {predict(live){
  const k=currentKeys(live),v=chosen===null?null:candidates(tables,k,baseP)[chosen],tail=Array.from(live.p.a.slice(-8)),p=Array.from(v?.p||baseP),out={color:null,number:null,white:null};
  const distribution={numbers:p,colors:[p.slice(1,8).reduce((a,b)=>a+b,0),p.slice(8).reduce((a,b)=>a+b,0),p[0]],method:v?names[chosen]:'Frequência geral de treino',support:v?.n||base.n,baseline:!v,validated:!!v&&distributionLoss.n>0&&distributionLoss.loss<distributionLoss.baseline};
  if(v)for(const kind of KINDS){
   const target=kind==='white'?0:v[kind];if(target===null)continue;
   const eligible=kind!=='white'||whiteHigh(v,base),s=eligible?local[kind].get(ctx(kind,k,v))||metric():metric();
   out[kind]={target,method:names[chosen],methodId:chosen,sequence:tail.slice(-lens[chosen]),train:v.n,estimate:kind==='color'?distribution.colors[target]:p[target],eligible,validated:eligible&&distribution.validated&&passed(overall[kind],kind,ref)&&passed(s,kind,ref,100,4),test:pack(s),overall:pack(overall[kind])};
  }
  return {...out,distribution,methods:names.length,trainingDays:fit.length,selectionDays:validation.length,testDays:test.length,split:validation[0]?.day,testStart:test[0]?.day};
 }};
}
export function createLearner243(){
 let refs=[],model=null;
 return (days,h)=>{
  const live=locate240(days,h);if(!live)return null;
  const prior=days.filter(d=>d.day<live.d.day);
  if(prior.length!==refs.length||prior.some((d,i)=>d!==refs[i])){model=train243(prior);refs=prior;}
  return model?model.predict(live):{color:null,number:null,white:null,distribution:null,methods:names.length,trainingDays:0,selectionDays:0,testDays:0};
 };
}
export function audit243(previous,result){
 const blank=()=>({n:0,hit:0,validatedN:0,validatedHit:0}),old=previous?.result?.audit243;
 const stats={color:{...blank(),...old?.color},number:{...blank(),...old?.number},white:{...blank(),...old?.white},methods:{color:{...old?.methods?.color},number:{...old?.methods?.number},white:{...old?.methods?.white}},recent:Array.isArray(old?.recent)?old.recent.slice(-59):[],last:null};
 const h=result.head,p=previous?.result?.head,l=previous?.result?.learner243,t=result.tracking?.parts?.at(-1);
 if(p&&l&&h.seq===p.seq+1&&t&&t.seq<=p.seq&&t.seq+t.a.length-1===h.seq&&t.a[p.seq-t.seq]===p.number&&t.a.at(-1)===h.number){
  const status={source:p.seq,actual:h.number};
  for(const kind of KINDS){const v=l[kind];if(!v||v.target===null||kind==='white'&&!v.eligible)continue;const s=stats[kind],hit=v.target===(kind==='color'?col(h.number):h.number);s.n++;s.hit+=+hit;if(v.validated){s.validatedN++;s.validatedHit+=+hit;}status[kind]=hit;status[kind+'Validated']=v.validated===true;status[kind==='color'?'expectedColor':kind==='number'?'expectedNumber':'expectedWhite']=v.target;
   if(Number.isInteger(v.methodId)&&v.methodId>=0&&v.methodId<names.length){const by=stats.methods[kind],m={...blank(),...by[v.methodId]};m.n++;m.hit+=+hit;if(v.validated){m.validatedN++;m.validatedHit+=+hit;}by[v.methodId]=m;}}
  stats.last=status;stats.recent.push(status);
 }
 return stats;
}
export function applyProspective243(learner,audit){
 if(!learner)return learner;const next={...learner};
 for(const kind of KINDS){const v=learner[kind],m=audit?.methods?.[kind]?.[v?.methodId];if(v?.validated&&m?.n>=100&&lower(m.hit,m.n,true)<uniform(kind))next[kind]={...v,validated:false,prospectiveBlocked:true};}
 return next;
}
