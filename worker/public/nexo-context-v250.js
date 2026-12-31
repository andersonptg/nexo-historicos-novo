// V250: predefined causal contexts. No random rotation of the leader, no
// look-ahead, no copying a number from the global frequency fallback.
import {locate240,color240 as col} from './nexo-monitor-core-v241.js';
import {colorReference246} from './nexo-reference-v246.js';
const N=15;
const sum=a=>a.reduce((a,b)=>a+b,0);
const colors=p=>[sum(p.slice(1,8)),sum(p.slice(8)),p[0]];
export const labels250=['Última pedra','Números 2','Números 3','Números 4','Cores 2','Cores 3','Cores 4','Cores 6','Cores 8','Espelho números 3','Espelho cores 4','Diferenças 3','Somas 3','Paridade 4','4…11 · distância','4…11 · cores internas','Após 4 · distância','Após 11 · distância','Repetições da cor','Distância do branco'];
const id=n=>n;
export function keys250(a,i){
 const key=(len,base,fn,mirror=false)=>{if(i+1<len)return -1;let x=0,y=0;for(let j=0;j<len;j++){x=x*base+fn(a[i-len+1+j]);if(mirror)y=y*base+fn(a[i-j]);}return mirror?Math.min(x,y):x;};
 const n=a[i],c=col(n),p=a[i-1],q=a[i-2];
 let d4=-1,d11=-1,d0=-1,run=1,closed=-1,inside=-1;
 for(let j=1;j<=32&&i-j>=0;j++){
  const x=a[i-j];
  if(d4<0&&x===4)d4=j;if(d11<0&&x===11)d11=j;if(d0<0&&x===0)d0=j;
  if(j<8&&run===j&&col(x)===c)run++;
 }
 // A 4→…→11 closes only on a confirmed 11. Most recent opener
 // must be after any preceding 11; no bridging across gaps/parts.
 if(n===11&&d4>=1&&(d11<0||d4<d11)){
  closed=d4;
  if(closed<=8){inside=0;for(let j=i-d4+1;j<i;j++)inside=inside*3+col(a[j]);inside=closed*6561+inside;}
  else{let red=0,black=0;for(let j=i-d4+1;j<i;j++){red+=+(col(a[j])===0);black+=+(col(a[j])===1);}inside=100000+closed*1024+red*32+black;}
 }
 return [n,key(2,15,id),key(3,15,id),key(4,15,id),key(2,3,col),key(3,3,col),key(4,3,col),key(6,3,col),key(8,3,col),key(3,15,id,true),key(4,3,col,true),i>=2?(p-q+14)*29+n-p+14:-1,i>=2?(q+p)*29+p+n:-1,key(4,2,x=>x%2),closed,inside,n===4?c:d4>=1&&(d11<0||d4<d11)?3+d4*3+c:-1,n===11?c:d11>=1?3+d11*3+c:-1,c*10+run,n===0?0:d0>=1?Math.min(d0,9):9];
}

export const labels251=[...labels250,'Minuto exato','Faixa de 5 minutos','Hora + última cor','Minuto + última cor','Faixa de 5 min + pedra','Posição no mesmo minuto','Minuto + posição','Cores do mesmo minuto','Dia da semana + faixa de 15 min','Faixa de 15 min + fechamento 4…11','Final do minuto + cor'];
export const weekday251=day=>typeof day==='string'?new Date(day+'T00:00:00Z').getUTCDay():-1;
export function keys251(a,i,minutes,weekday=-1){
 const k=keys250(a,i),m=minutes?.[i],n=a[i],c=col(n);
 if(!Number.isInteger(m)||m<0||m>=1440)return [...k,...Array(labels251.length-labels250.length).fill(-1)];
 // Position is the count already observed in the current minute.
 // Never consult the next stone's minute or assume two spins per minute.
 let run=1;while(run<6&&i-run>=0&&minutes[i-run]===m)run++;
 let code=0;const len=Math.min(run,3);
 if(len>=2)for(let j=i-len+1;j<=i;j++)code=code*3+col(a[j]);
 const band=Math.floor(m/15),closed=k[14];
 return [...k,m,Math.floor(m/5),Math.floor(m/60)*3+c,m*3+c,Math.floor(m/5)*15+n,Math.min(run,5),m*6+Math.min(run,5),len>=2?len*27+code:-1,Number.isInteger(weekday)&&weekday>=0&&weekday<7?weekday*96+band:-1,closed>=0?band*33+closed:-1,(m%10)*3+c];
}

