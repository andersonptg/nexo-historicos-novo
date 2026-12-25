/* NEXO V199 — separate global ambience. No results, game signals or existing alert state touched. */
(()=>{'use strict';
if(window.NexoFestival199)return;
const doc=document,win=window,root=doc.documentElement;
const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
const off=()=>({fireworks:false,music:false});
let settings=off(),timer=0,canvas=null,ctx=null,frame=0,previous=0,next=0,w=0,h=0,dpr=1,bursts=[],serial=0;
let audio=null,control=null,playPending=false,epoch=0;
let muted=false;
try{muted=sessionStorage.getItem('nx199-muted')==='1';}catch{}
/* V204: offline-rendered sprite sheets; at most two drawImage calls per frame.
   No per-particle simulation, CSS filter, canvas shadow or full-screen flash. */
const TILE=288, COLS=6, FRAMES=30, DURATION=3000;
const atlases=[1,2,3].map(n=>({url:'/nexo-fogos-v204-'+n+'.webp?v=204',img:null,ready:false,failed:false}));
const rnd=(a,b)=>a+(b-a)*Math.random();
let quality=1,slow=0,interval=1000/24,limit=700000,lastClock=0,hadPaint=false;
function ensureCSS(){if(doc.getElementById('nx199-css'))return;const e=doc.createElement('link');e.id='nx199-css';e.rel='stylesheet';e.href='/nexo-festival-v199.css?v=204';doc.head.append(e);}
function resize(){
 if(!canvas)return;
 w=Math.max(1,win.innerWidth||1);h=Math.max(1,win.innerHeight||1);
 const low=(win.navigator?.deviceMemory||8)<=4||(win.navigator?.hardwareConcurrency||8)<=4||w<650;
 quality=low?0:quality;limit=quality?700000:360000;interval=1000/(quality?24:15);
 dpr=Math.min(win.devicePixelRatio||1,1,Math.sqrt(limit/(w*h)));
 canvas.width=Math.max(1,Math.floor(w*dpr));canvas.height=Math.max(1,Math.floor(h*dpr));
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
 ctx.imageSmoothingEnabled=true;bursts=[];next=0;previous=0;lastClock=0;hadPaint=false;
}
function getAtlas(index){
 const a=atlases[index];if(a.ready||a.failed||a.img)return a;
 if(typeof win.Image!=='function'){a.failed=true;return a;}
 const img=new win.Image();a.img=img;img.decoding='async';
 img.onload=()=>{a.ready=img.naturalWidth===TILE*COLS&&img.naturalHeight===TILE*Math.ceil(FRAMES/COLS);a.failed=!a.ready;};
 img.onerror=()=>{a.failed=true;};img.src=a.url;return a;
}
function spawn(now){
 const side=serial++%2;
 const atlas=getAtlas(Math.floor(serial/2)%(quality?atlases.length:2));
 const fallback=atlases.find(a=>a.ready);
 if(!atlas.ready&&!fallback){next=now+2200;return;}
 const small=w<650,deep=serial%3===0,size=Math.min(w,h)*rnd(small?.68:.47,small?.90:.74)*(deep?.72:1);
 const x=w*(side?rnd(.72,.89):rnd(.11,.28)),y=h*rnd(.22,.59);
 if(bursts.length<(quality?2:1))bursts.push({atlas:atlas.ready?atlas:fallback,x,y,size,age:now,alpha:deep?.44:.88});
 next=now+rnd(quality?1900:3300,quality?3000:4600);
}
function draw(now){
 if(!canvas||doc.hidden||!settings.fireworks||reduced.matches){stopVisual();return;}
 frame=win.requestAnimationFrame(draw);
 if(lastClock&&now-lastClock>95)slow++;else slow=Math.max(0,slow-1);
 lastClock=now;
 if(slow>=8&&quality){quality=0;slow=0;resize();return;}
 if(previous&&now-previous<interval-1)return;
 previous=now;
 if(!next||now>=next)spawn(now);
 bursts=bursts.filter(b=>now-b.age<DURATION);
 if(!bursts.length&&!hadPaint)return;
 ctx.clearRect(0,0,w,h);hadPaint=bursts.length>0;
 for(const b of bursts){
  const index=Math.min(FRAMES-1,Math.max(0,Math.floor((now-b.age)/DURATION*FRAMES)));
  ctx.globalAlpha=b.alpha;
  ctx.drawImage(b.atlas.img,(index%COLS)*TILE,Math.floor(index/COLS)*TILE,TILE,TILE,b.x-b.size/2,b.y-b.size*.40,b.size,b.size);
 }
 ctx.globalAlpha=1;
}
function stopVisual(){if(frame)win.cancelAnimationFrame(frame);frame=0;previous=0;next=0;lastClock=0;slow=0;hadPaint=false;bursts=[];canvas?.remove();canvas=null;ctx=null;doc.body.classList.remove('nx199-festival-layer');}
function startVisual(){
 if(canvas||doc.hidden||!settings.fireworks||reduced.matches)return;
 ensureCSS();canvas=doc.createElement('canvas');canvas.id='nx199-fireworks';canvas.setAttribute('aria-hidden','true');canvas.style.pointerEvents='none';
 ctx=canvas.getContext('2d',{alpha:true});if(!ctx){canvas=null;return;}
 doc.body.classList.add('nx199-festival-layer');
 doc.body.append(canvas);resize();frame=win.requestAnimationFrame(draw);
}
function moveLayer(){if(canvas){const scene=doc.querySelector('.nx108-scene');if(scene&&canvas.compareDocumentPosition(scene)&Node.DOCUMENT_POSITION_FOLLOWING)doc.body.append(canvas);}}
function storeMuted(v){muted=v;try{sessionStorage.setItem('nx199-muted',v?'1':'0');}catch{}}
function paintControl(){
 if(!control)return;const playing=Boolean(audio&&!audio.paused&&settings.music&&!muted);
 control.hidden=!settings.music;control.setAttribute('aria-pressed',String(playing));control.setAttribute('aria-label',playing?'Silenciar música neste dispositivo':'Ativar música neste dispositivo');
 control.querySelector('span').textContent=playing?'Música ligada':'Ouvir música';
}
function createAudio(){
 if(audio)return;ensureCSS();
 audio=doc.createElement('audio');audio.loop=true;audio.preload='none';audio.volume=.38;audio.src='/nexo-festival-v199.mp3?v=199';audio.setAttribute('playsinline','');audio.hidden=true;
 audio.addEventListener('play',paintControl);audio.addEventListener('pause',paintControl);audio.addEventListener('error',paintControl);
 doc.body.append(audio);
 control=doc.createElement('button');control.id='nx199-music-control';control.type='button';
 control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-3v13M9 9l11-3"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/></svg><span>Ouvir música</span>';
 control.addEventListener('click',()=>{if(!settings.music)return;if(audio&&!audio.paused){storeMuted(true);pause(false);}else{storeMuted(false);void play();}paintControl();});
 doc.body.append(control);paintControl();
}
function pause(reset){epoch++;if(audio){audio.pause();if(reset){try{audio.currentTime=0;}catch{}}}paintControl();}
async function play(){
 if(!settings.music||muted||doc.hidden||playPending)return;
 createAudio();if(!audio.paused)return;
 const e=epoch;playPending=true;
 try{await audio.play();if(e!==epoch||!settings.music||muted||doc.hidden)audio.pause();}catch{/* Browser requires a direct gesture. Button remains available. */}
 finally{playPending=false;paintControl();}
}
function sync(){
 if(settings.fireworks&&!doc.hidden&&!reduced.matches){startVisual();moveLayer();}else stopVisual();
 if(settings.music&&!doc.hidden){createAudio();paintControl();void play();}else{
  if(audio)pause(!settings.music);
  if(control)control.hidden=!settings.music;
 }
}
function apply(cfg){
 const was=settings;settings={fireworks:cfg?.fireworks===true,music:cfg?.music===true};
 root.dataset.nx199Fireworks=String(settings.fireworks);root.dataset.nx199Music=String(settings.music);
 clearTimeout(timer);
 if(settings.fireworks||settings.music)timer=setTimeout(()=>apply(off()),39000);
 if(was.music&&!settings.music)pause(true);
 sync();
}
let resizeTimer=0;win.addEventListener('resize',()=>{if(!canvas)return;clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,160);},{passive:true});
reduced.addEventListener?.('change',sync);
// No music left running in an invisible/suspended tab. Resume only after a fresh global poll.
doc.addEventListener('visibilitychange',()=>{if(doc.hidden){stopVisual();pause(false);}else{stopVisual();pause(false);}});
win.addEventListener('pagehide',()=>{clearTimeout(timer);clearTimeout(resizeTimer);stopVisual();pause(false);});
win.NexoFestival199={apply};
})();
