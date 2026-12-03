(()=>{
'use strict';
const ID='nx140-owner-adm',KEY='nexo-v139-navigation-style';let serial=0;
const PROPS=['background-color','background-image','color','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius','box-shadow','font-family','font-size','font-style','font-weight','line-height','letter-spacing','text-transform','text-decoration-line','padding-top','padding-right','padding-bottom','padding-left'];
function style(a){let d;try{d=JSON.parse(localStorage.getItem(KEY)||'null');}catch{return;}
 if(!d||!d.v||![d.w,d.h,d.right,d.bottom].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0)||d.w<20||d.h<20||d.w>innerWidth||d.h>innerHeight)return;
 const set=(p,v)=>a.style.setProperty(p,v,'important');
 for(const p of PROPS)if(typeof d.v[p]==='string'&&d.v[p])set(p,d.v[p]);
 for(const [p,v] of Object.entries({width:d.w+'px','min-width':d.w+'px','max-width':d.w+'px',height:d.h+'px','min-height':d.h+'px','max-height':d.h+'px',right:Math.min(d.right,innerWidth-d.w)+'px',bottom:Math.min(d.bottom,innerHeight-d.h)+'px'}))set(p,v);
}
function hide(){document.getElementById(ID)?.remove();}
function show(){if(!document.body)return;let a=document.getElementById(ID);if(!a){a=document.createElement('button');a.type='button';a.id=ID;a.addEventListener('click',()=>location.assign('/adm.html'));a.textContent='ADM';a.setAttribute('aria-label','Abrir painel administrativo');document.body.appendChild(a);}style(a);}
async function check(){const n=++serial;try{const r=await fetch('/api/adm/me?nx140='+Date.now(),{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});const j=r.ok?await r.json():null;if(n!==serial)return;if(j?.ok===true)show();else hide();}catch{if(n===serial)hide();}}
function reset(){++serial;hide();}
function start(){check();window.addEventListener('pageshow',check);window.addEventListener('focus',check);window.addEventListener('pagehide',reset);window.addEventListener('resize',()=>{const a=document.getElementById(ID);if(a)style(a);});document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else check();});setInterval(()=>{if(!document.hidden)check();},15000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();