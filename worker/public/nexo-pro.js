// NEXO_V130_UI
/* NEXO PRO V13 - somente interface publica; nenhuma chave de ADM no cliente */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const state={sound:false,alerts:false,muteCurrent:false,lastKey:null,audio:null,install:null};
function saved(k,v){try{if(v===undefined)return localStorage.getItem('npro:'+k);localStorage.setItem('npro:'+k,v);}catch{}return null;}
function button(label,title){const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title||label;return b;}
function ensureNode(){
 const history=$('n67-history'),board=history?.querySelector('.n67-board'),preview=history?.querySelector('.n67-preview');if(!board||!preview)return;
 // A ultima rodada aparece depois da grade de pedras (sem duplicacao).
 const listHead=board.querySelector('.n67-listhead');
 if(!listHead)throw Error('NEXO V14: cabecalho da grade de historico ausente');
 listHead.before(preview);
 const toolbar=document.createElement('div');toolbar.className='npro-toolbar';toolbar.id='npro-toolbar';
 const direction=button('Reverter direção','Inverter o lado de chegada dos resultados');
 const theme=button('Modo claro','Alternar tema');theme.id='nx1620-theme';
 const alert=button('Alerta de branco','Ativar notificacao quando uma rodada branca for confirmada');
 const sound=button('Efeito Royal','Ativar ou desativar o áudio do Efeito Royal');
 const link=document.createElement('a');link.className='npro-play-badge npro-platform';link.hidden=true;link.target='_blank';link.rel='noopener noreferrer external';link.textContent='Abrir plataforma ↗';
 // NEXO_V169: restore the existing public platform control, below confirmed result.
 const linkRow=document.createElement('div');linkRow.className='nx169-platform-row';linkRow.hidden=true;linkRow.append(link);preview.after(linkRow);link.setAttribute('aria-label','Abrir plataforma em nova aba');
 let linkConfig=null,linkSerial=0;function paintLink(){if(preview.nextElementSibling!==linkRow)preview.after(linkRow);const visible=history.dataset.nexoGame==='blitz-double'&&linkConfig?.enabled===true&&!!linkConfig.url;linkRow.hidden=!visible;link.hidden=!visible;if(visible){link.href=linkConfig.url;link.textContent=linkConfig.name||'Acessar Blitz oficial';}else link.removeAttribute('href');}
 async function refreshLink(){const n=++linkSerial;try{const r=await fetch('/api/membros-v159/platform-link-v1692' /* NEXO_V1692_PLATFORM */,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(8000)});const j=await r.json();if(n!==linkSerial)return;if(!r.ok||j.ok!==true)throw Error('Link indisponível');let url='';if(j.enabled&&j.url){const u=new URL(j.url);if(u.protocol==='https:'&&!u.username&&!u.password)url=u.href;}linkConfig={enabled:j.enabled===true,name:String(j.name||'').slice(0,55),url};}catch{if(n===linkSerial)linkConfig=null;}if(n===linkSerial)paintLink();}
 new MutationObserver(paintLink).observe(history,{attributes:true,attributeFilter:['data-nexo-game','hidden']});void refreshLink();window.addEventListener('pageshow',refreshLink);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshLink();});setInterval(()=>{if(!document.hidden)void refreshLink();},30000);
 direction.dataset.nx130Icon='direction';theme.dataset.nx130Icon='theme';alert.dataset.nx130Icon='alert';sound.dataset.nx130Icon='sound';toolbar.append(direction,theme,alert,sound);
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Opções do histórico, deslize lateralmente');
 board.insertBefore(toolbar,board.querySelector('.n67-controls')||board.firstChild);
 const menu=$('nx6-menu-open');if(menu?.parentElement)menu.before(theme);
 const grid=$('nx6-grid');const refresh=()=>{const rev=saved('reverse')==='1';grid?.classList.toggle('npro-reverse',rev);direction.textContent='Reverter direção';direction.title=rev?'Direita → esquerda':'Esquerda → direita';direction.setAttribute('aria-pressed',rev?'true':'false');const light=saved('light')==='1';document.body.classList.toggle('npro-light',light);theme.innerHTML=light?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 15.1A9 9 0 0 1 8.9 3.2 9 9 0 1 0 20.8 15.1Z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';theme.title=light?'Ativar modo escuro':'Ativar modo claro';theme.setAttribute('aria-label',theme.title);theme.setAttribute('aria-pressed',light?'true':'false');alert.textContent='Alerta de branco';alert.setAttribute('aria-pressed',state.alerts?'true':'false');sound.textContent='Efeito Royal';sound.setAttribute('aria-pressed',state.sound?'true':'false');};
 direction.onclick=()=>{saved('reverse',saved('reverse')==='1'?'0':'1');refresh();};
 theme.onclick=()=>{saved('light',saved('light')==='1'?'0':'1');refresh();};
 alert.onclick=async()=>{state.alerts=!state.alerts;saved('alerts',state.alerts?'1':'0');if(!state.alerts){state.muteCurrent=true;fireworks(document.querySelector('#n67-history .n67-preview'),false);nx103StopSound();}else if('Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission();}catch{}}refresh();};
 sound.onclick=()=>{state.sound=!state.sound;saved('sound',state.sound?'1':'0');if(state.sound){unlock();state.audio?.resume().catch(()=>{});}else nx103StopSound();refresh();};
 state.alerts=saved('alerts')==='1';state.sound=saved('sound')==='1';document.addEventListener('pointerdown',()=>{if(state.sound)unlock();},{passive:true});refresh();
 // O link configurado vale para as paginas de cada jogo; evitando redirects forcados.
}
function unlock(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){state.audio??=new A();state.audio.resume().catch(()=>{});}}catch{}}
/* NEXO_V14_2_SOUND */
let nx103SoundNode=null;
function nx103StopSound(){if(nx103SoundNode){try{nx103SoundNode.stop();}catch{}nx103SoundNode=null;}}
/* NEXO V105 — whistle, soft burst, fading sparkles. */
function nx105FireworkPCM(rate,random=Math.random,extended=false){
 if(extended)return nx109FireworkPCM(rate,random);
 const duration=4.0,frames=Math.floor(rate*duration),out=new Float32Array(frames);
 const rockets=[{launch:0,up:.93,gain:.85},{launch:.72,up:1.10,gain:.62}];
 let low=0,mid=0,crackle=0,phase=[0,0];
 for(let i=0;i<frames;i++){
  const t=i/rate,noise=random()*2-1;low+=.018*(noise-low);mid+=.16*(noise-mid);
  let value=0;
  for(let k=0;k<rockets.length;k++){
   const r=rockets[k],d=t-r.launch;if(d<0)continue;
   if(d<r.up){const u=d/r.up,f=430+1550*u*u;phase[k]+=2*Math.PI*f/rate;
    const envelope=Math.sin(Math.PI*u)**1.15;value+=r.gain*envelope*(.062*Math.sin(phase[k])+.012*mid+.007*Math.sin(phase[k]*1.5));
   }else{const b=d-r.up;if(b<2.05){const bloom=(1-Math.exp(-b*20))*Math.exp(-b*2.9);const tail=(1-Math.exp(-b*7))*Math.exp(-b*2.1);value+=r.gain*(bloom*(.83*low+.11*mid)+tail*.09*mid);if(b>.13&&random()<.0018)crackle+=.10*tail;}}
  }
  crackle*=Math.exp(-1/(rate*.013));value+=crackle*mid;
  const fade=Math.min(1,(duration-t)*8);out[i]=Math.max(-.6,Math.min(.6,value*fade));
 }
 return out;
}

