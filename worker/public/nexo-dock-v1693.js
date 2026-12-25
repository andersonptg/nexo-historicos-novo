/* NEXO V179: only icon contents; existing dock controls remain untouched. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else api.start(root.document,root);})(globalThis,()=>{
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
const colors={'INICIO':'#b59aff','BLITZ CORES':'#ff9b35','BLITZ BRANCO':'#ffad45','BRABET BRANCO':'#ff4168','BRABET CORES':'#ff4168','PADROES':'#b69aff','MIDIAS':'#a8baff','TEMAS':'#edc779'};
function palette(label){return colors[norm(label)]||null;}
function svg(label){const k=norm(label),c=palette(k);if(!c)return '';let shape='';
if(k==='INICIO')shape=`<path d="M22 38L40 21L58 38V59H46V45H34V59H22Z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`;
else if(k.endsWith('CORES'))shape=`<rect x="17" y="23" width="29" height="34" rx="8" fill="#262b36" stroke="#9298a7"/><rect x="35" y="23" width="29" height="34" rx="8" fill="${c}"/><text x="27" y="45" font-size="13" text-anchor="middle" fill="white">11</text><text x="50" y="45" font-size="15" font-weight="bold" text-anchor="middle" fill="#101019">4</text>`;
else if(k.endsWith('BRANCO'))shape=`<path d="M40 17L61 32L53 57L40 65L27 57L19 32Z" fill="white" fill-opacity=".12" stroke="${c}" stroke-width="2"/><path d="M40 23L55 34L40 58L25 34Z" fill="white"/><text x="40" y="43" font-size="19" font-weight="bold" text-anchor="middle" fill="#171722">0</text>`;
else if(k==='PADROES')shape=`<path d="M19 20V60H62" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="25" y="43" width="8" height="14" rx="2" fill="${c}"/><rect x="38" y="34" width="8" height="23" rx="2" fill="${c}"/><rect x="51" y="24" width="8" height="33" rx="2" fill="${c}"/>`;
else if(k==='MIDIAS')shape=`<rect x="19" y="23" width="42" height="34" rx="6" fill="none" stroke="${c}" stroke-width="3"/><path d="M20 51L33 37L43 47L50 39L60 51" fill="none" stroke="${c}" stroke-width="3"/><circle cx="49" cy="32" r="4" fill="${c}"/>`;
else shape=`<path d="M40 17Q43 36 63 40Q43 44 40 63Q36 44 17 40Q36 36 40 17Z M61 14L64 21L71 24L64 27L61 34L58 27L51 24L58 21Z" fill="${c}"/>`;
return `<svg xmlns="http://www.w3.org/2000/svg" class="nx179-svg" viewBox="0 0 80 80" aria-hidden="true" focusable="false" style="display:block;width:100%;height:100%;max-width:100%;max-height:100%;pointer-events:none;flex-shrink:0;font-family:Arial,sans-serif"><rect x="8" y="8" width="64" height="64" rx="19" fill="${c}" opacity=".08"/><rect x="9" y="9" width="62" height="62" rx="18" fill="none" stroke="${c}" stroke-opacity=".35"/>${shape}</svg>`;}
function paint(dock,doc){if(!dock)return 0;let changed=0;for(const b of dock.querySelectorAll('.v5-dock-item')){const icon=b.querySelector('.v5-dock-icon'),label=b.lastElementChild;if(!icon||!label||icon===label)continue;const k=norm(label.textContent),markup=svg(k);if(!markup)continue;if(icon.dataset.nx179===k&&icon.querySelector('.nx179-svg'))continue;icon.dataset.neonV7='1';icon.dataset.nx179=k;icon.innerHTML=markup;changed++;}return changed;}
function ensurePatterns(dock,doc,win){
 if(!dock)return null;
 const items=Array.from(dock.querySelectorAll('.v5-dock-item'));
 let item=items.find(b=>b.dataset.nx189Dock==='1'||b.dataset.v5Page==='padroes'||norm(b.lastElementChild?.textContent)==='PADROES'||norm(b.lastElementChild?.textContent)==='INTELIGENCIA DE PADROES');
 const main=/\/adm(?:\.html)?\/?$/.test(win.location.pathname);
 if(!item){
  item=doc.createElement('a');item.className='v5-dock-item';item.dataset.nx189Dock='1';
  item.href=main?'#padroes':'/adm.html'+(win.location.pathname.includes('brabet')?'?nx189game=brabet':'')+'#padroes';
  item.setAttribute('aria-label','Inteligência de padrões');
  const icon=doc.createElement('span');icon.className='v5-dock-icon';
  const label=doc.createElement('span');label.textContent='Padrões';item.append(icon,label);
  const before=items.find(b=>norm(b.lastElementChild?.textContent)==='MIDIAS');
  dock.insertBefore(item,before||null);
 }
 if(item.dataset.nx189Dock==='1'){
  const current=main&&win.location.hash==='#padroes';
  if(current)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');
 }
 return item;
}
function ensureStat206(dock,doc,win){
 if(!dock||dock.querySelector('[data-nx206-dock]'))return;
 const a=doc.createElement('a');a.className='v5-dock-item';a.dataset.nx206Dock='1';a.href='/adm.html?stat206=1#geral';a.setAttribute('aria-label','Motor estatístico Blitz Cores');
 const icon=doc.createElement('span');icon.className='v5-dock-icon';icon.innerHTML='<span class="nx206-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';const label=doc.createElement('span');label.textContent='Estatístico';a.append(icon,label);
 const before=[...dock.querySelectorAll('.v5-dock-item')].find(b=>norm(b.lastElementChild?.textContent)==='PADROES');dock.insertBefore(a,before||null);
 if(/\/adm(?:\.html)?\/?$/.test(win.location.pathname))a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();doc.dispatchEvent(new Event('nx206-open'));});
}
function start(doc,win){if(!doc||!win)return;let frame=0;const run=()=>{frame=0;const dock=doc.getElementById('v5-dock');ensurePatterns(dock,doc,win);ensureStat206(dock,doc,win);paint(dock,doc);};const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(run);};const init=()=>{run();const ob=new win.MutationObserver(records=>{const dock=doc.getElementById('v5-dock');if(records.some(r=>dock?.contains(r.target)||Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.id==='v5-dock'||n.querySelector?.('#v5-dock')))))schedule();});ob.observe(doc.body,{childList:true,subtree:true});win.addEventListener('pageshow',schedule);win.addEventListener('hashchange',schedule);};if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();}
return {palette,svg,paint,start,ensurePatterns};});
