(()=>{'use strict';if(window.NexoNavV4)return;
const base=location.pathname.replace(/\.html$/,'');const white=/\/(branco-vip|brabet-branco)$/.test(base),adm=base==='/brabet-cores',hist=base==='/historicos';if(!white&&!adm&&!hist)return;
const initial=history.state||{};
const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const allowedRoute=r=>/^\/(?:adm(?:\.html)?(?:#[a-z-]+)?|(?:branco-vip|brabet-branco|brabet-cores)(?:\.html)?(?:#[a-z-]+)?|historicos(?:\.html)?(?:\?jogo=[a-z0-9-]+)?)$/.test(r);
if(standalone&&hist&&!location.search&&!location.hash&&!initial.nexoNavV4&&performance.getEntriesByType('navigation')[0]?.type==='navigate'&&!document.referrer){try{const last=localStorage.getItem('nexo-last-route-v4');if(last&&allowedRoute(last)&&last!==location.pathname){location.replace(last);return;}}catch(_){}}
let restoring=false,scrollTimer=null,skipSave=false,rootGuard=false;
const route=()=>location.pathname+location.search+location.hash;
const key=()=> 'nexo-nav-v4:'+route();
function save(){if(skipSave)return;try{sessionStorage.setItem(key(),String(Math.max(0,window.scrollY)));if(standalone&&allowedRoute(route())){localStorage.setItem('nexo-last-route-v4',route());localStorage.setItem(key(),String(Math.max(0,window.scrollY)));}}catch(_){}}
function restore(){let y=0;try{y=Number(sessionStorage.getItem(key())||(standalone?localStorage.getItem(key()):null)||0);}catch(_){}if(!Number.isFinite(y))return;skipSave=true;let attempts=0;const tick=()=>{window.scrollTo(0,y);if(++attempts<12&&Math.abs(window.scrollY-y)>3)setTimeout(tick,100);else skipSave=false;};requestAnimationFrame(tick);}
function state(extra){return {...(history.state||{}),...extra};}
function setTab(tab,valid,defaultTab){if(!valid.includes(tab))return;const hash='#'+tab;if(location.hash===hash||(!location.hash&&tab===defaultTab))return;clearTimeout(scrollTimer);if(restoring)return;save();history.pushState(state({nexoNavV4:true,depth:(history.state?.depth||0)+1,guard:false}),'',hash);restore();}
window.NexoNavV4={setTab,restore,save};
// One base guard per document. The previous real page is preserved; no extra entry on reload.
if(!initial.nexoNavV4){history.replaceState(state({nexoNavV4:true,guard:true,depth:0}),'',location.href);history.pushState(state({nexoNavV4:true,guard:false,depth:0}),'',location.href);}
rootGuard=true;
window.addEventListener('popstate',e=>{if(!rootGuard||!e.state?.guard)return;e.stopImmediatePropagation();if(confirm('Deseja sair desta tela do NEXO?')){rootGuard=false;history.back();}else{history.pushState(state({guard:false,depth:0}),'',location.href);restore();}},true);
window.addEventListener('popstate',()=>{clearTimeout(scrollTimer);restoring=true;setTimeout(()=>{restoring=false;restore();},30);},true);
window.addEventListener('scroll',()=>{clearTimeout(scrollTimer);if(!skipSave)scrollTimer=setTimeout(save,120);},{passive:true});
window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});window.addEventListener('pageshow',e=>{if(!e.persisted)restore();});
// Restore on a fresh load, not by storing forms, login, tokens or private data.
if(document.readyState==='complete')restore();else window.addEventListener('load',restore,{once:true});
})();
