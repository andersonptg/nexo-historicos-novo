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
const rnd=(a,b)=>a+(b-a)*Math.random(),tau=Math.PI*2;
const palettes=[
 [[255,196,106],[255,224,166],[255,250,223]],
 [[255,133,76],[255,191,102],[255,232,184]],
 [[255,78,102],[255,162,151],[255,222,201]],
 [[114,223,185],[169,245,203],[239,255,226]],
 [[176,195,255],[214,226,255],[253,252,255]]
];
function ensureCSS(){if(doc.getElementById('nx199-css'))return;const e=doc.createElement('link');e.id='nx199-css';e.rel='stylesheet';e.href='/nexo-festival-v199.css?v=199';doc.head.append(e);}
function resize(){
 if(!canvas)return;
 w=win.innerWidth;h=win.innerHeight;dpr=Math.min(win.devicePixelRatio||1,1.6,Math.sqrt(2400000/Math.max(1,w*h)));
 canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));
 ctx.setTransform(dpr,0,0,dpr,0,0);bursts=[];next=0;
}
function drawBurst(now){
 // Large peony/chrysanthemum fireworks, alternating high left/right, never centered over reading.
 const small=w<650,side=serial++%2?1:-1,center=side<0?rnd(.12,.30):rnd(.70,.88);
 const x=w*center,y=h*rnd(.14,.64),radius=Math.min(w,h)*rnd(small?.19:.15,.31);
 const color=palettes[(serial+Math.floor(rnd(0,palettes.length)))%palettes.length];
 const depth=serial%3===0;
 const count=depth?58:small?94:126,particles=[];
 const layers=serial%3===1?2:1;
 for(let ring=0;ring<layers;ring++){
  const n=ring?Math.round(count*.42):count;
  const shift=rnd(0,tau);
  for(let i=0;i<n;i++){
   const angle=shift+(i+rnd(-.23,.23))*tau/n;
   const speed=radius*rnd(.78,1.13)*(ring?.50:1);
   const c=color[Math.floor(rnd(0,color.length))];
   particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:rnd(1.3,2.6),color:c,seed:rnd(0,tau),size:rnd(.55,1.35)});
  }
 }
 bursts.push({x,y,radius,age:0,depth,particles,color:color[0]});
 if(bursts.length>4)bursts.shift();
 next=now+rnd(1800,4300);
}
function draw(now){
 if(!canvas||doc.hidden||!settings.fireworks||reduced.matches){stopVisual();return;}
 frame=win.requestAnimationFrame(draw);
 if(previous&&now-previous<32)return;
 const dt=Math.min(.065,(now-(previous||now))/1000);previous=now;
 if(!next||now>=next)drawBurst(now);
 ctx.clearRect(0,0,w,h);
 for(const b of bursts){
  b.age+=dt;
  const smoke=Math.min(.055,b.age*.025)*Math.max(0,1-b.age/4.3);
  if(smoke>0){
   const r=b.radius*(.5+b.age*.45),[rr,gg,bb]=b.color;
   const fog=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,r);
   fog.addColorStop(0,'rgba('+rr+','+gg+','+bb+','+smoke+')');fog.addColorStop(1,'rgba('+rr+','+gg+','+bb+',0)');
   ctx.fillStyle=fog;ctx.fillRect(b.x-r,b.y-r,r*2,r*2);
  }
  if(b.depth&&'filter' in ctx)ctx.filter='blur(1.1px)';
  for(const p of b.particles){
   const age=b.age;if(age>=p.life)continue;
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.pow(.36,dt);p.vy=p.vy*Math.pow(.46,dt)+dt*24;
   const fade=Math.pow(Math.max(0,1-age/p.life),1.3),rise=Math.min(1,age/.16);
   const a=fade*rise*(b.depth?.34:.75);
   if(a<.008)continue;
   const [r,g,bl]=p.color,c='rgb('+r+','+g+','+bl+')';
   const trail=.04+Math.min(.075,age*.08);
   // Hairline tails + pinpoint highlights; smoke sits behind, not a white flash.
   ctx.globalAlpha=a*.56;ctx.lineWidth=b.depth?1.7:.72;ctx.strokeStyle=c;
   ctx.beginPath();ctx.moveTo(p.x-p.vx*trail,p.y-p.vy*trail);ctx.lineTo(p.x,p.y);ctx.stroke();
   ctx.globalAlpha=a*(.76+.24*Math.sin(age*13+p.seed));
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(b.depth?1.32:1),0,tau);ctx.fill();
   if(!b.depth&&p.size>1.05){ctx.globalAlpha=a*.18;ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.y,p.size*2.35,0,tau);ctx.fill();}
  }
  ctx.globalAlpha=1;if('filter' in ctx)ctx.filter='none';
 }
 bursts=bursts.filter(b=>b.age<3.5);
}
function stopVisual(){if(frame)win.cancelAnimationFrame(frame);frame=0;previous=0;next=0;bursts=[];canvas?.remove();canvas=null;ctx=null;doc.body.classList.remove('nx199-festival-layer');}
function startVisual(){
 if(canvas||doc.hidden||!settings.fireworks||reduced.matches)return;
 ensureCSS();canvas=doc.createElement('canvas');canvas.id='nx199-fireworks';canvas.setAttribute('aria-hidden','true');canvas.style.pointerEvents='none';
 ctx=canvas.getContext('2d',{alpha:true});if(!ctx){canvas=null;return;}
 doc.body.classList.add('nx199-festival-layer');
 // Appended after the existing landscaped scene, at the same background stacking level.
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
win.addEventListener('resize',resize,{passive:true});
reduced.addEventListener?.('change',sync);
// No music left running in an invisible/suspended tab. Resume only after a fresh global poll.
doc.addEventListener('visibilitychange',()=>{if(doc.hidden){stopVisual();pause(false);}else{stopVisual();pause(false);}});
win.addEventListener('pagehide',()=>{clearTimeout(timer);stopVisual();pause(false);});
win.NexoFestival199={apply};
})();
