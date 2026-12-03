(()=>{
'use strict';const root=document.documentElement,KEY='nexo-v140-launch-seen';let show=true;
try{show=sessionStorage.getItem(KEY)!=='1';}catch{}
if(!show)return;root.classList.add('nx140-boot');
function start(){const box=document.getElementById('nx140-launch');if(!box){root.classList.remove('nx140-boot');return;}
 try{sessionStorage.setItem(KEY,'1');}catch{}
 function finish(){root.classList.remove('nx140-boot');box.remove();}
 setTimeout(()=>{box.classList.add('nx140-stage-two');setTimeout(finish,7000);},650);
 // Failsafe: no permanent overlay if the first timer is interrupted.
 setTimeout(finish,8500);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();