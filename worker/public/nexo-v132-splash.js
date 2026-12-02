/* Progress = completed startup stages, not fabricated network bytes. */
(()=>{'use strict';const s=document.getElementById('n67-splash');if(!s)return;
const img=s.querySelector('.nx131-art'),bar=document.getElementById('nx132-bar'),fill=document.getElementById('nx132-fill'),pct=document.getElementById('nx132-percent'),label=document.getElementById('nx132-label');
const start=performance.now();const min=4500;let artwork=false,artOK=false,ready=false,catalogOK=false,closing=false,finishTimer,watchdog;
function progress(n,message){bar?.setAttribute('aria-valuenow',String(n));if(fill)fill.style.width=n+'%';if(pct)pct.textContent=n+'%';if(label)label.textContent=message;}
function close(){if(closing)return;closing=true;clearTimeout(watchdog);clearTimeout(finishTimer);s.classList.add('is-finished');setTimeout(()=>{s.hidden=true;},220);}
function update(){if(closing)return;const n=20+(artwork?30:0)+(ready?40:0);progress(n,!artwork?'Carregando capa…':!ready?'Abrindo central de históricos…':catalogOK&&artOK?'Preparando abertura…':'Abrindo com recursos disponíveis…');if(artwork&&ready&&!finishTimer){finishTimer=setTimeout(()=>{progress(100,catalogOK&&artOK?'Pronto':'Central disponível · conexão parcial');setTimeout(close,350);},Math.max(0,min-(performance.now()-start)));}}
function artDone(ok){if(artwork)return;artwork=true;artOK=ok;update();}
function catalogDone(){ready=true;catalogOK=s.dataset.nx132Catalog==='ok';update();}
window.addEventListener('nexo:splash-ready',catalogDone,{once:true});
if(img){img.addEventListener('load',()=>artDone(true),{once:true});img.addEventListener('error',()=>artDone(false),{once:true});if(img.complete)artDone(img.naturalWidth>0);}else artDone(false);
if(s.dataset.nx131Ready==='1')catalogDone();
watchdog=setTimeout(()=>{if(closing)return;clearTimeout(finishTimer);progress(20+(artwork?30:0)+(ready?40:0),'Conexão lenta · abrindo central');setTimeout(close,350);},11500);
window.addEventListener('pageshow',e=>{if(e.persisted)close()});update();})();
