/* NEXO V104: display snapshot; no generated rounds, no changes to the archive. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NexoSync104=api;})(globalThis,()=>{
'use strict';
function same(a,b){return typeof a?.id==='string'&&a.id.length>0&&a.id===b?.id&&a.number===b.number&&a.minute_epoch===b.minute_epoch&&(!Number.isSafeInteger(a.seq)||!Number.isSafeInteger(b.seq)||a.seq===b.seq);}
function merge(live,archive){
 if(!live.length)return archive.slice();if(!archive.length)return live.slice();
 if(live[0].minute_epoch<archive[0].minute_epoch)return archive.slice();
 if(archive.some(r=>same(live[0],r)))return archive.slice();
 // If the latest endpoint and archive overlap, retain the verified older part.
 // Without an exact shared ID do not concatenate two potentially different feeds.
 const byId=new Map(archive.map((r,i)=>[r.id,i]));
 for(let i=0;i<live.length;i++){const j=byId.get(live[i].id);if(j===undefined||!same(live[i],archive[j]))continue;
  if(j!==0)return archive.slice();
  const head=live.slice(0,i),seen=new Set(archive.map(x=>x.id));
  if(head.some(x=>!x.id||seen.has(x.id)))return live.slice();
  return [...head,...archive];
 }
 return live.slice();
}
return {merge,same};
});
