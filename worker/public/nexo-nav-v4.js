// NEXO_V130_UI
// NEXO_V86_NAV_CAPTURE
(()=>{'use strict';if(window.NexoNavV4)return;
const base=p=>p.replace(/\.html$/,'');
const here=base(location.pathname), white=/^\/(branco-vip|brabet-branco)$/.test(here), colors=/^\/(adm|brabet-cores)$/.test(here), hist=here==='/historicos';
if(!white&&!colors&&!hist)return;
const whiteTabs=['strategies','score','bot','messages','media','capture'];
const colorTabs=['geral','estrategias','padroes','mensagens','pedras','midias','telegram','placares','configuracoes'];
const valid=(p,t)=>(/branco-vip|brabet-branco/.test(p)?whiteTabs:colorTabs).includes(t);
const defaultTab=white?'strategies':'geral';
const key=(p=here,h=location.hash,q=location.search)=>'nexo-v86:scroll:'+p+(p==='/historicos'?q:'')+(h|| (p==='/historicos'?'':'#'+defaultTab));
const get=k=>{try{return sessionStorage.getItem(k)}catch{return null}};
const put=(k,v)=>{try{sessionStorage.setItem(k,String(v))}catch{}};
let current=key(), ticket=0, restoring=false, scrollTimer;
try{history.scrollRestoration='manual'}catch{}
function save(){if(restoring)return;put(current,Math.max(0,window.scrollY));const t=location.hash.slice(1)||defaultTab;if(!hist&&valid(here,t))put('nexo-v86:tab:'+here,t);}
function restore(){clearTimeout(scrollTimer);const own=++ticket;restoring=true;const y=Math.max(0,Number(get(current)||0)||0);let n=0;const step=()=>{if(own!==ticket)return;window.scrollTo({top:y,left:0,behavior:'instant'});if(Math.abs(window.scrollY-y)>3&&++n<35){setTimeout(step,100);return;}restoring=false;};requestAnimationFrame(()=>requestAnimationFrame(step));}
function setTab(tab,choices,defaultValue){if(!choices.includes(tab))return;const hash='#'+tab;if(location.hash===hash||(!location.hash&&tab===defaultValue)){put('nexo-v86:tab:'+here,tab);return;}save();clearTimeout(scrollTimer);history.pushState({...history.state,nexoNavV4:true,guard:false},'',hash);current=key();put('nexo-v86:tab:'+here,tab);restore();}
function adopt(){ticket++;restoring=false;clearTimeout(scrollTimer);current=key();}
window.NexoNavV4={setTab,restore,save,adopt};
window.addEventListener('popstate',()=>{if(current===key())return;clearTimeout(scrollTimer);if(!restoring)put(current,Math.max(0,window.scrollY));current=key();restore();},true);
window.addEventListener('hashchange',()=>{if(current!==key()){current=key();restore();}});
window.addEventListener('scroll',()=>{if(!restoring){clearTimeout(scrollTimer);scrollTimer=setTimeout(save,100)}},{passive:true});
function interrupt(){if(restoring){ticket++;restoring=false;}}
window.addEventListener('pointerdown',interrupt,{passive:true});window.addEventListener('keydown',interrupt);window.addEventListener('touchstart',interrupt,{passive:true});window.addEventListener('wheel',interrupt,{passive:true});
window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
// Only the four robot shortcuts remember the last tab. Home/media remain explicit destinations.
document.addEventListener('click',e=>{const a=e.target.closest?.('#v5-dock a[href]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const name=a.textContent.trim().replace(/\s+/g,' ').toUpperCase();if(!/^(BLITZ|BRABET) (BRANCO|CORES)$/.test(name))return;const u=new URL(a.href,location.href);const p=base(u.pathname);if(u.origin!==location.origin||!/^\/(adm|brabet-cores|branco-vip|brabet-branco)$/.test(p))return;save();const t=get('nexo-v86:tab:'+p);if(t&&valid(p,t))a.href=u.pathname+u.search+'#'+t;},true);
window.addEventListener('pageshow',e=>{current=key();if(!e.persisted)restore();});
if(document.readyState==='complete')restore();else window.addEventListener('load',restore,{once:true});
})();
