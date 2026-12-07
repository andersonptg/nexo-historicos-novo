// NEXO_BRANCOS_V84
// NEXO_V83_TELEGRAM_CAPTURA
// NEXO_BLITZ_DESTINOS_V79
// NEXO_BRANCO_V11_UNIFICADO
'use strict';
let state=null,assetId='',sharedMedia=[]; // NEXO_BIBLIOTECA_CENTRAL_V7
const $=id=>document.getElementById(id);const events=['attention','entry','green','red'];
function say(msg,error=false){const e=$('message');e.style.display='block';e.style.background=error?'#66303a':'#194735';e.textContent=msg;setTimeout(()=>e.style.display='none',6500)}
async function api(path,method='GET',data){const r=await fetch('/api/adm/branco-vip'+path,{method,credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},...(data===undefined?{}:{body:JSON.stringify(data)})});let j;try{j=await r.json()}catch{throw Error('Resposta invalida do servidor')};if(!r.ok||j.ok!==true)throw Error(j.error||'HTTP '+r.status);return j}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const template=(str,form)=>String(str||'').replace(/\{(hora|minuto|numero|janela|estrategia)\}/g,(_,k)=>form[k]);
const previewUrl=id=>'/api/adm/branco-vip/preview/'+encodeURIComponent(id);
const sharedPreviewUrl=(id,motion=false)=>'/api/adm/media/'+encodeURIComponent(id)+(motion?'?motion=1':'');
async function pullColorsCatalog(){const r=await fetch('/api/adm/media',{credentials:'same-origin',cache:'no-store'});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||'Biblioteca Cores indisponivel');sharedMedia=(j.items||[]).filter(m=>['sticker','gif'].includes(m.kind));return sharedMedia}

