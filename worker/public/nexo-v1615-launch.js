(()=>{
'use strict';
const root=document.documentElement, KEY='nexo-v1619-seen';
// Same sprite/order as the V144 card; no changes to its main-page spin logic.
const ORDER=[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13];
let show=true;try{show=sessionStorage.getItem(KEY)!=='1';}catch{}
if(!show)return;
root.classList.add('nx141-opening');
let box=null,done=false,guard=0,finishFrame=0;
// NEXO_V1618_REEL
let stopReel=()=>{};
const stages={dom:false,art:false,sprite:false,catalog:false};
const count=()=>Object.values(stages).filter(Boolean).length;
function finish(mark=true){if(done)return;done=true;stopReel();cancelAnimationFrame(progressFrame);clearTimeout(guard);if(finishFrame)cancelAnimationFrame(finishFrame);window.removeEventListener('nexo:splash-ready',onCatalog);document.removeEventListener('visibilitychange',visibility);root.classList.remove('nx141-opening','nx1615-background');document.getElementById('nx141-launch')?.remove();if(mark)try{sessionStorage.setItem(KEY,'1');}catch{}}

// NEXO_V1617_TIMER
// NEXO_V1619_PROGRESS
const DURATION=12000;
let began=null;
let progressFrame=0;

function paint(){
 if(done||!box)return;

 if(!stages.art||!stages.sprite)return;
 if(began===null)began=performance.now();

 const elapsed=performance.now()-began;
 const ready=count()===4;

 const p=Math.min(
  ready?100:99,
  Math.floor(elapsed/DURATION*100)
 );

 const value=box.querySelector('[data-nx141-percent]');
 const bar=box.querySelector('[role=progressbar]');
 const fill=box.querySelector('[data-nx141-fill]');

 value.textContent=p+'%';
 bar.setAttribute('aria-valuenow',String(p));
 bar.setAttribute('aria-valuetext',p+'%');
 fill.style.setProperty('--nx-progress',p+'%');

 if(p===100&&ready){
  cancelAnimationFrame(progressFrame);
  if(!finishFrame){
   finishFrame=requestAnimationFrame(()=>finish());
  }
  return;
 }

 cancelAnimationFrame(progressFrame);
 progressFrame=requestAnimationFrame(paint);
}

function onCatalog(){stages.catalog=true;paint();}
function visibility(){root.classList.toggle('nx1615-background',document.hidden);}
window.addEventListener('nexo:splash-ready',onCatalog);
document.addEventListener('visibilitychange',visibility);
// Display for 12 seconds after artwork/sprite settle; do not show 100% until catalog settles. Emergency exit at 35s.
guard=setTimeout(()=>finish(false),35000);
function start(){if(done)return;box=document.getElementById('nx141-launch');if(!box){finish(false);return;}stages.dom=true;
 const art=box.querySelector('.nx141-art'),reel=box.querySelector('.nx1615-reel'),belt=reel.querySelector('.nx1615-belt');
 for(let j=0;j<3;j++){const group=document.createElement('span');group.className='nx1615-group';ORDER.forEach((_,i)=>{const tile=document.createElement('span');tile.className='nx1615-stone';tile.style.backgroundPosition=(i*100/(ORDER.length-1))+'% center';group.append(tile);});belt.append(group);}
 const sprite=new Image();sprite.onload=()=>{if(!done){reel.classList.add('is-ready');if(window.NexoReel1618)stopReel=window.NexoReel1618.start(reel);stages.sprite=true;paint();}};sprite.onerror=()=>{if(!done){stages.sprite=true;paint();}};sprite.src='/nexo-v144-stones.webp';
 const artReady=()=>{if(done)return;stages.art=true;paint();};
 if(art.complete)artReady();else{art.addEventListener('load',artReady,{once:true});art.addEventListener('error',artReady,{once:true});}
 if(document.getElementById('n67-splash')?.dataset.nx131Ready==='1')stages.catalog=true;
 visibility();paint();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