// A dense 15^4 table avoids tens of thousands of individual JS objects.
// It is used only in the durable in-memory model, not rebuilt for each day.
export function table250(i,dense=true){
 if(i!==3||!dense)return new Map();
 const cells=new Uint32Array(15**4*16);
 return {get(k){const offset=k*16;return cells[offset+15]?cells.subarray(offset,offset+16):undefined;},ensure(k){return cells.subarray(k*16,k*16+16);}};
}
const accum=(dense=false,labels=labels250)=>({tables:labels.map((_,i)=>table250(i,dense)),global:new Uint32Array(16),rows:0});
function add(s,k,n){
 s.rows++;s.global[n]++;s.global[15]++;
 for(let i=0;i<k.length;i++){if(k[i]<0)continue;let row=s.tables[i].get(k[i]);if(!row){row=s.tables[i].ensure?s.tables[i].ensure(k[i]):new Uint32Array(16);if(!s.tables[i].ensure)s.tables[i].set(k[i],row);}row[n]++;row[15]++;}
}
function walk(s,days,featureKeys=keys250){for(const d of days){const weekday=weekday251(d.day);for(const p of d.parts)for(let i=0;i+1<p.a.length;i++)add(s,featureKeys(p.a,i,p.m,weekday),p.a[i+1]);}return s;}
function lead(p,lo,hi,margin){const rank=p.slice(lo,hi).map((v,i)=>({v,n:i+lo})).sort((a,b)=>b.v-a.v||a.n-b.n);return rank[0].v-rank[1].v>=margin?rank[0].n:null;}
export function contextual250(closed,today,live,config={}){
 const labels=config.labels||labels250,featureKeys=config.keys||keys250,version=config.version||250;
 const k=featureKeys(live.p.a,live.p.a.length-1,live.p.m,weekday251(live.d.day)),all=closed.global[15]+today.global[15];
 if(all<1000)return null;
 const base=Array.from({length:N},(_,i)=>(closed.global[i]+today.global[i]+1)/(all+N)),out=Array(N).fill(0),evidence=[];
 let wsum=0,support=0;
 for(let i=0;i<k.length;i++){
  if(k[i]<0)continue;const a=closed.tables[i].get(k[i]),b=today.tables[i].get(k[i]),n=(a?.[15]||0)+(b?.[15]||0);
  // An individual sparse family never dictates a leader. Counts overlap,
  // so support is max, not the sum (which would overstate sample size).
  if(n<40)continue;const w=Math.min(1,Math.sqrt(n/200));
  for(let j=0;j<N;j++)out[j]+=w*((a?.[j]||0)+(b?.[j]||0)+100*base[j])/(n+100);
  wsum+=w;support=Math.max(support,n);evidence.push({method:labels[i],support:n});
 }
 if(!wsum)return {version:250,engineVersion:version,distribution:{numbers:base,colors:colors(base),support:all,method:'Frequência geral · sem contexto suficiente',baseline:true,validated:false},color:null,number:null,rows:all,evidence:[],state:'sem-contexto'};
 const p=out.map(x=>x/wsum),cs=colors(p),top=lead(cs,0,3,version>=251?1e-9:.01),target=top===2?null:top;
 const lo=target===0?1:8,hi=target===0?8:15;
 const number=target===null?null:lead(p,lo,hi,version>=251?1e-9:.004);
 const rank=p.slice(lo,hi).sort((a,b)=>b-a),colorMargin=Math.abs(cs[0]-cs[1]),numberMargin=rank[0]-rank[1];
 const sequence=Array.from(live.p.a.slice(-8)),method='Contexto V'+version+' · '+evidence.length+' famílias';
 return {version:250,engineVersion:version,base,marginColor:colorMargin,marginNumber:target===null?null:numberMargin,weakColor:colorMargin<.01,weakNumber:number!==null&&numberMargin<.004,distribution:{numbers:p,colors:cs,support,method,baseline:false,validated:false},color:target===null?null:{target,estimate:cs[target],sequence,method,validated:false,test:{n:0,hit:0,days:0}},number:number===null?null:{target:number,estimate:p[number],validated:false},rows:all,evidence,methods:evidence.length,ready:false,state:target===null?'sem-lider-claro':version>=251&&colorMargin<.01?'referencia-proxima':'observacao-contextual'};
}
export function createContext250(config={}){
 let refs=[],model=null;const labels=config.labels||labels250,featureKeys=config.keys||keys250;
 return(days,h)=>{
  const live=locate240(days,h);if(!live)return null;
  const prior=days.filter(d=>d.day<live.d.day);
  if(prior.length!==refs.length||prior.some((d,i)=>d!==refs[i])){model=walk(accum(true,labels),prior,featureKeys);refs=prior;}
  // Today's confirmed prefix, never include an unknown successor.
  const today=walk(accum(false,labels),[live.d],featureKeys);
  return contextual250(model||accum(false,labels),today,live,config);
 };
}
export function projectContext250(r){
 const c=r?.context250;if(c?.version!==250)return null;
 return {...r,learner243:c};
}
export function referenceContext250(r){
 const projected=projectContext250(r);if(!projected)return null;
 const ref=colorReference246(projected);if(!ref)return null;
 const n=r.context250.number;
 // The generic V246 helper finds a raw ranking even when it is nearly tied.
 // V250 explicitly suppresses that rank unless the contextual margin passed.
 return {...ref,number:n?.target??null,numberEstimate:n?.estimate??null,numberValidated:false,validated:false,marginColor:r.context250.marginColor??null,weakColor:!!r.context250.weakColor,weakNumber:!!r.context250.weakNumber};
}
const blank=()=>({n:0,hit:0});
export function auditContext250(previous,result){
 const old=previous?.result?.auditContext250,a={color:{...blank(),...old?.color},number:{...blank(),...old?.number},recent:Array.isArray(old?.recent)?old.recent.slice(-79):[],last:old?.last||null};
 const p=previous?.result?.head,h=result?.head,t=result?.tracking?.parts?.at(-1),ref=referenceContext250(previous?.result);
 if(!p||!h||!ref||h.seq!==p.seq+1||h.minute_epoch<p.minute_epoch||h.minute_epoch-p.minute_epoch>120||!t||t.seq>p.seq||t.seq+t.a.length-1!==h.seq||t.a[p.seq-t.seq]!==p.number||t.a.at(-1)!==h.number||a.last?.actualSeq>=h.seq)return a;
 const x={source:p.seq,actualSeq:h.seq,actual:h.number,expectedColor:ref.target,expectedNumber:ref.number,color:ref.target===col(h.number),number:ref.number===null?null:ref.number===h.number};
 a.color.n++;a.color.hit+=+x.color;if(x.number!==null){a.number.n++;a.number.hit+=+x.number;}a.last=x;a.recent.push(x);return a;
}