function mediaHTML(m){let media=['video/mp4','video/webm'].includes(m.mime)?`<video muted playsinline loop autoplay src="${previewUrl(m.id)}"></video>`:`<img loading="lazy" src="${previewUrl(m.id)}" alt="Prévia de ${esc(m.kind)}">`;return `<div class="asset" data-id="${esc(m.id)}">${media}<small>${esc(m.name)} · ${esc(m.kind)}</small></div>`}
function showTab(tab){if(!document.getElementById("tab-"+tab))return;window.NexoNavV4?.setTab(tab,Array.from(document.querySelectorAll("[data-tab]"),b=>b.dataset.tab),"strategies");for(const sec of document.querySelectorAll('[id^="tab-"]'))sec.classList.toggle('hidden',sec.id!=='tab-'+tab);for(const btn of document.querySelectorAll('[data-tab]'))btn.classList.toggle('active',btn.dataset.tab===tab)}
// NEXO_PRIVATE_V76
let privateDirtyV76=false,privateBusyV76=false;
function syncPrivateV75(d){const box=$('privateOnlyV75'),btn=$('savePrivateV75');if(!box||!btn)return;if(!privateDirtyV76)box.checked=d.privateOnly===true;box.disabled=privateBusyV76;btn.disabled=privateBusyV76;$('privateStatusV75').textContent=privateDirtyV76?'Alteração ainda não salva.':(box.checked?'Salvo no servidor: somente privado.':'Salvo no servidor: somente grupos selecionados.');}
function privateFieldsV75(d,enabled){const desired=$('privateOnlyV75').checked,changed=desired!==(d.privateOnly===true);if(desired&&!state.ownerIdConfigured)throw Error('Vincule primeiro o privado do bot.');if(changed){if((d.enabled||enabled)&&!confirm('A mudança será salva com o motor pausado. Continuar?'))throw Error('Alteração cancelada.');enabled=false;}return {privateOnly:desired,enabled};}
function render(){const d=state.config;syncPrivateV75(d);/* NEXO_WHITE_V75 */$('enabled').checked=d.enabled;$('protection').checked=d.protection;$('offset').value=d.offset;$('houses4').value=d.houses4??4;$('houses11').value=d.houses11??4;$('status').textContent=d.enabled?'⚪ Branco habilitado':'⚪ Branco pausado';$('captureEnabled').checked=d.captureEnabled===true;$('captureCaption').value=d.captureCaption||'';/* NEXO_PHOTO_V63 */$('redNotifications').checked=d.redNotifications!==false;$('captureReplyV851').checked=d.replyToEntry!==false;for(const k of ['replyToEntry','debtPriority','debtEnterNow','debtHouseMessages','deleteHouseMessages'])if($(k))$(k).checked=d[k]!==false;const hb=state.captureHeartbeat;const age=hb?Math.floor(Date.now()/1000)-Number(hb.at||0):Infinity;$('captureState').textContent=(d.captureEnabled?'✅ Captura autorizada':'⏸ Captura desligada')+' · Observador '+(hb&&hb.running&&age<120?'online':'não confirmado')+(hb?.last?' · Última: '+hb.last:'');
 v89RenderCards(d);nx166SetReady(state); 
 $('tokenStatus').textContent='Token: '+(state.tokenConfigured?'✅ Configurado':'⚠️ Não cadastrado')+' | ID privado: '+(state.ownerIdConfigured?'✅ Reutilizado':'⚠️ Não vinculado');
 $('groups').innerHTML=(state.groups||[]).map(g=>`<div class="row strategy"><span>${esc(g.name)} <small>${g.admin?'ADM confirmado':'Sem permissão ADM'}</small></span><input type="checkbox" class="groupToggle" data-id="${esc(g.id)}" ${g.selected?'checked':''} ${!g.admin?'disabled':''}></div>`).join('')||'<p>Nenhum grupo detectado pelo bot Branco.</p>';
 $('mediaList').innerHTML=(state.media||[]).map(mediaHTML).join('')||'<p class="muted">Nenhuma mídia capturada ainda.</p>';loadEvent();
}
function loadEvent(){const e=$('event').value,x=state.config.templates[e];$('template').value=x.text;$('mediaType').value=x.type;assetId=x.assetId||'';updatePreview();renderPicker()}
function updatePreview(){
 if($('mediaType').value!=='text'){$('msgPreview').textContent='Somente figurinha/GIF escolhido na biblioteca; nenhum texto sera enviado.';return;}
 const e=$('event').value;
 if(e==='entry'){$('msgPreview').textContent='BLITZ PRO BRANCO\n     ▫️17:25▫️29\n(Principal 17:24–17:26 | Proteção 17:28–17:30)';return;}
 $('msgPreview').textContent=template($('template').value,{hora:'17',minuto:'25',numero:'29',janela:'17:24–17:26 e 17:28–17:30',estrategia:'Branco + vizinhos'});
}
function renderPicker(){const type=$('mediaType').value;if(type==='text'){$('mediaPicker').innerHTML='<p>Somente texto.</p>';return;}const rows=(state.media||[]).filter(m=>m.kind===type);$('mediaPicker').innerHTML='<h3>Biblioteca exclusiva deste bot</h3>'+rows.map(mediaHTML).join('');for(const e of $('mediaPicker').querySelectorAll('.asset')){e.classList.toggle('selected',e.dataset.id===assetId);e.onclick=()=>{assetId=e.dataset.id;for(const other of $('mediaPicker').querySelectorAll('.asset'))other.classList.toggle('selected',other===e);};}}
async function reload(){state=await api('');render();}

