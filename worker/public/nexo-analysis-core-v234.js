import {makeAnalyzer230} from './nexo-analysis-combine-v232.js?v=232';
import {makeSegmentCache223} from './nexo-analysis-decode-v232.js?v=232';
import {context231} from './nexo-analysis-context-v232.js?v=232';
import {whiteAudit233} from "./nexo-analysis-white-audit-v233.js?v=233";
import {makeColorReview234} from "./nexo-analysis-color-review-v234.js?v=234";
export function makeAnalyzer234(){
 const decode=makeSegmentCache223(),run=makeAnalyzer230(decode),review=makeColorReview234();
 return (days,gaps=[])=>{
  const r=run(days,gaps);if(!r)return null;
  const segs=decode(days,gaps),context=context231(segs),whiteAudit=whiteAudit233(segs),old=r.leader230;
  // New time-conditioned cohorts may appear descriptively when the more
  // specific numeric/clock evidence is unavailable; no validation bypass.
  const specific=old&&!old.limited&&/^clock(Number|AnchorColor|Color|Mirror|Anchor)229$|^a226_exact_/.test(old.method);
  const leader231=!specific&&context?.selected?context.selected:old;
  return {...r,version:234,colorReview234:review(segs),whiteAudit233:whiteAudit,context231:context,leader231,methods:r.methods+(context?.families||0)+(whiteAudit?.families||0),configurations:r.configurations+(context?.configurations||0)+(whiteAudit?.configurations||0)};
 };
}
