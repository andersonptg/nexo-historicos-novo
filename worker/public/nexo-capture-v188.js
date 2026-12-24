/* Read-only mode of the NEXO history: wait until the actual styled stones are painted. */
(async()=>{
 const root=document.documentElement,grid=document.getElementById('nx6-grid'),crop=document.getElementById('nx188-capture');
 const rows=JSON.parse(document.getElementById('nx188-data').textContent);
 const mode=root.dataset.nx107;
 if(mode!=='none')root.style.setProperty('--nx107-ornament','url("/nexo-season-v107/'+mode+'-ornament.svg")');
 for(const r of rows)grid.append(window.NexoStone188.make(r));
 if(document.readyState!=='complete')await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
 await document.fonts?.ready;
 const urls=new Set();
 const currentWhite=getComputedStyle(root).getPropertyValue('--nx186-branco').trim();
 if(!currentWhite||currentWhite==='none')throw Error('CSS visual atualizado indisponível');
 for(const stone of grid.querySelectorAll('.n67-stone-white')){
  const style=getComputedStyle(stone);
  // No image fallback: a missing updated asset must fail rather than send an old white.
  if(!style.backgroundImage.includes('nexo-v186-white.png')||/nexo-pro-white|nexo-brabet-branco-v1/.test(style.backgroundImage))throw Error('Branco atualizado não carregado');
  for(const part of [style.backgroundImage,getComputedStyle(stone,'::before').backgroundImage]){
   for(const m of part.matchAll(/url\(["']?([^"')]+)["']?\)/g))urls.add(m[1]);
  }
 }
 for(const src of urls){const image=new Image();image.src=src;await image.decode();}
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 if(grid.children.length!==rows.length)throw Error('Pedras não renderizadas');
 crop.dataset.ready='1';
})().catch(()=>{}); // Never mark ready on a failed render; Browser Run retries via existing queue.
