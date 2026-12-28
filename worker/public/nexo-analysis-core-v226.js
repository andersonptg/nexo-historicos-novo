import {analyze221,color,LABELS} from './nexo-analysis-core-v221.js?v=226';
import {makeSegmentCache223} from './nexo-analysis-core-v223.js?v=226';
import {jointObserver222,CONTEXT_LABELS223} from './nexo-analysis-white-v222.js?v=226';
import {numberFit225,estimates225,patternEvidence225} from './nexo-analysis-core-v225.js?v=226';
const dayGap=(a,b)=>Math.round((Date.parse(b+'T00:00Z')-Date.parse(a+'T00:00Z'))/86400000);
export const SCOPES226=[
 {id:'adjacent',label:'Até 2 minutos do horário',match:(t,m)=>Math.abs(t-m)<=2},
 {id:'previous',label:'Dia anterior, mesmo horário',match:(t,m,d,l)=>t===m&&dayGap(d,l)===1},
 {id:'week',label:'Últimos 7 dias, mesmo horário',match:(t,m,d,l)=>t===m&&dayGap(d,l)>=1&&dayGap(d,l)<=7},
 {id:'weekday',label:'Mesmo dia da semana e horário',match:(t,m,d,l)=>t===m&&dayGap(d,l)>0&&dayGap(d,l)%7===0},
 {id:'fortnight',label:'8 a 14 dias atrás, mesmo horário',match:(t,m,d,l)=>t===m&&dayGap(d,l)>=8&&dayGap(d,l)<=14},
 {id:'prev23',label:'2 a 3 dias atrás, mesmo horário',match:(t,m,d,l)=>t===m&&dayGap(d,l)>=2&&dayGap(d,l)<=3},
 {id:'month',label:'15 a 28 dias atrás, mesmo horário',match:(t,m,d,l)=>t===m&&dayGap(d,l)>=15&&dayGap(d,l)<=28},
 {id:'weekdayHour',label:'Mesmo dia da semana e mesma hora',match:(t,m,d,l)=>Math.floor(t/60)===Math.floor(m/60)&&dayGap(d,l)>0&&dayGap(d,l)%7===0},
 {id:'workweek',label:'Dia útil/fim de semana correspondente e horário',match:(t,m,d,l)=>{if(t!==m||d>=l)return false;const w=x=>{const k=new Date(x+'T00:00Z').getUTCDay();return k===0||k===6;};return w(d)===w(l);}}
];
// A minute-based estimate requires at least 2 exact numeric stones, in
// direct or reversed order; all other clock coincidences remain descriptive.
// Untimed color/number/shape/etc. methods keep their independent criteria.
export function eligible226(v){
 if(v.length<2)return false;
 if(v.scope||/^(ctx|t224_|a226_)/.test(v.method)||/Hour|Clock|Minute|Weekday/.test(v.method)){
  return ['number','numberMirror','numberHour','numberClock','numberWeekday','mirrorNumberHour'].includes(v.method)||/^(?:t224|a226)_[^_]+_number(?:Mirror)?$/.test(v.method);
 }
 return true;
}
export function observe226(ctx){
 const inner=jointObserver222(ctx);
 return {...inner,match(method,k,s,at,p){if(k>=2&&(method==='number'||method==='numberMirror'))inner.match(method,k,s,at,p);}};
}
export function evidence226(items,full,labels){
 const base=patternEvidence225(items,full);
 const group=[
  ['Horário + número repetido (2+)',v=>v.length>=2&&(v.method==='numberClock'||v.method==='a226_exact_number'||v.method==='t224_exact_number')],
  ['Horário + espelho numérico (2+)',v=>v.length>=2&&(v.method==='a226_exact_numberMirror'||v.method==='t224_exact_numberMirror')],
  ['Horário + cores (comparação)',v=>v.length>=2&&(v.method==='colorClock'||v.method==='a226_exact_color'||v.method==='t224_exact_color')],
  ['Dia anterior + horário',v=>v.length>=2&&/^a226_previous_(number|color)(Mirror)?$/.test(v.method)],
  ['Número inicial e final + cores',v=>v.method==='anchorBoth'||v.method==='mirrorAnchorBoth'],
  ['Ritmo de minutos + formação',v=>v.length>=2&&/^a226_(hour|recent|minute|mirror|adjacent)_(number|color)(Mirror)?$/.test(v.method)]
 ];
 for(const [heading,match] of group){
  const rank=items.filter(v=>match(v)&&v.raw[0].n+v.raw[1].n>0).map(v=>({v,n:v.raw[0].n+v.raw[1].n,days:new Set([...v.raw[0].days,...v.raw[1].days]).size}));
  rank.sort((a,b)=>b.v.length-a.v.length||b.days-a.days||b.n-a.n||a.v.method.localeCompare(b.v.method));
  const chosen=rank.find(x=>x.n>=5&&x.days>=2)||rank[0];if(!chosen)continue;
  const f=full(chosen.v);base.push({method:f.method,length:f.length,sequence:f.sequence,history:f.history,example:f.example,label:heading+' · '+(labels[f.method]||f.method),limited:chosen.n<5||chosen.days<2});
 }
 return base;
}
// Exact minute and anchor, any 0–14 and any color. One row per archived
// round, chronological outcomes only. A one-stone example never becomes an
// actionable minute strategy. No manufactured minute or cross-gap outcome.
export function anchor226(segs){
 const live=segs.at(-1);if(!live?.a.length)return null;
 const i=live.a.length-1,last=live.a[i],m=live.minutes[i],day=live.day,reference=[{id:'number',label:'Mesmo número e minuto',n:0,days:new Set(),first:Array(15).fill(0),hits:[0,0,0],previous:[],example:null},{id:'color',label:'Mesma cor e minuto',n:0,days:new Set(),first:Array(15).fill(0),hits:[0,0,0],previous:[],example:null}];
 for(const s of segs){if(s.day>=day)continue;
  for(let j=0;j<s.a.length-1;j++){if(s.minutes[j]!==m||s.minutes[j+1]-m>1)continue;
   for(const x of reference){
    if(x.id==='number'?s.a[j]!==last:color(s.a[j])!==color(last))continue;
    const rec={day:s.day,number:s.a[j],time:s.times[j],next:s.a[j+1],nextTime:s.times[j+1],seq:s.seq+j};
    x.n++;x.days.add(s.day);x.first[rec.next]++;x.hits[color(rec.next)]++;x.example=rec;
    if(dayGap(s.day,day)===1)x.previous.push(rec);
   }
  }
 }
 return {number:last,minute:live.times[i],comparisons:reference.map(x=>({...x,days:x.days.size,previous:x.previous.slice(-8)}))};
}
// All outputs use the sample for the selected formation only. Never multiply
// probabilities across correlated strategies or select a fallback by holdout.
export function makeAnalyzer226(){
 const decode=makeSegmentCache223();
 return (days,gaps=[])=>{
  const segs=decode(days,gaps),r=analyze221(days,gaps,{segments:segs,observe:observe226,extraContexts:CONTEXT_LABELS223,colorTargets:[0,1,2],strict:true,compact:true,timeAnalysis:true,trace225:true,extraTime226:SCOPES226,align226:true,eligible226,patternEvidence:evidence226,numberFit:(items,base,full,ref)=>numberFit225(items.filter(eligible226),base,full,ref)});
  if(!r)return null;
  const enrich=s=>s?{...s,label:r.labels[s.method]||s.method}:null;
  const e=estimates225(r);
  return {version:226,head:r.head,rows:r.rows,days:r.days,configurations:r.configurations,matched:r.matched,methods:Object.keys(r.labels).length,color:enrich(r.color),numberCandidates:r.numberCandidates.map(enrich),estimates:{color:enrich(e.color),number:enrich(e.number)},patterns:r.patterns,jointWhite:r.jointWhite,clockContext:r.clockContext,anchor:anchor226(segs)};
 };
}
