/* NEXO · V214: ADM central, no credential echoed or stored in the browser. */
(()=>{
'use strict';
const launch=document.getElementById('nx214-open'),launchLive=document.getElementById('nx2144-white-open');if(!launch)return;
let view='query';
const api='/api/adm/gerador-v214',d=document.createElement('dialog');d.id='nx214-dialog';d.setAttribute('aria-labelledby','nx214-title');
const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
const button=(text,fn,cls)=>{const b=make('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
const top=make('div','','nx214-head'),h=make('h2','Geradores Telegram');h.id='nx214-title';top.append(h,button('Fechar',()=>d.close()));d.append(top);
const desc=make('p','Bot exclusivo para consultas privadas de Cores e Branco. Cada bot possui token, acesso e controle independentes.');d.append(desc);
const status=make('p','','nx214-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');d.append(status);
const form=make('form','','nx214-form'),lbl=make('label','Token do BotFather'),token=make('input');token.type='password';token.autocomplete='off';token.required=true;token.maxLength=256;token.placeholder='Token do novo bot';lbl.append(token);const submit=make('button','Cadastrar / atualizar');submit.type='submit';form.append(lbl,submit);d.append(form);
const actions=make('div','','nx214-actions'),list=make('div','','nx214-list');actions.append(button('Atualizar status',()=>load()));d.append(actions,list);document.body.append(d);
let busy=false;
function lock(v){busy=v;for(const b of d.querySelectorAll('button,input,textarea,select'))b.disabled=v;}
async function request(body){const res=await fetch(api,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,confirm:true})}:{})});const j=await res.json();if(!res.ok||!j.ok)throw Error(j.error||'Operação não confirmada');return j;}
async function load(body){if(busy)return;lock(true);status.textContent='Consultando…';try{const j=await request(body);render(j);status.textContent='Proprietário: '+(j.ownerId||'não vinculado')+' · Histórico: '+(j.index?.ready?Number(j.index.rows||0).toLocaleString('pt-BR')+' pedras indexadas'+(j.index.prepared?.cores&&j.index.prepared?.branco?' · análises preparadas':' · preparando análises'):'indexando '+Number(j.index?.rows||0).toLocaleString('pt-BR')+' pedras em segundo plano');}catch(e){status.textContent=String(e.message||'Falha de comunicação')+' · Atualize para conferir o estado real.';}finally{lock(false);}}
function render(j){list.replaceChildren();
 if(view==='query'){
 const live=make('section','','nx214-card'),w=j.whiteAuto||{},a=j.liveAudit||{};
 live.append(make('h3','Análise ao vivo · destinos independentes'),make('p','Cores: '+(a.colors?.ready?'validação aprovada':(a.colors?.count||0)+'/100 observações')+' · Branco: '+(a.white?.ready?'validação aprovada':(a.white?.count||0)+'/100 observações')));
 live.append(make('p',w.enabled?(w.master?'Branco automático · ligado pelo painel Branco':'Branco automático · aguardando ligar no painel Branco'):'Branco automático desativado (modo anterior preservado).'));
 const toggle=button(w.enabled?'Voltar ao modo Branco anterior':'Selecionar modo Branco automático',()=>{if(w.master){status.textContent='Pause o robô Branco no painel dele antes de mudar o modo.';return;}if(confirm('Alterar somente o modo do robô Branco? Depois ligue no painel Branco.'))load({action:'white-mode',enabled:!w.enabled});});
 live.append(toggle);list.append(live);
 }
 const bots=j.bots.filter(c=>(c.role||'query')===view);
 if(!bots.length){list.append(make('p',view==='white-live'?'Nenhum robô Branco ao vivo cadastrado.':'Nenhum gerador cadastrado.'));return;}for(const c of bots){
 const card=make('section','','nx214-card'),head=make('div','','nx214-head'),name=make('h3','@'+c.username);head.append(name,make('span',c.enabled?'ATIVO':'PAUSADO',c.enabled?'nx214-on':'nx214-off'));card.append(head,make('p','Webhook '+(c.webhookConfirmed?'confirmado':'não confirmado')+' · Bot '+c.botId));
 const link=make('a','Abrir bot no Telegram');link.href='https://t.me/'+encodeURIComponent(c.username);link.target='_blank';link.rel='noopener noreferrer';card.append(link);
 if(view==='white-live'){
  const w=c.live||{},q=w.next||{},m=w.minute||{};card.append(make('p',w.linked?'Privado do proprietário verificado.':'Abra este bot no Telegram e envie /start com seu ID de proprietário.'),make('p','Próxima rodada: '+(q.ready?'validação aprovada':(q.count||0)+'/100 observações')+' · Minutos: '+(m.ready?'validação aprovada':(m.count||0)+'/100 observações')),make('p',w.last?'Último envio: '+w.last.state+' · rodada #'+w.last.seq:'Nenhum envio realizado por este bot.'));
  const row=make('div','','nx214-actions'),doIt=action=>load({action,botId:c.botId});
  const health=w.health,labels={'analysis-pending':'Preparando análise','evidence-insufficient':'Evidência insuficiente','formation-ineligible':'Formação fora dos critérios',stale:'Histórico atrasado',error:'Falha no Branco','index-error':'Índice não confirmado','validation-required':'Aguardando validação prospectiva','minute-window':'Aguardando janela do minuto','delivery-confirmed':'Telegram confirmou envio','delivery-unconfirmed':'Telegram não confirmou envio','waiting-link':'Vínculo privado ou ativação pendente','preflight-error':'Falha na verificação prioritária',observing:'Observação em andamento',scheduled:'Aguardando janela',processed:'Observação processada',done:'Observação concluída',gap:'Lacuna detectada',unchanged:'Aguardando rodada'};
  const age=health?Math.max(0,Math.floor((Date.now()-health.at)/1000)):null;
  card.append(make('p',health?'Supervisão: '+(age>180?'sem confirmação recente':labels[health.reason]||labels[health.state]||'Aguardando confirmação')+' · há '+age+' s'+(Number.isFinite(health.processingMs)?' · processamento '+health.processingMs+' ms':'')+(health.head?' · última pedra '+health.head.number+' (#'+health.head.seq+')':''):'Supervisão: primeira verificação pendente.'));
  card.append(make('p','Os contadores mostram observações elegíveis encerradas, não todas as pedras analisadas.'));
  row.append(button(c.enabled?'Pausar':'Ligar',()=>doIt(c.enabled?'off':'on'),'nx214-primary'),button(c.liveTest?'Desativar observações de teste':'Ativar observações de teste',()=>{if(c.liveTest||confirm('Receber no privado observações experimentais sem validação ao vivo? Não são sinais validados.'))load({action:'white-test',botId:c.botId,enabled:!c.liveTest});}),button('Verificar',()=>doIt('verify')),button('Remover',()=>{if(c.enabled){status.textContent='Pause este bot primeiro.';return;}if(confirm('Remover somente @'+c.username+' da central?'))doIt('remove');}));card.append(row);list.append(card);continue;
 }
 const area=make('textarea');area.rows=2;area.placeholder='Um ID por linha';area.value=c.allowed.join('\n');const who=make('label','IDs adicionais autorizados');who.append(area);
 const sel=make('select');for(let n=0;n<=2;n++){const opt=make('option',n===0?'Somente resultado direto':'Resultado + G'+n+' (observação)');opt.value=String(n);sel.append(opt);}sel.value=String(c.follow);const follow=make('label','Acompanhar resultados');follow.append(sel);card.append(who,follow);
 const row=make('div','','nx214-actions'),doIt=action=>load({action,botId:c.botId});
 row.append(button(c.enabled?'Pausar':'Ligar',()=>doIt(c.enabled?'off':'on'),'nx214-primary'),button('Verificar',()=>doIt('verify')),button('Salvar acesso',()=>load({action:'configure',botId:c.botId,allowed:area.value.split(/[\s,;]+/).filter(Boolean),follow:Number(sel.value)})),button('Remover',()=>{if(c.enabled){status.textContent='Pause este bot primeiro.';return;}if(confirm('Remover somente @'+c.username+' da central?'))doIt('remove');}));card.append(row);list.append(card);
}}
form.addEventListener('submit',e=>{e.preventDefault();const value=token.value.trim();token.value='';load({action:'save',token:value,role:view});});
function openView(mode){if(busy)return;view=mode;h.textContent=mode==='white-live'?'Branco ao vivo':'Geradores Telegram';desc.textContent=mode==='white-live'?'Robôs exclusivos para avisos de Branco no privado confirmado do proprietário. Cada token tem liga/desliga independente; análises de pedras, formações e minutos.':'Bots exclusivos para consultas privadas de Cores e Branco. Cada bot possui token, acesso e controle independentes.';list.replaceChildren();token.value='';d.showModal();load();}
launch.addEventListener('click',()=>openView('query'));launchLive?.addEventListener('click',()=>openView('white-live'));
})();

