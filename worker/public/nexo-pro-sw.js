/* NEXO_INDEPENDENTE_V176: network-only current controls */
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method==='GET'&&u.origin===self.location.origin&&/^\/(?:nexo-independencia-v176\.(?:js|css)|nexo-branco-adm-v148\.js|nexo-cloud-v5-adm\.js|nexo-recovery-ui-v111\.js)$/.test(u.pathname)){e.stopImmediatePropagation();e.respondWith(fetch(r,{cache:'no-store'}));}});
/* NEXO_PASSKEY_V175: fresh login assets, never served from offline cache. */
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method==='GET'&&u.origin===self.location.origin&&/^\/nexo-(?:login-v159\.js|passkey-v175\.(?:js|css))$/.test(u.pathname)){event.stopImmediatePropagation();event.respondWith(fetch(r,{cache:'no-store'}));}});
/* NEXO V8: network-only versioned UI, never resurrect an obsolete entry from CacheStorage. */
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;const nav=r.mode==='navigate'&&/^\/(?:|index(?:\.html)?|historicos(?:\.html)?|plataforma(?:\.html)?|entrar(?:\.html)?|nexo-manual(?:\.html)?)$/.test(u.pathname);const asset=/^\/nexo-(?:(?:history-order|white-show|pro)-v180\.js|white-show-v180\.wav|v174-(?:ui\.css|(?:ui|history|boot)\.js)|splash-v174\.webp|pwa-v172\.js|v1619-icon-(?:192|512|180|maskable)\.png|season-v107\/season\.(?:js|css)|dock-v1693\.(?:css|js)|links-v1692\.css|pro-admin\.js|splash-v169\.(?:css|js|webp)|v169-ui\.(?:css|js)|guide-v169\.js|chat-audio-v169\.js|firework-v169\.js|splash-v168\.(?:css|js|webp)|links-v168\.css|links-ui-v168\.js|season-v105\.css|season-adm-v105\.js|chat-wheel-v105\.svg|snowcap-v105\.svg|snowflake-v105\.svg|v104\.css|sync-v104\.js|natal-v104\.js|day-v129\.js|v103\.css|v67\.js|pro\.js|plataformas-v158\.js|ai-v1\.(?:js|css)|site-v6\.js|ui-v7\.css|install-v8\.js|member-v159\.js|chat-v1\.(?:js|css)|profile-v6\.(?:js|css)|v144-card\.(?:js|css)|v1618-reel\.js|pro\.webmanifest)$/.test(u.pathname);if(nav||asset){event.stopImmediatePropagation();event.respondWith(fetch(r,{cache:'no-store'}));}});
/* NEXO_V160_OWNER_ENTRY */
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(u.origin!==self.location.origin||event.request.method!=='GET')return;const path=u.pathname.replace(/\.html$/,'').replace(/\/$/,'');if(u.pathname.startsWith('/api/adm/')||(event.request.mode==='navigate'&&["/adm", "/brabet-branco", "/brabet-cores", "/branco-vip", "/controle-termux", "/crash-studio", "/fortune-studio", "/nexo-cloud-legacy-v117", "/nexo-free", "/nexo-history-publication", "/nexo-local-adm-v117", "/nexo-manual", "/nexo-plataformas-adm", "/nexo-membros-adm", "/nexo-social-cloud", "/nexo-social"].includes(path))){event.stopImmediatePropagation();event.respondWith(fetch(event.request,{cache:'no-store'}));}});
/* NEXO_V159_PRIVATE_ENTRY */
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(u.origin!==self.location.origin||event.request.method!=='GET')return;if(u.pathname.startsWith('/api/membros-v159')||u.pathname.startsWith('/api/adm/membros-v159')||(event.request.mode==='navigate'&&['/','/index','/index.html','/historicos','/historicos.html','/entrar','/entrar.html','/plataforma','/plataforma.html','/nexo-membros-adm','/nexo-membros-adm.html'].includes(u.pathname))){event.stopImmediatePropagation();event.respondWith(fetch(event.request,{cache:'no-store'}));}});

