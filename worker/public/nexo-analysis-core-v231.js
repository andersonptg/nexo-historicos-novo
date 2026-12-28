import {makeAnalyzer230} from './nexo-analysis-core-v230.js?v=231';
import {makeSegmentCache223} from './nexo-analysis-core-v223.js?v=231';
import {context231} from './nexo-analysis-context-v231.js?v=231';
export function makeAnalyzer231(){
 const run=makeAnalyzer230(),decode=makeSegmentCache223();
 return (days,gaps=[])=>{
  const r=run(days,gaps);if(!r)return null;
  const context=context231(decode(days,gaps)),old=r.leader230;
  // New time-conditioned cohorts may appear descriptively when the more
  // specific numeric/clock evidence is unavailable; no validation bypass.
  const specific=old&&!old.limited&&/^clock(Number|AnchorColor|Color|Mirror|Anchor)229$|^a226_exact_/.test(old.method);
  const leader231=!specific&&context?.selected?context.selected:old;
  return {...r,version:231,context231:context,leader231,methods:r.methods+(context?.families||0),configurations:r.configurations+(context?.configurations||0)};
 };
}
