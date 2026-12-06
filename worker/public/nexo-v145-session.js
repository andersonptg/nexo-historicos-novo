(()=>{
'use strict';
const EVENT='nexo-v145-session-event';
const OWNER='nx145-owner-adm';
const STYLE='nexo-v139-navigation-style';
const publicPage=!!document.querySelector('meta[name="nexo-v145-public"]');
let serial=0,loggedOut=false,activeAt=0,lastRenew=0,lastCheck=0,inFlight=false,rerun=false,bc=null;
function notify(type){const data={type,at:Date.now(),nonce:Math.random()};try{localStorage.setItem(EVENT,JSON.stringify(data));}catch{}try{bc?.postMessage(data);}catch{}receive(data);}
function hide(){document.getElementById(OWNER)?.remove();}
function copyStyle(a){try{const d=JSON.parse(localStorage.getItem(STYLE)||'null');if(!d||!d.v||![d.w,d.h,d.right,d.bottom].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0)||d.w<20||d.h<20||d.w>innerWidth||d.h>innerHeight)return;const props=['background-color','background-image','color','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius','box-shadow','font-family','font-size','font-style','font-weight','line-height','letter-spacing','text-transform','text-decoration-line','padding-top','padding-right','padding-bottom','padding-left'];for(const p of props)if(typeof d.v[p]==='string'&&d.v[p])a.style.setProperty(p,d.v[p],'important');for(const [p,v] of Object.entries({width:d.w+'px','min-width':d.w+'px','max-width':d.w+'px',height:d.h+'px','min-height':d.h+'px','max-height':d.h+'px',right:Math.min(d.right,innerWidth-d.w)+'px',bottom:Math.min(d.bottom,innerHeight-d.h)+'px'}))a.style.setProperty(p,v,'important');}catch{}}
function show(){if(!publicPage||!document.body||loggedOut)return;let a=document.getElementById(OWNER);if(!a){a=document.createElement('button');a.type='button';a.id=OWNER;a.textContent='ADM';a.setAttribute('aria-label','Abrir painel administrativo');a.addEventListener('click',()=>location.assign('/adm.html'));document.body.appendChild(a);}/* NEXO V110 — anchored owner */const host=window.NexoV110ActionBar?.();if(host){a.removeAttribute('style');if(a.parentElement!==host)host.appendChild(a);return;}copyStyle(a);}
async function request(path,method='GET'){const r=await fetch(path,{method,credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});if(!r.ok)return null;return await r.json();}
async function check(){if(document.hidden||loggedOut)return;if(inFlight){rerun=true;return;}inFlight=true;lastCheck=Date.now();const n=++serial;try{
 let j=await request('/api/adm/me?nx145='+Date.now());if(n!==serial||loggedOut)return;
 if(j?.ok!==true){hide();return;}
 // Only a recently used/foreground page may renew; a sleeping tab does not extend the session.
 if(j.renewable===true&&Date.now()-activeAt<300000&&Date.now()-lastRenew>60000){lastRenew=Date.now();const renewed=await request('/api/adm/renew','POST');if(n!==serial||loggedOut)return;if(renewed?.ok!==true){hide();return;}}
 show();
 }catch{if(n===serial)hide();}finally{inFlight=false;if(rerun){rerun=false;void check();}}}
function activity(){activeAt=Date.now();if(!loggedOut&&activeAt-lastCheck>60000)void check();}
function wake(){if(document.hidden)return;activeAt=Date.now();void check();}
function receive(data){if(!data||!['login','logout'].includes(data.type))return;if(data.type==='logout'){loggedOut=true;++serial;hide();}else{loggedOut=false;lastRenew=0;wake();}}
window.NexoSessionV145={login:()=>notify('login'),logout:()=>notify('logout')};
function start(){try{bc=new BroadcastChannel(EVENT);bc.onmessage=e=>receive(e.data);}catch{}window.addEventListener('storage',e=>{if(e.key===EVENT){try{receive(JSON.parse(e.newValue));}catch{}}});window.addEventListener('pageshow',()=>{loggedOut=false;wake();});window.addEventListener('focus',wake);window.addEventListener('resize',()=>{const a=document.getElementById(OWNER);if(a&&!a.closest('.nx110-actions'))copyStyle(a);});window.addEventListener('pagehide',()=>{++serial;hide();});document.addEventListener('visibilitychange',()=>{if(document.hidden){++serial;hide();}else wake();});for(const e of ['pointerdown','keydown','touchstart'])document.addEventListener(e,activity,{passive:true});setInterval(()=>{if(!document.hidden)void check();},30000);wake();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
