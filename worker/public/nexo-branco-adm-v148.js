// NEXO_INDEPENDENTE_V176
/* NEXO V173 — somente Branco Blitz. Nunca chama rota de Cores. */
(()=>{
'use strict';
const box=document.getElementById('nx148-control');if(!box)return;
const b=document.getElementById('nx148-toggle'),cap=document.getElementById('nx173-capture'),out=document.getElementById('nx148-status'),detail=document.getElementById('nx173-detail');
let cfg=null,busy=false,serial=0,lastError='',timer;
const base='/api/adm/branco-vip';
const fresh=h=>!!h&&Number.isFinite(Number(h.at))&&Date.now()/1000-Number(h.at)>=-5&&Date.now()/1000-Number(h.at)<100;
async function read(){const r=await fetch(base,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000)});const j=await r.json();if(!r.ok||j.ok!==true||!j.config)throw Error(j.error||'Consulta ADM indisponível');return j;}
function paint(j){cfg=j.config;const h=j.supervisorV148,m=j.heartbeat,online=fresh(h)&&h.version===173,applied=online&&h.motor===true&&h.appliedRevision===Number(cfg.revision)&&h.captureEnabled===(cfg.captureEnabled===true),live=applied&&fresh(m)&&m.running===true&&j.historyV176?.fresh===true&&h.pollOK===true&&(!cfg.updatedAt||Number(m.at)>=Number(cfg.updatedAt)),photo=online&&h.guard===true&&h.capture===true,poll=applied&&h.pollOK===true;
 b.textContent=cfg.enabled?'Pausar robô Branco':'Ligar robô Branco completo';b.dataset.on=String(cfg.enabled===true);cap.textContent=cfg.captureEnabled?'Desativar captura':'Ativar captura';cap.dataset.on=String(cfg.captureEnabled===true);
 b.disabled=busy;cap.disabled=busy;out.textContent=lastError||(cfg.enabled?(live?'Motor Branco ativo':(j.historyV176?.fresh===false?'Ligado solicitado · aguardando histórico atual':'Ligado solicitado · aguardando confirmação do Branco')):applied?'Robô Branco pausado':'Pausa solicitada · aguardando confirmação');
 detail.textContent=(online?'Supervisor conectado':'Supervisor sem confirmação V173')+'\n'+(online&&h.motor?'Motor local detectado':'Motor local não confirmado')+'\n'+(cfg.captureEnabled?(photo&&poll?'Captura autorizada · processos e consulta confirmados':'Captura autorizada · aguardando confirmação'):(applied?'Captura desativada':'Desativação da captura aguardando sincronização'))+'\n'+(poll?'Telegram Branco: consulta confirmada':'Telegram Branco: consulta não confirmada')+'\n'+(j.historyV176?.fresh===true?'Histórico independente: atualizado':'Histórico independente: aguardando rodada recente');
 box.dataset.live=String(live);box.dataset.capture=String(photo&&poll&&cfg.captureEnabled===true);
 if(typeof nx166SetReady==='function')nx166SetReady(j);
}
async function check(){if(busy||document.hidden)return;const n=++serial;try{const j=await read();if(n===serial&&!busy)paint(j);}catch{if(n===serial&&!busy){cfg=null;b.disabled=cap.disabled=true;out.textContent=lastError||'ADM indisponível · nenhum estado confirmado';detail.textContent='Aguardando reconexão automática.';box.dataset.live='false';}}}
async function command(kind){if(busy||!cfg)return;const enabled=cfg.enabled!==true,capture=cfg.captureEnabled!==true;const change=kind==='motor'?{enabled,captureEnabled:enabled}:{captureEnabled:capture};busy=true;++serial;lastError='';b.disabled=cap.disabled=true;out.textContent='Salvando ordem…';
 try{if(typeof nx154Write!=='function')throw Error('Painel incompatível; atualize a página');const saved=await nx154Write(()=>change,c=>Object.entries(change).every(([k,v])=>c[k]===v));if(!saved||!Object.entries(change).every(([k,v])=>saved[k]===v))throw Error('Servidor não confirmou a alteração');cfg=saved;for(const k of ['enabled','captureEnabled']){const el=document.getElementById(k);if(el)el.checked=saved[k]===true;}out.textContent='Ordem salva · aguardando confirmação do Android';}
 catch(e){lastError='Ordem não confirmada: '+String(e.message||'indisponível').slice(0,160);out.textContent=lastError;}
 finally{busy=false;await check();}
}
b.onclick=()=>void command('motor');cap.onclick=()=>void command('capture');
// Legacy checkbox markup remains for existing renderers, but is not interactive.
for(const id of ['enabled','captureEnabled']){const x=document.getElementById(id);if(x){x.tabIndex=-1;x.setAttribute('aria-hidden','true');}}
check();timer=setInterval(check,8000);window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer)});
})();
