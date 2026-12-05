(()=>{
'use strict';
const ORDER=[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13];
const WAIT=2000, N=ORDER.length;
const mod=(x,n)=>((x%n)+n)%n;
const color=n=>n===0?'white':n<=7?'yellow':'dark';
function nextRound(pos,random=Math.random){
 const current=Math.round(mod(pos,N))%N;
 const choices=ORDER.map((n,i)=>i).filter(i=>color(ORDER[i])!==color(ORDER[current]));
 const target=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
 const travel=(4+Math.floor(random()*3))*N+mod(target-current,N);
 return {target,travel,duration:4200+Math.floor(random()*1000)};
}
const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
// Expose pure math only to the Node test, not to the website.
if(typeof module==='object'&&module.exports){module.exports={ORDER,WAIT,mod,color,nextRound,ease};return;}
// NEXO_V1618_STATIC: Simulação removida da vitrine; o botão original continua responsável pela navegação.
// NEXO_CARD_V7 — preserve the existing click handler and native button.
// NEXO_CARD_V8 — original exported sprite and original deceleration engine.
const running=new Map();const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const e of entries){const reel=e.target;const stop=running.get(reel);if(!reel.isConnected||!e.isIntersecting){if(typeof stop==='function')stop();running.set(reel,null);if(!reel.isConnected){running.delete(reel);visibility.unobserve(reel);}}else if(!stop&&window.NexoReel1618)running.set(reel,window.NexoReel1618.start(reel));}}):null;
function mount(card){
 if(card.classList.contains('nxv7-blitz'))return;
 card.querySelector('.nx1618-banner')?.remove();card.classList.remove('nx1618-compact','nx144-blitz');card.classList.add('nxv7-blitz');
 const reel=document.createElement('span');reel.className='nxv7-reel';reel.setAttribute('aria-hidden','true');const belt=document.createElement('span');belt.className='nx1615-belt';for(let j=0;j<3;j++)for(let i=0;i<ORDER.length;i++){const tile=document.createElement('span');tile.className='nx1615-stone';tile.style.backgroundPosition=(i*100/(ORDER.length-1))+'% center';belt.append(tile);}reel.append(belt);const note=document.createElement('span');note.className='nxv8-reel-label';note.textContent='Ilustrativa';reel.append(note);const cta=document.createElement('span');cta.className='nxv7-cta';cta.textContent='ABRIR HISTÓRICO  ›';card.append(reel,cta);
 if(visibility){running.set(reel,null);visibility.observe(reel);}else if(window.NexoReel1618)running.set(reel,window.NexoReel1618.start(reel));
}
function scan(){for(const [r,stop] of running){if(!r.isConnected){if(typeof stop==='function')stop();visibility?.unobserve(r);running.delete(r);}}for(const card of document.querySelectorAll('#n67-platform-cards .n67-platform-card')){
 const title=card.querySelector('.nx137-title strong');if(title?.textContent.trim().toUpperCase()==='BLITZ'&&!card.classList.contains('nx1618-fallback'))mount(card);
}}
function begin(){scan();const host=document.getElementById('n67-platform-cards');if(host)new MutationObserver(scan).observe(host,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else begin();
})();
