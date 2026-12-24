/* V192: read-only export of existing ADM group metadata; no bot credentials. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else api.start(root);})(globalThis,()=>{
'use strict';
const SALES='https://nexo-vendas.nexopro.workers.dev';
const routes=[['BLITZ Cores','/api/adm/groups'],['BLITZ Branco','/api/adm/branco-vip'],['BRABET Cores','/api/adm/brabet-cores/groups'],['BRABET Branco','/api/adm/brabet-branco']];
const ownerRoutes=['/api/adm/telegram/status','/api/adm/brabet-cores/telegram/status'];
function normalize(rows,owners){
 const groups=new Map();
 for(const {robot,data} of rows)for(const g of Array.isArray(data?.groups)?data.groups:[]){
  const id=String(g.id||'');if(!/^-100\d{5,15}$/.test(id)||!Number.isSafeInteger(Number(id))||g.admin!==true)continue;
  let item=groups.get(id);if(!item){item={chat_id:id,name:String(g.name||'Grupo Telegram').slice(0,80),robots:[]};groups.set(id,item)}
  if(!item.robots.includes(robot))item.robots.push(robot);
 }
 const ids=[...new Set(owners.filter(x=>x?.ownerPaired===true&&/^\d{1,16}$/.test(String(x.ownerId||x.requestedId||''))&&Number.isSafeInteger(Number(x.ownerId||x.requestedId))&&Number(x.ownerId||x.requestedId)>0).map(x=>String(x.ownerId||x.requestedId)))];
 return {version:192,groups:[...groups.values()],owner:ids.length===1?ids[0]:null};
}
function start(w){
 const d=w.document;
 const get=async path=>{const res=await w.fetch(path,{credentials:'same-origin',cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const x=await res.json();if(x.ok===false)throw Error('ADM indisponível');return x};
 const collect=async()=>{const results=await Promise.allSettled(routes.map(async([robot,path])=>({robot,data:await get(path)})));const owners=await Promise.allSettled(ownerRoutes.map(get));const payload=normalize(results.filter(x=>x.status==='fulfilled').map(x=>x.value),owners.filter(x=>x.status==='fulfilled').map(x=>x.value));return {payload,failures:results.filter(x=>x.status==='rejected').length}};
 let win=null,payload=null,ready=false,syncing=false,auth=false,validating=false,bridgeDone=false;
 let msg=null,area=null,copy=null,button=null;
 const report=v=>{if(msg)msg.textContent=v};
 function send(){if(win&&ready&&payload)win.postMessage({type:'NX192_GROUPS',payload},SALES)}
 function sizeDock(){const dock=d.getElementById('v5-dock');if(!dock)return;const count=dock.querySelectorAll('.v5-dock-item').length;if(dock.style.getPropertyValue('--nx194-count')!==String(count))dock.style.setProperty('--nx194-count',String(count))}
 function mountDock(){
  const dock=d.getElementById('v5-dock');if(!dock)return;
  const prior=d.getElementById('nx194-sales-dock-item');
  if(!auth){if(prior)prior.remove();dock.classList.remove('nx194-sales-dock');return}
  if(!prior){
   const a=d.createElement('a');a.id='nx194-sales-dock-item';a.className='v5-dock-item';a.href=SALES+'/adm/';a.setAttribute('aria-label','Vendas VIP — administração');
   const icon=d.createElement('span');icon.className='v5-dock-icon nx194-sales-icon';icon.setAttribute('aria-hidden','true');icon.dataset.neonV7='1';const bag=d.createElement('span');bag.className='nx194-bag';icon.append(bag);
   const label=d.createElement('span');label.textContent='Vendas VIP';a.append(icon,label);
   a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();void launch()});
   const first=dock.querySelector('.v5-dock-item');dock.insertBefore(a,first?.nextSibling||null);
  }
  dock.classList.add('nx194-sales-dock');sizeDock();
 }
 async function checkAuth(){if(validating)return;validating=true;try{auth=(await get('/api/adm/me')).ok===true}catch{auth=false}finally{validating=false;mountDock()}}
 async function launch(){
  if(syncing)return;syncing=true;payload=null;ready=false;if(button)button.disabled=true;if(area){area.hidden=true;copy.hidden=true}report('Consultando os quatro robôs…');
  win=w.open(SALES+'/adm/','nexo-vendas-v192');
  try{
   const result=await collect();payload=result.payload;
   if(area&&payload.groups.length){area.value=JSON.stringify(payload);area.hidden=copy.hidden=false}
   report(payload.groups.length+' grupos encontrados. '+result.failures+' robôs não responderam. Selecione somente os VIP.');
   if(win)send();else if(area){report('A janela foi bloqueada. Copie os dados ou permita abertura da nova aba.')}else w.location.href=SALES+'/adm/';
  }catch{report('Não foi possível consultar os grupos.')}finally{syncing=false;if(button)button.disabled=false}
 }
 w.addEventListener('message',async e=>{
  if(e.origin!==SALES)return;
  if(e.source===win&&e.data?.type==='NX192_READY'){ready=true;send();return}
  if(e.source===w.opener&&e.data?.type==='NX194_SYNC_REQUEST'&&new URLSearchParams(w.location.search).get('nx194')==='sync'){
   try{if((await get('/api/adm/me')).ok!==true)throw Error('login');const result=await collect();w.opener.postMessage({type:'NX192_GROUPS',payload:result.payload,failures:result.failures},SALES);bridgeDone=true;report('Grupos enviados à central de vendas.')}
   catch{w.opener.postMessage({type:'NX194_LOGIN_NEEDED'},SALES);report('Entre no ADM NEXO para importar os grupos.')}
  }
 });
 const bridge=()=>{if(!bridgeDone&&w.opener&&new URLSearchParams(w.location.search).get('nx194')==='sync')w.opener.postMessage({type:'NX194_SYNC_READY'},SALES)};
 const init=()=>{
  const panel=d.getElementById('nx191-vendas');
  if(panel&&!d.getElementById('nx192-import')){
   const box=d.createElement('div');button=d.createElement('button');msg=d.createElement('p');area=d.createElement('textarea');copy=d.createElement('button');
   button.id='nx192-import';button.type='button';button.textContent='Vincular grupos dos robôs';button.className='nx190-shortcut nx191-sales-link';
   area.readOnly=true;area.hidden=true;area.rows=4;area.setAttribute('aria-label','Dados de importação dos grupos');area.style.width='100%';copy.type='button';copy.textContent='Copiar dados para Vendas';copy.hidden=true;msg.setAttribute('role','status');msg.style.fontSize='12px';
   box.append(button,msg,area,copy);panel.append(box);button.onclick=()=>void launch();
   copy.onclick=async()=>{try{await w.navigator.clipboard.writeText(area.value);report('Copiado. No painel Vendas, abra Grupos e segurança → Importar grupos.')}catch{area.focus();area.select();report('Selecione e copie os dados; cole em Vendas.')}};
  }
  void checkAuth();bridge();
  if(w.MutationObserver){const observer=new w.MutationObserver(()=>{mountDock()});observer.observe(d.body,{childList:true,subtree:true})}
  w.addEventListener('pageshow',()=>{void checkAuth();bridge()});
  d.addEventListener('visibilitychange',()=>{if(!d.hidden){void checkAuth();bridge()}});
  w.setInterval(()=>{if(!d.hidden){void checkAuth();if(querySync())bridge()}},querySync()?8000:30000);
  function querySync(){return new URLSearchParams(w.location.search).get('nx194')==='sync'&&!syncing}
  d.addEventListener('submit',()=>w.setTimeout(()=>{void checkAuth();bridge()},1200),true);
 };
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
}
return {normalize,start};
});