/* NEXO_V141_NETWORK_FIRST */
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);if(u.origin!==self.location.origin||event.request.method!=='GET')return;
 if(u.pathname==='/api/adm/me'){event.stopImmediatePropagation();event.respondWith(fetch(event.request,{cache:'no-store'}));return;}
 const entry=['/','/index.html','/historicos','/historicos.html'].includes(u.pathname);
 const asset=/^\/nexo-v14[12345]-[a-z-]+\.(?:js|css|webp)$/.test(u.pathname);
 if(!((entry&&event.request.mode==='navigate')||asset))return;
 event.stopImmediatePropagation();event.respondWith((async()=>{const c=await caches.open('nexo-pro-public-v145');try{const r=await fetch(event.request,{cache:'no-store'});if(r.ok&&r.type==='basic')await c.put(event.request,r.clone()).catch(()=>{});return r;}catch(e){const hit=await c.match(event.request,{ignoreSearch:true});if(hit)return hit;throw e;}})());
});

/* NEXO_V140_PUBLIC_NAV: network-first for the public entry and launch assets. */
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(u.origin!==self.location.origin||event.request.method!=='GET')return;
 if(u.pathname==='/api/adm/me'){
  event.stopImmediatePropagation();event.respondWith(fetch(event.request,{cache:'no-store'}));return;
 }
 if((event.request.mode==='navigate'&&['/','/index.html','/historicos','/historicos.html'].includes(u.pathname))||/^\/nexo-v140-(?:owner|launch)\.(?:js|css)$/.test(u.pathname)){
  event.stopImmediatePropagation();event.respondWith(fetch(event.request,{cache:'no-store'}).catch(async()=>{
   const c=await caches.open('nexo-pro-public-v140');const saved=await c.match(event.request,{ignoreSearch:true});if(saved)return saved;throw Error('NEXO offline');
  }));
 }
});

/* NEXO_V138_OWNER_NETWORK: nunca utilizar CacheStorage para a sessão */
self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(u.origin===self.location.origin&&u.pathname==='/api/adm/me'){
  event.stopImmediatePropagation();event.respondWith(fetch(event.request,{cache:'no-store'}));
 }
});
// NEXO_V136_CONTRAST
// NEXO_V135_VIOLET
// NEXO_V134_DARK
// NEXO_V133_SPLASH
// NEXO_V132_SPLASH
// NEXO_V131_SPLASH
// NEXO_V130_UI
/* NEXO PRO V13 PWA: never cache API, tokens, login, admin or live data */
// NEXO_V137_UI
const CACHE='nexo-pro-public-v172-ui';const ASSETS=["/nexo-v145-session.js","/nexo-v145-owner.css","/nexo-v144-stones.webp","/nexo-v144-card.css","/nexo-v144-card.js","/nexo-v143-stones.webp","/nexo-v143-card.css","/nexo-v143-card.js","/nexo-v142-card.css","/nexo-v142-card.js","/nexo-v142-owner.css","/nexo-v142-owner.js","/nexo-v141-owner.js","/nexo-v141-owner.css","/nexo-v141-card.js","/nexo-v141-card.css","/nexo-v140-owner.js","/nexo-v140-owner.css","/nexo-v137.css","/nexo-v137-roulette.svg","/nexo-v136-contrast.css","/nexo-v130-logo.png","/nexo-v135-theme.css","/nexo-v135-logo.png","/nexo-v134-dark.css","/nexo-v130.css","/nexo-pro.css","/nexo-pro.js","/nexo-brand-v1-logo.png","/nexo-pro-v14.css","/nexo-pro-white.png","/nexo-pro-v14-2.css","/nexo-v174-ui.css?v=174","/nexo-v174-ui.js?v=174","/nexo-v174-history.js?v=174","/nexo-v174-boot.js?v=174","/nexo-splash-v174.webp"];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nexo-pro-public-')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;const u=new URL(req.url);if(u.origin!==self.location.origin)return;if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/adm')||u.pathname.startsWith('/branco')||u.pathname.startsWith('/brabet-branco')||u.pathname.startsWith('/controle'))return;
 if(req.mode==='navigate'){if(u.pathname==='/historicos.html'||u.pathname==='/historicos')event.respondWith(fetch(req).catch(()=>caches.match('/historicos.html')));return;}
 if(ASSETS.includes(u.pathname)){event.respondWith(caches.match(req).then(r=>r||fetch(req)));}
});

/* NEXO_V174_VISUAL */
