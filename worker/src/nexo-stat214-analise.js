// V214: conservative chronological validation of every supported pattern length.
// All forecasts are descriptive estimates from previous results, not certainty.
import {GAP207} from './nexo-stat207-patterns.js';
const NAMES=['red','black','white'],FAIR=[7/15,7/15,1/15],PRIOR=15,DELIM=254;
const color=n=>n===GAP207?GAP207:n===0?2:n<=7?0:1;
const sum=a=>a[0]+a[1]+a[2];
const lead=a=>{const i=a.indexOf(Math.max(...a));return a.filter(v=>v===a[i]).length===1?i:-1;};
const vector=(counts,base)=>counts.map((v,i)=>(v+PRIOR*base[i])/(sum(counts)+PRIOR));
const dist=(a,p)=>NAMES.map((c,i)=>({color:c,count:a[i],percentage:sum(a)?100*a[i]/sum(a):null,estimated:100*p[i]}));
const brier=(p,counts)=>sum(counts)?counts.reduce((acc,k,i)=>acc+k*p.reduce((v,x,j)=>v+(x-Number(i===j))**2,0),0)/sum(counts):null;
export const methodLabels214={number:'Repetição de números',numberMirror:'Espelhamento de números',color:'Repetição de cores',colorMirror:'Espelhamento de cores',anchorColor:'Número inicial + cores',anchorColorMirror:'Número inicial + cores espelhadas'};
export function evidence214(s){
 const archiveDays=new Set((s?.daySpans||[]).map(x=>x.day)).size,rows=Math.max(0,Number(s?.rows)||0);
 const minMatches=Math.max(30,Math.min(100,Math.ceil(Math.sqrt(rows)/5)));
 return {policy:'validated-v214',archiveDays,minMatches,minDays:4,minShare:.55,minMargin:2,minValidation:Math.max(20,Math.ceil(minMatches/2)),minValidationDays:3,prior:PRIOR,automatic:true};
}
function daySplit(s,n){
 const ids=[...new Set((s.daySpans||[]).map(x=>x.day))].sort(),day=new Uint32Array(n);
 const map=new Map(ids.map((d,i)=>[d,i+1]));
 for(let i=0;i<(s.daySpans||[]).length;i++){
  const span=s.daySpans[i];day.fill(map.get(span.day)||0,span.start,s.daySpans[i+1]?.start??n);
 }
 const today=day[n-1]||ids.length,complete=Math.max(0,today-1),recent=complete?Math.max(1,Math.ceil(complete*.25)):0,trainEnd=complete-recent;
 const global=[0,0,0],partStart=[n,n,n],partEnd=[0,0,0];
 const part=d=>d<=trainEnd?0:d<today?1:2;
 for(let i=0;i<n;i++)if(day[i]){
  const k=part(day[i]);partStart[k]=Math.min(partStart[k],i);partEnd[k]=i+1;
  if(k===0&&s.corpus[i]!==GAP207)global[color(s.corpus[i])]++;
 }
 return {day,today,complete,trainEnd,trainDays:trainEnd,validationDays:recent,base:vector(global,FAIR),partStart,partEnd,part};
}
function zfunction(a){
 const z=new Uint32Array(a.length);let l=0,r=0;
 for(let i=1;i<a.length;i++){let k=i<r?Math.min(r-i,z[i-l]):0;while(i+k<a.length&&a[k]===a[i+k])k++;z[i]=k;if(i+k>r){l=i;r=i+k;}}
 return z;
}
// A reference and its outcome must be wholly before the current suffix.
// No round from the suffix may be used as its own precedent.
function matches(c,n,m,isColor,mirror,split,mirrorAfter=false){
 const day=split.day;
 const project=isColor?color:v=>v,a=new Uint8Array(m+1+n);
 for(let k=0;k<m;k++)a[k]=project(c[n-1-k]);a[m]=DELIM;
 for(let k=0;k<n;k++)a[m+1+k]=project(c[mirror?k:n-1-k]);
 const z=zfunction(a),heads=new Int32Array(m+1),links=new Int32Array(n);heads.fill(-1);let longest=0;
 for(let k=0;k<n;k++){
  const j=mirror?k:n-1-k,at=mirror?(mirrorAfter?j:j-1):j+1;
  if(at<0||at>=n||c[at]===GAP207||!day[at])continue;
  const cap=mirror?Math.floor((n-j-(mirrorAfter?1:0))/2):n-2-j;
  // No training reference may contain held-out stones (or vice versa).
  const part=split.part(day[at]),within=mirror?split.partEnd[part]-j-(mirrorAfter?1:0):j-split.partStart[part]+1;
  const len=Math.min(m,z[m+1+k],cap,within);
  if(len<2)continue;
  links[j]=heads[len];heads[len]=j;if(len>longest)longest=len;
 }
 return {heads,links,longest};
}
function empty(){return {all:[0,0,0],allNumbers:Array(15).fill(0),trainNumbers:Array(15).fill(0),train:[0,0,0],test:[0,0,0],byDay:new Map(),testByDay:new Map()};}
function add(acc,c,j,mirror,split,independent,actual=null){
 const at=actual??(mirror?j-1:j+1),d=split.day[at],k=color(c[at]);acc.all[k]++;acc.allNumbers[c[at]]++;
 if(!independent)return;
 if(d<=split.trainEnd){
  acc.train[k]++;acc.trainNumbers[c[at]]++;let row=acc.byDay.get(d);if(!row){row=[0,0,0];acc.byDay.set(d,row);}row[k]++;
 }else if(d<split.today){
  acc.test[k]++;let row=acc.testByDay.get(d);if(!row){row=[0,0,0];acc.testByDay.set(d,row);}row[k]++;
 }
}
// One-sided conservative screening penalty; assumes independent observations.
// Disjoint windows reduce overlap, but do not establish independence.
export const lower214=(k,n,tests=1)=>n?Math.max(0,k/n-Math.sqrt(Math.log(Math.max(1,tests)/.05)/(2*n))):0;
function summarize(acc,length,split,rules,maxEligibleLength,tests){
 const train=acc.train.slice(),test=acc.test.slice(),all=acc.all.slice(),tn=sum(train),vn=sum(test),tt=sum(all),t=rules.whiteOnly?2:lead(train);
 let supported=0,agree=0;
 for(const counts of acc.byDay.values())if(sum(counts)>=2){supported++;if(rules.whiteOnly?counts[2]/sum(counts)>split.base[2]:lead(counts)===t&&t>=0)agree++;}
 let validationAgreement=0;for(const counts of acc.testByDay.values())if(sum(counts)>=2&&(rules.whiteOnly?counts[2]/sum(counts)>split.base[2]:lead(counts)===t))validationAgreement++;
 const share=t<0?0:train[t]/tn,margin=t<0?0:train[t]-Math.max(...train.filter((v,i)=>i!==t));
 const lower=t<0?0:lower214(train[t],tn,tests),edge=t<0?-1:lower-split.base[t];
 const trained=vector(train,split.base);
 const checks={sample:tn>=rules.minMatches,days:agree>=rules.minDays,daysAgreement:supported>0&&agree/supported>=.67,leader:t>=0&&(rules.allowWhite===true||t!==2),share:rules.whiteOnly?train[2]>=5&&share>split.base[2]:share>=rules.minShare,margin:rules.whiteOnly||margin>=rules.minMargin,fresh:length<=maxEligibleLength,trainingReference:edge>0};
 if(rules.privateReport&&!rules.whiteOnly)checks.adjustedLeader=t>=0&&lead(trained)===t;
 const blockers=Object.keys(checks).filter(k=>!checks[k]);
 // Freeze the estimate from training. All-occurrence frequencies are descriptive only.
 return {length,total:tt,trainTotal:tn,validationTotal:vn,colors:dist(all,trained),numberCounts:acc.allNumbers,trainNumberCounts:acc.trainNumbers,trainCounts:train,testCounts:test,learned:trained,probabilities:trained,baseline:split.base,lower,edge,
  leader:t>=0?NAMES[t]:null,target:blockers.length?null:NAMES[t],agreeingDays:agree,distinctDays:acc.byDay.size,validationAgreement,validationDistinctDays:acc.testByDay.size,share,margin,blockers};
}
const better=(a,b)=>!b||a.edge>b.edge+1e-12||Math.abs(a.edge-b.edge)<=1e-12&&(a.trainTotal>b.trainTotal||a.trainTotal===b.trainTotal&&a.length>b.length);
function rank(a,b){if(!b)return true;return a.blockers.length<b.blockers.length||a.blockers.length===b.blockers.length&&better(a,b);}
function analyze(c,n,m,method,isColor,mirror,anchor,split,rules,maxEligibleLength,matched,budget,tests){
 const mirrorAfter=rules.whiteOnly&&mirror;
 const {heads,links,longest}=matched||matches(c,n,m,isColor,mirror,split,mirrorAfter);
 let observed=null,eligible=null,diagnostic=null,active=[],highest=null;

 for(let length=longest;length>=2;length--){
  for(let j=heads[length];j!==-1;j=links[j])active.push(j);
  budget.left-=active.length;
  if(budget.left<0)return {method,observed:null,eligible:null,diagnostic:null,incomplete:true};
  // Sort in chronological order. A formation AND its outcome cannot overlap another counted sample.
  active.sort((a,b)=>a-b);const acc=empty();let lastEnd=-1;
  for(const j of active){
   if(anchor&&c[mirror?j+length-1:j-length+1]!==c[n-length])continue;
   const start=mirror?(mirrorAfter?j:j-1):j-length+1,end=mirror?(mirrorAfter?j+length:j+length-1):j+1;
   if(mirrorAfter&&(end>=n-length||c[end]===GAP207||!split.day[end]))continue;
   const independent=start>lastEnd;
   if(independent)lastEnd=end;
   add(acc,c,j,mirror,split,independent,mirrorAfter?end:null);
  }
  if(!sum(acc.all))continue;
  const r=summarize(acc,length,split,rules,maxEligibleLength,tests);
  if(!observed)observed=r;
  if(rank(r,diagnostic))diagnostic=r;
  if(r.target){
   if(better(r,eligible))eligible=r;
   if(rules.privateReport&&(!highest||r.learned[NAMES.indexOf(r.target)]>highest.learned[NAMES.indexOf(highest.target)]+1e-12||Math.abs(r.learned[NAMES.indexOf(r.target)]-highest.learned[NAMES.indexOf(highest.target)])<=1e-12&&(r.length>highest.length||r.length===highest.length&&better(r,highest))))highest=r;

  }
 }
 return {method,observed,eligible,diagnostic,highest,incomplete:false};
}
function preview(c,n,length,kind){
 const start=n-length,x=[],convert=(v,i)=>kind.startsWith('number')||(kind.startsWith('anchorColor')&&i===start)?v:NAMES[color(v)];
 if(length<=32)for(let i=start;i<n;i++)x.push(convert(c[i],i));
 else{for(let i=start;i<start+16;i++)x.push(convert(c[i],i));x.push('…');for(let i=n-16;i<n;i++)x.push(convert(c[i],i));}
 return x;
}
function validate(chosen,rules){
 const n=chosen.validationTotal,t=NAMES.indexOf(chosen.target);
 const binary=p=>n?(chosen.testCounts[2]*(1-p)**2+(n-chosen.testCounts[2])*p*p)/n:null;
 const loss=rules.whiteOnly?binary(chosen.learned[2]):brier(chosen.learned,chosen.testCounts),baseLoss=rules.whiteOnly?binary(chosen.baseline[2]):brier(chosen.baseline,chosen.testCounts);
 const reasons=[],lower=t<0?0:lower214(chosen.testCounts[t],n);
 if(n<rules.minValidation)reasons.push('validationSample');
 if(chosen.validationAgreement<rules.minValidationDays||chosen.validationAgreement/Math.max(1,chosen.validationDistinctDays)<.67)reasons.push('validationDays');
 if(rules.whiteOnly?chosen.testCounts[2]<3||chosen.testCounts[2]/Math.max(n,1)<=chosen.baseline[2]:t<0||lead(chosen.testCounts)!==t||chosen.testCounts[t]/Math.max(n,1)<.5)reasons.push('validationLeader');
 if(t<0||lower<=chosen.baseline[t])reasons.push('validationReference');
 if(loss===null||baseLoss===null||loss>=baseLoss-1e-10)reasons.push('validationBaseline');
 return {validated:reasons.length===0,blockers:reasons,count:n,counts:chosen.testCounts,score:loss,baselineScore:baseLoss,lower};
}
export function forecast214(s,maxEligibleLength=Infinity,workBudget=1800000,options={}){
 const n=s?.corpusLength||0,m=Math.min(s?.runLength||0,Math.max(0,n-1));if(!s?.corpus||m<2)return null;
 const c=s.corpus,rules={...evidence214(s),allowWhite:options.allowWhite===true||options.whiteOnly===true,whiteOnly:options.whiteOnly===true,privateReport:options.privateReport===true},split=daySplit(s,n);
 const forward=matches(c,n,m,true,false,split),reverse=matches(c,n,m,true,true,split,rules.whiteOnly);
 const budget={left:workBudget},tests=Math.max(1,12*(m-1));
 const run=(name,col,rev,anchor,matched)=>analyze(c,n,m,name,col,rev,anchor,split,rules,maxEligibleLength,matched,budget,tests);
 const methods=[run('number',false,false,false),run('numberMirror',false,true,false),run('color',true,false,false,forward),run('colorMirror',true,true,false,reverse),run('anchorColor',true,false,true,forward),run('anchorColorMirror',true,true,true,reverse)];
 const eligible=methods.filter(x=>x.eligible).map(x=>({method:x.method,...x.eligible})).sort((a,b)=>b.edge-a.edge||b.trainTotal-a.trainTotal||b.length-a.length||a.method.localeCompare(b.method));
 const candidates=methods.filter(x=>x.diagnostic).map(x=>({method:x.method,...x.diagnostic})).sort((a,b)=>rules.privateReport?
  a.blockers.length-b.blockers.length||b.edge-a.edge||b.trainTotal-a.trainTotal||b.length-a.length||a.method.localeCompare(b.method):
  a.blockers.length-b.blockers.length||b.agreeingDays-a.agreeingDays||b.share-a.share||a.length-b.length||b.trainTotal-a.trainTotal);
 const preference={number:0,anchorColor:1,color:2,numberMirror:3,anchorColorMirror:4,colorMirror:5};
 const privateCandidates=rules.privateReport?methods.filter(x=>x.highest).map(x=>({method:x.method,...x.highest})).sort((a,b)=>b.learned[NAMES.indexOf(b.target)]-a.learned[NAMES.indexOf(a.target)]||b.length-a.length||b.edge-a.edge||preference[a.method]-preference[b.method]):[];
 const best=rules.privateReport?privateCandidates[0]:eligible[0],chosen=best||candidates[0];
 const incomplete=methods.some(x=>x.incomplete),conflict=!!best&&(rules.privateReport?privateCandidates.some(x=>x.target!==best.target&&best.learned[NAMES.indexOf(best.target)]-x.learned[NAMES.indexOf(x.target)]<=.02):eligible.some(x=>x.target!==best.target&&best.edge-x.edge<=.02));
 const diagnostics=methods.map(x=>({method:x.method,incomplete:x.incomplete,observedLength:x.observed?.length||0,observedTotal:x.observed?.total||0,eligibleLength:x.eligible?.length||0,total:x.eligible?.total||0,agreeingDays:x.eligible?.agreeingDays||0,target:x.eligible?.target||null,
  candidateLength:x.diagnostic?.length||0,candidateTotal:x.diagnostic?.trainTotal||0,candidateDays:x.diagnostic?.agreeingDays||0,blockers:x.incomplete?['budget']:x.diagnostic?.blockers||['sample']}));
 if(!chosen)return {policy:rules.policy,seq:s.lastSeq,sequence:preview(c,n,2,'number'),length:2,total:0,colors:dist([0,0,0],split.base),probabilities:split.base,baseline:split.base,target:null,blockers:[incomplete?'budget':'sample'],methods:diagnostics,minimum:rules.minMatches,requiredDays:rules.minDays,trainDays:split.trainDays,validationDays:split.validationDays};
 const validation=best?validate(best,rules):{validated:false,blockers:[],count:chosen.validationTotal,counts:chosen.testCounts,score:null,baselineScore:null};
 const blockers=[...(conflict?['conflict']:[]),...(incomplete?['budget']:[]),...(best?validation.blockers:chosen.blockers)];
 return {...chosen,policy:rules.policy,seq:s.lastSeq,sequence:preview(c,n,chosen.length,chosen.method),anchorNumber:c[n-chosen.length],anchorColor:NAMES[color(c[n-chosen.length])],
  target:best&&!blockers.length?best.target:null,validated:!!best&&!blockers.length,validation,conflict,blockers,methods:diagnostics,minimum:rules.minMatches,requiredDays:rules.minDays,trainDays:split.trainDays,validationDays:split.validationDays};
}
export function evaluate214(audit,forecast,round){
 if(forecast?.policy!=='validated-v214'||!forecast.validated||forecast.auditEligible!==true||!forecast.target||round.seq!==forecast.seq+1||!Array.isArray(forecast.probabilities)||!Array.isArray(forecast.baseline))return audit;
 const i=NAMES.indexOf(round.color);if(i<0)return audit;
 const counts=[0,0,0];counts[i]=1;
 const a=audit||{count:0,exact:0,brierSum:0,baseSum:0};
 return {count:a.count+1,exact:a.exact+Number(round.color===forecast.target),brierSum:a.brierSum+brier(forecast.probabilities,counts),baseSum:a.baseSum+brier(forecast.baseline,counts)};
}

