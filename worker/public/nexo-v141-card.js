(()=>{
'use strict';function decorate(){for(const card of document.querySelectorAll('.n67-platform-card')){
 if(!/\bBLITZ\b/i.test(card.textContent||'')||card.querySelector('.nx141-reel'))continue;
 card.classList.add('nx141-blitz');
 for(const el of card.querySelectorAll('img,svg,[class*="roulette"],[class*="roleta"],[class*="wheel"]')){
  const desc=[el.getAttribute('src'),el.getAttribute('class'),el.getAttribute('alt')].join(' ');
  const r=el.getBoundingClientRect();if(/roulette|roleta|wheel/i.test(desc)||((el.tagName.toLowerCase()==='img'||el.tagName.toLowerCase()==='svg')&&r.width>45&&r.height>35)){
   if(!(el.textContent||'').trim()||el.tagName.toLowerCase()==='svg')el.classList.add('nx141-old-art');
  }
 }
 const reel=document.createElement('span');reel.className='nx141-reel';reel.setAttribute('aria-hidden','true');card.prepend(reel);
}}
function start(){decorate();let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;decorate();});}).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();