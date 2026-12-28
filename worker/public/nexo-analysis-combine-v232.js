import {makeAnalyzer227} from './nexo-analysis-validated-v232.js?v=232';
import {transition228} from './nexo-analysis-core-v228.js?v=230';
import {clockLeader229} from './nexo-analysis-core-v229.js?v=230';
import {evidence226} from './nexo-analysis-core-v226.js?v=230';
import {PAIRS230,SCALARS230,evidenceMath230,wheelOffsets230} from './nexo-analysis-math-v230.js?v=230';
// The headline still uses the V227 validated estimate if one exists. For
// descriptive mode only, prefer a mature same-clock match over broad context,
// and prefer a formation over a lone color. Never rank by observed win rate.
export function selectLeader230(base,advanced=[]){
 const mature=p=>p&&!p.limited&&p.history?.n>=30&&p.history.days>=8;
 if(mature(base)&&/^clock(Number|AnchorColor|Color|Mirror|Anchor)229$/.test(base.method))return base;
 const ranked=advanced.filter(mature).sort((a,b)=>b.length-a.length||b.history.days-a.history.days||b.history.n-a.history.n||a.method.localeCompare(b.method));
 const atTime=ranked.find(p=>/^a226_exact_/.test(p.method));if(atTime)return atTime;
 if(mature(base)&&!/^colorAnchor229$/.test(base.method))return base;
 const any=ranked.find(p=>/^(wx|mx)/.test(p.method));return any||base||ranked[0]||null;
}
export function makeAnalyzer230(decode){
 const run=makeAnalyzer227({decode,advanced:{pairs:PAIRS230,scalars:SCALARS230,evidence:(items,full,labels)=>[...evidence226(items,full,labels),...evidenceMath230(items,full,labels)]},augment228:segs=>({transition:transition228(segs),clockLeader:clockLeader229(segs),wheel:wheelOffsets230(segs)})});
 return (days,gaps=[])=>{const r=run(days,gaps);if(!r)return null;const advancedPatterns=r.patterns.filter(p=>p.group);return {...r,version:230,advancedPatterns,leader230:selectLeader230(r.clockLeader?.selected,advancedPatterns)};};
}
