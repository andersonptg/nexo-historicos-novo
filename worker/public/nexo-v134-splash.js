/* V134: elapsed-time indicator, not a measurement of download bytes. */
(()=>{'use strict';const s=document.getElementById('n67-splash');if(!s)return;
const ring=document.getElementById('nx134-ring'),pct=document.getElementById('nx134-percent'),label=document.getElementById('nx134-label');
const duration=10000,start=performance.now();let closed=false,timer=null,last=-1,ready=s.dataset.nx131Ready==='1';
function close(){if(closed)return;closed=true;clearInterval(timer);s.classList.add('is-finished');s.hidden=true;window.removeEventListener('nexo:splash-ready',onReady);}
function onReady(){ready=true;}
function tick(){if(closed)return;if(s.hidden){close();return;}const elapsed=Math.max(0,performance.now()-start),n=Math.min(100,Math.floor(elapsed/duration*100));
if(n!==last){last=n;ring?.style.setProperty('--nx134-p',n+'%');ring?.setAttribute('aria-valuenow',String(n));if(pct)pct.textContent=n+'%';}
if(elapsed>=duration){if(label)label.textContent=ready&&s.dataset.nx132Catalog==='ok'?'Pronto':'Abrindo central disponível…';close();}}
window.addEventListener('nexo:splash-ready',onReady,{once:true});window.addEventListener('pageshow',e=>{if(e.persisted)close()});
// 50ms ticks, only one small indicator, no continuous work after dismissing.
tick();timer=setInterval(tick,50);})();
