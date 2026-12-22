/* NEXO V174.1 - minimum presentation time, separate from real readiness. */
(()=>{
  'use strict';
  if(!document.body || document.getElementById('nx174-hold-splash'))return;
  const splash=document.createElement('div');
  splash.id='nx174-hold-splash';
  splash.setAttribute('data-nx174-splash','');
  splash.setAttribute('role','status');
  splash.setAttribute('aria-label','Carregando NEXO');
  splash.style.setProperty('z-index','2147483647','important');
  splash.style.setProperty('display','block','important');
  const img=document.createElement('img');
  img.alt='';img.fetchPriority='high';
  const ring=document.createElement('div');
  ring.className='nx174-ring';ring.setAttribute('aria-hidden','true');
  splash.append(img,ring);
  let done=false,started=false,startTimer,closeTimer,hardTimer;
  const remove=()=>{
    if(done)return;
    done=true;
    clearTimeout(startTimer);clearTimeout(closeTimer);clearTimeout(hardTimer);
    splash.remove();
    window.removeEventListener('pagehide',remove);
    document.removeEventListener('visibilitychange',start);
  };
  function close(){
    if(done)return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){remove();return;}
    splash.style.transition='opacity 280ms ease';
    splash.style.setProperty('opacity','0','important');
    closeTimer=setTimeout(remove,320);
  }
  function start(){
    if(done || started || !img.complete || !img.naturalWidth || document.hidden)return;
    started=true;
    // Count after paint, rather than from navigation or the readiness event.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!done)startTimer=setTimeout(close,5000);
    }));
  }
  img.addEventListener('load',start,{once:true});
  img.addEventListener('error',remove,{once:true});
  window.addEventListener('pagehide',remove,{once:true});
  document.addEventListener('visibilitychange',start);
  document.body.prepend(splash);
  hardTimer=setTimeout(remove,15000);
  img.src='/nexo-splash-v174.webp';
  start();
})();