/* NEXO V109.1 — extended four-shot audio, opt-in. */
function nx109FireworkPCM(rate,random=Math.random){
 if(typeof window!=='undefined'&&typeof window.NexoFirework169?.pcm==='function')return window.NexoFirework169.pcm(rate,random); // NEXO_V1691: new audio via the original entry point.
 const duration=10.4,frames=Math.floor(rate*duration),out=new Float32Array(frames);
 const rockets=[{launch:0,up:1.05,gain:.9},{launch:2.55,up:1.05,gain:.86},{launch:5.1,up:1.05,gain:.9},{launch:7.65,up:1.05,gain:.86}];
 let low=0,mid=0,crackle=0,phase=[0,0,0,0];
 for(let i=0;i<frames;i++){
  const t=i/rate,noise=random()*2-1;low+=.018*(noise-low);mid+=.16*(noise-mid);
  let value=0;
  for(let k=0;k<rockets.length;k++){
   const r=rockets[k],d=t-r.launch;if(d<0)continue;
   if(d<r.up){const u=d/r.up,f=520+2350*u*u;phase[k]+=2*Math.PI*f/rate;
    const envelope=Math.sin(Math.PI*u)**1.15;value+=r.gain*envelope*(.09*Math.sin(phase[k])+.019*mid+.016*Math.sin(phase[k]*2.003));
   }else{const b=d-r.up;if(b<1.65){const bloom=(1-Math.exp(-b*100))*Math.exp(-b*4.0);const tail=(1-Math.exp(-b*7))*Math.exp(-b*2.1);value+=r.gain*(bloom*(1.40*low+.28*mid)+tail*.14*mid);if(b>.13&&random()<.0018)crackle+=.10*tail;}}
  }
  crackle*=Math.exp(-1/(rate*.013));value+=crackle*mid;
  const fade=Math.min(1,(duration-t)*8);out[i]=Math.max(-.6,Math.min(.6,value*fade));
 }
 return out;
}
function fireworkSound(){
 if(!state.sound||!state.alerts||document.hidden)return;
 try{const ctx=state.audio;if(!ctx||ctx.state!=='running')return;nx103StopSound();
  const pcm=nx105FireworkPCM(ctx.sampleRate,Math.random,true),b=ctx.createBuffer(1,pcm.length,ctx.sampleRate);b.getChannelData(0).set(pcm);
  const master=ctx.createGain();master.gain.value=.63;master.connect(ctx.destination);
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=b;filter.type='lowpass';filter.frequency.value=5700;source.connect(filter);filter.connect(master);nx103SoundNode=source;
  source.onended=()=>{if(nx103SoundNode===source)nx103SoundNode=null;try{source.disconnect();filter.disconnect();master.disconnect();}catch{}};source.start(ctx.currentTime+.03);
 }catch(e){console.warn('NEXO: audio indisponivel',e?.message||e)}
}

