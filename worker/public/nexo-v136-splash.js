/* V136: no artificial startup delay; gate art on the existing successful network request. */
(()=>{'use strict';
 const s=document.getElementById('n67-splash');if(!s)return;
 const img=s.querySelector('.nx131-art'),ring=document.getElementById('nx134-ring'),pct=document.getElementById('nx134-percent'),label=document.getElementById('nx134-label');
 const started=performance.now();let closed=false,attempted=false,deadline,paintTimer;const MAX_CATALOG_MS=2500,MAX_ART_MS=1200;
 function progress(n,msg){ring?.style.setProperty('--nx134-p',n+'%');ring?.setAttribute('aria-valuenow',String(n));if(pct)pct.textContent=n+'%';if(label)label.textContent=msg;}
 function clean(){clearTimeout(deadline);clearTimeout(paintTimer);window.removeEventListener('nexo:splash-ready',ready);document.removeEventListener('pointerdown',interrupt,true);document.removeEventListener('keydown',interrupt,true);window.removeEventListener('offline',close);}
 function close(){if(closed)return;closed=true;clean();s.classList.add('is-finished');s.hidden=true;}
 function interrupt(){close();}
 function fastCatalog(){const url=new URL('/api/cloud/catalog',location.href).href;const entries=performance.getEntriesByName(url,'resource');const t=entries[entries.length-1];return !!t&&Number.isFinite(t.duration)&&t.duration>0&&t.duration<=MAX_CATALOG_MS;}
 function ready(){if(closed||attempted)return;attempted=true;
   if(!img||!img.dataset.src||navigator.onLine===false||document.hidden||navigator.connection?.saveData||s.dataset.nx132Catalog!=='ok'||!fastCatalog()||performance.now()-started>MAX_CATALOG_MS+500){close();return;}
   clearTimeout(deadline);progress(50,'Preparando capa…');deadline=setTimeout(close,MAX_ART_MS);
   img.addEventListener('error',close,{once:true});
   img.addEventListener('load',async()=>{try{if(img.decode)await img.decode();}catch{close();return;}
     if(closed||document.hidden||navigator.onLine===false||!img.naturalWidth){close();return;}
     clearTimeout(deadline);s.classList.remove('is-finished');s.hidden=false;progress(75,'Preparando abertura…');
     // Two frames allow the already-loaded cover to paint. No simulated download.
     requestAnimationFrame(()=>requestAnimationFrame(()=>{if(closed)return;progress(100,'Pronto');s.classList.add('is-finished');paintTimer=setTimeout(close,220);}));
     deadline=setTimeout(close,700); // fail open if painting is suspended
   },{once:true});
   img.src=img.dataset.src;
 }
 s.hidden=true; // fallback content remains interactive even with disabled JS or slow internet
 document.addEventListener('pointerdown',interrupt,true);document.addEventListener('keydown',interrupt,true);
 window.addEventListener('offline',close);window.addEventListener('pageshow',e=>{if(e.persisted)close();});
 if(s.dataset.nx131Ready==='1')ready();else {window.addEventListener('nexo:splash-ready',ready,{once:true});deadline=setTimeout(close,MAX_CATALOG_MS+500);}
})();
