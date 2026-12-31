// Cores V249: fixed candidate ensemble, chronological fit/calibration/test,
// and independent prospective evaluation. No post-result reclassification.
import {locate240,color240 as col} from './nexo-monitor-core-v241.js';
const N=15, EPS=1e-9, FAIR=Array(N).fill(1/N);
const labels=['Última pedra','Números 2','Números 3','Cores 2','Cores 4','Cores 6','Espelho números 3','Espelho cores 4'];
const sum=a=>a.reduce((s,x)=>s+x,0);
const colors=p=>[sum(p.slice(1,8)),sum(p.slice(8)),p[0]];
const winner=(a,lo=0,hi=a.length)=>{let best=null,max=-1,tie=false;for(let i=lo;i<hi;i++){if(a[i]>max+EPS){max=a[i];best=i;tie=false;}else if(Math.abs(a[i]-max)<=EPS)tie=true;}return tie?null:best;};
const keys=(a,i)=>{
 const key=(len,base,fn,mirror=false)=>{if(i+1<len)return -1;let x=0,y=0;for(let j=0;j<len;j++){x=x*base+fn(a[i-len+1+j]);if(mirror)y=y*base+fn(a[i-j]);}return mirror?Math.min(x,y):x;};
 const id=x=>x;
 return [a[i],key(2,15,id),key(3,15,id),key(2,3,col),key(4,3,col),key(6,3,col),key(3,15,id,true),key(4,3,col,true)];
};
const counter=()=>new Uint32Array(16);
function walk(days,fn,featureKeys=keys){for(const d of days){const weekday=new Date(d.day+'T00:00:00Z').getUTCDay();for(const p of d.parts)for(let i=0;i+1<p.a.length;i++)fn(featureKeys(p.a,i,p.m,weekday),p.a[i+1],d.day);}}
function estimate(tables,k,base,weight){
 const out=Array(N).fill(0);let wsum=0,support=0,used=0;
 for(let i=0;i<tables.length;i++){const row=tables[i].get(k[i]);if(!row||row[15]<40)continue;
  const n=row[15],w=Math.min(1,Math.sqrt(n/200));wsum+=w;support=Math.max(support,n);used++;
  for(let j=0;j<N;j++)out[j]+=w*(row[j]+80*base[j])/(n+80);
 }
 return {p:wsum?out.map((x,i)=>(1-weight)*base[i]+weight*x/wsum):base.slice(),support,used};
}
const choices=p=>{const c=colors(p);const target=winner(c);return {target:target===2?null:target,number:target===null||target===2?null:winner(p,target===0?1:8,target===0?8:15)};};
const loss=(p,n)=>sum(p.map((x,i)=>(x-+(i===n))**2));
const colorLoss=(p,n)=>loss(colors(p),col(n));
const objective=(p,n)=>loss(p,n)+colorLoss(p,n);
function lower(k,n){if(!n)return 0;const z=2.576,p=k/n,d=1+z*z/n;return (p+z*z/(2*n)-z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n)))/d;}
const blank=()=>({n:0,hit:0,baseHit:0,brier:0,baseBrier:0,fairBrier:0});
function add(m,p,n,target,number,base,kind){
 const actual=kind==='color'?col(n):n,selected=kind==='color'?target:number;
 if(selected===null)return;
 const baseline=choices(base)[kind==='color'?'target':'number'];
 const calc=kind==='color'?colorLoss:loss;
 m.n++;m.hit+=+(selected===actual);m.baseHit+=+(baseline===actual);
 m.brier+=calc(p,n);m.baseBrier+=calc(base,n);m.fairBrier+=calc(FAIR,n);
}
function metric(m){return {...m,rate:m.n?m.hit/m.n:null,brierMean:m.n?m.brier/m.n:null,baseBrierMean:m.n?m.baseBrier/m.n:null};}
function passes(m,kind,min,compareHit=true){return m.n>=min&&lower(m.hit,m.n)>(kind==='color'?7/15:1/15)&&(!compareHit||m.hit>m.baseHit)&&m.brier<Math.min(m.baseBrier,m.fairBrier);}
export function trainCores249(prior,config={}){
 const featureKeys=config.keys||keys,featureLabels=config.labels||labels;
 const days=prior.slice().sort((a,b)=>a.day.localeCompare(b.day));
 if(days.length<18)return null;
 const hold=Math.max(5,Math.floor(days.length*.23)),cal=Math.max(5,Math.floor(days.length*.23)),fit=days.slice(0,-hold-cal),selection=days.slice(-hold-cal,-hold),test=days.slice(-hold);
 if(fit.length<8)return null;
 const tables=featureLabels.map((_,i)=>config.tableFactory?config.tableFactory(i):new Map()),global=counter();
 walk(fit,(k,n)=>{global[n]++;global[15]++;for(let i=0;i<k.length;i++){if(k[i]<0)continue;let row=tables[i].get(k[i]);if(!row){row=tables[i].ensure?tables[i].ensure(k[i]):counter();if(!tables[i].ensure)tables[i].set(k[i],row);}row[n]++;row[15]++;}},featureKeys);
 if(global[15]<1000)return null;
 const base=Array.from(global.slice(0,N),x=>(x+1)/(global[15]+N)),weights=[0,.25,.5,.75,1],scores=weights.map(()=>0);
 walk(selection,(k,n)=>{const raw=estimate(tables,k,base,1).p;for(let i=0;i<weights.length;i++){const p=raw.map((x,j)=>base[j]+weights[i]*(x-base[j]));scores[i]+=objective(p,n);}},featureKeys);
 const weight=weights[scores.indexOf(Math.min(...scores))];
 const overall={color:blank(),number:blank()},byColor=[{color:blank(),number:blank()},{color:blank(),number:blank()}],agree=[new Map(),new Map()];
 walk(test,(k,n,d)=>{const {p,support}=estimate(tables,k,base,weight),c=choices(p);if(!weight||!support||c.target===null)return;
  for(const kind of ['color','number']){add(overall[kind],p,n,c.target,c.number,base,kind);add(byColor[c.target][kind],p,n,c.target,c.number,base,kind);}
  const v=agree[c.target].get(d)||[0,0];v[0]++;v[1]+=+(col(n)===c.target);agree[c.target].set(d,v);
 },featureKeys);
 return {predict(live){
  const key=featureKeys(live.p.a,live.p.a.length-1,live.p.m,new Date((live.d?.day||'1970-01-01')+'T00:00:00Z').getUTCDay()),{p,support,used}=estimate(tables,key,base,weight),c=choices(p),m=c.target===null?null:byColor[c.target];
  const daysOk=c.target===null?0:[...agree[c.target].values()].filter(([n,h])=>n>=20&&h/n>7/15).length;
  const tested=c.target===null?0:agree[c.target].size;
  const validated=!!(weight&&support>=100&&m&&passes(overall.color,'color',300)&&passes(m.color,'color',200,false)&&tested>=5&&daysOk>=Math.ceil(tested*.6));
  const numberValidated=!!(validated&&c.number!==null&&passes(overall.number,'number',300)&&passes(m.number,'number',200,false));
  const method='Ensemble de padrões V'+(config.version||249)+' · ajuste '+Math.round(weight*100)+'%';
  const distribution={numbers:p,colors:colors(p),support:Math.max(1,support||global[15]),method,baseline:!weight||!support,validated};
  const sequence=Array.from(live.p.a.slice(-6));
  return {version:249,base,distribution,color:c.target===null?null:{target:c.target,estimate:distribution.colors[c.target],sequence,method,validated,test:{...metric(m.color),days:tested}},number:c.number===null?null:{target:c.number,estimate:p[c.number],validated:numberValidated,test:{...metric(m.number),days:tested}},methods:featureLabels.length,trainingDays:fit.length,selectionDays:selection.length,testDays:test.length,trainRows:global[15],weight,used,overall:{color:metric(overall.color),number:metric(overall.number)},historicalEligible:validated};
 }};
}
export function createCores249(config={}){let refs=[],model=null;return(days,h)=>{const live=locate240(days,h);if(!live)return null;const prior=days.filter(d=>d.day<live.d.day);if(prior.length!==refs.length||prior.some((d,i)=>d!==refs[i])){model=trainCores249(prior,config);refs=prior;}return model?.predict(live)||null;};}
// Only the immutable previous snapshot is evaluated; missing or nonconsecutive
// history is never counted. Keep all metrics, even for suppressed messages.
export function auditCores249(previous,result){
 const old=previous?.result?.audit249, a={allColor:{...blank(),...old?.allColor},allNumber:{...blank(),...old?.allNumber},eligibleColor:{...blank(),...old?.eligibleColor},eligibleNumber:{...blank(),...old?.eligibleNumber},recent:Array.isArray(old?.recent)?old.recent.slice(-79):[],last:old?.last||null};
 const p=previous?.result?.head,h=result?.head,m=previous?.result?.cores249,t=result?.tracking?.parts?.at(-1);
 if(!p||!h||!m||h.seq!==p.seq+1||h.minute_epoch<p.minute_epoch||h.minute_epoch-p.minute_epoch>120||!t||t.seq>p.seq||t.seq+t.a.length-1!==h.seq||t.a[p.seq-t.seq]!==p.number||t.a.at(-1)!==h.number||a.last?.actualSeq>=h.seq)return a;
 const target=m.color?.target??null,number=m.number?.target??null,dist=m.distribution?.numbers;
 if(!Array.isArray(dist)||dist.length!==N||!dist.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||Math.abs(sum(dist)-1)>1e-6||!Array.isArray(m.base)||m.base.length!==N)return a;
 add(a.allColor,dist,h.number,target,number,m.base,'color');add(a.allNumber,dist,h.number,target,number,m.base,'number');
 if(m.historicalEligible){add(a.eligibleColor,dist,h.number,target,number,m.base,'color');add(a.eligibleNumber,dist,h.number,target,number,m.base,'number');}
 const item={source:p.seq,actualSeq:h.seq,actual:h.number,expectedColor:target,expectedNumber:number,color:target!==null&&col(h.number)===target,number:number===null?null:h.number===number,eligible:!!m.historicalEligible};
 a.last=item;a.recent.push(item);return a;
}
export function applyAudit249(model,a){
 if(!model)return null;
 const live=a?.eligibleColor||blank(),exact=a?.eligibleNumber||blank();
 const ready=!!(model.historicalEligible&&passes(live,'color',100));
 return {...model,ready,numberReady:!!(ready&&model.number?.validated&&passes(exact,'number',100)),state:!model.historicalEligible?'sem-vantagem-validada':!ready?'teste-ao-vivo':'validado',prospective:{color:metric(live),number:metric(exact)}};
}
export function projectCores249(r){
 const c=r?.cores249;if(c?.version!==249)return null;
 // The color/number distribution is identical for browser and bot. White's
 // existing independent window/learner is deliberately left untouched.
 return {...r,learner243:{...c,color:c.color?{...c.color,validated:c.ready===true}:null,number:c.number?{...c.number,validated:c.numberReady===true}:null}};
}
