/* NEXO V217: presentation only, never changes links, buttons, history or motor settings. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else api.start(root.document,root);})(globalThis,()=>{
'use strict';
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
const kinds={'INICIO':'home','VENDAS VIP':'vip','BLITZ CORES':'blitz-colors','BLITZ BRANCO':'blitz-white','BRABET BRANCO':'brabet-white','BRABET CORES':'brabet-colors','ESTATISTICO':'stat','ESTATISTICAS':'stat','PADROES':'patterns','INTELIGENCIA DE PADROES':'patterns','MIDIAS':'media','TEMAS':'themes','HISTORICO':'history','PEDRAS':'history','GERADORES':'stat','BRANCO AO VIVO':'blitz-white'};
const kind=x=>kinds[norm(x)]||null;
const BRAND='img.nexo-brand-full,img[src*="/nexo-brand-v1-logo.png"],img[src*="/nexo-v135-logo.png"],img[src*="/nexo-v130-logo.png"],img[src*="/nexo-pro-logo.png"],img[src*="/nexo-v186-logo.png"],img[src*="/nexo-v187-logo-light.png"],img[src*="blaze" i][src*="logo" i]';
const ICON='img[src*="/nexo-brand-v1-192.png"],img[src*="/nexo-v135-icon-192.png"],img[src*="/nexo-v130-icon-192.png"],img[src*="/nexo-v1619-icon-192.png"]';
function mark(doc,only=false){
 const brand=doc.createElement('span');brand.className='nx217-brand'+(only?' nx217-brand-icon':'');brand.setAttribute('role','img');brand.setAttribute('aria-label','BLITZ PRO');
 const m=doc.createElement('span');m.className='nx217-brand-mark';brand.append(m);
 if(!only){const word=doc.createElement('span');word.className='nx217-brand-word';word.textContent='BLITZ';const pro=doc.createElement('b');pro.textContent='PRO';word.append(pro);brand.append(word);}
 return brand;
}
function repaint(doc){
 const dock=doc.getElementById('v5-dock');
 if(dock)for(const item of dock.querySelectorAll('.v5-dock-item')){
  const icon=item.querySelector('.v5-dock-icon'),label=item.lastElementChild;if(!icon||!label||label===icon)continue;
  const k=kind(label.textContent);if(k&&item.dataset.nx217Kind!==k)item.dataset.nx217Kind=k;
 }
 for(const img of doc.querySelectorAll(BRAND+','+ICON)){
  if(img.closest('#v5-dock')||img.dataset.nx217Replaced==='1')continue;
  const brand=mark(doc,img.matches(ICON));const old=img.getBoundingClientRect();
  if(img.matches(ICON)&&old.height>0)brand.style.setProperty('--nx217-mark-size',Math.min(80,Math.max(24,old.height))+'px');
  img.after(brand);img.dataset.nx217Replaced='1';
 }
 for(const el of doc.querySelectorAll('#nx1742-splash .nx186-splash-logo')){
  if(!el.querySelector(':scope > .nx217-brand'))el.append(mark(doc));
 }
 // This label is text, not part of the generated background; preserve theme selector.
 if(doc.documentElement.dataset.nx107==='ano2027')for(const banner of doc.querySelectorAll('.nx107-banner')){
  const title=banner.querySelector('.nx107-title');if(title&&title.textContent!=='Feliz Ano Novo 2027')title.textContent='Feliz Ano Novo 2027';
  if(banner.querySelector(':scope > .nx217-year-fx'))continue;
  const fx=doc.createElement('span');fx.className='nx217-year-fx';fx.setAttribute('aria-hidden','true');
  fx.append(doc.createElement('i'),doc.createElement('i'),doc.createElement('i'));banner.append(fx);
 }
}
function start(doc,win){
 if(!doc||!win||doc.documentElement.dataset.nx217Init)return;doc.documentElement.dataset.nx217Init='1';
 let frame=0;const run=()=>{frame=0;repaint(doc);};const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(run);};
 const vis=()=>{doc.documentElement.dataset.nx217Hidden=String(doc.hidden);if(!doc.hidden)schedule();};
 const init=()=>{vis();run();const ob=new win.MutationObserver(rs=>{if(rs.some(r=>r.type==='attributes'||r.target.closest?.('#v5-dock,.nx107-banner')||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.(BRAND+','+ICON+',#v5-dock,.nx107-banner,.nx186-splash-logo')||n.querySelector?.(BRAND+','+ICON+',#v5-dock,.nx107-banner,.nx186-splash-logo')))))schedule();});
  ob.observe(doc.body,{childList:true,subtree:true});ob.observe(doc.documentElement,{attributes:true,attributeFilter:['data-nx107']});
  win.addEventListener('pageshow',schedule);doc.addEventListener('visibilitychange',vis);
 };if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
}
return {kind,repaint,start};
});
