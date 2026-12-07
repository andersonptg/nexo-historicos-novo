/* V169.3 — visual only: preserve actual dock controls, destinations and listeners. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else api.start(root.document,root);})(globalThis,()=>{
 'use strict';
 const palettes=Object.freeze({'BLITZ CORES':Object.freeze({platform:'blitz',color:'#ff9700',stone:'4'}),'BRABET CORES':Object.freeze({platform:'brabet',color:'#e92e50',stone:'4'})});
 function palette(label){return palettes[String(label||'').trim().replace(/\s+/g,' ').toUpperCase()]||null;}
 function paint(dock,doc){if(!dock)return 0;let changed=0;
  for(const b of dock.querySelectorAll('.v5-dock-item')){
   const icon=b.querySelector('.v5-dock-icon'),label=b.lastElementChild,p=palette(label?.textContent);
   if(!icon||!p||label===icon)continue;
   if(icon.dataset.nx1693===p.platform&&icon.querySelector('.nx1693-pair'))continue;
   const pair=doc.createElement('span');pair.className='nx1693-pair';pair.setAttribute('aria-hidden','true');
   for(const [number,color] of [['11','black'],[p.stone,p.platform]]){const tile=doc.createElement('span');tile.className='nx1693-tile nx1693-'+color;const ring=doc.createElement('span');ring.className='nx1693-ring';ring.textContent=number;tile.append(ring);pair.append(tile);}
   // The old painter must not overwrite these two icons when the Themes item is added.
   icon.dataset.neonV7='1';icon.dataset.nx1693=p.platform;b.dataset.nx1693=p.platform;
   icon.replaceChildren(pair);changed++;
  }return changed;
 }
 function start(doc,win){if(!doc||!win)return;let frame=0;
  const run=()=>{frame=0;paint(doc.getElementById('v5-dock'),doc);};
  const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(run);};
  const init=()=>{run();const ob=new win.MutationObserver(records=>{const dock=doc.getElementById('v5-dock');if(records.some(r=>dock?.contains(r.target)||Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.id==='v5-dock'||n.querySelector?.('#v5-dock')))))schedule();});ob.observe(doc.body,{childList:true,subtree:true});win.addEventListener('pageshow',schedule);};
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
 }
 return {palette,paint,start};
});
