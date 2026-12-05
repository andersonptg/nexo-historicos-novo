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
function mount(card){
 if(card.classList.contains('nxv7-blitz'))return;
 card.querySelector('.nx1618-banner')?.remove();card.classList.remove('nx1618-compact','nx144-blitz');card.classList.add('nxv7-blitz');
 const reel=document.createElement('span');reel.className='nxv7-reel';reel.setAttribute('aria-hidden','true');const belt=document.createElement('span');belt.className='nxv7-belt';for(const n of [...ORDER,...ORDER,...ORDER]){const tile=document.createElement('span');tile.className='nxv7-stone '+(n===0?'white':n<=7?'orange':'black');tile.textContent=String(n);belt.append(tile);}reel.append(belt);const cta=document.createElement('span');cta.className='nxv7-cta';cta.textContent='ABRIR HISTÓRICO  ›';card.append(reel,cta);
}
function scan(){for(const card of document.querySelectorAll('#n67-platform-cards .n67-platform-card')){
 const title=card.querySelector('.nx137-title strong');if(title?.textContent.trim().toUpperCase()==='BLITZ'&&!card.classList.contains('nx1618-fallback'))mount(card);
}}
function begin(){scan();const host=document.getElementById('n67-platform-cards');if(host)new MutationObserver(scan).observe(host,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else begin();
})();
