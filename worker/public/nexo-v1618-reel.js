/* NEXO V161.8 — only a decorative animation; no real rounds or predictions. */
(()=>{
'use strict';
const ORDER=[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13], N=ORDER.length;
const WHITE=ORDER.indexOf(0), SPIN=4200, RESULT=850, HOLD=3000, CYCLE=SPIN+RESULT+HOLD;
const mod=x=>((x%N)+N)%N;
const ease=t=>{t=Math.max(0,Math.min(1,t));const a=.10,z=a/2+(1-a)/3;return (t<=a?t*t/(2*a):a/2+(1-a)*(1-Math.pow(1-(t-a)/(1-a),3))/3)/z;};
function plan(from,random=Math.random){
 const target=Math.min(N-1,Math.max(0,Math.floor(random()*N)));
 return {target,travel:2*N+mod(target-from)};
}
function position(from,round,elapsed){if(elapsed>=SPIN+RESULT)return WHITE;return from+round.travel*ease(elapsed/SPIN);}
if(typeof module==='object'&&module.exports){module.exports={ORDER,CYCLE,SPIN,RESULT,HOLD,WHITE,mod,ease,plan,position};return;}
window.NexoReel1618={start(reel){
 const belt=reel.querySelector('.nx1615-belt'),first=belt.querySelector('.nx1615-stone'),second=first?.nextElementSibling;
 if(!first||!second)return ()=>{};
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,dead=false,prev=null,elapsed=0,from=WHITE,round=plan(from),pitch=0,w=0,center=0;
 function measure(){const a=first.getBoundingClientRect(),b=second.getBoundingClientRect();pitch=b.left-a.left;w=a.width;center=reel.getBoundingClientRect().width/2;}
 function draw(pos){if(pitch>0&&center>0)belt.style.transform='translate3d('+(center-w/2-(N+mod(pos))*pitch)+'px,-50%,0)';}
 function tick(now){frame=0;if(dead||!reel.isConnected){stop();return;}if(prev===null)prev=now;
  if(!document.hidden&&!reduced.matches){elapsed+=Math.min(100,Math.max(0,now-prev));while(elapsed>=CYCLE){elapsed-=CYCLE;from=WHITE;round=plan(from);}draw(position(from,round,elapsed));}else if(reduced.matches){draw(from);}prev=now;frame=requestAnimationFrame(tick);
 }
 function resize(){measure();draw(reduced.matches?from:position(from,round,elapsed));}
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(reel);window.addEventListener('resize',resize);
 function stop(){if(dead)return;dead=true;cancelAnimationFrame(frame);ro?.disconnect();window.removeEventListener('resize',resize);}
 reel.classList.add('nx1618-reel');resize();frame=requestAnimationFrame(tick);return stop;
}};
})();
