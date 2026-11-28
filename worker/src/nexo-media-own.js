// Duplicate detection is restricted to a single bot catalog. No cross-bot file_id reuse.
export function mediaKey(m){return m.fileUniqueId?`${m.kind}:unique:${m.fileUniqueId}`:m.fileId?`${m.kind}:file:${m.fileId}`:m.contentHash?`${m.kind}:sha:${m.contentHash}`:null;}
export function sameMedia(a,b){return a.kind===b.kind&&((a.fileUniqueId&&b.fileUniqueId&&a.fileUniqueId===b.fileUniqueId)||(a.fileId&&b.fileId&&a.fileId===b.fileId)||(a.contentHash&&b.contentHash&&a.contentHash===b.contentHash));}
export function cleanMedia(list,used=new Set()){
 const kept=[],removed=[];for(const item of [...list].sort((a,b)=>Number(used.has(b.id))-Number(used.has(a.id)))){
  if(!used.has(item.id)&&kept.some(x=>sameMedia(x,item)))removed.push(item);else kept.push(item);
 }
 return {items:kept,removed};
}
export function usedAssets(...docs){const ids=new Set();const walk=x=>{if(!x||typeof x!=='object')return;if(typeof x.assetId==='string'&&x.assetId)ids.add(x.assetId);for(const v of Object.values(x))walk(v)};docs.forEach(walk);return ids;}
