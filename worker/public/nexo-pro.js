// NEXO_V130_UI
/* NEXO PRO V13 - somente interface publica; nenhuma chave de ADM no cliente */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const state={sound:false,alerts:false,lastKey:null,audio:null,install:null};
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
 const sound=button('Fogos com som','Ativar o som de fogos com toque');
 const link=document.createElement('a');link.className='npro-play-badge npro-platform';link.hidden=true;link.target='_blank';link.rel='noopener noreferrer external';link.textContent='Abrir plataforma ↗';
 direction.dataset.nx130Icon='direction';theme.dataset.nx130Icon='theme';alert.dataset.nx130Icon='alert';sound.dataset.nx130Icon='sound';toolbar.append(direction,theme,alert,sound);
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Opções do histórico, deslize lateralmente');
 board.insertBefore(toolbar,board.querySelector('.n67-controls')||board.firstChild);
 const menu=$('nx6-menu-open');if(menu?.parentElement)menu.before(theme);
 const grid=$('nx6-grid');const refresh=()=>{const rev=saved('reverse')==='1';grid?.classList.toggle('npro-reverse',rev);direction.textContent='Reverter direção';direction.title=rev?'Direita → esquerda':'Esquerda → direita';direction.setAttribute('aria-pressed',rev?'true':'false');const light=saved('light')==='1';document.body.classList.toggle('npro-light',light);theme.innerHTML=light?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 15.1A9 9 0 0 1 8.9 3.2 9 9 0 1 0 20.8 15.1Z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';theme.title=light?'Ativar modo escuro':'Ativar modo claro';theme.setAttribute('aria-label',theme.title);theme.setAttribute('aria-pressed',light?'true':'false');alert.textContent='Alerta de branco';alert.setAttribute('aria-pressed',state.alerts?'true':'false');sound.textContent='Fogos com som';sound.setAttribute('aria-pressed',state.sound?'true':'false');};
 direction.onclick=()=>{saved('reverse',saved('reverse')==='1'?'0':'1');refresh();};
 theme.onclick=()=>{saved('light',saved('light')==='1'?'0':'1');refresh();};
 alert.onclick=async()=>{state.alerts=!state.alerts;saved('alerts',state.alerts?'1':'0');if(state.alerts){unlock();if('Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission();}catch{}}}refresh();};
 sound.onclick=()=>{state.sound=!state.sound;saved('sound',state.sound?'1':'0');if(state.sound){unlock();state.audio?.resume().then(()=>fireworkSound()).catch(()=>{});}else nx103StopSound();refresh();};
 state.alerts=saved('alerts')==='1';state.sound=saved('sound')==='1';document.addEventListener('pointerdown',()=>{if(state.sound)unlock();},{passive:true});refresh();
 // O link configurado vale para as paginas de cada jogo; evitando redirects forcados.
}
function unlock(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){state.audio??=new A();state.audio.resume().catch(()=>{});}}catch{}}
/* NEXO_V14_2_SOUND */
let nx103SoundNode=null;
function nx103StopSound(){if(nx103SoundNode){try{nx103SoundNode.stop();}catch{}nx103SoundNode=null;}}
function fireworkSound(){
 if(!state.sound||document.hidden)return;
 try{const ctx=state.audio;if(!ctx||ctx.state!=='running')return;nx103StopSound();
  const master=ctx.createGain();master.gain.value=.38;master.connect(ctx.destination);const at=ctx.currentTime+.03;
  const dur=3.3,frames=Math.floor(ctx.sampleRate*dur),b=ctx.createBuffer(1,frames,ctx.sampleRate),out=b.getChannelData(0);let low=0;
  const bursts=[.32,.92,1.65];for(let i=0;i<frames;i++){const t=i/ctx.sampleRate,noise=Math.random()*2-1;low=.94*low+.06*noise;let v=0;
   for(const start of bursts){const d=t-start;if(d>=0&&d<1.5){const env=(1-Math.exp(-d*34))*Math.exp(-d*5);v+=env*(low*.75+noise*.15);const echo=d-.18;if(echo>0)v+=low*.15*Math.exp(-echo*5);}}
   // Softer, scattered sparkling crackle rather than a repeated sharp impulse.
   if(t>.5&&t<2.8&&Math.random()<.007)v+=noise*.20*(1-(t-.5)/2.3);out[i]=Math.max(-.8,Math.min(.8,v));}
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=b;filter.type='lowpass';filter.frequency.value=2500;source.connect(filter);filter.connect(master);nx103SoundNode=source;source.start(at);source.onended=()=>{if(nx103SoundNode===source)nx103SoundNode=null;try{source.disconnect();filter.disconnect();master.disconnect();}catch{}};
 }catch(e){console.warn('NEXO: audio indisponivel',e?.message||e)}
}
// NEXO V103: latest-result-only visual. No prediction, no effect over archived grids.
let nx103WhiteEffect=null;
function fireworks(card,enabled){
 if(!card)return;
 if(!enabled||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){nx103WhiteEffect?.stop();nx103WhiteEffect=null;return;}
 if(nx103WhiteEffect?.card===card)return;
 nx103WhiteEffect?.stop();
 const holder=document.createElement('div');holder.className='nx103-fireworks';holder.setAttribute('aria-hidden','true');
 const canvas=document.createElement('canvas'),orb=document.createElement('span');orb.className='nx103-white-orb';holder.append(canvas,orb);card.append(holder);card.classList.add('nx103-celebrating');
 const ctx=canvas.getContext('2d');if(!ctx){holder.remove();card.classList.remove('nx103-celebrating');return;}
 const colors=['#ffd16b','#fd7196','#8fd7ff','#bfa0ff','#8cf5cd','#ffffff'];let w=0,h=0,dpr=1,last=0,lastBurst=0,frame=0,particles=[],stopped=false;
 function fit(){const r=holder.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
 function burst(){const x=w*(.15+Math.random()*.7),y=h*(.18+Math.random()*.50),color=colors[Math.floor(Math.random()*colors.length)],scale=Math.max(20,Math.min(w,h)*.5);for(let i=0;i<36;i++){const angle=i*Math.PI*2/36+Math.random()*.12,speed=scale*(.55+Math.random()*.6);particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.05+Math.random()*.55,max:1.6,color});}}
 function tick(t){if(stopped||!holder.isConnected){stop();return;}const dt=Math.min(.05,(t-(last||t))/1000);last=t;if(!lastBurst||t-lastBurst>760){burst();lastBurst=t;}ctx.clearRect(0,0,w,h);particles=particles.filter(p=>p.life>0);for(const p of particles){const ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=38*dt;p.vx*=Math.pow(.62,dt);p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.strokeStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=5;ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,1.15,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.shadowBlur=0;frame=requestAnimationFrame(tick);}
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;ro?.observe(holder);fit();frame=requestAnimationFrame(tick);
 function stop(){if(stopped)return;stopped=true;cancelAnimationFrame(frame);ro?.disconnect();holder.remove();card.classList.remove('nx103-celebrating');particles=[];}
 nx103WhiteEffect={card,stop};
}
function watchWhite(){
 const tile=$('n67-latest-tile'),card=document.querySelector('#n67-history .n67-preview');
 const when=$('n67-latest-when'),label=$('n67-latest-label');
 if(!tile||!card||!when)return;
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
   if(game!==previousGame){previousGame=game;previous=null;activeWhite=null;}
   if(key===previous){fireworks(card,white&&activeWhite===key);return;}
   const isNew=previous!==null;previous=key;if(activeWhite&&!white)nx103StopSound();activeWhite=isNew&&white?key:null;
   fireworks(card,white&&activeWhite===key);
   if(isNew&&white&&!document.hidden){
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
