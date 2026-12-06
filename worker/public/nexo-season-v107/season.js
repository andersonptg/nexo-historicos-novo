/* NEXO V108 — scenic backgrounds; all movement behind the interface. */
(()=>{'use strict';
const BASE='/nexo-season-v107/',API='/api/public/season-v105';
const script=document.currentScript;
let mode='none',catalog=null,busy=false,scheduled=false,overlay=null,observer,interval,revision=-1;
const root=document.documentElement;
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const img=(src,cls)=>{const e=make('img',cls);e.src=src;e.alt='';e.decoding='async';e.draggable=false;return e};
function visible(el){return el&&!el.hidden&&el.getClientRects().length>0;}
function banner(host){if(!host||host.querySelector(':scope > .nx107-banner'))return;const el=make('div','nx107-banner');el.setAttribute('role','region');el.setAttribute('aria-label','Tema comemorativo NEXO');el.append(make('span','nx107-kicker','NEXO • EDIÇÃO ESPECIAL'),make('strong','nx107-title',catalog[mode].title));if(mode==='ano2027'){for(const side of ['left','right']){const f=make('span','nx108-firework nx108-firework-'+side);f.setAttribute('aria-hidden','true');el.append(f);}}host.prepend(el);}
function frost(){if(mode!=='natal'&&mode!=='inverno')return;const q='#npro-toolbar > button,#n67-platform-cards .n67-platform-card,#nx158-platforms .nx158-tile,main.auth button.primary,main.auth button.secondary';for(const host of document.querySelectorAll(q)){if(host.querySelector(':scope > .nx105-frost'))continue;const d=make('span','nx105-frost');d.setAttribute('aria-hidden','true');host.classList.add('nx105-frost-host');host.append(d);}}
function decorate(){scheduled=false;if(mode==='none'||!catalog)return;const home=document.getElementById('n67-start'),history=document.getElementById('n67-history'),auth=document.querySelector('main.auth');if(home||history||auth){[home,history,auth].filter(Boolean).forEach(banner);}else{const host=document.querySelector('main,[role=main]');if(host)banner(host);else if(!document.getElementById('nx107-fallback')){const f=make('div','nx107-fallback');f.id='nx107-fallback';document.body.append(f);banner(f);}}frost();}
function clear(){document.querySelectorAll('.nx107-banner,.nx107-fallback,.nx105-frost,.nx104-natal-trim,.nx105-greeting,#nx104-snow,#nexo-natal-toggle').forEach(e=>e.remove());document.querySelectorAll('.nx105-frost-host').forEach(e=>e.classList.remove('nx105-frost-host'));overlay?.remove();overlay=null;document.querySelectorAll('.nx108-mascot,.nx107-ambient').forEach(e=>e.remove());}
function scenicBackground(){
 if(mode==='none')return;
 overlay=make('div','nx108-scene');overlay.setAttribute('aria-hidden','true');
 const moving=['halloween','natal','inverno','verao','primavera','pascoa','outono','junina'].includes(mode);
 const scene=make('div','nx108-landscape'+(moving?' nx108-moving':''));overlay.append(scene);
 if(mode==='halloween'){
  const bats=make('div','nx108-bats');
  for(let i=0;i<3;i++){const bat=img(BASE+'backgrounds/bat.svg','nx108-bat');bat.style.setProperty('--bat-delay',`${-i*7}s`);bat.style.setProperty('--bat-top',`${15+i*18}%`);bats.append(bat);}
  overlay.append(bats);const ghost=img(BASE+'backgrounds/ghost.svg','nx108-ghost');overlay.append(ghost);
 }
 if(['natal','inverno','halloween','verao'].includes(mode))overlay.append(make('div','nx108-haze'));
 document.body.prepend(overlay);
 if(['natal','pascoa','halloween'].includes(mode)){const h=img(BASE+mode+'-hero.svg','nx107-mascot nx108-mascot');h.setAttribute('aria-hidden','true');document.body.append(h);}
}
function apply(next){if(!catalog||!Object.hasOwn(catalog,next))return;if(root.dataset.nx107===next){decorate();return;}clear();mode=next;root.dataset.nx107=mode;document.body.classList.remove('nx104-natal','nx105-ano2027','nx105-natal');document.body.classList.toggle('nx105-natal',mode==='natal'||mode==='inverno');const t=catalog[mode];root.style.setProperty('--nx107-accent',t.accent);root.style.setProperty('--nx107-deep',t.deep);root.style.setProperty('--nx107-art',`url("${BASE}${mode}-banner.svg")`);root.style.setProperty('--nx107-ornament',`url("${BASE}${mode}-ornament.svg")`);root.style.setProperty('--nx108-scene',mode==='none'?'none':`url("${BASE}backgrounds/${mode}.svg")`);if(mode!=='none'){decorate();scenicBackground();}const s=document.getElementById('nx107-launch');if(s){s.dataset.season=mode;s.querySelector('.nx107-launch-greeting').textContent=t.title;}}
async function refresh(){if(busy||document.hidden||!catalog)return;busy=true;const ac=new AbortController(),to=setTimeout(()=>ac.abort(),5000);try{const r=await fetch(API,{cache:'no-store',credentials:'same-origin',signal:ac.signal});const j=await r.json();if(r.ok&&j.ok===true&&Object.hasOwn(catalog,j.mode)&&Number.isSafeInteger(j.revision)&&j.revision>=revision){revision=j.revision;apply(j.mode);}}catch{}finally{clearTimeout(to);busy=false;}}
function television(){
 const tv=make('div','nx108-tv');tv.setAttribute('aria-hidden','true');
 const screen=make('div','nx108-tv-screen');const viewport=make('div','nx108-reel-viewport');
 const track=make('div','nx108-reel-track');
 const values=[14,1,8,7,9,0,4,12,2,11,5,13];
 for(let repeat=0;repeat<2;repeat++)for(const n of values){const stone=make('span','nx108-demo-stone '+(n===0?'nx108-demo-white':n<=7?'nx108-demo-orange':'nx108-demo-black'),n===0?'⚡':String(n));track.append(stone);}
 viewport.append(track,make('span','nx108-reel-marker'));screen.append(viewport,make('span','nx108-tv-label','ROLETA ILUSTRATIVA'));tv.append(screen);return tv;
}
function launch(){if(!document.getElementById('n67-start')||new URLSearchParams(location.search).has('jogo'))return null;try{if(sessionStorage.getItem('nx107-launch-seen'))return null;sessionStorage.setItem('nx107-launch-seen','1');}catch{}const s=make('div','nx107-launch');s.id='nx107-launch';s.setAttribute('role','status');const logo=img(script?.dataset.logo||'/nexo-season-v107/brand.svg','nx107-launch-logo');logo.onerror=()=>{logo.onerror=null;logo.src=BASE+'brand.svg';};const title=make('div','nx107-launch-sub','HISTÓRICO PRO');const greeting=make('div','nx107-launch-greeting','');const progress=make('progress','nx107-launch-progress');progress.max=100;progress.value=0;progress.setAttribute('aria-label','Carregamento do NEXO');const caption=make('span','nx107-launch-status','Iniciando NEXO…');s.append(logo,title,greeting);s.append(television());s.append(progress,caption);document.body.append(s);return {s,progress,caption,logo};}
const deadline=(promise,ms)=>Promise.race([promise,new Promise(r=>setTimeout(r,ms))]);
async function init(){const boot=launch();function phase(n,t){if(boot){boot.progress.value=n;boot.caption.textContent=t;}}phase(20,'Interface carregada');try{const r=await deadline(fetch(BASE+'themes.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null),1500);if(r&&r.none)catalog=r;}catch{}phase(45,'Preparando identidade visual');if(catalog){await deadline(refresh(),1800);interval=setInterval(refresh,15000);observer=new MutationObserver(()=>{if(mode==='none'||scheduled)return;scheduled=true;requestAnimationFrame(decorate);});observer.observe(document.body,{childList:true,subtree:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});window.addEventListener('pageshow',()=>void refresh());window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(interval);observer.disconnect();}});}phase(75,'Finalizando abertura');if(boot){await deadline(Promise.all([boot.logo.decode().catch(()=>{}),document.fonts?.ready||Promise.resolve(),document.readyState==='complete'?Promise.resolve():new Promise(r=>window.addEventListener('load',r,{once:true}))]),1200);phase(100,'NEXO pronto');requestAnimationFrame(()=>{boot.s.classList.add('nx107-launch-done');setTimeout(()=>boot.s.remove(),220);});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else void init();})();