$('tabs').onclick=e=>{let el=e.target.closest('[data-tab]');if(el)showTab(el.dataset.tab)};
document.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{e.preventDefault();showTab(a.dataset.go)});
// V851: notificações RED salvas junto da captura.
$('privateOnlyV75').onchange=()=>{privateDirtyV76=true;$('privateStatusV75').textContent='Alteração ainda não salva.';};
$('savePrivateV75').onclick=async()=>{if(privateBusyV76)return;try{const current=await api('');state=current;const b=privateFieldsV75(current.config,current.config.enabled);privateBusyV76=true;$('privateOnlyV75').disabled=true;$('savePrivateV75').disabled=true;const r=await api('/config','POST',b);if(r.config.privateOnly!==b.privateOnly)throw Error('Servidor não confirmou a alteração.');const verified=await api('');if(verified.config.privateOnly!==b.privateOnly)throw Error('A leitura do servidor não confirmou a gravação.');state=verified;privateDirtyV76=false;privateBusyV76=false;render();say('Modo de teste salvo e confirmado no servidor.');}catch(e){$('privateStatusV75').textContent=e.message;say(e.message,true);}finally{privateBusyV76=false;if(state){$('privateOnlyV75').disabled=false;$('savePrivateV75').disabled=false;}}};
// NEXO_BRANCOS_V851: same controls for both white panels.
$('captureReplyV851').onchange=()=>{$('replyToEntry').checked=$('captureReplyV851').checked;};
$('replyToEntry').addEventListener('change',()=>{$('captureReplyV851').checked=$('replyToEntry').checked;});
$('saveCapture').onclick=async()=>{const btn=$('saveCapture');btn.disabled=true;try{
 const body={captureEnabled:$('captureEnabled').checked,captureCaption:$('captureCaption').value,redNotifications:$('redNotifications').checked,replyToEntry:$('captureReplyV851').checked};
 const r=await api('/config','POST',body);const fresh=await api('');
 for(const k of Object.keys(body)){if(r.config?.[k]!==body[k]||fresh.config?.[k]!==body[k])throw Error('Servidor não confirmou '+k);}
 state=fresh;render();say('Captura salva e confirmada.');
 }catch(e){say(e.message,true)}finally{btn.disabled=false}};
$('previewCaptureV851').onclick=async()=>{const btn=$('previewCaptureV851'),status=$('capturePreviewStateV851'),img=$('capturePreviewImageV851');btn.disabled=true;img.hidden=true;img.removeAttribute('src');status.textContent='Gerando prévia do histórico…';try{
 const d=await api('/capture-preview');if(typeof d.photo!=='string'||!d.photo.startsWith('iVBORw0KGgo'))throw Error('PNG inválido');
 img.src='data:image/png;base64,'+d.photo;img.hidden=false;status.textContent='Prévia da rodada #'+d.seq+' do histórico · nenhuma mensagem enviada.';
 }catch(e){status.textContent='Falha na prévia: '+e.message;say(e.message,true)}finally{btn.disabled=false}};
$('reloadCapture').onclick=async()=>{try{await reload();say('Situação da captura atualizada')}catch(e){say(e.message,true)}};
$('saveStrategies').onclick=()=>{}; // compatibilidade oculta
$('nx166-save').onclick=nx166Save;
$('replyToEntry').addEventListener('change',nx154Reply);
$('saveToken').onclick=async()=>{try{if(!$('token').value.trim())throw Error('Informe o token');const j=await api('/token','POST',{token:$('token').value.trim()});$('token').value='';await reload();say('Novo bot validado: @'+j.username)}catch(e){say(e.message,true)}};
$('saveGroups').onclick=async()=>{try{const selected=Array.from(document.querySelectorAll('.groupToggle:checked')).map(e=>e.dataset.id),privateOnly=$('privateOnlyV75').checked;const changed=privateOnly!==(state.config.privateOnly===true);if(changed&&state.config.enabled&&!confirm('Alterar destino pausa o Branco. Continuar?'))return;const saved=await api('/groups','POST',{selected,privateOnly});if(saved.config?.privateOnly!==privateOnly)throw Error('Modo não confirmado');const checked=await api('');if(checked.config.privateOnly!==privateOnly)throw Error('Modo não persistiu');if(typeof privateDirtyV76!=='undefined')privateDirtyV76=false;state=checked;render();say((privateOnly?'Somente no robô':'Somente grupos selecionados')+(changed?' · confira e religue o Branco':' · salvo'))}catch(e){say(e.message,true)}};
$('event').onchange=loadEvent;$('template').oninput=updatePreview;$('mediaType').onchange=()=>{assetId='';renderPicker();updatePreview()};
$('saveMsg').onclick=async()=>{try{
 const e=$('event').value,type=$('mediaType').value;
 if(type!=='text'&&!assetId)throw Error('Escolha uma figurinha ou GIF da biblioteca.');
 let selected=assetId;if(type!=='text'&&!state.media.some(m=>m.id===selected&&m.kind===type))throw Error('Escolha uma mídia deste bot.');
 const templates={...state.config.templates,[e]:{text:type==='text'?$('template').value:'',type,assetId:type==='text'?'':selected}};
 const r=await api('/config','POST',{templates});state.config=r.config;assetId=selected;render();say('Evento '+e.toUpperCase()+' salvo como '+(type==='text'?'TEXTO':'MIDIA')+' (nunca os dois).');
 }catch(err){say(err.message,true)}}; // NEXO_BIBLIOTECA_CENTRAL_V7

