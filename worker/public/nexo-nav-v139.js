(()=>{
'use strict';
const KEY='nexo-v139-navigation-style';
const PROPS=['background-color','background-image','color','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-left-radius','border-top-right-radius','border-bottom-left-radius','border-bottom-right-radius','box-shadow','font-family','font-size','font-style','font-weight','line-height','letter-spacing','text-transform','text-decoration-line','padding-top','padding-right','padding-bottom','padding-left'];
const admin=/^\/adm(?:\.html)?\/?$/.test(location.pathname);
function visible(e){const c=getComputedStyle(e),r=e.getBoundingClientRect();return !e.hidden&&c.display!=='none'&&c.visibility!=='hidden'&&Number(c.opacity)!==0&&r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;}
function reference(){
 const links=[...document.querySelectorAll('a[href]')].filter(a=>{
  const u=new URL(a.href,location.href);
  return u.origin===location.origin&&/^\/historicos(?:\.html)?\/?$/.test(u.pathname)&&/hist[óo]rico/i.test(a.textContent+' '+(a.getAttribute('aria-label')||''))&&visible(a);
 });
 // Prefer the existing floating return control, otherwise nearest lower-right link.
 const fixed=links.filter(a=>['fixed','sticky'].includes(getComputedStyle(a).position));
 return (fixed.length?fixed:links).sort((a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return (Math.abs(innerWidth-x.right)+Math.abs(innerHeight-x.bottom))-(Math.abs(innerWidth-y.right)+Math.abs(innerHeight-y.bottom));})[0];
}
function capture(){
 const a=reference();if(!a)return;
 const c=getComputedStyle(a),r=a.getBoundingClientRect(),v={};
 for(const p of PROPS)v[p]=c.getPropertyValue(p);
 const data={v,w:r.width,h:r.height,right:Math.max(0,innerWidth-r.right),bottom:Math.max(0,innerHeight-r.bottom)};
 try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}
}
function apply(){
 const a=document.getElementById('nx138-owner-adm')||document.getElementById('nx137-admin');if(!a)return;
 let d;try{d=JSON.parse(localStorage.getItem(KEY)||'null');}catch{return;}
 if(!d||!d.v||![d.w,d.h,d.right,d.bottom].every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0)||d.w<20||d.h<20||d.w>innerWidth||d.h>innerHeight)return;
 const set=(p,v)=>a.style.setProperty(p,v,'important');
 for(const p of PROPS)if(typeof d.v[p]==='string'&&d.v[p])set(p,d.v[p]);
 const right=Math.min(d.right,Math.max(0,innerWidth-d.w)),bottom=Math.min(d.bottom,Math.max(0,innerHeight-d.h));
 for(const [p,v] of Object.entries({'position':'fixed','box-sizing':'border-box','top':'auto','left':'auto','right':right+'px','bottom':bottom+'px','width':d.w+'px','min-width':d.w+'px','max-width':d.w+'px','height':d.h+'px','min-height':d.h+'px','max-height':d.h+'px','align-items':'center','justify-content':'center'}))set(p,v);
 // No change to hidden, display, visibility, authentication or click handler.
}
function start(){
 const update=admin?capture:apply;
 update();window.addEventListener('pageshow',update);window.addEventListener('resize',update);window.addEventListener('focus',update);
 if(admin){document.addEventListener('click',capture,true);window.addEventListener('pagehide',capture);setInterval(capture,1500);}
 else{let pending=false;new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;apply();});}}).observe(document.body,{childList:true,subtree:true});}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
