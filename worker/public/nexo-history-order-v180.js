/* V180 — stable chronological display, never writes or creates rounds. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NexoHistoryOrder180=api;})(globalThis,()=>{
'use strict';
const seq=r=>r?.seq==null||r.seq===''?null:Number.isSafeInteger(Number(r.seq))?Number(r.seq):null;
const stamp=r=>Number(r?.minute_epoch)||0;
const id=r=>typeof r?.id==='string'&&r.id?r.id:null;
const fingerprint=r=>JSON.stringify([r?.id??null,r?.seq??null,r?.minute_epoch??null,r?.number??null,r?.color??null,r?.multiplier??null]);
function compare(a,b){const t=stamp(b)-stamp(a);if(t)return t;const sa=seq(a),sb=seq(b);if(sa!==sb)return sa===null?1:sb===null?-1:sb-sa;const ak=id(a)||fingerprint(a),bk=id(b)||fingerprint(b);return ak<bk?-1:ak>bk?1:0;}
function order(rows){if(!Array.isArray(rows))return [];return rows.slice().sort(compare);}
function chronological(a,b){const t=stamp(a)-stamp(b);if(t)return Math.sign(t);const x=seq(a),y=seq(b);return x!==null&&y!==null?Math.sign(x-y):0;}
function same(a,b){return !!a&&!!b&&(id(a)&&id(b)?id(a)===id(b):fingerprint(a)===fingerprint(b));}
function newHead(previous,rows){const head=rows?.[0];if(!previous||!head||same(previous,head))return false;return chronological(head,previous)>0;}
// A newer snapshot may be shorter, but an older network response must never replace the current head.
function stale(previous,rows){return !!previous&&(!rows?.length||chronological(rows[0],previous)<0||
  (chronological(rows[0],previous)===0&&!same(rows[0],previous)&&rows.some((r,i)=>i>0&&same(r,previous))&&seq(rows[0])===null));}
function keys(rows){const counts=new Map();return rows.map(r=>{const k=fingerprint(r),n=counts.get(k)||0;counts.set(k,n+1);return k+'|'+n;});}
// Keep existing DOM nodes and listeners; remove only vanished stones, insert new ones in exact order.
function reconcile(host,rows,make,update,namespace=''){const ks=keys(rows).map(k=>namespace+'|'+k);const existing=new Map();for(const el of Array.from(host.children)){if(el.dataset?.nx180Key!==undefined)existing.set(el.dataset.nx180Key,el);}
const desired=rows.map((r,i)=>{const k=ks[i],el=existing.get(k)||make(r);el.dataset.nx180Key=k;update(el,r);existing.delete(k);return el;});
const wanted=new Set(desired);for(const el of Array.from(host.children))if((el.dataset?.nx180Key!==undefined&&!wanted.has(el))||el.classList?.contains('n67-empty'))el.remove();
let cursor=host.firstElementChild;for(const el of desired){if(el===cursor)cursor=cursor.nextElementSibling;else host.insertBefore(el,cursor||null);}return desired;}
return {order,compare,chronological,same,newHead,stale,fingerprint,keys,reconcile};
});
