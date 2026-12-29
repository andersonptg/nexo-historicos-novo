(()=>{'use strict';
const $=id=>document.getElementById(id),panel=$('nx219'),history=$('n67-history');
if(!panel||!history||panel.dataset.analyticsVersion!=='234')return;
const names=['Laranja','Preto','Branco'],color=n=>n===0?2:n<=7?0:1,fmt=n=>Number(n).toLocaleString('pt-BR');
const pct=(k,n)=>!n?'—':(k===n?'100,00':Math.min(99.99,k*100/n).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}))+'%';
const clock=(e,sec=false)=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',...(sec?{second:'2-digit'}:{}),hourCycle:'h23'}).format(new Date(e*1000));
const key=h=>h?[h.seq,h.number,h.minute_epoch].join(':'):'';
const valid=h=>h?.game==='blitz-double'&&Number.isSafeInteger(h.seq)&&Number.isSafeInteger(h.minute_epoch)&&Number.isInteger(h.number)&&h.number>=0&&h.number<=14;
let worker,enabled=false,paused=false,head=null,result=null,expected='',ready=false,interval=null,pending=null;const score={c:0,cn:0,n:0,nn:0};let pendingObserved=null;const observedScore={c:0,cn:0,n:0,nn:0};let alerts=false,lastFlow=null,cycles=0,alertSeq=0,whiteAlertKey='';
function put(id,value){const n=$('nx223-'+id),v=String(value);if(n.textContent!==v)n.textContent=v;}
function put224(id,value){const e=$('nx224-'+id),v=String(value);if(e.textContent!==v)e.textContent=v;}
function width(id,value){const e=$(id),v=Math.max(0,Math.min(100,value||0))+'%';if(e.style.width!==v)e.style.width=v;}
// Largest-remainder rounding, exactly 100.00% for a complete real distribution.
function percentages(counts,n){if(!n||!Array.isArray(counts)||counts.length!==3||counts.some(k=>!Number.isInteger(k)||k<0)||counts.reduce((a,b)=>a+b,0)!==n)return null;
 const raw=counts.map(k=>10000*k/n),rounded=raw.map(Math.floor);
 const ids=[0,1,2].sort((a,b)=>(raw[b]-rounded[b])-(raw[a]-rounded[a])||a-b);
 const rem=10000-rounded.reduce((a,b)=>a+b,0);for(let j=0;j<rem;j++)rounded[ids[j]]++;
 return rounded.map(x=>x/100);
}
const fmtP=p=>p.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
function tape(kind,seq,method){
 const e=$('nx224-'+kind+'-tape'),valid=Array.isArray(seq)&&seq.length>=(kind==='color'?1:2)&&seq.length<=256&&seq.every(n=>Number.isInteger(n)&&n>=0&&n<=14),signature=valid?seq.join(','):'';
 if(e.dataset.signature!==signature){
  e.dataset.signature=signature;
  if(!valid){e.textContent='Aguardando formação';}
  else{
   const nodes=seq.map((n,i)=>{const stone=document.createElement('span');stone.className='a224-stone';stone.dataset.c=String(color(n));stone.setAttribute('aria-label','Pedra '+(i+1)+': '+n+' '+names[color(n)]);
    if(n===0){const img=document.createElement('img');img.src='/nexo-v216-blitz-white.png';img.alt='0';stone.append(img);}else stone.textContent=String(n);return stone;});
   e.replaceChildren(...nodes);e.scrollLeft=0;
  }
 }
 put224(kind+'-len',valid?fmt(seq.length)+' pedras':'—');put224(kind+'-method',valid?(method||'Formação histórica'):'—');$('nx224-'+kind+'-method').title=valid?(method||'Formação histórica'):'';
}
function barHeight233(id,value){const e=$(id),v=Math.max(0,Math.min(100,value||0))+'%';if(e.style.height!==v)e.style.height=v;}
const numSlots234=[];
function setText234(e,v){v=String(v);if(e.textContent!==v)e.textContent=v;}
function numBars(source,n,target,label){
 const denom=source&&target!==null?source.reduce((sum,k,i)=>sum+(color(i)===target?k:0),0):0;
 const e=$('nx224-topnums'),g=target===null||!source||!n?[]:source.map((k,i)=>({i,k})).filter(x=>color(x.i)===target&&x.k>0).sort((a,b)=>b.k-a.k||a.i-b.i).slice(0,3);
 put224('number-source',denom?label+' ('+fmt(denom)+')':label);
 if(!numSlots234.length)for(let j=0;j<3;j++){const row=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small'),track=document.createElement('i'),bar=document.createElement('em');track.append(bar);row.append(b,small,track);e.append(row);numSlots234.push({row,b,small,bar});}
 numSlots234.forEach(({row,b,small,bar},j)=>{const x=g[j];setText234(b,x?x.i:'—');setText234(small,x?pct(x.k,denom):'—');const w=x?x.k/denom*100+'%':'0%';if(bar.style.width!==w)bar.style.width=w;row.title=x?fmt(x.k)+' de '+fmt(denom)+' pedras da cor; '+pct(x.k,n)+' de todas as rodadas':'';});
}
function clockGraph(r){
 const q=r.clockContext?.scopes?.find(x=>x.id==='exact'),v=q?.all,n=v?.n||0,values=percentages(v?.hits?.[0],n);
 put224('clock-title','Mesmo minuto '+clock(r.head.minute)+' · dias anteriores');
 put224('clock-sample',values?fmt(n)+' rodadas · '+fmt(v.days)+' dias':'Sem amostra disponível');
 for(let i=0;i<3;i++){put224('clock'+i,values?fmtP(values[i]):'—');width('nx224-clockbar'+i,values?v.hits[0][i]/n*100:0);}
}
const put225=(id,value)=>{const e=$('nx225-'+id),v=String(value);if(e.textContent!==v)e.textContent=v;};
function stone225(n){const e=document.createElement('span');e.className='a224-stone';e.dataset.c=String(color(n));if(n===0){const img=document.createElement('img');img.src='/nexo-v216-blitz-white.png';img.alt='0';e.append(img);}else e.textContent=String(n);return e;}
function line225(label,seq,next){
 const row=document.createElement('div');row.className='a225-row-line';const title=document.createElement('span');title.textContent=label;
 const tape=document.createElement('div');tape.className='a224-tape';tape.tabIndex=0;seq.forEach(n=>tape.append(stone225(n)));row.append(title,tape);
 if(Number.isInteger(next)){const after=document.createElement('span');after.className='a225-next';const t=document.createElement('span');t.textContent='Depois →';after.append(t,stone225(next));row.append(after);}return row;
}
function example225(elKey,patterns){
 const el=$(elKey),sig=JSON.stringify(patterns.map(p=>[p.method,p.sequence,p.example,p.history?.n]));if(el.dataset.signature===sig)return;el.dataset.signature=sig;
 el.replaceChildren(...patterns.filter(p=>p.example&&p.sequence?.length>=1).map(p=>{
  const row=document.createElement('div');row.className='a225-row';const title=document.createElement('div');title.className='a225-row-title';const strong=document.createElement('strong'),sub=document.createElement('small');strong.textContent=p.label||'Formação histórica';sub.textContent=fmt(p.history?.n||0)+' ocorr. · '+fmt(p.history?.days||0)+' dias'+(p.limited?' · amostra pequena':'');title.append(strong,sub);
  row.append(line225('Agora',p.sequence),line225(p.example.day.slice(5).split('-').reverse().join('/')+' '+clock(p.example.anchor),p.example.sequence,p.example.next),title);return row;
 }));
}
function clockAnchor226(r){
 const a=r.anchor,el=$('nx226-clock-anchor');
 if(!a){el.replaceChildren();return;}
 const sig=JSON.stringify(a);if(el.dataset.signature===sig)return;el.dataset.signature=sig;
 const rows=a.comparisons.map(x=>{
  const row=document.createElement('div');row.className='a225-row';
  const h=document.createElement('strong');h.textContent=x.label+' · '+clock(a.minute);row.append(h);
  const meta=document.createElement('small');meta.textContent=fmt(x.n)+' ocorrências · '+fmt(x.days)+' dias anteriores · coincidência descritiva';row.append(meta);
  if(x.n){const counts=document.createElement('small');counts.textContent=x.hits.map((k,i)=>names[i]+' '+pct(k,x.n)+' ('+fmt(k)+'/'+fmt(x.n)+')').join(' · ');row.append(counts);}
  const examples=x.previous?.length?x.previous:(x.example?[x.example]:[]);
  for(const e of examples.slice(-3))row.append(line225(e.day.slice(5).split('-').reverse().join('/')+' '+clock(e.time),[e.number],e.next));
  return row;
 });
 el.replaceChildren(...rows);
}
function whiteHorizon226(s){
 const v=s?.history,el=$('nx226-white-horizon'),sig=JSON.stringify([v?.n,v?.hits]);if(el.dataset.signature===sig)return;el.dataset.signature=sig;
 if(!v?.n){el.replaceChildren();return;}
 el.replaceChildren(...v.hits.map((h,i)=>{const row=document.createElement('div');const title=document.createElement('span'),value=document.createElement('b'),track=document.createElement('i'),bar=document.createElement('em');title.textContent=i===0?'Próxima pedra':'Até '+(i+1)+' pedras';value.textContent=pct(h[2],v.n);bar.style.width=h[2]/v.n*100+'%';track.append(bar);row.append(title,value,track);return row;}));
}
function canBackground(){return alerts&&window.Notification?.permission==='granted';}
function paintAlert(){
 const b=$('nx228-alert');b.textContent=alerts?'Avisos ligados':'Ativar avisos';b.setAttribute('aria-pressed',String(alerts));
 $('nx228-notice').textContent=alerts?(canBackground()?'Avisos do navegador ativos; segundo plano depende do aparelho.':'Avisos apenas nesta página; permissão do navegador indisponível.'):''; 
}
async function toggleAlert(){
 if(alerts){alerts=false;paintAlert();sync();return;}
 alerts=true;try{if(window.Notification?.permission==='default')await window.Notification.requestPermission();}catch{}
 paintAlert();sync();
}
async function alert228(t,seq,estimated){
 if(!alerts||seq<=alertSeq||!ready||!fresh(head,90))return;
 alertSeq=seq;
 $('nx228-notice').textContent=estimated?'Nova análise histórica validada. Confira no painel.':'Mudança de formação observada: '+t.label+'.';
 if(!canBackground())return;
 const stillCurrent=()=>alerts&&enabled&&ready&&head?.seq===seq&&fresh(head,90);
 const title=estimated?'NEXO · Nova análise histórica':'NEXO · Formação atualizada',body=(estimated?'Estimativa retrospectivamente validada; não é certeza. ':t.label+'. Frequências históricas, não previsão.')+' Consulte o painel.';
 try{
  const reg=await window.navigator?.serviceWorker?.getRegistration?.();
  if(!stillCurrent())return;
  if(reg?.showNotification)await reg.showNotification(title,{body,tag:'nexo-formacao-228',renotify:false,icon:'/nexo-v216-blitz-white.png'});
  else if(window.Notification)new window.Notification(title,{body,tag:'nexo-formacao-228',icon:'/nexo-v216-blitz-white.png'});
 }catch{if(stillCurrent())$('nx228-notice').textContent='Nova formação no painel; o navegador não exibiu o aviso.';}
}
async function notifyWhite228(w){
 if(!alerts||!ready||!fresh(head,90))return;
 const id=[w.seq,w.start,w.end].join(':');if(id===whiteAlertKey)return;whiteAlertKey=id;
 $('nx228-notice').textContent='Janela histórica do branco identificada · não é garantia.';
 if(!canBackground())return;
 const title='NEXO · Janela histórica Branco',body='Uma formação de horário foi validada retrospectivamente. Consulte a análise; não é garantia.';
 try{
  const reg=await window.navigator?.serviceWorker?.getRegistration?.();
  if(!alerts||!enabled||!ready||!fresh(head,90)||result?.activeWhite?.start!==w.start||result.activeWhite.seq!==w.seq||result.activeWhite.verifiedSeq!==head.seq||Date.now()/1000>=w.end)return;
  if(reg?.showNotification)await reg.showNotification(title,{body,tag:'nexo-branco-228',renotify:false,icon:'/nexo-v216-blitz-white.png'});
  else if(window.Notification)new window.Notification(title,{body,tag:'nexo-branco-228',icon:'/nexo-v216-blitz-white.png'});
 }catch{}
}
function paintFlow(r,target){
 const t=r.transition,seq=r.head.seq;
 if(!t)return;
 const old=lastFlow,newRound=!old||seq>old.seq,changed=!!old&&newRound&&(t.key!==old.key||t.kind!==old.kind);
 if(newRound){cycles++;lastFlow={seq,key:t.key,kind:t.kind};}
 $('nx228-flow').textContent=t.label;
 $('nx228-count').textContent=fmt(cycles)+(cycles===1?' rodada analisada':' rodadas analisadas')+' · '+clock(r.head.minute);
 $('nx228-transition').dataset.kind=t.kind;
 $('nx228-flow-status').textContent=t.n?fmt(t.n)+' transições · '+fmt(t.days)+' dias'+(t.limited?' · amostra pequena':''):'Sem histórico comparável';
 const values=percentages(t.counts,t.n);
 for(let i=0;i<3;i++)$('nx228-f'+i).textContent=values?fmtP(values[i]):'—';
 if(old&&newRound&&(target!==null||changed&&!t.limited&&t.n>=30&&t.days>=8))void alert228(t,seq,target!==null);
}
function settle225(h){
 if(!pending)return;
 const p=pending;pending=null;
 if(!ready||h.seq!==p.seq+1||h.minute_epoch<p.minute||h.minute_epoch-p.minute>150||Date.now()/1000-p.shown>150||!fresh(h))return;
 if(p.c!==null){score.cn++;score.c+=+(color(h.number)===p.c);$('nx227-review').textContent='Última conferência: '+names[p.c]+' → '+h.number+' '+names[color(h.number)]+' · '+(color(h.number)===p.c?'cor correta':'cor diferente')+(p.n===null?'':'; número '+(p.n===h.number?'correto':'diferente'));}
 if(p.n!==null){score.nn++;score.n+=+(h.number===p.n);}
 put225('session','Conferência nesta sessão · Cor '+score.c+'/'+score.cn+' · Número '+score.n+'/'+score.nn);
}
function stateSide234(state,message){
 const side=$('nx234-side');side.dataset.state=state;
 setText234($('nx234-side-state'),state==='ready'?'Atualizado':result?'Anterior':'Aguardando');
 if(state!=='ready')setText234($('nx234-side-time'),result?previous()+' · '+message:'Aguardando rodada');
}
function status(message,state){
 const shell=$('nx223-shell');shell.dataset.state=state;stateSide234(state,message);
 put('status',state!=='ready'&&result?message+' · anterior '+clock(result.head.minute):message);
 if(state==='ready')return;
 pendingObserved=null;
 // Only a past analysis remains. No old estimate or notification is current.
 $('nx223-cor').dataset.highlight='none';$('nx223-number').dataset.highlight='none';$('nx223-branco').dataset.highlight='none';
 if(result){
  put('color-label','Análise anterior · '+clock(result.head.minute));$('nx231-hero-label').textContent='Resultado da análise anterior:';
  setText234($('nx234-side-note'),'Análise anterior · não é resultado');
  return;
 }
 put('color-label','Aguardando primeira análise');
}
function fresh(h,max=150){const now=Date.now()/1000;return h&&now-h.minute_epoch<=max&&h.minute_epoch-now<=60;}
function previous(){return result?'Análise anterior '+clock(result.head.minute)+' · pedra '+result.head.number:'Aguardando primeira análise';}
function clearWhite(message){put('white-minute','—:—');put('white-pct','—');put('white-window','—');put('white-status',message);put('white-sample','Sem janela validada');$('nx223-branco').dataset.highlight='none';tape('white',null);put224('white-count','—');width('nx224-white-bar',0);}
function white(){
 const w=result?.activeWhite,now=Date.now()/1000;
 if(!enabled||!fresh(head,90)){clearWhite(!enabled?'Acompanhamento pausado':'Aguardando nova rodada');return;}
 if(!ready){
  // Keep the previous visible window in place only while it is still temporally
  // relevant, explicitly labelled as previous and never as current evidence.
  if(head.number!==0&&w?.validated&&now>=w.showFrom&&now<w.end&&$('nx223-white-minute').textContent!=='—:—'){put('white-status','Janela anterior · revalidando');$('nx223-branco').dataset.highlight='none';return;}
  clearWhite('Revalidando formação');return;
 }
 const valid=w?.validated===true&&w.verifiedSeq===head.seq&&w.seq<=head.seq&&Number.isSafeInteger(w.start)&&w.end===w.start+60&&w.showFrom===w.start-30&&now>=w.showFrom&&now<w.end;
 if(!valid){clearWhite('Aguardando formação e horário');return;}
 put('white-minute',clock(w.start));put('white-pct',pct(w.test.k,w.test.n));put('white-window',clock(w.start,true)+' – '+clock(w.end-1,true));
 put('white-status','Janela estimada por formação');put('white-sample','Período reservado '+fmt(w.test.k)+'/'+fmt(w.test.n));
 $('nx223-branco').dataset.highlight='validated';tape('white',w.sequence,w.timeLabel||'Formação + horário');put224('white-count',fmt(w.all.k)+'/'+fmt(w.all.n));width('nx224-white-bar',w.all.n?w.all.k/w.all.n*100:0);void notifyWhite228(w);
}
function refresh(){
 if(!enabled)return;
 if(head&&!fresh(head)){ready=false;pending=null;status('Histórico atrasado','stale');put('anchor',previous()+' · fonte atrasada');}
 white();
}
function updateHead(h){
 if(!enabled||!valid(h)||head&&h.seq<head.seq)return;
 const next=key(h),change=next!==expected;
 if(change){settleObserved231(h);settle225(h);}head=h;expected=next;
 if(change||!result){ready=false;status('Atualizando…','pending');put('anchor',previous()+' · nova pedra '+h.number);white();}
 worker?.postMessage({type:'head',head:h});
}
function advanced230(r){
 if(!$('nx230-details').open)return;
 const el=$('nx230-advanced'),w=r.wheel,p=r.advancedPatterns||[];
 const sig=JSON.stringify([w,p]);if(el.dataset.signature===sig)return;el.dataset.signature=sig;
 const list=[];
 if(w){
  const h=document.createElement('p');h.textContent='Ordem circular informada · não verificada oficialmente';list.push(h,line225('Roda',w.order));
  const steps=document.createElement('p');steps.textContent='Últimos deslocamentos: '+(w.steps.length?w.steps.map(x=>x>0?'+'+x:String(x)).join(' · '):'—')+' (sentido da lista; menor arco).';list.push(steps);
  for(const q of [w.selected,...(w.exact&&w.selected?.scope!=='exact'?[w.exact]:[])].filter(Boolean)){const head=document.createElement('strong'),small=document.createElement('p'),example=q.example;
   head.textContent='Deslocamentos históricos · '+({exact:'mesmo horário',minute:'mesmo minuto da hora',any:'qualquer horário'}[q.scope])+(q.mirrored?' · invertido':'');
   small.textContent=fmt(q.n)+' ocorrências · '+fmt(q.days)+' dias'+(q.limited?' · amostra pequena':'')+' · '+q.length+' pedras';
   list.push(head,small,line225(example.day.slice(5).split('-').reverse().join('/')+' '+clock(example.anchor),example.sequence,example.next));
   const ranking=q.offsets.map((k,d)=>({k,d})).filter(x=>x.k>0).sort((a,b)=>b.k-a.k||a.d-b.d);
   if(ranking.length){const line=document.createElement('p');line.textContent='Deslocamentos mais observados: '+ranking.slice(0,3).map(({d,k})=>(d>7?d-15:d)+' casas: '+pct(k,q.n)).join(' · ')+'. Não são previsões de parada.';list.push(line);}
  }
 }
 for(const x of p){const n=x.history?.n||0;if(!n||!x.example)continue;const row=document.createElement('div');row.className='nx230-method';const h=document.createElement('strong');h.textContent=x.group+' · '+x.label;const sample=document.createElement('p');sample.textContent=fmt(n)+' ocorrências · '+fmt(x.history.days)+' dias'+(x.limited?' · amostra pequena':'');row.append(h,sample,line225('Agora',x.sequence),line225(x.example.day.slice(5).split('-').reverse().join('/')+' '+clock(x.example.anchor),x.example.sequence,x.example.next));
 const counts=x.history.hits[0],v=percentages(counts,n),info=document.createElement('p');info.textContent=v?names.map((name,i)=>name+' '+fmtP(v[i])).join(' · '):'Sem distribuição';row.append(info);
 const wh=document.createElement('p');wh.textContent='Branco: '+x.history.hits.map((a,i)=>(i+1)+' casa(s) '+pct(a[2],n)).join(' · ')+' · histórico';row.append(wh);
 list.push(row);}
 el.replaceChildren(...list);
}
function settleObserved231(h){
 const p=pendingObserved;pendingObserved=null;
 if(!p||!ready||h.seq!==p.seq+1||h.minute_epoch<p.minute||h.minute_epoch-p.minute>150||Date.now()/1000-p.shown>150||!fresh(h))return;
 observedScore.cn++;observedScore.c+=+(color(h.number)===p.c);
 if(p.n!==null){observedScore.nn++;observedScore.n+=+(h.number===p.n);}
 $('nx231-observed-session').textContent='Conferência da frequência líder nesta sessão · Cor '+observedScore.c+'/'+observedScore.cn+' · Número '+observedScore.n+'/'+observedScore.nn;
}
function contextView231(r){
 const ctx=r.context231,el=$('nx231-context-body');
 if(!ctx)return;
 const prior=ctx.prior,base=percentages(prior.hits[0],prior.n);
 $('nx231-baseline').textContent=base?'Referência geral anterior: '+names.map((x,i)=>x+' '+fmtP(base[i])).join(' · ')+' · '+fmt(prior.n)+' formações com 4 sucessoras registradas':'Sem referência geral';
 if(!$('nx231-context').open)return;
 const sig=JSON.stringify(ctx);if(el.dataset.signature===sig)return;el.dataset.signature=sig;el.replaceChildren();
 const intro=document.createElement('p');intro.textContent=fmt(ctx.families)+' novos tipos de janela · '+fmt(ctx.configurations)+' configurações aplicáveis. Comparação retrospectiva exploratória; não é sinal. Amostras de referência e condicionais diferentes.';el.append(intro);
 for(const x of ctx.patterns){
  const row=document.createElement('div');row.className='nx230-method';
  const title=document.createElement('strong');title.textContent=x.label+(x.informative===false?' · contexto muito comum':'');row.append(title,line225('Agora',x.sequence),line225(x.example.day.slice(5).split('-').reverse().join('/')+' '+clock(x.example.anchor),x.example.sequence,x.example.next));
  const meta=document.createElement('p');meta.textContent=fmt(x.history.n)+' ocorrências · '+fmt(x.history.days)+' dias · '+names.map((c,i)=>c+' '+pct(x.history.hits[0][i],x.history.n)).join(' · ');row.append(meta);
  const white=document.createElement('p');white.textContent='Branco acumulado: '+x.history.white4.map((k,i)=>(i+1)+' casa(s) '+pct(k,x.history.n)).join(' · ');row.append(white);
  const trial=x.trial;
  const p=document.createElement('p');p.textContent='Seleção em datas de treino: '+(trial.target===null?'sem líder':names[trial.target])+' · '+fmt(trial.train.n)+' amostras.';row.append(p);
  trial.reserved.forEach((b,i)=>{const q=trial.baseline[i],v=document.createElement('p');v.textContent='Reserva '+(i+1)+' ('+(i?ctx.secondReservedFrom:ctx.reservedFrom)+') · Cor '+(b.n&&b.k!==null?pct(b.k,b.n)+' ('+b.k+'/'+b.n+')':'—')+' · Número '+(b.n&&b.numberK!==null?pct(b.numberK,b.n):'—')+' · Referência do horário '+(q.n&&q.k!==null?pct(q.k,q.n)+' ('+q.k+'/'+q.n+')':'—');row.append(v);});
  el.append(row);
 }
}
let latestAudit233=null;const minuteSlots234=[];
function whiteAuditView233(a){
 latestAudit233=a;
 const meta=$('nx233-white-meta'),minutes=$('nx233-minutes'),details=$('nx233-white-details-body'),v=a?.selected?.all;
 const set=(id,value)=>{$('nx233-'+id).textContent=value;};
 set('white-next',v?.n?pct(v.white[0],v.n):'—');set('white-four',v?.n?pct(v.white[3],v.n):'—');
 meta.textContent=v?.n?a.selected.label+' · '+fmt(v.n)+' ocorr. · '+fmt(v.days)+' dias · '+fmt(v.white[0])+'/'+fmt(v.n)+' direta(s) · '+fmt(v.white[3])+'/'+fmt(v.n)+' até 4'+(v.n<30||v.days<8?' · amostra pequena':''):'Aguardando comparação';
 if(!a){minuteSlots234.forEach(({t,v})=>{setText234(t,'—');setText234(v,'Sem dados');});details.replaceChildren();details.dataset.signature='';return;}
 const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 if(!minuteSlots234.length)for(let j=0;j<4;j++){const e=document.createElement('span'),t=document.createElement('b'),v=document.createElement('small');e.append(t,v);minutes.append(e);minuteSlots234.push({t,v});}
 minuteSlots234.forEach(({t,v},i)=>{const x=a.minutes[i];setText234(t,x?hh(x.minute):'—');setText234(v,x?.n?pct(x.k,x.n)+' · '+x.k+'/'+x.n:'Sem dados');});
 if(!$('nx233-white-details').open)return;
 const sig=JSON.stringify(a);if(details.dataset.signature===sig)return;details.dataset.signature=sig;
 const paragraph=t=>{const el=document.createElement('p');el.textContent=t;return el;},title=t=>{const el=document.createElement('strong');el.textContent=t;return el;};
 const base=a.baseline.all,rows=[paragraph('Referência geral · branco direto '+pct(base.white[0],base.n)+' · até 4 '+pct(base.white[3],base.n)+' · '+fmt(base.n)+' formações. A comparação usa dias anteriores e quatro sucessoras confirmadas, sem preencher lacunas.')];
 rows.push(title('Pedras observadas antes do branco'));
 for(const l of a.predecessors){const top=l.counts.filter(x=>x.k>0).slice(0,3);rows.push(paragraph(l.distance+' pedra(s) antes · '+(top.length?top.map(x=>'nº '+x.number+': '+fmt(x.k)+'/'+fmt(x.n)+' ('+pct(x.k,x.n)+')').join(' · '):'sem dados')));}
 rows.push(title('Contextos testados · '+a.configurations+' comparações aplicáveis'));
 for(const x of a.comparisons){const v=x.all,el=document.createElement('div');el.className='nx230-method';el.append(title(x.label),paragraph(fmt(v.n)+' ocorr. · '+fmt(v.days)+' dias · '+names.map((c,i)=>c+' '+pct(v.colors[i],v.n)).join(' · ')),paragraph('Branco '+v.white.map((k,i)=>(i+1)+' casa(s): '+pct(k,v.n)).join(' · ')));
  const b=x.blocks;
  el.append(paragraph('Amostras sem sobreposição · treino '+fmt(b[0].n)+' · reservas '+b.slice(1).map(y=>fmt(y.n)).join(' / ')+' · branco até 4 nas reservas: '+b.slice(1).map(y=>pct(y.white[3],y.n)+' ('+y.white[3]+'/'+y.n+')').join(' / ')));
  if(x.trainColor!==null)el.append(paragraph('Líder do treino '+names[x.trainColor]+(x.trainNumber!==null?' · nº '+x.trainNumber:'')+' · cor nas reservas '+b.slice(1).map(y=>pct(y.colors[x.trainColor],y.n)).join(' / ')+(x.trainNumber!==null?' · número '+b.slice(1).map(y=>pct(y.first[x.trainNumber],y.n)).join(' / '):'')));
  if(x.whiteExample){const ex=x.whiteExample;el.append(paragraph('Exemplo com branco (não representa todos os casos) · '+ex.day.slice(5).split('-').reverse().join('/')+' '+clock(ex.anchor)),line225('Formação',ex.sequence),line225('Depois',ex.after));}
  rows.push(el);
 }
 details.replaceChildren(...rows);
}
function review234(r){
 const q=r.colorReview234;
 setText234($('nx234-review-status'),!q?'Sem dados':q.accepted?'Modelo com melhora retrospectiva':'Sem melhora consistente validada');
 setText234($('nx234-review-score'),q?fmt(q.methods)+' contextos · '+q.trainDays+' dias treino / '+q.selectDays+' seleção / '+q.testDays+' teste'+(q.holdout?' · Brier '+q.holdout.brier.toFixed(4)+' vs '+q.holdout.baseline.toFixed(4):''):'');
 const el=$('nx234-model-body');if(!$('nx234-model-details').open||!q)return;
 const sig=JSON.stringify(q);if(el.dataset.signature===sig)return;el.dataset.signature=sig;
 const node=t=>{const e=document.createElement('p');e.textContent=t;return e;};
 const rows=[node('Seleção em datas anteriores e teste final separado. Brier menor é melhor. Nenhum contexto é escolhido pela maior porcentagem histórica.'),node(q.candidate?'Método escolhido antes do teste final: '+q.candidate:'Nenhum método passou os critérios no período de seleção.')];
 if(q.holdout){const h=q.holdout;rows.push(node('Teste final: '+fmt(h.n)+' rodadas · '+h.wins+'/'+h.days+' dias melhores · cor '+pct(h.correct,h.n)+' vs '+pct(h.baseCorrect,h.n)+' referência · número '+pct(h.numCorrect,h.n)+' vs '+pct(h.numBase,h.n)));}
 if(q.current){const c=q.current;rows.push(node('Contexto atual · '+c.label+' · '+fmt(c.n)+' ocorrências · '+fmt(c.days)+' dias · estimativas calibradas (não garantias): '+names.map((name,i)=>name+' '+fmtP(c.probabilities[i]*100)).join(' · ')));}
 for(const c of q.checks)rows.push(node(c.method+' · Brier '+(c.brier===null?'—':c.brier.toFixed(4))+' / referência '+(c.baseline===null?'—':c.baseline.toFixed(4))+' · cobertura '+fmtP(c.coverage*100)+' · dias melhores '+c.wins+'/'+c.days));
 el.replaceChildren(...rows);
}
function side234(r,leader,displayNum,nums,percentage,target){
 const side=$('nx234-side'),stone=$('nx234-side-stone');side.dataset.c=leader===null?'none':String(leader);stone.dataset.c=side.dataset.c;
 // Always mirror the same current analysis; never put a predicted stone into the history.
 setText234(stone,displayNum!==null?displayNum:leader===null?'—':leader===0?'L':leader===1?'P':'0');
 setText234($('nx234-side-color'),leader===null?'Sem líder':names[leader]);
 setText234($('nx234-side-pct'),percentage);
 setText234($('nx234-side-number'),displayNum!==null?'Nº '+displayNum:nums.length>1&&nums[0].k===nums[1].k?'Empate de números':'Sem líder numérico');
 setText234($('nx234-side-time'),'Após '+r.head.number+' · '+clock(r.head.minute));
 setText234($('nx234-side-note'),target!==null?'Validação histórica · não é resultado':'Frequência histórica · não é resultado');
 side.dataset.highlight=target!==null?'validated':'observed';
}
function draw(r){
 result=r;ready=true;status('Histórico atualizado','ready');
 put('anchor','Pedra '+r.head.number+' às '+clock(r.head.minute)+' · '+fmt(r.days)+' dias analisados');
 const vs=r.color,e=r.estimates?.color,f=r.estimates?.number;
 const target=e&&vs?.stability?.validated===true&&e.method===vs.method&&Number.isInteger(e.target)&&e.target>=0&&e.target<=2&&e.n>=40&&e.k>=0&&e.k<=e.n&&fresh(head,90)?e.target:null;
 const number=target!==null&&f?.validated&&f.method===vs.method&&JSON.stringify(f.sequence)===JSON.stringify(vs.sequence)&&Number.isInteger(f.number)&&f.number>=0&&f.number<=14&&color(f.number)===target&&f.n>=40&&f.k>=0&&f.k<=f.n?f.number:null;
 const c234=r.colorReview234?.current,cohort234=r.colorReview234?.accepted&&c234?{method:'review234',label:c234.label,sequence:c234.sequence,history:{n:c234.n,days:c234.days,first:c234.first,hits:[c234.counts]}}:null;
 const s=(target!==null?vs:cohort234||r.leader231||r.leader230||r.clockLeader?.selected)||vs||r.patterns?.find(x=>x.method==='color')||r.patterns?.[0],v=s?.history,counts=v?.hits?.[0],n=v?.n||0,values=percentages(counts,n);
 let observed=null;if(values){const max=Math.max(...counts),leaders=counts.flatMap((x,i)=>x===max?[i]:[]);if(leaders.length===1)observed=leaders[0];}
 const leader=target!==null?target:observed,descriptive=target===null&&observed!==null;
 const frequencyValid=Array.isArray(v?.first)&&v.first.length===15&&v.first.every(k=>Number.isInteger(k)&&k>=0)&&v.first.reduce((a,b)=>a+b,0)===n&&[0,1,2].every(c=>v.first.reduce((sum,k,i)=>sum+(color(i)===c?k:0),0)===counts?.[c]);
 const nums=leader!==null&&frequencyValid?v.first.map((k,i)=>({i,k})).filter(x=>color(x.i)===leader&&x.k>0).sort((a,b)=>b.k-a.k||a.i-b.i):[];
 const observedNumber=nums.length&&(nums.length===1||nums[0].k>nums[1].k)?nums[0].i:null;
 const displayNum=number!==null?number:observedNumber;
 const limited=s?.limited===true||n<30||(v?.days||0)<8;
 const card=$('nx223-cor'),tile=$('nx223-number');
 card.dataset.c=leader===null?'none':String(leader);$('nx233-color-stone').textContent=leader===null?'—':leader===0?'L':leader===1?'P':'0';card.dataset.highlight=target!==null?'validated':descriptive?'observed':'none';
 put('color-name',leader===null?(values?'Empate histórico':'Sem amostra'):names[leader]);
 put('color-pct',target!==null?pct(e.k,e.n):descriptive?pct(counts[observed],n):'—');
 put('color-label',target!==null?'Validação retrospectiva':limited?'Amostra pequena':'Frequência histórica');
 $('nx231-hero-label').textContent=target!==null?'Pode sair:':observed!==null?'Mais observada:':'Sem líder';
 put225('observed',values?(observed===null?'Empate histórico':'Mais observada: '+names[observed]+' '+fmtP(values[observed])):'Sem amostra histórica');
 tape('color',s?.sequence,s?.label);
 for(let i=0;i<3;i++){put('pct'+i,values?fmtP(values[i]):'—');barHeight233('nx223-bar'+i,values?counts[i]/n*100:0);width('nx224-stack'+i,values?counts[i]/n*100:0);}
 tile.dataset.c=displayNum===null?'none':String(color(displayNum));tile.dataset.highlight=number===null?'none':'validated';
 if(displayNum===0){if(tile.dataset.white!=='1'){const img=document.createElement('img');img.src='/nexo-v216-blitz-white.png';img.alt='0 · Branco';tile.replaceChildren(img);tile.dataset.white='1';}}
 else{if(tile.dataset.white==='1'){tile.replaceChildren();tile.dataset.white='0';}put('number',displayNum===null?'—':displayNum);}
 put('number-pct',number!==null?pct(f.k,f.n):displayNum!==null?pct(v.first[displayNum],counts[leader]):'—');
 put('number-label',number!==null?'Possível número':displayNum!==null?'Nº observado':nums.length>1&&nums[0].k===nums[1].k?'Empate numérico':'Sem líder numérico');
 put225('number-method',number!==null?(f.label||'Formação do número')+' · '+fmt(f.k)+'/'+fmt(f.n)+' no período reservado':'Números dentro da cor; frequência entre rodadas dessa cor, não chance absoluta.');
 put('sample',values?fmt(n)+' ocorrências · '+fmt(v.days)+' dias anteriores'+(target===null?' · sem vantagem validada':' · reserva '+fmt(e.k)+'/'+fmt(e.n)):'Sem amostra histórica suficiente');
 put225('methods',fmt(r.methods)+' métodos · '+fmt(r.configurations)+' combinações');
 const examples=[s,...(r.patterns||[]),...(r.context231?.patterns||[])].filter(x=>x?.example&&x.sequence?.length);
 example225('nx225-example',examples.filter((x,i)=>examples.findIndex(y=>y.sequence.join(',')===x.sequence.join(',')&&y.example.sequence.join(',')===x.example.sequence.join(',')&&y.example.next===x.example.next)===i).slice(0,3));
 numBars(frequencyValid?v.first:null,n,leader,'Números dentro da cor');
 whiteAuditView233(r.whiteAudit233);contextView231(r);
 $('nx227-history').textContent=values?names.map((name,i)=>name+' '+fmtP(values[i])+' ('+fmt(counts[i])+'/'+fmt(n)+')').join(' · '):'Ainda sem formação comparável';
 const blocks=vs?.stability?.blocks;
 $('nx227-proof').textContent=target!==null&&blocks?'Validação: '+blocks.map(b=>fmt(b.k)+'/'+fmt(b.n)+' em '+b.days+' dias').join(' + '):limited?'Amostra pequena: frequência observada, não previsão.':'Líder da formação comparada; vantagem preditiva não validada.';
 const exact=r.clockLeader?.exact,xn=exact?.history?.n||0,xc=exact?.history?.hits?.[0],xp=percentages(xc,xn);
 $('nx229-clock-ref').textContent=xp?'Mesmo nº '+r.head.number+' às '+clock(r.head.minute)+' em '+fmt(exact.history.days)+' dia(s): '+names.map((name,i)=>name+' '+fmtP(xp[i])).join(' · ')+' ('+fmt(xn)+' ocorr.) · observação':'Sem ocorrência anterior do mesmo número e horário registrada.';
 
 advanced230(r);
 if(target!==null&&fresh(head,90)&&(!pending||pending.seq!==head.seq))pending={seq:head.seq,minute:head.minute_epoch,shown:Date.now()/1000,c:target,n:number};
 if(target===null&&observed!==null&&fresh(head,90)&&pendingObserved?.seq!==head.seq)pendingObserved={seq:head.seq,minute:head.minute_epoch,shown:Date.now()/1000,c:observed,n:observedNumber};
 review234(r);side234(r,leader,displayNum,nums,target!==null?pct(e.k,e.n):descriptive?pct(counts[observed],n):'—',target);paintFlow(r,target);white();refresh();
}
function start(){
 if(!worker){try{worker=new Worker('/nexo-analysis-worker-v234.js?v=234',{type:'module'});worker.onmessage=e=>{
  if(!enabled)return;const d=e.data;if(d.type==='head-discovered'){updateHead(d.head);return;}if(d.type==='progress'&&!result){status('Carregando '+d.done+'/'+d.total,'pending');return;}
  if(d.headKey!==expected)return;
  if((d.type==='analysis'||d.type==='current')&&d.result?.version===234&&key({seq:d.result.head.seq,number:d.result.head.number,minute_epoch:d.result.head.minute})===expected){draw(d.result);}
  else if(d.type==='error'){ready=false;pending=null;status(d.message,'pending');put('anchor',previous());white();}
 };worker.onerror=()=>{ready=false;pending=null;status('Análise indisponível','stale');white();};}catch{status('Análise indisponível','stale');return;}}
 worker.postMessage({type:'start'});const snapshot=window.NexoAnalysisHead223;if(valid(snapshot))updateHead(snapshot);
}
function sync(){
 const visible=!history.hidden&&history.dataset.nexoGame==='blitz-double';panel.hidden=!visible;$('nx234-side').hidden=!visible;$('nx234-history-layout').dataset.analytics=visible?'1':'0';
 paused=window.NexoPause137?.paused?.()??paused;const run=visible&&(!document.hidden||canBackground())&&!paused;if(run===enabled){if(run)worker?.postMessage({type:'background',enabled:document.hidden&&canBackground()});return;}
 enabled=run;ready=false;pending=null;
 if(run){status('Sincronizando…','pending');put('anchor',previous());start();worker?.postMessage({type:'background',enabled:document.hidden&&canBackground()});interval=setInterval(refresh,1000);}
 else{worker?.postMessage({type:'stop'});if(interval!==null)clearInterval(interval);interval=null;status('Histórico pausado','stale');put('anchor',previous());white();}
}
window.addEventListener('nexo:history-head-v223',e=>updateHead(e.detail));
window.addEventListener('nexo:history-pause-v223',e=>{paused=e.detail?.paused===true;sync();});
new MutationObserver(sync).observe(history,{attributes:true,attributeFilter:['hidden','data-nexo-game']});
$('nx230-details').ontoggle=()=>{if(result&&$('nx230-details').open)advanced230(result);};
$('nx231-context').ontoggle=()=>{if(result&&$('nx231-context').open)contextView231(result);};
$('nx234-model-details').ontoggle=()=>{if(result&&$('nx234-model-details').open)review234(result);};
$('nx233-white-details').ontoggle=()=>{if($('nx233-white-details').open)whiteAuditView233(latestAudit233);};
$('nx228-alert').onclick=toggleAlert;paintAlert();document.addEventListener('visibilitychange',sync);sync();
})();
