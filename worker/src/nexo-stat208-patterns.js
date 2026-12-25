// V208: automatic SHORTEST supported formation, independent days and
// observed frequency. No administrator-defined pattern size or sample size.
import {GAP207,methodLabels207} from './nexo-stat207-patterns.js';
const DELIM=254,names=['red','black','white'];
const cOf=n=>n===GAP207?GAP207:n===0?2:n<=7?0:1;
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
const dayCache=new Map();
export function localDay208(epoch){
 // Cache minute keys only near midnight implicitly by computing an exact
 // local date once per UTC hour. São Paulo's offset is on whole hours.
 const h=Math.floor(epoch/3600);let day=dayCache.get(h);
 if(!day){const p=Object.fromEntries(formatter.formatToParts(new Date(epoch*1000)).map(x=>[x.type,x.value]));day=p.year+'-'+p.month+'-'+p.day;if(dayCache.size>=512)dayCache.clear();dayCache.set(h,day);}
 return day;
}
export function markDay208(s,day){
 if(!Array.isArray(s.daySpans))s.daySpans=[];
 if(!day)return;
 const spans=s.daySpans,index=s.corpusLength-1;
 if(!spans.length||spans.at(-1).day!==day)spans.push({start:index,day});
}
export function evidence208(s){
 const days=new Set((s?.daySpans||[]).map(x=>x.day)).size,rows=Math.max(0,Number(s?.rows)||0);
 // Statistical guardrails are automatic, not a fixed user-chosen length.
 // More data calls for more support; evidence must span independent dates.
 return {minMatches:Math.max(10,Math.ceil(Math.sqrt(rows)/10)),minDays:Math.max(2,Math.min(4,days>=20?4:days>=3?3:2)),archiveDays:days,minDayAgreement:2/3,automatic:true};
}
function dayIds(s){
 const arr=new Uint32Array(s.corpusLength);const ids=new Map(),spans=s.daySpans||[];
 for(let i=0;i<spans.length;i++){
  const {start,day}=spans[i];if(!ids.has(day))ids.set(day,ids.size+1);
  arr.fill(ids.get(day),start,spans[i+1]?.start??s.corpusLength);
 }
 return {arr,count:ids.size};
}
const colorRows=counts=>{const total=counts[0]+counts[1]+counts[2];return names.map((color,i)=>({color,count:counts[i],percentage:total?100*counts[i]/total:null}));};
function leader(a,b,c){return a>b&&a>c?0:b>a&&b>c?1:c>a&&c>b?2:-1;}
function lowerBound(k,n){if(!n)return 0;const z=1.96,p=k/n,z2=z*z;return (p+z2/(2*n)-z*Math.sqrt((p*(1-p)+z2/(4*n))/n))/(1+z2/n);}
function zFunction(a){const z=new Uint32Array(a.length);let l=0,r=0;for(let i=1;i<a.length;i++){let k=i<r?Math.min(r-i,z[i-l]):0;while(i+k<a.length&&a[k]===a[i+k])k++;z[i]=k;if(i+k>r){l=i;r=i+k;}}return z;}
function baselineOf(corpus,n){
 const totals=[0,0,0];for(let i=0;i<n;i++)if(corpus[i]!==GAP207)totals[cOf(corpus[i])]++;
 const total=totals.reduce((a,b)=>a+b,0)||1;
 return totals.map((x,i)=>Math.max(x/total,i===2?1/15:7/15));
}
// All valid older occurrences are bucketed by maximum matching suffix length.
// Descending cumulative counts make every possible length available without
// expanding each match across all its prefixes. Per-date leaders are updated
// in constant time for each occurrence. The shortest qualifying match wins.
export function method208(corpus,n,m,kind,mirror,dayIndex,dayCount,rules,baseline,maxEligibleLength=Infinity){
 const method=kind+(mirror?'Mirror':'');
 if(n<3||m<2)return {method,observed:null,eligible:null};
 const project=kind==='color'?cOf:v=>v;
 const a=new Uint8Array(m+1+n);for(let k=0;k<m;k++)a[k]=project(corpus[n-1-k]);a[m]=DELIM;
 for(let k=0;k<n;k++)a[m+1+k]=project(corpus[mirror?k:n-1-k]);
 const z=zFunction(a),heads=new Int32Array(m+1),links=new Int32Array(n);heads.fill(-1);let longest=0;
 for(let k=0;k<n;k++){
  const j=mirror?k:n-1-k;
  if(mirror?j===0:j===n-1)continue;
  const at=mirror?j-1:j+1,following=corpus[at];
  if(following===GAP207||!dayIndex[at])continue;
  const len=Math.min(m,z[m+1+k],mirror?n-1-j:m);
  if(len<2)continue;
  links[j]=heads[len];heads[len]=j;if(len>longest)longest=len;
 }
 const counts=[0,0,0],perDay=new Uint32Array((dayCount+1)*3),dayTotals=new Uint32Array(dayCount+1),dayLeaders=[0,0,0];
 let distinct=0,supported=0,observed=null,eligible=null;
 const summary=(len)=>{
  const total=counts[0]+counts[1]+counts[2],lead=leader(...counts),agree=lead<0?0:dayLeaders[lead];
  const agreement=supported?agree/supported:0;
  const score=lead<0?0:lowerBound(counts[lead],total)-baseline[lead];
  const qualified=lead>=0&&total>=rules.minMatches&&distinct>=rules.minDays&&agree>=rules.minDays&&agreement>=rules.minDayAgreement&&score>0&&len<=maxEligibleLength;
  return {length:len,total,colors:colorRows(counts),leader:lead<0?null:names[lead],target:qualified?names[lead]:null,score,distinctDays:distinct,supportingDays:supported,agreeingDays:agree,dayAgreement:agreement};
 };
 for(let len=longest;len>=2;len--){
  for(let j=heads[len];j!==-1;j=links[j]){
   const at=mirror?j-1:j+1,color=cOf(corpus[at]),d=dayIndex[at],idx=d*3,old=dayTotals[d];
   if(old>=2){const prior=leader(perDay[idx],perDay[idx+1],perDay[idx+2]);if(prior>=0)dayLeaders[prior]--;}
   if(old===0)distinct++;if(old===1)supported++;
   dayTotals[d]++;perDay[idx+color]++;counts[color]++;
   if(dayTotals[d]>=2){const after=leader(perDay[idx],perDay[idx+1],perDay[idx+2]);if(after>=0)dayLeaders[after]++;}
  }
  if(!observed)observed=summary(len);
  // Test only genuinely changed evidence, but a larger match may also be
  // eligible when a shorter suffix has exactly the same observations.
  // No upper bound on length; each qualifying shorter length replaces it.
  if(len<=maxEligibleLength&&counts[0]+counts[1]+counts[2]>=rules.minMatches&&distinct>=rules.minDays){
   const r=summary(len);if(r.target)eligible=r;
  }
 }
 return {method,observed,eligible};
}
function preview(corpus,n,length,kind){
 const start=n-length,out=[],encode=v=>kind.startsWith('color')?names[cOf(v)]:v;
 if(length<=32){for(let i=start;i<n;i++)out.push(encode(corpus[i]));}
 else {for(let i=start;i<start+16;i++)out.push(encode(corpus[i]));out.push('…');for(let i=n-16;i<n;i++)out.push(encode(corpus[i]));}
 return out;
}
export function forecast208(s,maxEligibleLength=Infinity){
 const n=s.corpusLength,m=Math.min(s.runLength,Math.max(0,n-1)),rules=evidence208(s);
 if(!s.corpus||m<2)return null;
 const {arr,count}=dayIds(s),base=baselineOf(s.corpus,n);
 const run=(kind,mirror)=>method208(s.corpus,n,m,kind,mirror,arr,count,rules,base,maxEligibleLength);
 const methods=[run('number',false),run('number',true),run('color',false),run('color',true)];
 const candidates=methods.filter(v=>v.eligible).map(v=>({method:v.method,...v.eligible})).sort((a,b)=>a.length-b.length||b.score-a.score||b.agreeingDays-a.agreeingDays||b.total-a.total||a.method.localeCompare(b.method));
 const observed=methods.filter(v=>v.observed).map(v=>({method:v.method,...v.observed})).sort((a,b)=>b.length-a.length||b.total-a.total||a.method.localeCompare(b.method));
 const best=candidates[0],chosen=best||observed[0]||{method:'number',length:2,total:0,colors:colorRows([0,0,0]),target:null,distinctDays:0,agreeingDays:0};
 // Independently qualifying methods that disagree (even at different
 // lengths) are not a signal. Never choose between contrary evidence.
 const conflict=!!best&&candidates.some(c=>c.target!==best.target);
 return {seq:s.lastSeq,sequence:preview(s.corpus,n,chosen.length,chosen.method),length:chosen.length,total:chosen.total,colors:chosen.colors,target:best&&!conflict?best.target:null,
  method:chosen.method,minimum:rules.minMatches,requiredDays:rules.minDays,distinctDays:chosen.distinctDays||0,agreeingDays:chosen.agreeingDays||0,conflict,automatic:true,
  methods:methods.map(v=>({method:v.method,observedLength:v.observed?.length||0,observedTotal:v.observed?.total||0,observedDays:v.observed?.distinctDays||0,eligibleLength:v.eligible?.length||0,total:v.eligible?.total||0,target:v.eligible?.target||null,distinctDays:v.eligible?.distinctDays||0,agreeingDays:v.eligible?.agreeingDays||0,colors:v.eligible?.colors||v.observed?.colors||null}))};
}
