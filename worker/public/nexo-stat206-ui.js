(()=>{'use strict';
const endpoint='/api/adm/stat206';
let panel,waiting=false,timer,last=null;
const el=id=>panel.querySelector('#nx206-'+id);
const format=n=>Number(n||0).toLocaleString('pt-BR');
const date=n=>n?new Date(n*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'—';
const names={red:'Laranja',black:'Preto',white:'Branco'};
const colorOf=n=>n===0?'white':n<=7?'red':'black';
function mount(){
 if(panel)return;
 panel=document.createElement('dialog');panel.id='nx206-panel';panel.setAttribute('aria-labelledby','nx206-heading');
 panel.innerHTML=`<div class="nx206-inner">
 <div class="nx206-header"><div><h2 id="nx206-heading">Motor estatístico</h2><p class="nx206-sub">BLITZ CORES · sequência exata de 3 pedras</p></div><button class="nx206-close" id="nx206-close" aria-label="Fechar">×</button></div>
 <div class="nx206-status"><div class="nx206-state"><span class="nx206-dot"></span><span id="nx206-state">Consultando…</span></div><p class="nx206-sub" id="nx206-other">—</p><div class="nx206-actions"><button class="nx206-on" id="nx206-on" disabled>Ligar estatístico</button><button class="nx206-off" id="nx206-off" disabled>Desligar</button></div><p class="nx206-msg" id="nx206-msg" role="status"></p></div>
 <div class="nx206-grid"><div class="nx206-card"><small>Pedras verificadas</small><b id="nx206-rows">—</b></div><div class="nx206-card"><small>Dias indexados</small><b id="nx206-days">—</b></div><div class="nx206-card"><small>Transições válidas</small><b id="nx206-transitions">—</b></div></div>
 <div class="nx206-section"><h3>Última sequência confirmada</h3><div class="nx206-seq" id="nx206-seq">—</div><p class="nx206-sub" id="nx206-matches">Aguardando dados do histórico.</p>
 ${Object.keys(names).map(c=>`<div class="nx206-percent"><div class="nx206-percent-row"><span>${names[c]}</span><strong id="nx206-p-${c}">—</strong></div><div class="nx206-track"><div class="nx206-fill" data-color="${c}" id="nx206-bar-${c}"></div></div></div>`).join('')}
 <p id="nx206-target" class="nx206-msg">—</p></div>
 <div class="nx206-section"><h3>Avaliação da próxima pedra</h3><div class="nx206-grid"><div class="nx206-card"><small>Estimativas geradas</small><b id="nx206-predictions">—</b></div><div class="nx206-card"><small>Cor exata</small><b id="nx206-exact">—</b></div><div class="nx206-card"><small>Cor diferente</small><b id="nx206-miss">—</b></div></div><p class="nx206-sub" id="nx206-accuracy">—</p><p class="nx206-sub" id="nx206-range">—</p></div>
 <div class="nx206-secondary"><a class="nx206-link" href="/adm.html#telegram" id="nx206-telegram">Telegram e grupos ↗</a><button id="nx206-rebuild" disabled>Reindexar histórico</button><button id="nx206-refresh">Atualizar</button></div>
 <p class="nx206-sub">Usa o histórico realmente disponível. Frequências observadas não garantem a próxima cor. Sem gale no cálculo; mínimo de 10 ocorrências e líder único. Os modelos de mensagens e mídias existentes são reutilizados.</p>
 </div>`;
 document.body.append(panel);
 el('close').onclick=()=>panel.close();el('on').onclick=()=>action('on');el('off').onclick=()=>action('off');el('rebuild').onclick=()=>action('rebuild');el('refresh').onclick=()=>refresh();el('telegram').onclick=()=>panel.close();
 panel.addEventListener('close',()=>{clearInterval(timer);timer=null;});
}
function display(j){
 last=j;panel.dataset.mode=j.mode;
 el('state').textContent=j.mode==='stat'?(j.ready?'ESTATÍSTICO LIGADO':'ESTATÍSTICO · INDEXANDO'):j.mode==='legacy'?'ESTATÍSTICO DESLIGADO':'MOTORES DE CORES DESLIGADOS';
 el('other').textContent=j.mode==='legacy'?'Robô de estratégias: LIGADO':j.mode==='stat'?'Robô de estratégias: DESLIGADO':'Robô de estratégias: DESLIGADO';
 el('on').disabled=waiting||j.mode==='stat';el('off').disabled=waiting||j.mode!=='stat';el('rebuild').disabled=waiting||j.mode==='stat';
 for(const k of ['rows','days','transitions'])el(k).textContent=format(j[k]);
 for(const k of ['predictions','exact','miss'])el(k).textContent=format(j.stats?.[k]);
 const total=(j.stats?.exact||0)+(j.stats?.miss||0);
 el('accuracy').textContent=(total?'Acerto exato: '+(100*j.stats.exact/total).toFixed(2).replace('.',',')+'% · ':'')+'Não resolvidas: '+format(j.stats?.unresolved);
 el('range').textContent='Histórico: '+date(j.firstAt)+' – '+date(j.lastAt)+' · '+format(j.excluded)+' registros sem ordem válida excluídos · '+format(j.breaks)+' quebras.';
 const f=j.forecast;el('seq').replaceChildren();
 if(f?.sequence?.length===3)for(const n of f.sequence){const stone=document.createElement('span');stone.className='nx206-stone';stone.dataset.color=colorOf(n);stone.textContent=n;el('seq').append(stone);}
 else el('seq').textContent='—';
 el('matches').textContent=f?format(f.total)+' ocorrências históricas da combinação':'Aguardando índice e sequência confirmada.';
 for(const c of Object.keys(names)){const r=f?.colors?.find(x=>x.color===c);el('p-'+c).textContent=r?.percentage!=null?r.percentage.toFixed(2).replace('.',',')+'% ('+format(r.count)+')':'—';el('bar-'+c).style.width=(r?.percentage??0)+'%';}
 el('target').textContent=f?.target?'Maior frequência: '+names[f.target]:'Sem estimativa elegível: amostra insuficiente ou empate.';
 if(j.error){message(j.error,true);}
 else if(j.requested&&!j.ready)message('Indexação em lotes. Nenhum sinal antes de completar o histórico.');
 else if(!waiting)message(j.ready?'Índice pronto. Atualização incremental por rodada.':'Ligue para começar a indexação; o robô antigo será desligado.');
}
function message(s,error=false){el('msg').textContent=s;el('msg').dataset.error=String(error);}
async function call(body){const r=await fetch(endpoint,{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||'HTTP '+r.status);return j;}
async function refresh(){if(waiting||!panel?.open)return;waiting=true;try{const j=await call();waiting=false;display(j);}catch(e){waiting=false;message(e.message,true);}}
async function action(a){
 if(waiting)return;
 const prompt=a==='on'?'Ligar o estatístico e desligar o robô de estratégias do BLITZ CORES?':a==='off'?'Desligar o estatístico? O robô antigo ficará desligado até ser ativado manualmente.':'Reconstruir o índice sem apagar pedras ou configurações?';
 if(!confirm(prompt))return;
 waiting=true;for(const id of ['on','off','rebuild','refresh'])el(id).disabled=true;message('Salvando comando…');
 try{const j=await call({action:a,confirm:true});waiting=false;display(j);if(a!=='rebuild')document.dispatchEvent(new Event('nx206-state-change'));}catch(e){waiting=false;try{const j=await call();display(j);}catch{}message(e.message,true);}
 finally{el('refresh').disabled=false;if(last){el('on').disabled=last.mode==='stat';el('off').disabled=last.mode!=='stat';el('rebuild').disabled=last.mode==='stat';}}
}
function open(){mount();if(!panel.open){panel.showModal();refresh();timer=setInterval(refresh,5000);}}
document.addEventListener('nx206-open',open);
function init(){if(new URLSearchParams(location.search).get('stat206')==='1'){const shell=document.getElementById('shell');if(shell&&!shell.hidden){open();return;}if(shell){const observer=new MutationObserver(()=>{if(!shell.hidden){observer.disconnect();open();}});observer.observe(shell,{attributes:true,attributeFilter:['hidden']});}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
