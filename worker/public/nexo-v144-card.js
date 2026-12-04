(()=>{
'use strict';
const ORDER=[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13];
const WAIT=2000, N=ORDER.length;
const mod=(x,n)=>((x%n)+n)%n;
const color=n=>n===0?'white':n<=7?'yellow':'dark';
function nextRound(pos,random=Math.random){
 const current=Math.round(mod(pos,N))%N;
 const choices=ORDER.map((n,i)=>i).filter(i=>color(ORDER[i])!==color(ORDER[current]));
 const target=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))];
 const travel=(4+Math.floor(random()*3))*N+mod(target-current,N);
 return {target,travel,duration:4200+Math.floor(random()*1000)};
}
const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
// Expose pure math only to the Node test, not to the website.
if(typeof module==='object'&&module.exports){module.exports={ORDER,WAIT,mod,color,nextRound,ease};return;}
const controllers=new Map();
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
function mount(card){
 if(controllers.has(card))return;
 const layer=document.createElement('span');layer.className='nx144-visual';layer.setAttribute('aria-hidden','true');
 const track=document.createElement('span');track.className='nx144-track';
 for(let repeat=0;repeat<4;repeat++)for(let i=0;i<N;i++){
  const tile=document.createElement('span');tile.className='nx144-tile';tile.style.backgroundPosition=(i*100/(N-1))+'% center';track.append(tile);
 }
 const pointer=document.createElement('span');pointer.className='nx144-pointer';
 const shade=document.createElement('span');shade.className='nx144-shade';
 const label=document.createElement('span');label.className='nx144-status';label.textContent='Simulação · '+Math.ceil(WAIT/1000)+'s';
 layer.append(track,shade,pointer,label);const cta=document.createElement('span');
 cta.className='nx1613-cta';
 cta.textContent='ABRIR HISTÓRICO ›';
 card.append(layer,cta);card.classList.add('nx144-blitz');
 let pos=3, phase='wait', elapsed=0, previous=null, frame=0, start=pos, round=null, active=false, dead=false, pitch=0, tileWidth=0, center=0;
 function measure(){const tile=track.firstElementChild, next=tile.nextElementSibling;const a=tile.getBoundingClientRect(),b=next.getBoundingClientRect();tileWidth=a.width;pitch=b.left-a.left;center=layer.getBoundingClientRect().width/2;}
 function paint(){if(pitch<=0||center<=0)return;const x=center-tileWidth/2-(N+mod(pos,N))*pitch;track.style.transform='translate3d('+x+'px,-50%,0)';}
 function setLabel(s){if(label.textContent!==s)label.textContent=s;}
 function loop(now){frame=0;if(dead||!active||document.hidden)return;
  if(!card.isConnected){dispose();return;}
  if(previous===null)previous=now;
  elapsed+=Math.max(0,now-previous);previous=now;
  if(phase==='wait'){
   if(elapsed>=WAIT){start=Math.round(pos);round=nextRound(start);phase='spin';elapsed=0;setLabel('Simulação · girando');}
   else setLabel('Simulação · '+Math.ceil((WAIT-elapsed)/1000)+'s');
  }else{
   const t=Math.min(1,elapsed/round.duration);
   pos=reduced.matches?start:start+round.travel*ease(t);
   if(t>=1){pos=round.target;phase='wait';elapsed=0;setLabel('Simulação · '+Math.ceil(WAIT/1000)+'s');}
  }
  paint();frame=requestAnimationFrame(loop);
 }
 function sync(){if(dead)return;const visible=active&&!document.hidden;if(visible&&!frame){previous=null;measure();paint();frame=requestAnimationFrame(loop);}else if(!visible&&frame){cancelAnimationFrame(frame);frame=0;previous=null;}}
 const ro=new ResizeObserver(()=>{measure();paint();});ro.observe(layer);
 const io=new IntersectionObserver(entries=>{active=entries.some(e=>e.isIntersecting);sync();},{threshold:0.01});io.observe(card);
 function dispose(){dead=true;if(frame)cancelAnimationFrame(frame);ro.disconnect();io.disconnect();controllers.delete(card);}
 controllers.set(card,{sync,dispose});
 measure();paint();
}
function scan(){for(const [card,c] of controllers)if(!card.isConnected)c.dispose();
 for(const card of document.querySelectorAll('#n67-platform-cards .n67-platform-card')){
  const title=card.querySelector('.nx137-title strong');if(title?.textContent.trim().toUpperCase()==='BLITZ')mount(card);
 }
}
function begin(){scan();let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;scan();});}).observe(document.body,{childList:true,subtree:true});document.addEventListener('visibilitychange',()=>{for(const c of controllers.values())c.sync();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});else begin();
})();