// NEXO V106: fireworks travel with the AI, across the entire visible history.
const NX106_CYCLE=10400;
const NX106_SHOTS=[{launch:0,up:1050},{launch:2550,up:1050},{launch:5100,up:1050},{launch:7650,up:1050}];
function nx106Path(t,w,h){
 const u=((t%NX106_CYCLE)+NX106_CYCLE)%NX106_CYCLE/NX106_CYCLE;
 const r=Math.min(36,w/8,h/8),span=Math.max(0,w-2*r);
 return {x:r+span*(.5-.5*Math.cos(4*Math.PI*u)),y:h*(.63+.18*Math.sin(4*Math.PI*u))};
}
function nx106Rocket(origin,w,h,side){
 const margin=Math.min(42,w*.15,h*.15);
 return {x:Math.min(w-margin,Math.max(margin,origin.x+side*w*.20)),y:Math.min(h-margin,Math.max(margin,h*(side>0?.27:.35)))};
}
let nx103WhiteEffect=null;
function fireworks(card,enabled){
 if(!card)return;
 if(!enabled||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){nx103WhiteEffect?.stop();nx103WhiteEffect=null;return;}
 if(nx103WhiteEffect?.card===card)return;
 nx103WhiteEffect?.stop();
 const history=$('n67-history');if(!history||history.hidden)return;
 const holder=document.createElement('div');
 holder.className='nx103-fireworks nx106-full-fireworks';
 holder.setAttribute('aria-hidden','true');
 holder.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;overflow:hidden;pointer-events:none;z-index:9999;background:transparent;';

 const royalStyle=document.getElementById('nx103-royal-style');
 if(!royalStyle){
  const st=document.createElement('style');
  st.id='nx103-royal-style';
  st.textContent=`
   .nx103-royal-overlay{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5;isolation:isolate}
   .nx103-royal-crown{position:absolute;width:clamp(145px,25vw,260px);height:auto;left:50%;top:19%;transform:translateX(-50%);filter:drop-shadow(0 0 9px #ffc84d) drop-shadow(0 0 25px #e9a51b);animation:nxRoyalCrown 2.8s ease-in-out both}
   .nx103-royal-halo{position:absolute;width:clamp(190px,35vw,340px);height:clamp(90px,18vw,170px);left:50%;top:22%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse,rgba(255,202,83,.35),rgba(255,174,25,.10) 42%,transparent 72%);filter:blur(9px);animation:nxRoyalHalo 2.8s ease-out both}
   .nx103-royal-meteor{position:absolute;top:-15%;width:3px;height:clamp(65px,13vh,125px);border-radius:50%;background:linear-gradient(to bottom,transparent,#fff9d9 30%,#ffd05a 70%,transparent);box-shadow:0 0 7px 2px #ffbd36,0 0 19px 5px rgba(255,176,30,.65);transform:rotate(42deg);opacity:0;animation:nxRoyalMeteor 2.5s linear both}
   .nx103-royal-meteor:after{content:"";position:absolute;top:0;left:-3px;width:9px;height:9px;border-radius:50%;background:#fff7d5;box-shadow:0 0 12px 5px #ffc13d}
   .nx103-royal-meteor:nth-child(3){left:8%;animation-delay:.05s}
   .nx103-royal-meteor:nth-child(4){left:21%;animation-delay:.35s}
   .nx103-royal-meteor:nth-child(5){left:37%;animation-delay:.15s}
   .nx103-royal-meteor:nth-child(6){left:58%;animation-delay:.45s}
   .nx103-royal-meteor:nth-child(7){left:75%;animation-delay:.2s}
   .nx103-royal-meteor:nth-child(8){left:91%;animation-delay:.55s}
   @keyframes nxRoyalMeteor{0%{opacity:0;transform:translate(90px,-100px) rotate(42deg)}12%{opacity:1}78%{opacity:.9}100%{opacity:0;transform:translate(-150px,115vh) rotate(42deg)}}
   @keyframes nxRoyalCrown{0%{opacity:0;transform:translate(-50%,-24px) scale(.55)}18%{opacity:1;transform:translate(-50%,0) scale(1.06)}32%,78%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,-8px) scale(.94)}}
   @keyframes nxRoyalHalo{0%,100%{opacity:0;transform:translateX(-50%) scale(.65)}22%,72%{opacity:1;transform:translateX(-50%) scale(1.12)}}
   @media(prefers-reduced-motion:reduce){.nx103-royal-meteor,.nx103-royal-crown,.nx103-royal-halo{animation:none;opacity:.8}}
  `;
  document.head.append(st);
 }
 const canvas=document.createElement('canvas');
 holder.append(canvas);
 const royal=document.createElement('div');
 royal.className='nx103-royal-overlay';
 royal.innerHTML='<div class="nx103-royal-halo"></div><svg class="nx103-royal-crown" viewBox="0 0 320 190" role="presentation" aria-hidden="true"><defs><linearGradient id="nxRoyalGold" x1="0" y1="0" x2="0.8" y2="1"><stop stop-color="#fff5bd"/><stop offset=".2" stop-color="#f9d66c"/><stop offset=".48" stop-color="#b87912"/><stop offset=".7" stop-color="#ffe89a"/><stop offset="1" stop-color="#8e5108"/></linearGradient><linearGradient id="nxRoyalFace" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff2ad"/><stop offset=".5" stop-color="#d99b22"/><stop offset="1" stop-color="#71400a"/></linearGradient><radialGradient id="nxRoyalGem"><stop stop-color="#fff"/><stop offset=".35" stop-color="#8eeaff"/><stop offset="1" stop-color="#0874a8"/></radialGradient></defs><path d="M42 55L91 91L128 22L160 83L194 22L229 91L278 55L263 137L57 137Z" fill="url(#nxRoyalGold)" stroke="#fff0a8" stroke-width="5" stroke-linejoin="round"/><path d="M57 137L263 137L278 158Q160 181 42 158Z" fill="url(#nxRoyalFace)" stroke="#f8d36d" stroke-width="5"/><path d="M42 55L57 137M91 91L101 137M128 22L139 137M160 83L160 137M194 22L181 137M229 91L219 137M278 55L263 137" fill="none" stroke="#fff1b0" stroke-width="3" opacity=".8"/><path d="M55 149Q160 168 265 149" fill="none" stroke="#fff4c4" stroke-width="4"/><g fill="#fff1b0" stroke="#a66a0d" stroke-width="2"><circle cx="42" cy="55" r="8"/><circle cx="91" cy="91" r="7"/><circle cx="128" cy="22" r="9"/><circle cx="160" cy="83" r="8"/><circle cx="194" cy="22" r="9"/><circle cx="229" cy="91" r="7"/><circle cx="278" cy="55" r="8"/></g><path d="M160 103l12 14-12 15-12-15Z" fill="url(#nxRoyalGem)" stroke="#e8ffff" stroke-width="2"/><path d="M102 119l8 9-8 9-8-9ZM218 119l8 9-8 9-8-9Z" fill="#e9faff" stroke="#fff" stroke-width="1.5"/></svg>';
 for(let i=0;i<6;i++){const meteor=document.createElement('span');meteor.className='nx103-royal-meteor';royal.append(meteor);}
 holder.append(royal);
 document.body.append(holder);
 const ctx=canvas.getContext('2d');if(!ctx){holder.remove();return;}
 const colors=['#ffd16b','#fd7196','#8fd7ff','#bfa0ff','#8cf5cd','#ffffff'];
 let w=0,h=0,last=0,started=null,frame=0,particles=[],rockets=[],cycle=-1,fired=new Set(),stopped=false;
 function fit(){const r=holder.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);const dpr=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);particles=[];rockets=[];}
 function burst(x,y,color){const scale=Math.max(30,Math.min(w,h)*.68);for(let i=0;i<148;i++){const angle=i*Math.PI*2/148+Math.random()*.12,speed=scale*(.35+Math.random()*.95),life=.95+Math.random()*1.0;particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,max:life,color});}if(particles.length>300)particles.splice(0,particles.length-300);}
 function tick(t){
  if(stopped||!holder.isConnected||history.hidden||document.hidden){stop();return;}
  frame=requestAnimationFrame(tick);if(last&&t-last<31)return;
  if(started===null)started=t;const dt=Math.min(.10,(t-(last||t))/1000);last=t;
  const elapsed=t-started,nextCycle=Math.floor(elapsed/NX106_CYCLE),phase=elapsed%NX106_CYCLE;
  if(nextCycle!==cycle){cycle=nextCycle;fired.clear();}
  const pos=nx106Path(elapsed,w,h);
  for(let i=0;i<NX106_SHOTS.length;i++){const s=NX106_SHOTS[i];if(fired.has(i)||phase<s.launch)continue;fired.add(i);if(phase-s.launch>220)continue;const origin=nx106Path(s.launch,w,h);rockets.push({origin,dest:nx106Rocket(origin,w,h,i%2===0?1:-1),at:started+cycle*NX106_CYCLE+s.launch,up:s.up,color:colors[(cycle*2+i)%colors.length]});}
  ctx.clearRect(0,0,w,h);
  rockets=rockets.filter(r=>{const u=Math.max(0,Math.min(1,(t-r.at)/r.up)),ease=1-Math.pow(1-u,1.8),x=r.origin.x+(r.dest.x-r.origin.x)*ease,y=r.origin.y+(r.dest.y-r.origin.y)*ease;if(u>=1){burst(r.dest.x,r.dest.y,r.color);return false;}ctx.globalAlpha=.85;ctx.strokeStyle=r.color;ctx.shadowColor=r.color;ctx.shadowBlur=8;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+Math.min(34,Math.max(7,30*u)));ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();return true;});
  particles=particles.filter(p=>p.life>0);for(const p of particles){const ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=32*dt;p.vx*=Math.pow(.68,dt);p.vy*=Math.pow(.82,dt);p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/p.max)*.82;ctx.strokeStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=9;ctx.lineWidth=1.9;ctx.beginPath();ctx.moveTo(p.x-(p.x-ox)*2.4,p.y-(p.y-oy)*2.4);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,1.6,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.shadowBlur=0;
 }
 function stop(){if(stopped)return;stopped=true;cancelAnimationFrame(frame);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit);holder.remove();particles=[];rockets=[];if(nx103WhiteEffect?.card===card)nx103WhiteEffect=null;}
 fit();window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);nx103WhiteEffect={card,stop};frame=requestAnimationFrame(tick);
}

