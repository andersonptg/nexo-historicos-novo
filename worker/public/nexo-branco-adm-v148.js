(()=>{
'use strict';
// NEXO_V154_COMPACT — um controle, status real. Não simula motor ligado.
const box=document.getElementById('nx148-control');if(!box)return;
const b=document.getElementById('nx148-toggle'),out=document.getElementById('nx148-status');
let cfg=null,busy=false,serial=0,ready=false;
async function call(path='',body){const r=await fetch('/api/adm/branco-vip'+path,{credentials:'same-origin',cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||'Sessão ADM indisponível');return j;}
function display(j){
 cfg=j.config;const h=j.supervisorV148,age=h?Date.now()/1000-h.at:Infinity,online=age>=-5&&age<100;
 const m=j.heartbeat,ma=m?Date.now()/1000-m.at:Infinity,live=ma>=-5&&ma<100&&m.running===true;
 ready=j.motorReadyV155===true&&j.nx159Ready===true; // NEXO_V166: process heartbeat, not saved selection
 if(typeof nx166SetReady==='function')nx166SetReady(j);
 b.textContent=cfg.enabled?'Pausar motor':ready?'Ativar motor':'Verificando motor…';b.disabled=busy||(!ready&&!cfg.enabled);
 out.textContent=!ready&&!cfg.enabled?(online?'Motor local detectado · aguardando sincronização V156':'Aguardando conexão do Android'):cfg.enabled?(live?'Motor Branco ativo':'Configuração ligada · aguardando heartbeat do Android'):online?'Motor pausado · supervisor online':'Motor pausado · Android sem confirmação';
}
async function check(){if(busy||document.hidden)return;const n=++serial;try{const j=await call();if(n===serial&&!busy)display(j);}catch{if(n===serial){cfg=null;b.disabled=true;out.textContent='Não foi possível consultar o ADM.';}}}
b.onclick=async()=>{if(busy||!cfg||(!ready&&!cfg.enabled))return;const enable=!cfg.enabled;busy=true;++serial;b.disabled=true;try{const saved=await nx154Write(()=>({enabled:enable,captureEnabled:enable}),c=>c.enabled===enable&&c.captureEnabled===enable);cfg=saved;const r={config:saved};try{if(typeof state!=='undefined'&&state){Object.assign(state.config,r.config);document.getElementById('enabled').checked=enable;document.getElementById('captureEnabled').checked=enable;}}catch{}out.textContent='Ordem salva.';}catch(e){out.textContent=e.message;return;}finally{busy=false;b.disabled=(!ready&&!cfg?.enabled);}await check();};
check();setInterval(check,15000);window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);
})();
