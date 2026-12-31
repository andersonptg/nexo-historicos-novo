(()=>{'use strict';
const endpoint='/api/adm/stat206';
let panel,timer,last=null,dirty=false,command=null,refreshing=false,epoch=0;
const el=id=>panel.querySelector('#nx206-'+id);
const format=n=>Number(n||0).toLocaleString('pt-BR');
const date=n=>n?new Date(n*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'—';
const names={red:'Laranja',black:'Preto',white:'Branco'};
const methods={number:'Repetição de números',numberMirror:'Espelhamento de números',color:'Repetição de cores',colorMirror:'Espelhamento de cores',anchorColor:'Número inicial + cores',anchorColorMirror:'Número inicial + cores espelhadas'};
const toggles={showAfterPattern:'Após pedra',showProbability:'Porcentagens históricas',showDetails:'Tipo, tamanho e ocorrências',showNextNumber:'Mostrar possível próximo número',showStoneAfter:'Pedra sorteada no resultado',showRegistration:'Link de cadastro',showHistoryLink:'Link do histórico',showCapture:'Imagem de confirmação'};

const reasons={trainingReference:'evidência não supera a referência com margem',validationDays:'dias de teste independentes insuficientes',validationReference:'teste não supera a referência com margem',sample:'amostra insuficiente',days:'poucos dias concordantes',daysAgreement:'dias divergentes',leader:'empate ou líder branco (motor Cores)',share:'liderança histórica abaixo do mínimo',margin:'diferença pequena entre cores',fresh:'formação ainda não é inteira e nova',conflict:'métodos de mesmo tamanho discordam',validationSample:'poucas amostras recentes reservadas',validationLeader:'dias de teste não confirmam a liderança',validationBaseline:'teste não superou a referência geral',recentConflict:'histórico completo diverge',budget:'análise extensa; sem resultado parcial'};
const reason=items=>(items||[]).map(x=>reasons[x]||x).join(' · ');
const colorOf=n=>n===0?'white':n<=7?'red':'black';
function mount(){
 if(panel)return;
 panel=document.createElement('dialog');panel.id='nx206-panel';panel.setAttribute('aria-labelledby','nx206-heading');
 panel.innerHTML=`<div class="nx206-inner">
 <div class="nx206-header"><div><h2 id="nx206-heading">Automático do painel</h2><p class="nx206-sub">BLITZ CORES · análise do histórico e Telegram</p></div><button class="nx206-close" id="nx206-close" aria-label="Fechar">×</button></div>
 <div class="nx206-status"><div class="nx206-state"><span class="nx206-dot"></span><span id="nx206-state">Consultando…</span></div><p class="nx206-sub" id="nx206-other">—</p><div class="nx206-actions"><button class="nx208-power" id="nx206-toggle" type="button" aria-pressed="false" aria-busy="true" disabled><span class="nx208-power-icon" aria-hidden="true"></span><span class="nx208-power-copy"><strong id="nx206-power-label">Consultando…</strong><small id="nx206-power-status">Verificando o motor</small></span></button></div><p class="nx206-msg" id="nx206-msg" role="status"></p></div>
 <div class="nx206-grid"><div class="nx206-card"><small>Pedras verificadas</small><b id="nx206-rows">—</b></div><div class="nx206-card"><small>Dias indexados</small><b id="nx206-days">—</b></div><div class="nx206-card"><small>Transições válidas</small><b id="nx206-transitions">—</b></div></div>
 <div class="nx206-section"><h3>Configuração dos sinais</h3>
 <div class="nx207-fields"><label>Modo de Cores<select id="nx206-stat250Mode"><option value="validado">Validado</option><option value="acompanhamento">Acompanhamento ao vivo</option></select></label><label>Quantidade de Gale<select id="nx206-maxGale"><option value="0">Sem Gale</option><option value="1">Até Gale 1</option><option value="2">Até Gale 2</option></select></label></div>
 <p class="nx206-sub">V253 · Projeção de Cores independente, com contextos V251 de números, cores, 4…11 e minuto confirmado. Validado exige evidência; acompanhamento publica frequências contextuais, sem vantagem validada. V254 · mensagem principal fixa, Gale editável e sticker independente.</p>
 <div class="nx207-toggles" style="display:none">${Object.entries(toggles).map(([k,v])=>`<label class="nx207-toggle"><input id="nx206-${k}" type="checkbox"><span>${v}</span></label>`).join('')}</div>
 <p class="nx206-sub">V254 mantém a entrada original e o último Gale com o resultado real. Não envia balão de número estimado; a conferência numérica permanece no ADM. O sticker não responde à entrada. O limite vale a partir do próximo ciclo.</p>
 <button id="nx206-save-options" type="button" disabled>Salvar opções de envio</button></div>
 <div class="nx206-section"><h3>Reconhecimento em tempo real</h3><p class="nx206-sub" id="nx206-criteria">Verificando evidência histórica…</p><div id="nx206-methods" class="nx207-methods"></div><p id="nx206-cycle" class="nx206-msg">Nenhum ciclo em andamento.</p><p id="nx206-signal" class="nx206-msg"></p></div>
 <div class="nx206-section"><h3>Melhor formação analisada</h3><div class="nx206-seq" id="nx206-seq">—</div><p class="nx206-sub" id="nx206-matches">Aguardando dados do histórico.</p>
 ${Object.keys(names).map(c=>`<div class="nx206-percent"><div class="nx206-percent-row"><span>${names[c]}</span><strong id="nx206-p-${c}">—</strong></div><div class="nx206-track"><div class="nx206-fill" data-color="${c}" id="nx206-bar-${c}"></div></div></div>`).join('')}
 <p id="nx206-validation" class="nx206-sub">Aguardando validação histórica.</p><p id="nx206-target" class="nx206-msg">—</p></div>
 <div class="nx206-section"><h3>Avaliação da próxima pedra</h3><div class="nx206-grid"><div class="nx206-card"><small>Estimativas geradas</small><b id="nx206-predictions">—</b></div><div class="nx206-card"><small>Cor exata</small><b id="nx206-exact">—</b></div><div class="nx206-card"><small>Cor diferente</small><b id="nx206-miss">—</b></div></div><p class="nx206-sub" id="nx206-accuracy">—</p><p class="nx206-sub" id="nx206-range">—</p><p id="nx206-cycles" class="nx206-sub">—</p><p id="nx206-prior" class="nx206-sub"></p></div>
 <div class="nx206-secondary"><a class="nx206-link" href="/adm.html#telegram" id="nx206-telegram">Telegram e grupos ↗</a><button id="nx206-rebuild" disabled>Reindexar histórico</button><button id="nx206-refresh">Atualizar</button></div>
 <p class="nx206-sub">Usa o histórico realmente disponível. A informação é frequência observada, não certeza da próxima cor. Uma entrada por ciclo. A cor e o número podem mudar em cada Gale; um novo ciclo só começa após o resultado final e uma nova rodada confirmada. Se um grupo perder a confirmação final, revise o grupo antes de desligar e religar o automático. Ao ligar o automático, o motor manual é desligado; ao desligar, o manual pode ser ligado separadamente. Os modelos de mensagens e mídias existentes são reutilizados.</p>
 </div>`;
 document.body.append(panel);
 el('close').onclick=()=>panel.close();el('toggle').onclick=()=>{if(last&&!command)last.mode==='stat'?action('off'):action('on');};el('rebuild').onclick=()=>action('rebuild');el('refresh').onclick=()=>refresh();el('telegram').onclick=()=>panel.close();
 el('save-options').onclick=saveOptions;
 for(const name of ['maxGale','stat250Mode',...Object.keys(toggles)])el(name).addEventListener('input',()=>{dirty=true;el('save-options').disabled=!!command||!last;});
 panel.addEventListener('close',()=>{clearInterval(timer);timer=null;});

}
function display(j){
 last=j;panel.dataset.mode=j.mode;
 if(!dirty&&j.options){el('stat250Mode').value=j.stat250Mode||'validado';for(const name of ['maxGale'])el(name).value=String(j.options[name]);for(const name of Object.keys(toggles))el(name).checked=j.options[name]===true;}
 el('save-options').disabled=!!command||!dirty;
 el('state').textContent=j.mode==='stat'?(j.ready?'ESTATÍSTICO LIGADO':'ESTATÍSTICO · INDEXANDO'):j.mode==='legacy'?'ESTATÍSTICO DESLIGADO':'MOTORES DE CORES DESLIGADOS';
 el('other').textContent=j.mode==='legacy'?'Robô de estratégias: LIGADO':j.mode==='stat'?'Robô de estratégias: DESLIGADO':'Robô de estratégias: DESLIGADO';
 renderPower();
 for(const k of ['rows','days','transitions'])el(k).textContent=format(j[k]);
 for(const k of ['predictions','exact','miss'])el(k).textContent=format(j.stats?.[k]);
 const total=(j.stats?.exact||0)+(j.stats?.miss||0);
 el('accuracy').textContent=(total?'Acerto de cor na primeira rodada: '+(100*j.stats.exact/total).toFixed(2).replace('.',',')+'% · ':'')+'Não resolvidas: '+format(j.stats?.unresolved);
 el('range').textContent='Histórico: '+date(j.firstAt)+' – '+date(j.lastAt)+' · '+format(j.excluded)+' registros sem ordem válida excluídos · '+format(j.breaks)+' quebras.';
 const f=j.forecast;el('seq').replaceChildren();
 if(f?.sequence?.length)for(const n of f.sequence){const stone=document.createElement('span');stone.className='nx206-stone';if(typeof n==='number'){stone.dataset.color=colorOf(n);stone.textContent=n;}else if(n==='…'){stone.textContent='…';}else{stone.dataset.color=n;stone.textContent='●';stone.setAttribute('aria-label',names[n]||'Cor');}el('seq').append(stone);}
 else el('seq').textContent='—';
 el('matches').textContent=f?(f.methodLabel||methods[f.method]||'Correspondência')+' · '+format(f.length||f.sequence?.length)+' pedras · '+format(f.total)+' ocorrências históricas · '+format(f.agreeingDays)+' dias de teste'+(f.anchorNumber!=null?' · inicial '+f.anchorNumber+' '+names[f.anchorColor]:'')+((f.length||0)>32?' · prévia abreviada':''):'Aguardando índice e sequência confirmada.';
 el('methods').replaceChildren();if(j.patternVersion!==245)for(const [key,label] of Object.entries(methods)){
  const m=f?.methods?.find(v=>v.method===key);const card=document.createElement('div');card.className='nx207-method';
  const title=document.createElement('strong');title.textContent=label;
  const line=document.createElement('small');line.textContent=m?.eligibleLength?format(m.eligibleLength)+' pedras · '+format(m.total)+' ocorrências · '+format(m.agreeingDays)+' dias · '+names[m.target]:(m?.candidateLength?'Melhor tentativa: '+format(m.candidateLength)+' pedras · '+format(m.candidateTotal)+' ocorrências · '+format(m.candidateDays)+' dias · '+reason(m.blockers):(m?.observedLength?'Maior repetição: '+format(m.observedLength)+' pedras · '+format(m.observedTotal)+' ocorrência(s) · sem elegibilidade':'Aguardando correspondência'));
  const direction=document.createElement('small');direction.textContent=(key.startsWith('anchorColor')?'Número inicial exato · ':'')+(key.endsWith('Mirror')?'ordem invertida · resultado anterior':'mesma ordem · resultado seguinte');
  card.append(title,direction,line);el('methods').append(card);
 }
 const cycle=j.activeCycle;el('cycle').textContent=cycle?'CICLO ATIVO · '+(names[cycle.target]||'')+' · '+(cycle.step?'Gale '+cycle.step:'Entrada')+' / até '+cycle.maxGale:'Nenhum ciclo em andamento.';
 el('signal').textContent=(j.signalStatus||'Aguardando nova rodada.')+(j.groupCycles245?' · Grupos: '+format(j.groupCycles245.groups)+' · '+format(j.groupCycles245.open)+' com ciclo aberto'+(j.groupCycles245.review?' · '+format(j.groupCycles245.review)+' aguardando revisão do resultado no Telegram.':''):'');
 const a247=j.audit247;const cs=j.cycles||{};el('cycles').textContent='Ciclos validados acumulados: '+format(cs.win)+' WIN · '+format(cs.white)+' BRANCO · '+format(cs.red)+' RED · G1 '+format(cs.gale1)+' · G2 '+format(cs.gale2)+' · '+format(cs.cancelled)+' cancelados.'+(a247?' · V247+ (cada casa): cor '+format(a247.color?.hit)+'/'+format(a247.color?.n)+' · número '+format(a247.number?.hit)+'/'+format(a247.number?.n):'')+(j.audit249Sent?.steps?' · V249: '+j.audit249Sent.steps.map((s,i)=>(i?'G'+i:'G0')+' cor '+format(s.colorHit)+'/'+format(s.n)+' · branco '+format(s.white)+' · número '+format(s.numberHit)+'/'+format(s.numberN)).join(' | '):'');
 if(j.observation250){const q=j.observation250;el('cycles').textContent+=' · Acompanhamento: '+format(q.stats?.predictions)+' análises · cor direta '+format(q.stats?.exact)+' · divergentes '+format(q.stats?.miss)+' · número '+format(q.audit247?.number?.hit)+'/'+format(q.audit247?.number?.n);}
 el('prior').textContent=[j.priorStats?'V206: '+format(j.priorStats.predictions)+' estimativas':null,j.priorStats207?'V207: '+format(j.priorStats207.predictions)+' estimativas':null].filter(Boolean).join(' · ');
 const rules=j.criteria;el('criteria').textContent=j.patternVersion===245?'V251: treino, calibração e teste cronológico · validação prospectiva · reavaliação em cada Gale.':rules?'Todos os tamanhos a partir de 2 · '+format(rules.minMatches)+' exemplos de aprendizado · '+format(rules.minDays)+' dias concordantes · '+format(rules.minValidation||0)+' exemplos de teste separados.':'Verificando evidência histórica…';

 for(const c of Object.keys(names)){const r=f?.colors?.find(x=>x.color===c);const pct=r?.estimated??r?.percentage;el('p-'+c).textContent=pct!=null?pct.toFixed(2).replace('.',',')+'% estimado'+(f?.policy==='panel-v245'?'':r.percentage!=null?' · observado '+r.percentage.toFixed(1).replace('.',',')+'% ('+format(r.count)+')':' · referência geral'):'—';el('bar-'+c).style.width=(pct??0)+'%';}
 const v=f?.validation,a=j.audit214;
 el('validation').textContent=j.patternVersion===245?(f?format(f.testHit)+'/'+format(f.validationTotal)+' acertos no teste reservado · '+(f.validated?'evidência histórica, sem garantia':'sem vantagem validada')+(f.nextNumber?' · número da cor: '+f.nextNumber.number+' ('+(100*f.nextNumber.estimate).toFixed(2).replace('.',',')+'%)':' · sem líder numérico na cor'):'Aguardando referência do painel.'):f?.policy==='validated-v214'?'Aprendizado: '+format(f.trainTotal)+' exemplos em '+format(f.trainDays)+' dias · teste: '+format(f.validationTotal)+' exemplos em '+format(f.validationDays)+' dias'+(v?.score!=null?' · erro probabilístico '+v.score.toFixed(3)+' vs referência '+v.baselineScore.toFixed(3)+' (menor é melhor)':'')+(f.validated?' · passou no teste histórico':' · sem validação suficiente')+(a?.count?' · teste ao vivo: '+format(a.exact)+'/'+format(a.count)+' acertos, erro '+(a.brierSum/a.count).toFixed(3)+' vs '+(a.baseSum/a.count).toFixed(3):'')+(a?' · validação prospectiva '+format(a.count)+'/'+format(a.required)+' · '+(a.ready?'critério atingido':'envio público bloqueado'):''):'Aguardando a primeira análise V214.';
 el('target').textContent=f?.target?'Líder da estimativa histórica: '+names[f.target]+' · não garante a próxima rodada':f?.blockers?.length?'Ainda sem entrada: '+reason(f.blockers):'Sem estimativa elegível: aguardando formação histórica suficiente.';
 if(j.error){message(j.error,true);}
 else if(j.requested&&!j.ready)message('Indexação em lotes. Nenhum sinal antes de completar o histórico.');
 else if(!command)message(j.ready?'Índice pronto. O painel atualiza a referência a cada rodada livre.':'Ligue para começar a indexação; o robô antigo será desligado.');
}
function message(s,error=false){el('msg').textContent=s;el('msg').dataset.error=String(error);}
async function call(body){const r=await fetch(endpoint,{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||'HTTP '+r.status);return j;}
function renderPower(){
 const button=el('toggle'),active=last?.mode==='stat',loading=command==='on'||command==='off'||!last;
 button.dataset.power=active?'on':'off';button.setAttribute('aria-pressed',String(!!active));button.setAttribute('aria-busy',String(loading));button.disabled=!!command||!last;
 el('power-label').textContent=command==='on'?'Ligando automático…':command==='off'?'Desligando automático…':!last?'Consultando…':active?'Desligar automático':'Ligar automático';
 el('power-status').textContent=command==='on'||command==='off'?'Aguardando confirmação do motor':!last?'Verificando estado real':active?(last.ready?'LIGADO · MONITORANDO':'LIGADO · INDEXANDO'):'DESLIGADO';
 el('rebuild').disabled=!!command||!last||active;el('refresh').disabled=!!command;el('save-options').disabled=!!command||!last||!dirty;
}
async function refresh(){
 if(command||refreshing||!panel?.open)return;
 const ticket=epoch;refreshing=true;
 try{const j=await call();if(ticket===epoch&&!command)display(j);}
 catch(e){if(ticket===epoch&&!command){message(e.message,true);renderPower();}}
 finally{refreshing=false;}
}
async function saveOptions(){
 if(command||!last)return;
 const options={maxGale:Number(el('maxGale').value)},stat250Mode=el('stat250Mode').value;
 if(stat250Mode==='acompanhamento'&&last.stat250Mode!=='acompanhamento'&&!confirm('Enviar estimativas contextuais sem vantagem validada aos grupos autorizados de Cores? Elas serão identificadas como observação, não indicação confiável.'))return;
 for(const name of Object.keys(toggles))options[name]=el(name).checked;
 command='configure';epoch++;renderPower();message('Salvando opções…');
 try{const j=await call({action:'configure',confirm:true,options,stat250Mode,confirmObservation:stat250Mode==='acompanhamento'});command=null;dirty=false;display(j);message('Opções salvas. Valem para o próximo ciclo.');}
 catch(e){command=null;renderPower();message(e.message,true);}
}
async function action(a){
 if(command||!last)return;
 if(a==='rebuild'&&!confirm('Reconstruir o índice sem apagar pedras ou configurações?'))return;
 command=a;epoch++;renderPower();message(a==='on'?'Ligando e verificando o modo exclusivo…':a==='off'?'Desligando o motor…':'Reiniciando a indexação…');
 try{const j=await call({action:a,confirm:true});command=null;display(j);if(a!=='rebuild')document.dispatchEvent(new Event('nx206-state-change'));}
 catch(e){last=null;command=null;renderPower();message('Comando não confirmado: '+e.message,true);try{const j=await call();display(j);message('Estado consultado novamente. '+e.message,true);}catch{message('Não foi possível confirmar o estado. Aguardando nova consulta.',true);}}
}
function open(){mount();if(!panel.open){panel.showModal();refresh();timer=setInterval(refresh,5000);}}
document.addEventListener('nx206-open',open);
function init(){if(new URLSearchParams(location.search).get('stat206')==='1'){const shell=document.getElementById('shell');if(shell&&!shell.hidden){open();return;}if(shell){const observer=new MutationObserver(()=>{if(!shell.hidden){observer.disconnect();open();}});observer.observe(shell,{attributes:true,attributeFilter:['hidden']});}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
