/* NEXO V108 — scenic backgrounds; all movement behind the interface. */
(()=>{'use strict';
const BASE='/nexo-season-v107/',API='/api/public/season-v105';
const script=document.currentScript;
let mode='none',catalog=null,busy=false,scheduled=false,overlay=null,observer,interval,revision=-1;
const root=document.documentElement;
const premium=new Set(['halloween','natal','pascoa','aniversario']);
function pageType(){if(document.body.classList.contains('nx130-admin'))return 'adm';if(location.pathname.includes('membros-adm'))return 'members';const h=document.getElementById('n67-history');if(h)return h.hidden?'home':'history';if(location.pathname.includes('plataforma'))return 'platform';return 'other';}
function syncPage(){const p=pageType();if(root.dataset.nx109Page!==p)root.dataset.nx109Page=p;}
function art(name){return premium.has(name)?`${BASE}premium/${name}.webp?v=109`:`${BASE}backgrounds/${name}.svg?v=109`;}

const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const img=(src,cls)=>{const e=make('img',cls);e.src=src;e.alt='';e.decoding='async';e.draggable=false;return e};
function visible(el){return el&&!el.hidden&&el.getClientRects().length>0;}
function banner(host){if(!host||host.querySelector(':scope > .nx107-banner'))return;const el=make('div','nx107-banner');el.setAttribute('role','region');el.setAttribute('aria-label','Tema comemorativo NEXO');el.append(make('span','nx107-kicker','NEXO • EDIÇÃO ESPECIAL'),make('strong','nx107-title',mode==='aniversario'?'Parabéns, Blitz!':catalog[mode].title));host.prepend(el);}
function frost(){if(mode!=='inverno')return;const q='#npro-toolbar > button,#n67-platform-cards .n67-platform-card,#nx158-platforms .nx158-tile,main.auth button.primary,main.auth button.secondary';for(const host of document.querySelectorAll(q)){if(host.querySelector(':scope > .nx105-frost'))continue;const d=make('span','nx105-frost');d.setAttribute('aria-hidden','true');host.classList.add('nx105-frost-host');host.append(d);}}
function decorate(){scheduled=false;syncPage();if(mode==='none'||!catalog)return;const home=document.getElementById('n67-start'),history=document.getElementById('n67-history'),auth=document.querySelector('main.auth');if(home||history||auth){[home,history,auth].filter(Boolean).forEach(banner);}else{const host=document.querySelector('main,[role=main]');if(host)banner(host);else if(!document.getElementById('nx107-fallback')){const f=make('div','nx107-fallback');f.id='nx107-fallback';document.body.append(f);banner(f);}}frost();}
function clear(){document.querySelectorAll('.nx107-banner,.nx107-fallback,.nx105-frost,.nx104-natal-trim,.nx105-greeting,#nx104-snow,#nexo-natal-toggle').forEach(e=>e.remove());document.querySelectorAll('.nx105-frost-host').forEach(e=>e.classList.remove('nx105-frost-host'));overlay?.remove();overlay=null;document.querySelectorAll('.nx108-mascot,.nx107-ambient').forEach(e=>e.remove());}
/* V182 — Christmas-only ice crystals, no automatic date activation. */
function snow182(scene){
 const layer=make('div','nx182-snow');layer.setAttribute('aria-hidden','true');
 // Deterministic variation: bounded DOM, zero dependence on round updates.
 for(let i=0;i<36;i++){
  const flake=make('i','nx182-flake');flake.style.setProperty('--nx182-x',`${(i*37+7)%100}%`);
  flake.style.setProperty('--nx182-size',`${10+(i*11)%25}px`);
  flake.style.setProperty('--nx182-duration',`${17+(i*7)%16}s`);
  flake.style.setProperty('--nx182-delay',`-${(i*13+3)%31}s`);
  flake.style.setProperty('--nx182-drift',`${(i%2?1:-1)*(18+(i*17)%58)}px`);
  flake.style.setProperty('--nx182-rotation',`${(i*47)%360}deg`);
  flake.style.setProperty('--nx182-opacity',`${(.30+(i%7)*.075).toFixed(3)}`);
  flake.style.setProperty('--nx182-rest',`${(i*29+10)%100}%`);
  flake.style.setProperty('--nx182-crystal',`url("${BASE}premium/natal-v182-floco-${i%3+1}.png")`);
  layer.append(flake);
 }
 scene.append(layer);
}
function scenicBackground(){
 if(mode==='none')return;
 overlay=make('div','nx108-scene');overlay.setAttribute('aria-hidden','true');
 const moving=['halloween','natal','inverno','verao','primavera','pascoa','outono','junina'].includes(mode);
 const scene=make('div','nx108-landscape'+(moving?' nx108-moving':''));overlay.append(scene);
 if(mode==='halloween'){
  const bats=make('div','nx108-bats');
  for(let i=0;i<3;i++){const bat=img(BASE+'backgrounds/bat.svg','nx108-bat');bat.style.setProperty('--bat-delay',`${-i*7}s`);bat.style.setProperty('--bat-top',`${15+i*18}%`);bats.append(bat);}
  overlay.append(bats);const ghost=img(BASE+'premium/ghost.svg','nx108-ghost');overlay.append(ghost);
 }
 if(['natal','inverno','halloween','verao'].includes(mode))overlay.append(make('div','nx108-haze'));
 if(mode==='natal')snow182(overlay);
 document.body.prepend(overlay);
 if(['pascoa','halloween','aniversario'].includes(mode)){const h=make('div','nx107-mascot nx108-mascot nx109-mascot');h.append(img(BASE+(mode==='halloween'?'premium/pumpkin.svg':mode+'-hero.svg'),'nx109-character'),make('span','nx109-emblem','N'));h.setAttribute('aria-hidden','true');document.body.append(h);}
}
function apply(next){if(!catalog||!Object.hasOwn(catalog,next))return;if(root.dataset.nx107===next){if(next!=='none'&&!overlay?.isConnected)scenicBackground();decorate();return;}clear();mode=next;root.dataset.nx107=mode;document.body.classList.remove('nx104-natal','nx105-ano2027','nx105-natal');document.body.classList.toggle('nx105-natal',mode==='natal'||mode==='inverno');const t=catalog[mode];root.style.setProperty('--nx107-accent',t.accent);root.style.setProperty('--nx107-deep',t.deep);root.style.setProperty('--nx107-art',`url("${premium.has(mode)?art(mode):BASE+mode+'-banner.svg'}")`);root.style.setProperty('--nx107-ornament',`url("${BASE}${mode}-ornament.svg")`);root.style.setProperty('--nx108-scene',mode==='none'?'none':`url("${art(mode)}")`);if(mode!=='none'){decorate();scenicBackground();}const s=document.getElementById('nx107-launch');if(s){s.dataset.season=mode;s.querySelector('.nx107-launch-greeting').textContent=t.title;}}
/* V199: visual and sound independent of the selected seasonal mode. Load once, only on demand. */
let festival199={fireworks:false,music:false},festivalLoading199=false;
function syncFestival199(f){
 festival199={fireworks:f?.fireworks===true,music:f?.music===true};
 if(window.NexoFestival199){window.NexoFestival199.apply(festival199);return;}
 if(!festival199.fireworks&&!festival199.music||festivalLoading199)return;
 festivalLoading199=true;
 const node=make('script');node.src='/nexo-festival-v199.js?v=204';node.async=true;
 node.onload=()=>{festivalLoading199=false;window.NexoFestival199?.apply(festival199);};
 node.onerror=()=>{festivalLoading199=false;node.remove();};
 document.head.append(node);
}
async function refresh(){if(busy||document.hidden||!catalog)return;busy=true;const ac=new AbortController(),to=setTimeout(()=>ac.abort(),5000);try{const r=await fetch(API,{cache:'no-store',credentials:'same-origin',headers:{'X-Nexo-Festival-Engine':'204'},signal:ac.signal});const j=await r.json();if(r.ok&&j.ok===true&&Object.hasOwn(catalog,j.mode)&&Number.isSafeInteger(j.revision)&&j.revision>=revision){revision=j.revision;apply(j.mode);syncFestival199(j.festival);}}catch{}finally{clearTimeout(to);busy=false;}}
/* NEXO_V172_ONE_SPLASH */
function launch(){/* sessionStorage preservado; nao limpar nem reiniciar */return null;}
const deadline=(promise,ms)=>Promise.race([promise,new Promise(r=>setTimeout(r,ms))]);
async function init(){const boot=launch();function phase(n,t){if(boot){boot.progress.value=n;boot.caption.textContent=t;}}phase(20,'Interface carregada');try{const r=await deadline(fetch(BASE+'themes.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null),1500);if(r&&r.none)catalog=r;}catch{}if(catalog){await deadline(refresh(),1800);interval=setInterval(refresh,15000);observer=new MutationObserver(()=>{if(mode==='none'||scheduled)return;scheduled=true;requestAnimationFrame(decorate);});observer.observe(document.body,{childList:true,subtree:true});const hs=document.getElementById('n67-history');if(hs)new MutationObserver(syncPage).observe(hs,{attributes:true,attributeFilter:['hidden','data-nexo-game']});syncPage();document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});window.addEventListener('pageshow',()=>void refresh());window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(interval);observer.disconnect();}});}phase(75,'Finalizando abertura');if(boot){await deadline(Promise.all([boot.logo.decode().catch(()=>{}),document.fonts?.ready||Promise.resolve(),document.readyState==='complete'?Promise.resolve():new Promise(r=>window.addEventListener('load',r,{once:true}))]),1200);phase(100,'NEXO pronto');requestAnimationFrame(()=>{boot.s.classList.add('nx107-launch-done');setTimeout(()=>boot.s.remove(),220);});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else void init();})();