function watchWhite(){
 const tile=$('n67-latest-tile'),card=document.querySelector('#n67-history .n67-preview'),grid=$('nx6-grid');
 const when=$('n67-latest-when'),label=$('n67-latest-label');
 if(!tile||!card||!when||!grid)return;
 // Registrar antes de mostrar, para nao tocar resultados anteriores ao abrir.
 let previous=null,previousGame=null,activeWhite=null;
 let busy=false;
 function sync(){
  if(busy)return;
  busy=true;
  queueMicrotask(()=>{
   busy=false;
   const visible=!!$('n67-history')&&!$('n67-history').hidden;
   const white=visible&&tile.classList.contains('n67-stone-white')&&/branco/i.test(label?.textContent||'');
   const stamp=(when.textContent||'').trim();
   const game=tile.dataset.nx103Game||'',key=tile.dataset.nx103Key||'';
   if(tile.dataset.nx104Scope==='archive'){fireworks(card,false);if(activeWhite)nx103StopSound();activeWhite=null;previous=null;previousGame=null;return;}
   if(!visible||!key||!stamp||/aguardando/i.test(stamp)){fireworks(card,false);if(activeWhite)nx103StopSound();activeWhite=null;previous=null;previousGame=null;return;}
   if(game!==previousGame){fireworks(card,false);nx103StopSound();previousGame=game;previous=null;activeWhite=null;}
   if(key===previous){fireworks(card,state.alerts&&white&&activeWhite===key&&!state.muteCurrent);return;}
   const isNew=previous!==null;previous=key;state.muteCurrent=false;activeWhite=isNew&&white&&state.alerts?key:null;
   fireworks(card,state.alerts&&white&&activeWhite===key);
   if(isNew&&white&&state.alerts&&!document.hidden){
    if(state.alerts&&'Notification' in window&&Notification.permission==='granted'){
     try{new Notification('⚪ Branco confirmado no NEXO',{body:stamp,icon:'/nexo-v130-icon-192.png',tag:'npro-white-'+Date.now()})}catch{}
    }
    fireworkSound();
   }
  });
 }
 new MutationObserver(sync).observe(tile,{attributes:true,attributeFilter:['class','data-nx103-key','data-nx103-game','data-nx104-scope'],childList:true,subtree:true});
 new MutationObserver(sync).observe(when,{childList:true,characterData:true,subtree:true});
 new MutationObserver(sync).observe(label,{childList:true,characterData:true,subtree:true});
 new MutationObserver(sync).observe($('n67-history'),{attributes:true,attributeFilter:['hidden']});
 new MutationObserver(sync).observe(grid,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)nx103StopSound();sync();});window.addEventListener('pagehide',()=>{fireworks(card,false);nx103StopSound();});matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',sync);
 sync();
}
function installPWA(){if('serviceWorker' in navigator)navigator.serviceWorker.register('/nexo-pro-sw.js',{scope:'/'}).catch(()=>{});
 window.addEventListener('beforeinstallprompt',ev=>{ev.preventDefault();state.install=ev;document.querySelectorAll('[data-npro-install]').forEach(b=>b.hidden=false);});
 document.querySelectorAll('[data-npro-install]').forEach(btn=>btn.onclick=async()=>{if(state.install){await state.install.prompt();state.install=null;}else{alert('No Chrome, abra ⋮ → Adicionar à tela inicial → Instalar aplicativo.');}});
}
// NEXO_V137_UI
function privateAdmin(){const b=document.getElementById('nx137-admin');if(!b)return;let serial=0;async function check(){const n=++serial;b.hidden=true;try{const r=await fetch('/api/adm/me',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return;const j=await r.json();if(n===serial&&j.ok===true)b.hidden=false;}catch{}}void check();window.addEventListener('pageshow',e=>{if(e.persisted)void check();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check();});}
function logos(){const brand=document.querySelector('.n67-brand .n67-mark');if(brand){let img=document.createElement('img');img.src='/nexo-v130-icon-192.png';img.alt='NEXO PRO';img.className='npro-icon';brand.replaceWith(img);}const splash=document.querySelector('.n67-splash-emblem');if(splash){let img=document.createElement('img');img.src='/nexo-v130-logo.png';img.className='npro-splash-logo';img.alt='NEXO HISTÓRICO PRO';splash.replaceWith(img);}
}
function illustratedPlatforms(){const root=$('n67-platform-cards');if(!root)return;const draw=()=>{for(const c of root.querySelectorAll('.n67-platform-card')){if(c.dataset.nproDecorated)return;const title=(c.querySelector('strong')?.textContent||'').toLowerCase();const platform=title.includes('blitz')?'blitz':title.includes('brabet')?'brabet':title.includes('813bet')?'813bet':'other';const art=platform==='blitz'?'⚡':platform==='brabet'?'◇':platform==='813bet'?'◉':'✧';c.dataset.nproPlatform=platform;c.dataset.nproDecorated='1';const deco=document.createElement('span');deco.className='npro-platform-illustration';deco.textContent=art;deco.setAttribute('aria-hidden','true');c.append(deco);}};
 new MutationObserver(draw).observe(root,{childList:true});draw();}
function init(){ensureNode();watchWhite();logos();illustratedPlatforms();installPWA();privateAdmin();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
