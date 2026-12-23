// NEXO_V130_UI
/* NEXO PRO V13 - somente interface publica; nenhuma chave de ADM no cliente */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const state={show:"off",alerts:false,audio:null,audioBuffer:null,audioLoading:null,install:null,volume:.48};
let whiteShow=null;
function stopShow(){whiteShow?.stop();whiteShow=null;}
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
 const alert=button('Notificações','Receber notificações do navegador quando uma rodada branca for confirmada');
 const sound=button('White Show','Configurar modo e volume do White Show');sound.id='nx180-show-toggle';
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
 const grid=$('nx6-grid');const refresh=()=>{const rev=saved('reverse')==='1';grid?.classList.toggle('npro-reverse',rev);direction.textContent='Reverter direção';direction.title=rev?'Direita → esquerda':'Esquerda → direita';direction.setAttribute('aria-pressed',rev?'true':'false');const light=saved('light')==='1';document.body.classList.toggle('npro-light',light);theme.innerHTML=light?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 15.1A9 9 0 0 1 8.9 3.2 9 9 0 1 0 20.8 15.1Z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';theme.title=light?'Ativar modo escuro':'Ativar modo claro';theme.setAttribute('aria-label',theme.title);theme.setAttribute('aria-pressed',light?'true':'false');alert.textContent='Notificações';alert.setAttribute('aria-pressed',state.alerts?'true':'false');const showLabel={off:'Desligado',visual:'Só fogos',music:'Fogos + música'}[state.show];sound.textContent='White Show · '+showLabel;sound.setAttribute('aria-pressed',String(state.show!=='off'));sound.setAttribute('aria-label','White Show: '+showLabel+'. Toque para configurar modo e volume.');};
 direction.onclick=()=>{saved('reverse',saved('reverse')==='1'?'0':'1');refresh();};
 theme.onclick=()=>{saved('light',saved('light')==='1'?'0':'1');refresh();};
 alert.onclick=async()=>{state.alerts=!state.alerts;saved('alerts',state.alerts?'1':'0');if(state.alerts&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission();}catch{}}refresh();};
 sound.onclick=()=>{const dialog=document.getElementById('nx180-show-settings');if(dialog?.open){dialog.close();return;}if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal){stopShow();state.show={off:'visual',visual:'music',music:'off'}[state.show];saved('whiteShow180',state.show);if(state.show==='music')unlock();refresh();return;}
  const dlg=dialog||document.createElement('dialog');if(!dialog){dlg.id='nx180-show-settings';dlg.setAttribute('aria-label','Configurar White Show');dlg.style.cssText='color:#f5f1ff;background:#151520;border:1px solid #77659c;border-radius:18px;padding:20px;width:min(340px,88vw);box-shadow:0 18px 60px #0009;font:500 14px system-ui';dlg.innerHTML='<h3 style="margin:0 0 15px">White Show</h3><label style="display:grid;gap:6px">Modo<select data-mode style="padding:10px;border-radius:9px;background:#222235;color:white;border:1px solid #8074a1"><option value="off">Desligado</option><option value="visual">Somente fogos</option><option value="music">Fogos e música eletrônica</option></select></label><label style="display:grid;gap:6px;margin-top:16px">Volume <output data-level></output><input data-volume type="range" min="0" max="70" step="5" style="width:100%;accent-color:#bb9ef5"></label><button data-done type="button" style="width:100%;margin-top:18px;border:0;border-radius:10px;background:#c6b2ff;color:#121122;padding:11px;font-weight:700">Concluir</button>';document.body.append(dlg);}
  const mode=dlg.querySelector('[data-mode]'),volume=dlg.querySelector('[data-volume]'),level=dlg.querySelector('[data-level]');mode.value=state.show;volume.value=String(Math.round(state.volume*100));level.textContent=volume.value+'%';volume.disabled=state.show!=='music';
  mode.onchange=()=>{stopShow();state.show=mode.value;saved('whiteShow180',state.show);volume.disabled=state.show!=='music';if(state.show==='music')unlock();refresh();};volume.oninput=()=>{state.volume=Number(volume.value)/100;saved('whiteShowVolume180',String(state.volume));level.textContent=volume.value+'%';};dlg.querySelector('[data-done]').onclick=()=>{if(state.show==='music')unlock();dlg.close();};dlg.showModal();};
 state.alerts=saved('alerts')==='1';const stored=saved('whiteShow180');state.show=['off','visual','music'].includes(stored)?stored:state.alerts?(saved('sound')==='1'?'music':'visual'):'off';saved('whiteShow180',state.show);const oldVolume=saved('whiteShowVolume180');if(oldVolume!==null&&Number.isFinite(Number(oldVolume)))state.volume=Math.max(0,Math.min(.7,Number(oldVolume)));
 // Browser audio is never forced; one user gesture unlocks it.
 document.addEventListener('pointerdown',()=>{if(state.show==='music')unlock();},{passive:true});refresh();
 // O link configurado vale para as paginas de cada jogo; evitando redirects forcados.
}
function unlock(){try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;state.audio??=new A();state.audio.resume().catch(()=>{});if(!state.audioBuffer&&!state.audioLoading){state.audioLoading=fetch('/nexo-white-show-v180.wav?v=180',{cache:'force-cache',credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Áudio não disponível');return r.arrayBuffer();}).then(b=>state.audio.decodeAudioData(b)).then(b=>{state.audioBuffer=b;}).catch(()=>{}).finally(()=>{state.audioLoading=null;});}}catch{}}
/* V180 — one confirmed event, one show, no archive replay. */
function watchWhite(){
 const history=$('n67-history'),tile=$('n67-latest-tile');if(!history||!tile)return;
 let last='',lastGame=history.dataset.nexoGame||'';
 window.addEventListener('nexo:white-confirmed-v180',event=>{
  const d=event.detail;if(!d||!d.key||d.game!==history.dataset.nexoGame||history.hidden||document.hidden||tile.dataset.nx104Scope!=='live'||tile.dataset.nx103Key!==d.key)return;
  const key=d.game+'|'+d.key;if(last===key)return;last=key;
  if(state.alerts&&'Notification' in window&&Notification.permission==='granted'){try{new Notification('Branco confirmado no NEXO',{body:d.stamp,icon:'/nexo-v130-icon-192.png',tag:'npro-white-'+d.key})}catch{}}
  if(state.show==='off')return;stopShow();whiteShow=window.NexoWhiteShow180?.start(window,{audio:state.show==='music'?state.audio:null,audioBuffer:state.audioBuffer,volume:state.volume,onEnd:()=>{whiteShow=null;}})||null;
 });
 const check=()=>{const game=history.dataset.nexoGame||'';if(history.hidden||game!==lastGame||tile.dataset.nx104Scope==='archive'){stopShow();lastGame=game;}};
 new MutationObserver(check).observe(history,{attributes:true,attributeFilter:['hidden','data-nexo-game']});new MutationObserver(check).observe(tile,{attributes:true,attributeFilter:['data-nx104-scope']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopShow();});window.addEventListener('pagehide',stopShow);matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',stopShow);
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
function init(){if($('npro-toolbar'))return;ensureNode();watchWhite();logos();illustratedPlatforms();installPWA();privateAdmin();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
