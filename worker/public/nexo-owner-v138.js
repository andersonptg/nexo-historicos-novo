(()=>{
'use strict';
const ID='nx138-owner-adm';let seq=0;
function remove(){document.getElementById(ID)?.remove();}
function show(){
 if(document.getElementById(ID)||!document.body)return;
 const b=document.createElement('button');b.id=ID;b.type='button';b.textContent='ADM';
 b.setAttribute('aria-label','Abrir painel administrativo');
 b.addEventListener('click',()=>location.assign('/adm.html'));
 document.body.appendChild(b);
}
async function check(){
 const n=++seq;
 try{
  const r=await fetch('/api/adm/me?nx138='+Date.now(),{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});
  const j=r.ok?await r.json():null;
  if(n!==seq)return;
  if(j?.ok===true)show();else remove();
 }catch(e){if(n===seq)remove();}
}
function start(){check();window.addEventListener('pageshow',check);window.addEventListener('focus',check);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});setInterval(()=>{if(!document.hidden)check();},30000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
