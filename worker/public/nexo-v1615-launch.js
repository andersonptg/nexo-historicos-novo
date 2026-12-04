(()=>{
'use strict';
const root=document.documentElement, KEY='nexo-v1615-seen';
// Same sprite/order as the V144 card; no changes to its main-page spin logic.
const ORDER=[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13];
let show=true;try{show=sessionStorage.getItem(KEY)!=='1';}catch{}
if(!show)return;
root.classList.add('nx141-opening');
let box=null,done=false,guard=0,finishFrame=0;
const stages={dom:false,art:false,catalog:false};
const count=()=>Object.values(stages).filter(Boolean).length;
function finish(mark=true){if(done)return;done=true;clearTimeout(guard);if(finishFrame)cancelAnimationFrame(finishFrame);window.removeEventListener('nexo:splash-ready',onCatalog);document.removeEventListener('visibilitychange',visibility);root.classList.remove('nx141-opening','nx1615-background');document.getElementById('nx141-launch')?.remove();if(mark)try{sessionStorage.setItem(KEY,'1');}catch{}}
function paint(){if(done||!box)return;const n=count(),p=Math.round(n/3*100);const value=box.querySelector('[data-nx141-percent]'),bar=box.querySelector('[role=progressbar]'),fill=box.querySelector('[data-nx141-fill]');value.textContent=n+'/3';bar.setAttribute('aria-valuenow',String(p));bar.setAttribute('aria-valuetext',n+' de 3 etapas concluídas');fill.style.transform='scaleX('+(n/3)+')';if(n===3&&!finishFrame){if(document.hidden)finish();else finishFrame=requestAnimationFrame(()=>finish());}}
function onCatalog(){stages.catalog=true;paint();}
function visibility(){root.classList.toggle('nx1615-background',document.hidden);if(document.hidden&&count()===3)finish();}
window.addEventListener('nexo:splash-ready',onCatalog);
document.addEventListener('visibilitychange',visibility);
// Emergency exit only, never a minimum display duration or fake 100%.
guard=setTimeout(()=>finish(false),12000);
function start(){if(done)return;box=document.getElementById('nx141-launch');if(!box){finish(false);return;}stages.dom=true;
 const art=box.querySelector('.nx141-art'),reel=box.querySelector('.nx1615-reel'),belt=reel.querySelector('.nx1615-belt');
 for(let j=0;j<2;j++){const group=document.createElement('span');group.className='nx1615-group';ORDER.forEach((_,i)=>{const tile=document.createElement('span');tile.className='nx1615-stone';tile.style.backgroundPosition=(i*100/(ORDER.length-1))+'% center';group.append(tile);});belt.append(group);}
 const sprite=new Image();sprite.onload=()=>{if(!done)reel.classList.add('is-ready');};sprite.src='/nexo-v144-stones.webp';
 const artReady=()=>{if(done)return;stages.art=true;paint();};
 if(art.complete)artReady();else{art.addEventListener('load',artReady,{once:true});art.addEventListener('error',artReady,{once:true});}
 if(document.getElementById('n67-splash')?.dataset.nx131Ready==='1')stages.catalog=true;
 visibility();paint();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
