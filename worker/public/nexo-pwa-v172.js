/* NEXO V172: identidade estável, sem camada antiga de inicialização. */
/* sessionStorage é preservado integralmente: não limpar, remover ou reiniciar dados. */
(()=>{'use strict';
 const old='#nx107-launch,#nx141-launch,#nx140-launch,#nexo-v87-start';

 function retire(){
  for(const e of document.querySelectorAll(old)){
   if(e.id==='nx107-launch')e.remove();
   else e.hidden=true;
  }
  const hook=document.getElementById('n67-splash');
  if(hook)hook.hidden=true;
 }

 function resume(e){
  retire();
  if(e?.persisted){
   const overlay=document.getElementById('nx168-splash');
   if(overlay)overlay.hidden=true;
  }
 }

 retire();
 window.addEventListener('pageshow',resume);
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)retire();
 });

 if('serviceWorker' in navigator){
  navigator.serviceWorker
   .register('/nexo-pro-sw.js',{scope:'/',updateViaCache:'none'})
   .then(reg=>reg.update().catch(()=>{}))
   .catch(()=>{});
 }
})();