$('reloadMedia').onclick=async()=>{try{await reload();say('Biblioteca atualizada')}catch(e){say(e.message,true)}};
$('reloadScores').onclick=async()=>{try{await reload();say('Placares atualizados')}catch(e){say(e.message,true)}};
reload().catch(e=>{say(e.message,true);if(/401/.test(e.message))location.href='/adm.html'});

setInterval(()=>{if(!$('tab-score').classList.contains('hidden'))reload().catch(()=>{});},30000);

// NEXO_TAB_NAV_V4
function nexoRestoreWhiteTab(){const tab=location.hash.slice(1)||'strategies';if(document.getElementById('tab-'+tab))showTab(tab);}
window.addEventListener('popstate',nexoRestoreWhiteTab);document.addEventListener('DOMContentLoaded',nexoRestoreWhiteTab,{once:true});

// NEXO_V64_OWN_MEDIA
{const b=document.createElement('button');b.type='button';b.textContent='Retirar duplicados não utilizados';b.onclick=async()=>{try{if(!confirm('Retirar somente mídias idênticas sem vínculo?'))return;const j=await api('/media/dedup','POST',{});await reload();say(j.removed+' duplicatas retiradas.')}catch(e){say(e.message,true)}};$('reloadMedia').after(b);}

// NEXO_V89_BRANCOS
/* inserted into the existing authenticated white-panel script. */
function v89CardStats(x){
 const g=Math.max(0,Number(x?.green)||0),r=Math.max(0,Number(x?.red)||0),total=g+r,p=total?Math.round(1000*g/total)/10:null;
 return `<div class="v89-kpis"><div><strong class="v89-green">${g}</strong><small>BRANCOS</small></div><div><strong class="v89-red">${r}</strong><small>RED</small></div><div><strong class="v89-rate">${p===null?'—':p.toLocaleString('pt-BR')+'%'}</strong><small>% HISTÓRICA</small></div></div><div class="v89-bar" role="img" aria-label="${g} brancos, ${r} red">${total?`<span style="width:${100*g/total}%"></span><span style="width:${100*r/total}%"></span>`:''}</div><small class="v89-foot">Entradas: ${Math.max(0,Number(x?.entries)||0)} · ${esc(x?.day||'Sem resultados do dia')} · % dos resultados contabilizados, não previsão.</small>`;
}
// NEXO_V153_STRATEGIES

