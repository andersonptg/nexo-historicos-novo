import {analyze221,segments221} from './nexo-analysis-engine-v232.js?v=232';
import {jointObserver222,CONTEXT_LABELS223} from './nexo-analysis-white-v222.js?v=223';
// Reuse validated, decoded completed archives. Only decode a changed day or gap set.
export function makeSegmentCache223(){
 const cache=new Map();
 return (days,gaps=[])=>{
  const out=[],keep=new Set(),cut=[...new Set(gaps)].sort((a,b)=>a-b);let prev=0;
  for(const d of [...days].sort((a,b)=>a.day.localeCompare(b.day))){
   if(keep.has(d.day))throw Error('Data duplicada');keep.add(d.day);
   const ranges=d.runs.map(r=>[r.seq,r.seq+r.n.length-1]);
   const signature=cut.filter(x=>ranges.some(([a,b])=>x>=a&&x<b)).join(',');
   let old=cache.get(d.day);
   if(!old||old.doc!==d||old.signature!==signature){old={doc:d,signature,segs:segments221([d],cut)};cache.set(d.day,old);}
   for(const s of old.segs){if(s.seq<=prev)throw Error('Arquivo temporal fora de ordem');out.push(s);prev=s.seq+s.a.length-1;}
  }
  for(const key of cache.keys())if(!keep.has(key))cache.delete(key);
  return out;
 };
}
