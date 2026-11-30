/* V97: no extra fetch, no forced reload, no private data stored. */
(()=>{'use strict';
 const boot=document.getElementById('nexo-v87-start');
 if(boot){const check=()=>{const shell=document.getElementById('shell'),login=document.getElementById('login');if((shell&&!shell.hidden)||(login&&!login.hidden&&getComputedStyle(login).display!=='none'))boot.hidden=true;};window.addEventListener('pageshow',check);setTimeout(()=>{boot.hidden=true;},2500);check();}
 // Keep existing tab/scroll restoration. Save immediately on navigation, not on each redraw.
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||a.target==='_blank'||e.ctrlKey||e.metaKey||e.shiftKey)return;try{const u=new URL(a.href,location.href);if(u.origin===location.origin)window.NexoNavV4?.save();}catch{}},true);
 // Hidden animated previews should not use the phone's decoder or GPU.
 const active=v=>!document.hidden&&!!v.getClientRects().length&&!v.closest('[hidden],.hidden');
 const managed=new WeakSet();let ticket=0;
 function syncMedia(){ticket=0;for(const v of document.querySelectorAll('video[autoplay]')){if(!active(v)){if(!v.paused){managed.add(v);v.pause();}}else if(managed.has(v)){managed.delete(v);v.play()?.catch(()=>{});}}}
 function later(){if(!ticket)ticket=requestAnimationFrame(syncMedia);}
 document.addEventListener('visibilitychange',later);window.addEventListener('pageshow',later);
 document.addEventListener('click',later,{passive:true});
 document.addEventListener('play',e=>{const v=e.target;if(v instanceof HTMLVideoElement&&v.autoplay&&!active(v)){managed.add(v);v.pause();}},true);
 for(const el of document.querySelectorAll('[id^="page-"],[id^="tab-"],#shell'))new MutationObserver(later).observe(el,{attributes:true,attributeFilter:['class','hidden','style']});
 later();
})();
