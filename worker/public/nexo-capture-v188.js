/* Read-only mode of the NEXO history: wait until the actual styled stones are painted. */
(async()=>{
 const root=document.documentElement,grid=document.getElementById('nx6-grid'),crop=document.getElementById('nx188-capture');
 const rows=JSON.parse(document.getElementById('nx188-data').textContent);
 const mode=root.dataset.nx107;
 const game=document.getElementById('n67-history')?.dataset.nexoGame;
 if(!['blitz-double','brabet-double'].includes(game))throw Error('Plataforma inválida');
 if(mode!=='none')root.style.setProperty('--nx107-ornament','url("/nexo-season-v107/'+mode+'-ornament.svg")');
 for(const r of rows)grid.append(window.NexoStone188.make(r));
 if(document.readyState!=='complete')await new Promise(resolve=>window.addEventListener('load',resolve,{once:true}));
 await document.fonts?.ready;
 const urls=new Set();
 // Check the real computed cascade, not the legacy root variable (game overrides live on body/history).
 const currentWhite=getComputedStyle(root).getPropertyValue('--nx215-blitz-white').trim();
 if(!currentWhite.includes('nexo-v216-blitz-white.png'))throw Error('CSS visual atualizado indisponível');
 const expected=game==='blitz-double'?'/nexo-v216-blitz-white.png':'/nexo-v186-white.png';
 const imagePaths=value=>Array.from(value.matchAll(/url\(["']?([^"')]+)["']?\)/g),m=>new URL(m[1],location.origin));

 for(const stone of grid.querySelectorAll('.n67-stone-white')){
  const style=getComputedStyle(stone);
  // No image fallback: a missing updated asset must fail rather than send an old white.
  const backgrounds=imagePaths(style.backgroundImage);
  if(!backgrounds.some(u=>u.origin===location.origin&&u.pathname===expected)||backgrounds.some(u=>u.pathname!==expected))throw Error('Branco atualizado não carregado');
  const after=getComputedStyle(stone,'::after');
  if(game==='blitz-double'&&after.display!=='none'&&after.content!=='none'&&/url\(/.test(after.backgroundImage))throw Error('Ícone antigo sobre a pedra');
  for(const part of [style.backgroundImage,getComputedStyle(stone,'::before').backgroundImage]){
   for(const m of part.matchAll(/url\(["']?([^"')]+)["']?\)/g))urls.add(m[1]);
  }
 }
 for(const src of urls){const image=new Image();image.src=src;await image.decode();}
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 if(grid.children.length!==rows.length)throw Error('Pedras não renderizadas');
 crop.dataset.ready='1';
})().catch(()=>{}); // Never mark ready on a failed render; Browser Run retries via existing queue.