// NEXO_V154_COMPACT — gravação exclusiva por operação, sem enviar enabled.
let nx154Pending=Promise.resolve();
function nx154Write(make,verify){
 const task=nx154Pending.then(async()=>{
  const before=await api('');
  const payload=make(before.config);
  const saved=await api('/config','POST',payload);
  if(!verify(saved.config,payload))throw Error('Servidor não confirmou a gravação.');
  const fresh=await api('');
  if(!verify(fresh.config,payload))throw Error('Gravação não confirmada.');
  if(state){state.config=fresh.config;state.sumReady165=fresh.sumReady165;state.formationReady170=fresh.formationReady170;nx166SetReady(fresh);}
  return fresh.config;
 });
 nx154Pending=task.catch(()=>{});return task;
}
// NEXO_V166_SELECTION: draft survives refresh; only Save sends a configuration change.
const nx166Draft=new Map();let nx166Busy=false,nx166Ready=null,nx166Info='';
function nx166Selection(c,draft){return c.strategies.map(s=>({...s,enabled:draft.has(s.id)?draft.get(s.id):s.enabled===true}));}
function nx166Paint(){
 const btn=$('nx166-save'),out=$('nx166-status');if(!btn||!out)return;
 btn.disabled=nx166Busy||!state?.config||nx166Draft.size===0;
 btn.textContent=nx166Busy?'Salvando…':nx166Draft.size?'Salvar estratégias ('+nx166Draft.size+')':'Salvar estratégias';
 out.textContent=nx166Busy?'Gravando seleção…':nx166Info.startsWith('Falha ao salvar:')?nx166Info:nx166Draft.size?'Alterações aguardando salvar.':nx166Info||'Marque as estratégias que deseja utilizar e salve.';
 const notice=$('nx166-ready');if(notice){notice.textContent=nx166Ready===false?'Somas: seleção permitida. Envios aguardam confirmação do motor V165 no Termux.':nx166Ready===true?'Motor V165 confirmado.':'Consultando versão do motor…';notice.dataset.ready=String(nx166Ready===true);if(state?.config?.strategies?.some(s=>s.id==='branco-formacao-minutos-v170'&&s.enabled)&&state.formationReady170!==true)notice.textContent+=' Formação de minutos: aguarda motor V170.';}
}
function nx166SetReady(j){nx166Ready=j?.sumReady165===true;nx166Paint();}
function nx154Toggle(card,box){
 const id=card.dataset.rule,previous=state?.config?.strategies?.find(s=>s.id===id)?.enabled===true;
 if(box.checked===previous)nx166Draft.delete(id);else nx166Draft.set(id,box.checked);
 const feedback=card.querySelector('.nx154-status');feedback.textContent=nx166Draft.has(id)?'Aguardando salvar':'';feedback.dataset.error='false';nx166Info='';nx166Paint();
}
async function nx166Save(){
 if(nx166Busy||!nx166Draft.size||!state?.config)return;nx166Busy=true;const changed=new Map(nx166Draft);nx166Paint();
 document.querySelectorAll('#strategies .strategyToggle').forEach(x=>x.disabled=true);
 try{
  const saved=await nx154Write(c=>({strategies:nx166Selection(c,changed)}),c=>[...changed].every(([id,v])=>c.strategies.some(s=>s.id===id&&s.enabled===v)));
  for(const [id,v] of changed)if(nx166Draft.get(id)===v)nx166Draft.delete(id);
  nx166Info=saved.enabled?'Seleção salva. O motor utiliza a nova configuração na próxima sincronização.':'Seleção salva. Ligue o motor quando desejar.';
  v89RenderCards(saved);
 }catch(e){nx166Info='Falha ao salvar: '+e.message;say(nx166Info,true);}
 finally{nx166Busy=false;document.querySelectorAll('#strategies .strategyToggle').forEach(x=>x.disabled=false);nx166Paint();}
}
async function nx154Reply(){
 const box=$('replyToEntry'),feedback=$('nx154-reply-status'),wanted=box.checked,previous=state?.config?.replyToEntry!==false;
 box.disabled=true;feedback.textContent='Salvando…';
 try{await nx154Write(()=>({replyToEntry:wanted}),c=>c.replyToEntry===wanted);$('captureReplyV851').checked=wanted;feedback.textContent='Salvo ✓';}
 catch(e){box.checked=previous;$('captureReplyV851').checked=previous;feedback.textContent=e.message;}
 finally{box.disabled=false;}
}


