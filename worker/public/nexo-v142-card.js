
(()=>{
function scan(){
 for(const card of document.querySelectorAll('#n67-platform-cards .n67-platform-card')){
  const title=card.querySelector('.nx137-title strong');
  if(title?.textContent.trim().toUpperCase()!=='BLITZ')continue;
  if(card.querySelector('.nx142-reel'))continue;
  card.classList.add('nx142-blitz-card');
  const reel=document.createElement('span');
  reel.className='nx142-reel';
  reel.setAttribute('aria-hidden','true');
  card.prepend(reel);
 }
}
function start(){
 scan();
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading'){
 document.addEventListener('DOMContentLoaded',start,{once:true});
}else start();
})();
