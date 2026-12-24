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
 const init=()=>{
  const panel=d.getElementById('nx191-vendas');if(!panel||d.getElementById('nx192-import'))return;
  const box=d.createElement('div'),button=d.createElement('button'),msg=d.createElement('p'),area=d.createElement('textarea'),copy=d.createElement('button');
  button.id='nx192-import';button.type='button';button.textContent='Vincular grupos dos robôs';button.className='nx190-shortcut nx191-sales-link';area.readOnly=true;area.hidden=true;area.rows=4;area.setAttribute('aria-label','Dados de importação dos grupos');area.style.width='100%';copy.type='button';copy.textContent='Copiar dados para Vendas';copy.hidden=true;msg.setAttribute('role','status');msg.style.fontSize='12px';
  box.append(button,msg,area,copy);panel.append(box);
  copy.onclick=async()=>{try{await w.navigator.clipboard.writeText(area.value);msg.textContent='Copiado. No painel Vendas, abra Grupos e segurança → Importar grupos.'}catch{area.focus();area.select();msg.textContent='Selecione e copie os dados; cole em Vendas.'}};
  let win=null,payload=null,ready=false;
  w.addEventListener('message',e=>{if(e.origin===SALES&&e.source===win&&e.data?.type==='NX192_READY'){ready=true;if(payload)win.postMessage({type:'NX192_GROUPS',payload},SALES)}});
  const get=async path=>{const r=await w.fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const x=await r.json();if(x.ok===false)throw Error('ADM indisponível');return x};
  button.onclick=async()=>{button.disabled=true;payload=null;ready=false;area.hidden=copy.hidden=true;msg.textContent='Consultando os quatro robôs…';
   win=w.open(SALES+'/adm/','nexo-vendas-v192');
   try{
    const replies=await Promise.allSettled(routes.map(async([robot,path])=>({robot,data:await get(path)})));
    const owners=await Promise.allSettled(ownerRoutes.map(get));
    payload=normalize(replies.filter(x=>x.status==='fulfilled').map(x=>x.value),owners.filter(x=>x.status==='fulfilled').map(x=>x.value));
    if(!payload.groups.length){msg.textContent='Nenhum grupo com BOT ADM confirmado. Verifique se está conectado ao ADM.';return}
    area.value=JSON.stringify(payload);area.hidden=copy.hidden=false;
    msg.textContent=payload.groups.length+' grupos encontrados. '+replies.filter(x=>x.status==='rejected').length+' robôs não responderam. Confirme quais são VIP na central de vendas.';
    if(win&&ready)win.postMessage({type:'NX192_GROUPS',payload},SALES);
   }catch{msg.textContent='Não foi possível consultar os grupos.'}finally{button.disabled=false}
  };
 };
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init();
}
return {normalize,start};
});