// NEXO_V155_WHITE — view per option; move real controls (not copies), then restore them.
let nx155Return=null;
function nx155Screen(title,content,move){
 let dlg=document.getElementById('nx155-screen');
 if(!dlg){dlg=document.createElement('dialog');dlg.id='nx155-screen';dlg.innerHTML='<header class="nx155-top"><button type="button">← Voltar</button><strong></strong></header><main class="nx155-content"></main>';document.body.append(dlg);dlg.querySelector('button').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{if(nx155Return){nx155Return();nx155Return=null;}dlg.querySelector('main').replaceChildren();});}
 if(dlg.open)return;
 const host=dlg.querySelector('main');host.replaceChildren();dlg.querySelector('strong').textContent=title;
 if(move){const parent=content.parentNode,next=content.nextSibling;nx155Return=()=>{if(parent.isConnected)parent.insertBefore(content,next?.parentNode===parent?next:null);};host.append(content);}else host.append(content);
 dlg.showModal();dlg.scrollTop=0;
}
// NEXO_V159_INTELIGENTE — visual individual com as pedras originais.
// NEXO_V164_REPETICAO
// NEXO_V159_INTELIGENTE — visual individual com as pedras originais.
function nx159Preview(card,id){
 // NEXO_V170_FORMACAO
 const sumInfo={ 'branco-formacao-minutos-v170':'Duas pedras consecutivas, de qualquer cor, com números de 0 a 9: junte os dígitos na ordem em que saíram. Exemplo: 2 e 5 formam o minuto 25; proteção 29. Aceita minutos 00–59 somente se ainda houver antecedência suficiente na hora atual. Sem exigir pretas dos lados. A regra depende do motor V170 confirmado.', 'branco-soma-mesmo-minuto':'Observe um branco e uma colorida no mesmo minuto. Some o número da colorida ao minuto do branco. No minuto obtido, use as duas pedras coloridas confirmadas em ordem: some a primeira, depois a segunda, e acrescente quatro minutos ao segundo horário. Exemplo: 15:31 + 7 = 15:38; 2 e 5 dão 15:40, 15:45 e 15:49.', 'branco-soma-tres-pedras':'Some os números imediatamente anterior e posterior ao branco ao seu minuto. Acrescente quatro minutos ao horário calculado. Exemplo: 2 + 13 + 3 = 18; 15:18 e 15:22.' };
 if(sumInfo[id]){const host=card.querySelector('.nx154-actions');if(!host||host.querySelector('.nx153-preview'))return;const d=document.createElement('details');d.className='nx153-preview';const title=document.createElement('summary');title.textContent='Ver como funciona';const p=document.createElement('p');p.textContent=sumInfo[id];const q=document.createElement('p');q.textContent='Margens: 1 minuto antes e 1 depois de cada horário. A fila permanece reservada até o fim da última margem, inclusive após GREEN. Hipótese histórica; não é previsão garantida.';d.append(title,p,q);host.prepend(d);return;}

 const patterns={
  'branco-cerco':{seq:[4,6,11],name:'Cerco do Branco',roles:['Inicial','Devedora','Confirmação'],text:'Quando o 4 é seguido por qualquer pedra e depois pelo 11, a pedra central é identificada como devedora. O 11 registra a dívida. A entrada só é considerada depois de uma nova ocorrência da mesma pedra.'},
  'branco-sucessora-4':{seq:[4,9],name:'Sucessora do 4',roles:['Inicial','Devedora'],text:'A pedra imediatamente posterior ao 4 é identificada como devedora. A dívida é registrada nessa rodada; aguarde uma nova ocorrência da mesma pedra.'},
  'branco-antecessora-11':{seq:[8,11],name:'Antecessora do 11',roles:['Devedora','Confirmação'],text:'A pedra imediatamente anterior ao 11 é identificada como devedora. A dívida é registrada quando aparece o 11; aguarde uma nova ocorrência da pedra anterior.'}
 };const p=patterns[id];if(!p)return;
 const source=card.querySelector('.nx154-actions');if(!source||source.querySelector('.nx153-preview'))return;
 const details=document.createElement('details');details.className='nx153-preview';const n=p.seq[p.roles.indexOf('Devedora')];
 details.innerHTML='<summary>Ver estratégia</summary><div class="nx153-stones">'+p.seq.map((x,i)=>`<div class="nx153-cell"><div class="nx153-stone ${x===0?'white':x>=8?'black':''}"><span>${x}</span></div><div class="nx153-role">${p.roles[i]}</div></div>`).join('')+'</div><p>'+p.text+'</p><p>Qualquer número de 0 a 14 é aceito, inclusive o branco.</p><div class="nx153-window"><b>Janela configurável de 0 a 4 casas</b><p>Conta as rodadas seguintes à repetição. Um branco encerra o acompanhamento. Sem branco na janela completa: RED no placar. Lacunas não contam como RED. Zero desativa envios.</p></div><p>Exemplo com 4 casas: Pedra '+n+' puxa o próximo branco em até 4 casas 🏡⚪</p><p>Pedra 0 puxa o próximo branco em até 4 casas 🏡⚪</p><small>Hipótese histórica; não há garantia de resultado.</small>';
 source.prepend(details);
}

