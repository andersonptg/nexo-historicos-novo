(()=>{'use strict';
const endpoint='/api/adm/stat206';
let panel,waiting=false,timer,last=null,dirty=false;
const el=id=>panel.querySelector('#nx206-'+id);
const format=n=>Number(n||0).toLocaleString('pt-BR');
const date=n=>n?new Date(n*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'—';
const names={red:'Laranja',black:'Preto',white:'Branco'};
const methods={number:'Repetição de números',numberMirror:'Espelhamento de números',color:'Repetição de cores',colorMirror:'Espelhamento de cores'};
const toggles={showAfterPattern:'Após pedra',showProbability:'Porcentagens históricas',showDetails:'Tipo, tamanho e ocorrências',showStoneAfter:'Pedra sorteada no resultado',showRegistration:'Link de cadastro',showHistoryLink:'Link do histórico',showCapture:'Imagem de confirmação'};

const colorOf=n=>n===0?'white':n<=7?'red':'black';
function mount(){
 if(panel)return;
 panel=document.createElement('dialog');panel.id='nx206-panel';panel.setAttribute('aria-labelledby','nx206-heading');
 panel.innerHTML=`<div class="nx206-inner">
 <div class="nx206-header"><div><h2 id="nx206-heading">Motor estatístico</h2><p class="nx206-sub">BLITZ CORES · 4 métodos automáticos</p></div><button class="nx206-close" id="nx206-close" aria-label="Fechar">×</button></div>
 <div class="nx206-status"><div class="nx206-state"><span class="nx206-dot"></span><span id="nx206-state">Consultando…</span></div><p class="nx206-sub" id="nx206-other">—</p><div class="nx206-actions"><button class="nx206-on" id="nx206-on" disabled>Ligar estatístico</button><button class="nx206-off" id="nx206-off" disabled>Desligar</button></div><p class="nx206-msg" id="nx206-msg" role="status"></p></div>
 <div class="nx206-grid"><div class="nx206-card"><small>Pedras verificadas</small><b id="nx206-rows">—</b></div><div class="nx206-card"><small>Dias indexados</small><b id="nx206-days">—</b></div><div class="nx206-card"><small>Transições válidas</small><b id="nx206-transitions">—</b></div></div>
 <div class="nx206-section"><h3>Configuração dos sinais</h3>
 <div class="nx207-fields"><label>Quantidade de Gale<select id="nx206-maxGale"><option value="0">Sem Gale</option><option value="1">Até Gale 1</option><option value="2">Até Gale 2</option></select></label><label>Repetições mínimas<input id="nx206-minMatches" type="number" min="10" max="100" step="1"></label><label>Pedras mínimas do padrão<input id="nx206-minLength" type="number" min="2" max="100" step="1"></label></div>
 <p class="nx206-sub">Todos os tamanhos são pesquisados. Estes limites apenas controlam a liberação de uma entrada.</p>
 <div class="nx207-toggles">${Object.entries(toggles).map(([k,v])=>`<label class="nx207-toggle"><input id="nx206-${k}" type="checkbox"><span>${v}</span></label>`).join('')}</div>
 <p class="nx206-sub">Os controles opcionais respeitam as configurações globais existentes. Alterações valem para a próxima entrada; o ciclo aberto conserva suas opções.</p>
 <button id="nx206-save-options" type="button" disabled>Salvar opções de envio</button></div>
 <div class="nx206-section"><h3>Reconhecimento em tempo real</h3><div id="nx206-methods" class="nx207-methods"></div><p id="nx206-cycle" class="nx206-msg">Nenhum ciclo em andamento.</p><p id="nx206-signal" class="nx206-msg"></p></div>
 <div class="nx206-section"><h3>Última sequência analisada</h3><div class="nx206-seq" id="nx206-seq">—</div><p class="nx206-sub" id="nx206-matches">Aguardando dados do histórico.</p>
 ${Object.keys(names).map(c=>`<div class="nx206-percent"><div class="nx206-percent-row"><span>${names[c]}</span><strong id="nx206-p-${c}">—</strong></div><div class="nx206-track"><div class="nx206-fill" data-color="${c}" id="nx206-bar-${c}"></div></div></div>`).join('')}
 <p id="nx206-target" class="nx206-msg">—</p></div>
 <div class="nx206-section"><h3>Avaliação da próxima pedra</h3><div class="nx206-grid"><div class="nx206-card"><small>Estimativas geradas</small><b id="nx206-predictions">—</b></div><div class="nx206-card"><small>Cor exata</small><b id="nx206-exact">—</b></div><div class="nx206-card"><small>Cor diferente</small><b id="nx206-miss">—</b></div></div><p class="nx206-sub" id="nx206-accuracy">—</p><p class="nx206-sub" id="nx206-range">—</p><p id="nx206-cycles" class="nx206-sub">—</p><p id="nx206-prior" class="nx206-sub"></p></div>
 <div class="nx206-secondary"><a class="nx206-link" href="/adm.html#telegram" id="nx206-telegram">Telegram e grupos ↗</a><button id="nx206-rebuild" disabled>Reindexar histórico</button><button id="nx206-refresh">Atualizar</button></div>
 <p class="nx206-sub">Usa o histórico realmente disponível. A informação é frequência observada, não certeza da próxima cor. Uma entrada por ciclo, somente após uma formação histórica completa e nova. Os modelos de mensagens e mídias existentes são reutilizados.</p>
 </div>`;
 document.body.append(panel);
 el('close').onclick=()=>panel.close();el('on').onclick=()=>action('on');el('off').onclick=()=>action('off');el('rebuild').onclick=()=>action('rebuild');el('refresh').onclick=()=>refresh();el('telegram').onclick=()=>panel.close();
 el('save-options').onclick=saveOptions;
 for(const name of ['maxGale','minMatches','minLength',...Object.keys(toggles)])el(name).addEventListener('input',()=>{dirty=true;el('save-options').disabled=waiting||!last;});
 panel.addEventListener('close',()=>{clearInterval(timer);timer=null;});

}
function display(j){
 last=j;panel.dataset.mode=j.mode;
 if(!dirty&&j.options){for(const name of ['maxGale','minMatches','minLength'])el(name).value=String(j.options[name]);for(const name of Object.keys(toggles))el(name).checked=j.options[name]===true;}
 el('save-options').disabled=waiting||!dirty;
 el('state').textContent=j.mode==='stat'?(j.ready?'ESTATÍSTICO LIGADO':'ESTATÍSTICO · INDEXANDO'):j.mode==='legacy'?'ESTATÍSTICO DESLIGADO':'MOTORES DE CORES DESLIGADOS';
 el('other').textContent=j.mode==='legacy'?'Robô de estratégias: LIGADO':j.mode==='stat'?'Robô de estratégias: DESLIGADO':'Robô de estratégias: DESLIGADO';
 el('on').disabled=waiting||j.mode==='stat';el('off').disabled=waiting||j.mode!=='stat';el('rebuild').disabled=waiting||j.mode==='stat';
 for(const k of ['rows','days','transitions'])el(k).textContent=format(j[k]);
 for(const k of ['predictions','exact','miss'])el(k).textContent=format(j.stats?.[k]);
 const total=(j.stats?.exact||0)+(j.stats?.miss||0);
 el('accuracy').textContent=(total?'Acerto exato: '+(100*j.stats.exact/total).toFixed(2).replace('.',',')+'% · ':'')+'Não resolvidas: '+format(j.stats?.unresolved);
 el('range').textContent='Histórico: '+date(j.firstAt)+' – '+date(j.lastAt)+' · '+format(j.excluded)+' registros sem ordem válida excluídos · '+format(j.breaks)+' quebras.';
 const f=j.forecast;el('seq').replaceChildren();
 if(f?.sequence?.length)for(const n of f.sequence){const stone=document.createElement('span');stone.className='nx206-stone';if(typeof n==='number'){stone.dataset.color=colorOf(n);stone.textContent=n;}else if(n==='…'){stone.textContent='…';}else{stone.dataset.color=n;stone.textContent='●';stone.setAttribute('aria-label',names[n]||'Cor');}el('seq').append(stone);}
 else el('seq').textContent='—';
 el('matches').textContent=f?(methods[f.method]||'Correspondência')+' · '+format(f.length||f.sequence?.length)+' pedras · '+format(f.total)+' ocorrências históricas'+((f.length||0)>32?' · prévia abreviada':''):'Aguardando índice e sequência confirmada.';
 el('methods').replaceChildren();for(const [key,label] of Object.entries(methods)){
  const m=f?.methods?.find(v=>v.method===key);const card=document.createElement('div');card.className='nx207-method';
  const title=document.createElement('strong');title.textContent=label;
  const line=document.createElement('small');line.textContent=m?.eligibleLength?format(m.eligibleLength)+' pedras · '+format(m.total)+' ocorrências · '+names[m.target]:(m?.observedLength?'Maior repetição: '+format(m.observedLength)+' pedras · '+format(m.observedTotal)+' ocorrência(s) · sem elegibilidade':'Aguardando correspondência');
  card.append(title,line);el('methods').append(card);
 }
 const cycle=j.activeCycle;el('cycle').textContent=cycle?'CICLO ATIVO · '+(names[cycle.target]||'')+' · '+(cycle.step?'Gale '+cycle.step:'Entrada')+' / até '+cycle.maxGale:'Nenhum ciclo em andamento.';
 el('signal').textContent=j.signalStatus||'Aguardando nova formação.';
 const cs=j.cycles||{};el('cycles').textContent='Ciclos: '+format(cs.win)+' WIN · '+format(cs.white)+' BRANCO · '+format(cs.red)+' RED · G1 '+format(cs.gale1)+' · G2 '+format(cs.gale2)+' · '+format(cs.cancelled)+' cancelados.';
 el('prior').textContent=j.priorStats?'V206 anterior: '+format(j.priorStats.predictions)+' estimativas preservadas separadamente.':'';

 for(const c of Object.keys(names)){const r=f?.colors?.find(x=>x.color===c);el('p-'+c).textContent=r?.percentage!=null?r.percentage.toFixed(2).replace('.',',')+'% ('+format(r.count)+')':'—';el('bar-'+c).style.width=(r?.percentage??0)+'%';}
 el('target').textContent=f?.target?'Cor líder na formação selecionada: '+names[f.target]:'Sem estimativa elegível: amostra insuficiente, empate ou conflito.';
 if(j.error){message(j.error,true);}
 else if(j.requested&&!j.ready)message('Indexação em lotes. Nenhum sinal antes de completar o histórico.');
 else if(!waiting)message(j.ready?'Índice pronto. Atualização incremental por rodada.':'Ligue para começar a indexação; o robô antigo será desligado.');
}
function message(s,error=false){el('msg').textContent=s;el('msg').dataset.error=String(error);}
async function call(body){const r=await fetch(endpoint,{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||'HTTP '+r.status);return j;}
async function refresh(){if(waiting||!panel?.open)return;waiting=true;try{const j=await call();waiting=false;display(j);}catch(e){waiting=false;message(e.message,true);}}
async function saveOptions(){
 if(waiting||!last)return;
 const options={};for(const name of ['maxGale','minMatches','minLength'])options[name]=Number(el(name).value);
 for(const name of Object.keys(toggles))options[name]=el(name).checked;
 if(!Number.isInteger(options.minMatches)||options.minMatches<10||options.minMatches>100||!Number.isInteger(options.minLength)||options.minLength<2||options.minLength>100){message('Repetições: 10 a 100. Pedras mínimas: 2 a 100.',true);return;}
 waiting=true;el('save-options').disabled=true;message('Salvando opções…');
 try{const j=await call({action:'configure',confirm:true,options});waiting=false;dirty=false;display(j);message('Opções salvas. Valem para o próximo ciclo.');}
 catch(e){waiting=false;message(e.message,true);el('save-options').disabled=false;}
}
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