// Prospective observations are never replayed or reused as historical validation.
// A rolling, bounded, disjoint sample measures actual one-round performance.
export function auditRound214(audit,f,r,day){
 if(!f?.validated||!f.target||f.auditEligible!==true||f.policy!=='validated-v214'||r.seq!==f.seq+1||!NAMES.includes(r.color))return audit;
 const a=audit||{items:[],lastSeq:0};
 if(f.seq-f.length+1<=Number(a.lastSeq||0))return a;
 const i=NAMES.indexOf(r.color),t=NAMES.indexOf(f.target),counts=[0,0,0];counts[i]=1;
 const entry={seq:r.seq,day,exact:Number(i===t),base:f.baseline[t],loss:brier(f.probabilities,counts),baseLoss:brier(f.baseline,counts)};
 if(![entry.base,entry.loss,entry.baseLoss].every(Number.isFinite))return a;
 return {lastSeq:r.seq,items:[...(a.items||[]).slice(-199),entry]};
}
export function auditStatus214(audit){
 const items=audit?.items||[],n=items.length,days=new Set(items.map(x=>x.day)).size;
 const exact=items.reduce((a,b)=>a+b.exact,0),expected=items.reduce((a,b)=>a+b.base,0);
 const brierSum=items.reduce((a,b)=>a+b.loss,0),baseSum=items.reduce((a,b)=>a+b.baseLoss,0);
 // Operational safety margin, not a proof of future edge or a profit metric.
 const ready=n>=100&&days>=3&&exact>expected&&lower214(exact,n)>expected/n&&brierSum/n+.02<baseSum/n;
 return {count:n,days,exact,brierSum,baseSum,expected,ready,required:100,requiredDays:3};
}
