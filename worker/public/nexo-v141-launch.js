(()=>{
'use strict';const root=document.documentElement,KEY='nexo-v141-seen';let show=true;
try{show=sessionStorage.getItem(KEY)!=='1';}catch{}
if(!show)return;root.classList.add('nx141-opening');
let done=false;function finish(){if(done)return;done=true;root.classList.remove('nx141-opening');document.getElementById('nx141-launch')?.remove();try{sessionStorage.setItem(KEY,'1');}catch{}}
// Independent fail-safe if document or image is slow to initialize.
const guard=setTimeout(finish,12000);
function start(){const box=document.getElementById('nx141-launch');if(!box){finish();return;}
 const value=box.querySelector('[data-nx141-percent]'),bar=box.querySelector('[role=progressbar]'),fill=box.querySelector('[data-nx141-fill]');
 const began=performance.now();let last=-1;
 function frame(now){if(done)return;const p=Math.min(100,Math.floor((now-began)/70));if(p!==last){last=p;value.textContent=p+'%';bar.setAttribute('aria-valuenow',String(p));fill.style.transform='scaleX('+(p/100)+')';}if(p>=100){clearTimeout(guard);finish();}else requestAnimationFrame(frame);}
 requestAnimationFrame(frame);setTimeout(()=>{if(!done){value.textContent='100%';bar.setAttribute('aria-valuenow','100');fill.style.transform='scaleX(1)';clearTimeout(guard);finish();}},7000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();