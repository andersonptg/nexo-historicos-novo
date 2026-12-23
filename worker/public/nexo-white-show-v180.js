/* V180 — original 6-second electronic instrumental, and matching visual timing. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NexoWhiteShow180=api;})(globalThis,()=>{
'use strict';
const DURATION=6, BURSTS=Object.freeze([.5,1.5,2.5,3.5,4.5,5]);
const TAU=Math.PI*2, hz=n=>440*Math.pow(2,(n-69)/12);
function pcm(rate,random=Math.random){
 if(!Number.isInteger(rate)||rate<8000||rate>192000)throw Error('Taxa inválida');
 const out=new Float32Array(rate*DURATION),chords=[[57,60,64,69],[53,57,60,65],[60,64,67,72],[55,59,62,67]];
 function add(at,len,fn){const start=Math.round(at*rate),frames=Math.min(out.length-start,Math.floor(len*rate));for(let i=0;i<frames;i++)out[start+i]+=fn(i/rate);}
 const env=(t,d,a=.018,r=.08)=>Math.min(1,t/a,Math.max(0,(d-t)/r));
 for(let b=0;b<11;b++){const at=b*.5,c=chords[Math.floor(b/2)%4],bass=c[0]-12;
  add(at,.43,t=>.09*env(t,.43,.03,.12)*(Math.sin(TAU*hz(bass)*t)+.26*Math.sin(TAU*hz(bass+12)*t)));
  add(at,.19,t=>.13*env(t,.19,.008,.06)*Math.exp(-t*17)*Math.sin(TAU*(47*t+13*(1-Math.exp(-t*32))/32)));
  for(let j=0;j<2;j++){const note=c[(b+j*2)%4]+12;add(at+j*.25,.23,t=>.047*env(t,.23,.018,.10)*(Math.sin(TAU*hz(note)*t)+.25*Math.sin(TAU*hz(note)*2*t)));}
  if(b%2===0)for(const n of c)add(at,.98,t=>.022*env(t,.98,.09,.19)*(Math.sin(TAU*hz(n)*t)+.21*Math.sin(TAU*hz(n)*1.003*t)));
  let low=0;add(at+.25,.11,t=>{low=.2*(random()*2-1)+.8*low;return .015*env(t,.11,.008,.08)*low;});
 }
 for(const at of BURSTS){let smooth=0;add(at,.38,t=>{smooth=.08*(random()*2-1)+.92*smooth;return env(t,.38,.015,.14)*Math.exp(-t*5)*(.07*smooth+.043*Math.sin(TAU*(62*t+6*(1-Math.exp(-t*22))/22)));});}
 for(const note of [60,64,67,72])add(5,.99,t=>.028*env(t,.99,.07,.45)*Math.sin(TAU*hz(note)*t));
 for(let i=0;i<out.length;i++){const t=i/rate;out[i]=Math.max(-.50,Math.min(.50,out[i]*Math.min(1,t/.06,(DURATION-t)/.4)));}
 return out;
}
function start(win,{audio=null,audioBuffer=null,volume=.48,onEnd=()=>{}}={}){
 const doc=win.document;if(doc.hidden||win.matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
 const holder=doc.createElement('div');holder.id='nx180-white-show';holder.className='nx180-white-show';holder.setAttribute('aria-hidden','true');
 holder.style.cssText='position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;display:grid;place-items:center;background:transparent;';
 const canvas=doc.createElement('canvas');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
 const banner=doc.createElement('div');banner.style.cssText='position:absolute;top:26%;left:50%;transform:translateX(-50%);text-align:center;color:#fff;font:700 14px system-ui;text-shadow:0 2px 12px #000;white-space:nowrap;background:#10101cd9;border:1px solid #bca8ff77;border-radius:20px;padding:15px 25px;box-shadow:0 12px 40px #0005;transition:opacity .55s;';
 banner.innerHTML='<div style="margin:auto auto 9px;width:54px;height:54px;border-radius:15px;background:white;color:#161622;display:grid;place-items:center;font-size:32px;box-shadow:0 0 22px #f0e7ff80">0</div><div style="font-size:20px;letter-spacing:1px">WHITE SHOW</div><div style="margin-top:4px;font-size:11px;letter-spacing:2px;color:#ded5ff">BRANCO CONFIRMADO</div>';
 holder.append(canvas,banner);doc.body.append(holder);const ctx=canvas.getContext('2d');if(!ctx){holder.remove();return null;}
 let w=0,h=0,frame=0,stopped=false,last=0,particles=[],next=0,source=null,gain=null;
 const beginning=win.performance.now()+35;
 function fit(){const d=Math.min(1.5,win.devicePixelRatio||1);w=win.innerWidth;h=win.innerHeight;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);particles=[];}
 function stop(){if(stopped)return;stopped=true;win.cancelAnimationFrame(frame);win.removeEventListener('resize',fit);if(source){try{source.stop();}catch{}try{source.disconnect();gain.disconnect();}catch{}}holder.remove();onEnd();}
 if(audio?.state==='running'&&audioBuffer){try{source=audio.createBufferSource();gain=audio.createGain();gain.gain.value=Math.max(0,Math.min(.7,volume));source.buffer=audioBuffer;source.connect(gain);gain.connect(audio.destination);source.start(audio.currentTime+Math.max(.005,(beginning-win.performance.now())/1000));}catch{source=null;}}
 const palette=['#ffd16b','#a9cfff','#bda4ff','#fff1ce','#f6a2d5','#d9f8ff'];
 const centers=[[.20,.26],[.80,.28],[.24,.64],[.77,.62],[.50,.18],[.50,.74]];
 function burst(i){const [x,y]=centers[i],color=palette[i],size=Math.min(w,h)*.57;for(let k=0;k<76;k++){const a=k*TAU/76+Math.random()*.07,v=size*(.40+Math.random()*.72),life=.7+Math.random()*.66;particles.push({x:w*x,y:h*y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,color});}}
 function tick(now){if(stopped||doc.hidden||!holder.isConnected){stop();return;}const elapsed=(now-beginning)/1000;if(elapsed>=DURATION){stop();return;}const dt=Math.max(0,Math.min(.05,(now-(last||now))/1000));last=now;
 while(next<BURSTS.length&&elapsed>=BURSTS[next]){burst(next++);}
 ctx.clearRect(0,0,w,h);particles=particles.filter(p=>p.life>0);for(const p of particles){const ox=p.x,oy=p.y;p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=30*dt;p.vx*=Math.pow(.68,dt);p.vy*=Math.pow(.8,dt);ctx.globalAlpha=Math.max(0,p.life/p.max)*.88;ctx.strokeStyle=p.color;ctx.lineWidth=1.7;ctx.shadowColor=p.color;ctx.shadowBlur=6;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,1.65,0,TAU);ctx.fill();}ctx.globalAlpha=1;ctx.shadowBlur=0;
 if(elapsed>5.3)banner.style.opacity='0';frame=win.requestAnimationFrame(tick);}
 fit();win.addEventListener('resize',fit);frame=win.requestAnimationFrame(tick);return {stop};
}
return {DURATION,BURSTS,pcm,start};
});