function nx155CardScreens(card,name,score){
 nx159Preview(card,card.dataset.rule);
 const host=card.querySelector('.nx154-actions');const explanation=host.querySelector('.nx153-preview');const exact=host.querySelector('.nx154-exact');host.classList.add('nx155-source');
 const row=document.createElement('div');row.className='nx155-actions';
 const add=(label,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=handler;row.append(b);};
 add('Ver estratégia',()=>{const box=document.createElement('div');box.className='nx153-preview';if(explanation){for(const n of explanation.children)if(n.tagName!=='SUMMARY')box.append(n.cloneNode(true));}else box.textContent='Explicação ainda não cadastrada.';nx155Screen(name+' · Estratégia',box,false);});
 if(!['branco-soma-mesmo-minuto','branco-soma-tres-pedras','branco-formacao-minutos-v170'].includes(card.dataset.rule))add('Possível branco exato',()=>nx155Screen(name+' · Mensagem',exact.querySelector('.v89-exact'),true));
 add('Placar',()=>{const box=document.createElement('section');box.innerHTML=v89CardStats(state.scores?.[card.dataset.rule]||score);nx155Screen(name+' · Placar',box,false);});
 host.after(row);
}

function v89RenderCards(d){
 if(document.getElementById('nx155-screen')?.open)return;
 const scores=state.scores||{},opts=d.exactNotices||{};
 $('strategies').innerHTML=d.strategies.map((s,i)=>{const n=opts[s.id]||{};return `<div class="strategy v89-card nx153-card" data-rule="${esc(s.id)}"><div class="nx153-head"><div><span class="nx153-new">NOVA</span><h3>${i+1}. ${esc(s.name)}</h3></div><label class="nx153-toggle"><input aria-label="Selecionar ${esc(s.name)}" type="checkbox" class="strategyToggle" data-i="${i}" ${(nx166Draft.has(s.id)?nx166Draft.get(s.id):s.enabled)?'checked':''}> Selecionar</label></div>${v89CardStats(scores[s.id])}<div class="nx154-actions">${s.id==='branco-subtracao-casas'?`<details class="nx153-preview"><summary>Ver como funciona a estratégia</summary><div class="nx153-stones" aria-label="Sequência ilustrativa: 2, 1, 1, 6"><div class="nx153-cell"><div class="nx153-stone"><span>2</span></div><div class="nx153-time">19:21</div><div class="nx153-role">Anterior</div></div><div class="nx153-cell"><div class="nx153-stone"><span>1</span></div><div class="nx153-time">19:22</div><div class="nx153-role">↓ Igual</div></div><div class="nx153-cell"><div class="nx153-stone"><span>1</span></div><div class="nx153-time">19:22</div><div class="nx153-role">↓ Igual</div></div><div class="nx153-cell"><div class="nx153-stone"><span>6</span></div><div class="nx153-time">19:23</div><div class="nx153-role">Posterior</div></div></div><p style="text-align:center">As duas pedras centrais formam a dupla.</p><div class="nx153-calc">6 − 2 = 4</div><ol><li>Observe duas pedras consecutivas com o mesmo número. A dupla pode ser de qualquer número de 0 a 14, inclusive branco.</li><li>Use a pedra imediatamente anterior à dupla e aguarde a pedra posterior.</li><li>Subtraia o número anterior do posterior. Neste exemplo: 6 − 2 = 4.</li><li>A dupla ocorreu no minuto 22. A referência indicada é 19:24, e a proteção é quatro minutos depois.</li><li>As janelas incluem o minuto anterior e o posterior. A última pedra saiu às 19:23, quando a janela principal já começou. Portanto, neste exemplo, só se considera a proteção.</li></ol><div class="nx153-window"><small>Principal</small><b>19:24</b><small>19:23 · 19:24 · 19:25</small><p class="skip">Descartado: sem antecedência suficiente.</p></div><div class="nx153-window"><small>Proteção (+4 minutos)</small><b>19:28</b><small>19:27 · 19:28 · 19:29</small></div><p>Qualquer cor, número da dupla, pedra lateral e horário podem formar o padrão. Subtrações negativas, zero e superiores a 9 ainda precisam de definição para o motor.</p><small>Exemplo ilustrativo. Não comprova previsão de resultados.</small></details>`:``}<details class="nx154-exact"><summary>Possível branco exato</summary><div class="v89-exact"><div class="v89-exact-top"><label><input class="v89-enabled" type="checkbox" ${n.enabled===true?'checked':''}> Possível branco exato</label><button type="button" class="v89-save">Salvar</button></div><textarea class="v89-message" maxlength="900" aria-label="Mensagem personalizada" placeholder="Mensagem opcional · {estrategia} · {referencia}">${esc(n.message||'')}</textarea><output role="status"></output></div></details></div><output class="nx154-status" role="status"></output></div>`}).join('');
 $('scores').innerHTML=d.strategies.map(s=>`<div class="strategy v89-card nx153-card"><h3>${esc(s.name)}</h3>${v89CardStats(scores[s.id])}</div>`).join('');
 for(const card of $('strategies').querySelectorAll('.v89-card')){
  const toggle=card.querySelector('.strategyToggle');toggle.disabled=nx166Busy;toggle.onchange=()=>nx154Toggle(card,toggle);if(nx166Draft.has(card.dataset.rule))card.querySelector('.nx154-status').textContent='Aguardando salvar';
  const rule=d.strategies.find(s=>s.id===card.dataset.rule);nx155CardScreens(card,rule.name,scores[rule.id]);
  const btn=card.querySelector('.v89-save'),box=card.querySelector('.v89-enabled'),msg=card.querySelector('.v89-message'),status=card.querySelector('.v89-exact output');
  btn.onclick=async()=>{btn.disabled=true;status.textContent='Salvando…';try{const x={id:card.dataset.rule,enabled:box.checked,message:msg.value.trim()};await nx154Write(()=>({exactNotice:x}),c=>c.exactNotices?.[x.id]?.enabled===x.enabled&&c.exactNotices?.[x.id]?.message===x.message);status.textContent='Salvo ✓';}catch(e){status.textContent=e.message;}finally{btn.disabled=false;}};
 }
}

