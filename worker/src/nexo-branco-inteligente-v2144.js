// V214.4: independent white-event analysis. Learn on earlier days, reserve later days.
// Never multiply evidence from correlated models and never treat a historical frequency as a guarantee.
import {lower214,methodLabels214,forecast214} from './nexo-stat214-analise.js';
import {numberedFormation2142} from './nexo-gerador-modelo-v214.js';
const GAP=255, color=n=>n===0?2:n<=7?0:1;
const pct=x=>Number.isFinite(x)?(100*x).toFixed(2).replace('.',',')+'%':'—';
export const fmt2144=t=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t*1000);
const stone=n=>n==='…'?'…':(n===0?'⚪':n<=7?'🟠':'⚫')+n;
const brier=(p,h,n)=>n?(h*(1-p)**2+(n-h)*p*p)/n:Infinity;
const fit=(k,n,p)=>(k+24*p)/(n+24);
const rank=(a,b)=>(b.lower-b.baseline)-(a.lower-a.baseline)||b.trainTotal-a.trainTotal||b.length-a.length||a.offset-b.offset||a.method.localeCompare(b.method);
function contexts(c,t,i,run,dist,minuteOrdinal){
 const a=c[i],b=run>=2?c[i-1]:null,d=run>=3?c[i-2]:null,e=run>=4?c[i-3]:null;
 // Use UTC minutes for the modulo features, independent of daylight-saving changes.
 const minute=Math.floor(t[i]/60)%60,digit=minute%10,gap=dist===0?'0':dist<=3?'1-3':dist<=7?'4-7':dist<=15?'8-15':dist<=31?'16-31':'32+';
 return [String(a)+':'+digit,run>=2?color(b)+':'+color(a)+':'+digit:null,run>=2?b+':'+a+':'+digit:null,run>=3?(a+b+d)+':'+color(d)+':'+digit:null,
  run>=2&&(dist<32||run>=32)?color(b)+':'+color(a)+':'+gap:null,(dist<32||run>=32)?String(a)+':'+gap:null,String(a)+':'+minuteOrdinal,run>=2?(a+b)+':'+color(b)+':'+minuteOrdinal:null,
  run>=3&&d===4&&a===11?String(b):null,run>=2&&b===4?String(a):null,run>=2&&a===11?String(b):null,
  run>=4&&d===b?String(e-a)+':'+digit:null,run>=2&&t[i]===t[i-1]?String(a+b)+':'+digit:null,
  run>=2&&a<=9&&b<=9?String(b)+':'+String(a)+':'+digit:null];
}
const LABELS=['Número final + minuto final','Cores + minuto final','Duas pedras + minuto final','Soma de três + minuto final','Formação de cores + distância do branco','Número + distância do branco','Número + posição no minuto','Soma de duas + posição no minuto','Cerco 4–X–11 (histórico)','Sucessora do 4 (histórico)','Antecessora do 11 (histórico)','Subtração após dupla igual (histórico)','Soma do mesmo minuto (histórico)','Formação de minutos por dígitos (histórico)'];
const lengths=[1,2,2,3,2,1,1,2,3,2,2,4,2,2];
const extents=[1,2,2,3,33,33,3,3,3,2,2,4,3,2];
// All horizons use forward observed outcomes. Only complete target minute + boundary count.
function build(s,now){
 const n=s.corpusLength,c=s.corpus,t=s.ticks,days=[...new Set(s.daySpans.map(x=>x.day))].sort();
 const di=new Uint16Array(n),part=new Int8Array(n);part.fill(-1);
 const completed=days.length-1,hold=Math.max(1,Math.ceil(completed*.25)),train=completed-hold,dm=new Map(days.map((d,i)=>[d,i+1]));
 for(let j=0;j<s.daySpans.length;j++){const x=s.daySpans[j],d=dm.get(x.day),end=s.daySpans[j+1]?.start??n;di.fill(d,x.start,end);part.fill(d<=train?0:d<=completed?1:2,x.start,end);}
 const groups=[],by=new Int32Array(n),runs=new Uint32Array(n),white=new Uint8Array(n),ordinal=new Uint16Array(n);
 by.fill(-1);let run=0,continuous=0,distance=32;
 for(let i=0;i<n;i++){
  if(c[i]===GAP||!t[i]){continuous=0;distance=32;run++;continue;}
  if(i===0||c[i-1]===GAP||di[i]!==di[i-1]||t[i]<t[i-1]||t[i]-t[i-1]>60){continuous=0;distance=32;run++;}
  runs[i]=++continuous;distance=c[i]===0?0:Math.min(32,distance+1);white[i]=distance;
  const prev=groups.at(-1);
  if(!prev||prev.run!==run||prev.t!==t[i])groups.push({t:t[i],run,begin:i,end:i,white:c[i]===0,day:di[i]});
  else{prev.end=i;prev.white||=c[i]===0;}
  by[i]=groups.length-1;ordinal[i]=i-groups.at(-1).begin+1;
 }
 const get=(i,k)=>{
  if(part[i]<0||part[i]===2||by[i]<0)return null;
  if(k===0){const j=i+1;if(j>=n||part[j]!==part[i]||di[j]!==di[i]||runs[j]!==runs[i]+1||t[j]-t[i]>60)return null;return {hit:Number(c[j]===0),end:j};}
  const g=groups[by[i]],at=groups[by[i]+k],boundary=groups[by[i]+k+1];
  if(!g||!at||!boundary||at.run!==g.run||boundary.run!==g.run||at.t!==g.t+k*60||boundary.t!==at.t+60||di[boundary.end]!==di[i])return null;
  return {hit:Number(at.white),end:boundary.end};
 };
 return {n,c,t,di,part,runs,white,ordinal,get,train,hold};
}
export function jointWhite2144(s,now=Date.now()){
 const x=build(s,now),{n,c,t,di,part,runs,white,ordinal,get,train,hold}=x;
 if(n<3||train<4||hold<3||runs[n-1]<2)return {candidate:null,reason:'Amostra cronológica insuficiente'};
 const key=contexts(c,t,n-1,runs[n-1],white[n-1],ordinal[n-1]),base=Array.from({length:11},()=>({n:0,h:0,last:-1}));
 const stat=Array.from({length:LABELS.length},()=>Array.from({length:11},()=>({tn:0,th:0,vn:0,vh:0,total:0,hits:0,td:new Set(),vd:new Set(),last:[-1,-1]})));
 for(let i=0;i<n-1;i++){
  if(part[i]<0||part[i]===2||runs[i]<1)continue;
  const k=contexts(c,t,i,runs[i],white[i],ordinal[i]),matches=[];
  for(let j=0;j<k.length;j++)if(key[j]!==null&&k[j]===key[j]&&runs[i]>=lengths[j])matches.push(j);
  if(part[i]!==0&&!matches.length)continue;
  for(let h=0;h<=10;h++){
   // Leave enough time to notify in advance. A next-round observation has no minute claim.
   if(h>0&&s.lastAt+60*h-now/1000<45)continue;
   const out=get(i,h);if(!out)continue;
   if(part[i]===0&&i>base[h].last){base[h].n++;base[h].h+=out.hit;base[h].last=out.end;}
   for(const j of matches){
    const v=stat[j][h],start=i-Math.min(extents[j],runs[i])+1,p=part[i];
    v.total++;v.hits+=out.hit;if(start<=v.last[p])continue;v.last[p]=out.end;
    if(p===0){v.tn++;v.th+=out.hit;if(out.hit)v.td.add(di[i]);}
    else{v.vn++;v.vh+=out.hit;v.vd.add(di[i]);}
   }
  }
 }
 const min=Math.max(30,Math.min(100,Math.ceil(Math.sqrt(s.rows)/5))),minV=Math.max(20,Math.ceil(min/2)),all=[];
 for(let j=0;j<LABELS.length;j++)for(let h=0;h<=10;h++){
  const v=stat[j][h],b=(base[h].h+1)/(base[h].n+2),low=lower214(v.th,v.tn,LABELS.length*11);
  if(base[h].n<100||v.tn<min||v.th<5||v.td.size<4||low<=b)continue;
  const p=fit(v.th,v.tn,b),valid=v.vn>=minV&&v.vd.size>=3&&v.vh>=3&&lower214(v.vh,v.vn)>b&&brier(p,v.vh,v.vn)<brier(b,v.vh,v.vn);
  all.push({source:'context',method:LABELS[j],length:Math.min(lengths[j],s.runLength),offset:h,kind:h?'minute':'next',minute:h?s.lastAt+60*h:null,lower:low,baseline:b,estimated:p,trainTotal:v.tn,trainHits:v.th,testTotal:v.vn,testHits:v.vh,testDays:v.vd.size,hits:v.hits,total:v.total,validated:valid});
 }
 all.sort(rank);return {candidate:all[0]||null,reason:all.length?'Contextos comparados':'Nenhum contexto superou a referência'};
}
export function combineWhite2144(s,colors,minutes,now=Date.now()){
 const candidates=[],f=forecast214(s,Infinity,1800000,{whiteOnly:true});
 // These two searches already compare every supported length and six pattern methods.
 if(f?.leader==='white'&&f.lower>f.baseline?.[2]&&Number.isFinite(f.probabilities?.[2])&&f.trainTotal>=30){
  candidates.push({source:'formation',method:methodLabels214[f.method]||f.method,length:f.length,kind:'next',offset:0,minute:null,lower:f.lower,baseline:f.baseline[2],estimated:f.probabilities[2],trainTotal:f.trainTotal,trainHits:f.trainCounts[2],testTotal:f.validationTotal,testHits:f.testCounts[2],total:f.total,hits:f.numberCounts[0],validated:f.validated===true&&f.target==='white'});
 }
 if(minutes?.method&&minutes.lower>minutes.baseline&&minutes.minute-now/1000>=45)candidates.push({...minutes,source:'minutes',method:methodLabels214[minutes.method]||minutes.method,kind:'minute'});
 const general=colors?.forecast;
 if(general?.leader==='white'&&!general.method?.endsWith('Mirror')&&general.method!==f?.method&&general.lower>general.baseline[2]&&general.trainTotal>=30)candidates.push({source:'shared',method:methodLabels214[general.method]||general.method,length:general.length,kind:'next',offset:0,minute:null,lower:general.lower,baseline:general.baseline[2],estimated:general.probabilities[2],trainTotal:general.trainTotal,trainHits:general.trainCounts[2],testTotal:general.validationTotal,testHits:general.testCounts[2],total:general.total,hits:general.numberCounts[0],validated:general.validated===true&&general.target==='white'});
 const ctx=jointWhite2144(s,now).candidate;if(ctx)candidates.push(ctx);
 candidates.sort(rank);const winner=candidates[0];
 if(!winner)return {validated:false,reason:'Sem formação ou contexto com evidência suficiente',seq:s.lastSeq};
 const {source,method,length,kind,offset,minute,lower,baseline,estimated,trainTotal,trainHits,testTotal,testHits,total,hits,validated}=winner;
 return {source,method,length,kind,offset,minute,lower,baseline,estimated,trainTotal,trainHits,testTotal,testHits,total,hits,validated:validated===true,seq:s.lastSeq,...(length===1?{numberedSequence:[s.corpus[s.corpusLength-1]]}:numberedFormation2142(s,length)),compared:candidates.map(z=>({source:z.source,kind:z.kind,method:z.method,length:z.length,estimated:z.estimated,baseline:z.baseline,validated:z.validated===true}))};
}
export function whiteReport2144(f,h){
 const target=f.kind==='minute'?'Minuto: '+fmt2144(f.minute)+' (horário de Brasília)':'Próxima rodada confirmada';
 return ['NEXO · BRANCO AO VIVO','⚪ BRANCO — '+target,'Última pedra da formação: '+stone(h.number)+' · '+fmt2144(h.minute_epoch)+' · #'+h.seq,
 'Formação ('+f.length+' pedras, antiga → recente): '+(f.numberedSequence||[]).map(stone).join(' '),
 'Método: '+f.method,'Estimativa histórica ajustada: '+pct(f.estimated)+' · Referência: '+pct(f.baseline),
 'Aprendizado: '+f.trainHits+'/'+f.trainTotal+' ocorrências com branco · Teste reservado: '+f.testHits+'/'+f.testTotal,
 'Frequência histórica não garante o branco.'].join('\n\n');
}