$('nx155-general').onclick=()=>{const d=document.querySelector('.nx154-settings');const box=document.createElement('div');const rows=[...d.children].filter(x=>x.tagName!=='SUMMARY');const markers=rows.map(x=>{const m=document.createComment('nx155');x.before(m);box.append(x);return [m,x]});nx155Screen('Ajustes do robô',box,false);nx155Return=()=>{for(const [m,x] of markers)m.replaceWith(x);};};
// NEXO_V97

// NEXO_V119_WHITE_GROUPS: refresh just the group list while the bot tab is open.
let nx119WhiteGroupsBusy=false;
async function nx119RefreshWhiteGroups(){
 if(nx119WhiteGroupsBusy||document.hidden||!state?.config||$('tab-bot')?.classList.contains('hidden'))return;
 const root=$('groups');if(!root)return;
 const dirty=()=>[...root.querySelectorAll('.groupToggle')].some(c=>c.checked!==!!state.groups.find(g=>String(g.id)===c.dataset.id)?.selected);
 if(dirty())return;nx119WhiteGroupsBusy=true;const before=state;
 try{const x=await api('');if(state!==before||document.hidden||$('tab-bot')?.classList.contains('hidden')||dirty()||!Array.isArray(x.groups))return;
 const sig=a=>JSON.stringify(a.map(g=>[String(g.id),g.name,g.admin,g.selected]).sort((a,b)=>a[0].localeCompare(b[0])));
 if(sig(x.groups)!==sig(state.groups||[])){
  state.groups=x.groups;
  root.replaceChildren();for(const g of x.groups){const row=document.createElement('div'),span=document.createElement('span'),small=document.createElement('small'),c=document.createElement('input');row.className='row strategy';span.textContent=g.name||'Grupo';small.textContent=g.admin?'ADM confirmado':'Sem permissão ADM';span.append(small);c.type='checkbox';c.className='groupToggle';c.dataset.id=String(g.id);c.checked=!!g.selected;c.disabled=!g.admin;row.append(span,c);root.append(row)}
  if(!x.groups.length)root.textContent='Nenhum grupo detectado pelo bot Branco.';
 }
 }catch{}finally{nx119WhiteGroupsBusy=false;}
}
setInterval(nx119RefreshWhiteGroups,30000);
