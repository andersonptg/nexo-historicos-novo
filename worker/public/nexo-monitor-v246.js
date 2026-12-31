import {color240,headKey240,fresh240,validHead240,local240} from './nexo-monitor-core-v241.js?v=241';
import {createSlot246} from './nexo-next-slot-v246.js?v=246';
import {projectContext250,referenceContext250} from './nexo-context-v250.js?v=251';
import {projectCores249} from './nexo-cores-v249.js?v=251';
import {reference246,distribution246} from './nexo-reference-v246.js?v=246';
const el=id=>document.getElementById(id),panel=el('nx240'),history=el('n67-history');
if(panel&&history){
 const slot=createSlot246(document);window.NexoNext243=slot;
 const names=['Laranja','Preto','Branco'],fmt=n=>Number(n).toLocaleString('pt-BR'),pct=(k,n)=>n?(100*k/n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'—';
 const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const fresh=h=>fresh240(h,Date.now())&&Date.now()/1000-h.minute_epoch<=95;
 let head=null,last=null,mode='auto',generation=0,abort=null,timer=null,paused=false,active=false,attempt=0;
 const put=(k,v)=>{const n=el('nx240-'+k),s=String(v);if(n.textContent!==s)n.textContent=s;};
 const mark=(text,state)=>{put('marker',text);el('nx240-marker').dataset.state=state;};
 const stone=n=>{const e=document.createElement('span');e.className='nx240-stone';e.dataset.color=String(color240(n));e.setAttribute('aria-label',n+' '+names[color240(n)]);if(n===0){const img=document.createElement('img');img.src='/nexo-v216-blitz-white.png';img.alt='0';e.append(img);}else{const c=document.createElement('b');c.textContent=String(n);e.append(c);}return e;};
 function tape(nums){const e=el('nx240-tape'),sig=nums.join(',');if(e.dataset.key!==sig){e.dataset.key=sig;e.dataset.count=String(nums.length);e.replaceChildren(...nums.map(stone));}}
 function target(v){const e=el('nx240-target'),sig=v?[v.target,v.number??''].join(':'):'';e.dataset.color=v?String(v.target):'';e.dataset.validated=v?.validated?'1':'0';if(e.dataset.key===sig)return;e.dataset.key=sig;
  if(v&&v.number!==null)e.replaceChildren(stone(v.number));else if(v){const b=document.createElement('span');b.className='nx240-stone';b.dataset.color=String(v.target);b.textContent=v.target===0?'L':v.target===1?'P':'B';e.replaceChildren(b);}else e.textContent='—';}
 function state(s){put('status',s);}
 function suspended(s){slot.clear();clearChart();state(s);panel.dataset.state='waiting';mark('—','idle');put('marker-info',s);}
 function visible(){return !history.hidden&&history.dataset.nexoGame==='blitz-double';}
 function enabled(){return visible()&&!document.hidden&&!paused&&!el('n67-date')?.value&&el('nx137-pause')?.getAttribute('aria-pressed')!=='true';}
 function cancel(){generation++;if(timer!==null){clearTimeout(timer);timer=null;}abort?.abort();abort=null;}
 function sync(){
  panel.hidden=!visible();el('nx240-track').hidden=!visible();const on=enabled();
  if(!on){if(active){cancel();}active=false;if(visible())suspended('Acompanhamento pausado');return;}
  if(!active){active=true;head=null;last=null;state('Aguardando histórico');}
  const h=window.NexoAnalysisHead223;if(validHead240(h))adopt(h);
 }
 function adopt(h){
  if(!active||!validHead240(h)||head&&h.seq<head.seq)return;
  if(head&&h.seq===head.seq&&headKey240(h)!==headKey240(head)){last=null;}
  if(headKey240(h)===headKey240(head))return;
  head=h;cancel();attempt=0;
  if(!fresh(h)){suspended('Histórico atrasado');return;}
  slot.clear();clearChart();panel.dataset.state='waiting';state(last?'Atualizando · aguardando referência atual':'Sincronizando com o servidor');
  mark('Atualizando','idle');put('marker-info','Conferindo a rodada confirmada');
  void request(generation,headKey240(head));
 }
 function observed(k){return k?.n?pct(k.hit,k.n):'—';}
 const chartColors=el('nx243-colors'),chartNumbers=el('nx243-numbers');
 const isContext250=d=>typeof d?.method==='string'&&/^Contexto V25[01]/.test(d.method);
 const fmtP=p=>Number.isFinite(p)?pct(p,1):'—';
 const colorPct=p=>Number.isFinite(p)?(p*100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%':'—';
 function clearChart(){
  if(chartColors)chartColors.dataset.stale='1';if(chartNumbers)chartNumbers.dataset.stale='1';
  el('nx244-spotlight').dataset.stale='1';const lead=el('nx244-leader'),tile=el('nx244-leader-stone');
  lead.dataset.color='';lead.dataset.validated='0';tile.dataset.key='';tile.textContent='—';
  el('nx246-leader-color').textContent='Atualizando';el('nx246-leader-color-pct').textContent='—';
  el('nx246-leader-label').textContent='Número da referência · próxima rodada';el('nx244-leader-name').textContent='—';el('nx244-leader-pct').textContent='—';el('nx244-leader-bar').style.width='0%';el('nx244-leader-note').textContent='Aguardando a rodada atual';
  el('nx244-white').dataset.active='0';el('nx244-white-name').textContent='Atualizando';el('nx244-white-pct').textContent='—';el('nx244-white-bar').style.width='0%';el('nx244-white-note').textContent='Aguardando janela atual';
  target(null);put('title','Atualizando');put('direct','—');put('number','—');put('total','—');put('number-method','Aguardando referência da rodada');put('validation','Aguardando dados da rodada atual');
  put('chart-caption','Dados anteriores · aguardando a rodada atual');
 }
 function chart(d,ref){
  const dist=distribution246(d);if(!dist){chartColors.replaceChildren();chartNumbers.replaceChildren();return;}
  const a=dist.colors,ps=dist.numbers,max=Math.max(.1,Math.ceil(Math.max(...ps)*20)/20);
  const colors=a.map((p,i)=>{const box=document.createElement('div'),name=document.createElement('span'),value=document.createElement('b'),track=document.createElement('span'),bar=document.createElement('i');box.className='nx243-color-row';box.dataset.color=String(i);box.dataset.selected=ref?.target===i?'1':'0';name.textContent=names[i];value.textContent=colorPct(p);track.className='nx243-track';bar.style.width=(p*100)+'%';track.append(bar);box.append(name,value,track);return box;});
  const nums=ps.map((p,i)=>{const box=document.createElement('div'),val=document.createElement('small'),track=document.createElement('span'),bar=document.createElement('i'),name=document.createElement('b');box.className='nx243-number-col';box.dataset.color=String(color240(i));box.dataset.selected=ref?.number===i?'1':'0';val.textContent=fmtP(p);name.textContent=String(i);track.className='nx243-num-track';bar.style.height=(p/max*100)+'%';track.append(bar);box.append(val,track,name);return box;});
  chartColors.replaceChildren(...colors);chartNumbers.replaceChildren(...nums);chartColors.dataset.stale='0';chartNumbers.dataset.stale='0';
  put('chart-caption',(d.baseline?'Frequência geral de treino':isContext250(d)?'Frequência contextual ajustada':'Estimativa do modelo')+' · '+d.method+(ref?.validated?' · evidência histórica validada':' · sem vantagem validada')+' · escala das pedras 0–'+fmtP(max));
 }
 function spotlight(r,ref){
  const valid=!!distribution246(r.learner243?.distribution),k=ref?.number??null,lead=el('nx244-leader'),tile=el('nx244-leader-stone');
  const sig=k===null?'':String(k);
  if(tile.dataset.key!==sig){tile.dataset.key=sig;if(k===null)tile.textContent='—';else tile.replaceChildren(stone(k));}
  lead.dataset.color=ref?String(ref.target):'';lead.dataset.validated=ref?.validated?'1':'0';
  el('nx246-leader-color').textContent=ref?(ref.window?'Branco · próxima':names[ref.target]):'Sem referência';
  el('nx246-leader-color-pct').textContent=ref?colorPct(ref.estimate):'—';
  el('nx246-leader-label').textContent=ref?.window?'Número 0 · próxima rodada':'Número da cor · próxima rodada';
  el('nx244-leader-name').textContent=k!==null?String(k)+' · '+names[ref.target]:ref?'Sem líder único':valid?'Sem referência':'Sem estimativa';
  el('nx244-leader-pct').textContent=k!==null?colorPct(ref.numberEstimate):'—';el('nx244-leader-bar').style.width=(k!==null?100*ref.numberEstimate:0)+'%';
  el('nx244-leader-note').textContent=!ref?'Nenhum número indicado nesta rodada':ref.window?'Janela observada, não é previsão certa':ref.number===null?'Empate entre números da cor':ref.numberValidated?'Número com evidência histórica':ref.weakNumber?'Números muito próximos · referência descritiva':'Sem vantagem validada · próxima rodada';
  const b=r.boundary244,w=b?.window,rule=w?.rule||b?.eleven,obs=rule?.observed,rem=w?.remaining,rate=w?rem?.rate:obs?.n?obs.hits[2]/obs.n:null;
  el('nx244-white').dataset.active=w?'1':'0';
  el('nx244-white-label').textContent=w?'Branco · janela '+(w.elapsed+1)+' de 3':'Branco · até 3 após o 11';
  el('nx244-white-name').textContent=w?(rule?.label?.startsWith('4 … 11')?'4 … 11':'Após 11'):r.fastPartial253?'Análise independente pendente':'Aguardando 11';
  el('nx244-white-pct').textContent=fmtP(rate);el('nx244-white-bar').style.width=(Number.isFinite(rate)?100*rate:0)+'%';
  const count=w?rem:obs?.n?{n:obs.n,hit:obs.hits[2]}:null;
  el('nx244-white-note').textContent=(count?.n?fmt(count.hit)+'/'+fmt(count.n)+(w&&w.elapsed?' · restantes':' · histórico'):'Sem amostra')+' · '+(rule?.validated?'evidência histórica':'sem vantagem validada');
  const profile=b?.profile,lines=[];
  for(const item of [profile,b?.eleven,b?.opener]){
   if(!item)continue;const a=item.observed,t=item.test,ref=item.reference;
   lines.push(item.label+' · '+fmt(a.n)+' janelas · branco até 3 '+pct(a.hits[2],a.n)+' · outras pedras da cor '+pct(ref.hits[2],ref.n)+' · teste reservado '+pct(t.hits[2],t.n)+(item.validated?' · evidência histórica':' · sem vantagem validada')+(item.leader?' · número mais frequente no treino '+item.leader.number+' ('+fmtP(item.leader.estimate)+')':''));
  }
  el('nx244-boundary-info').textContent=lines.join('\n')||'Aguardando dias suficientes.';
  const a=b?.audit,last=b?.last;
  el('nx244-window-audit').textContent=r.fastPartial253?'Aguardando análise independente do Branco.':'Janelas ao vivo: '+(a?.n??0)+' conferidas · '+(a?.hit??0)+' com branco · '+(a?.miss??0)+' sem branco · '+(a?.canceled??0)+' canceladas'+(last?' · última: '+(last.status==='seen'?'branco na '+last.house+'ª casa':last.status==='expired'?'fechada sem branco':'cancelada'):'');
  el('nx244-spotlight').dataset.stale=valid?'0':'1';
 }
 function render(r){
  const original=r,whiteRef=reference246(original,mode);
  const whiteMode=mode==='white'||(mode==='auto'&&whiteRef?.target===2);
  const model=original.cores249,context=original.context250||{state:'sem-contexto',rows:0,evidence:[]},contextView=!whiteMode&&Object.prototype.hasOwnProperty.call(original,'context250')&&!model?.ready,projected=contextView?projectContext250(original):projectCores249(original);
  if(!whiteMode)r=projected||{...original,learner243:null};
  const learn=r.learner243,w=r.white,d=learn?.distribution,ref=whiteMode?whiteRef:contextView?referenceContext250(original):reference246(r,'color'),v=ref?.model;
  tape(ref?.sequence?.length?ref.sequence:r.tail||[]);target(ref);
  slot.update(r.head,ref);chart(d,ref);spotlight(r,ref);panel.dataset.state='ready';
  put('status','Atualizado · '+time(local240(r.head.minute_epoch).minute)+' · #'+r.head.seq+(original.fastPartial253?' · Cores':''));
  put('title',ref?names[ref.target]+(ref.window?' · observação da janela':ref.validated?' · evidência histórica':' · referência histórica'):'Sem referência única');
  put('kind',ref?.window?'Janela de até 3 rodadas · estimativa abaixo é da próxima':'Próxima rodada');
  put('method',ref?.method||'Aguardando referência');
  put('direct',colorPct(ref?.estimate));put('horizon-label','Acerto no teste reservado');put('total',observed(v?.test));
  put('number',ref?.number!==null&&ref?.number!==undefined?String(ref.number)+' · '+colorPct(ref.numberEstimate):'—');
  put('number-method',ref?.number!==null&&ref?.number!==undefined?(ref.numberValidated?'Evidência histórica, não garantia':'Da mesma cor · sem vantagem validada'):'Sem líder numérico único');
  put('sample',contextView?(fmt(context.rows)+' transições observadas · '+context.evidence.length+' famílias · '+context.evidence.map(x=>x.method+' ('+fmt(x.support)+')').join(' | ')):v?fmt(v.test?.n||0)+' ocorrências no critério · '+learn.methods+' métodos · '+learn.trainingDays+' dias de treino / '+learn.testDays+' de teste':ref?.window?'Janela histórica independente da próxima rodada':'Aguardando histórico suficiente para treino e teste');
  put('validation',!whiteMode?(model?.ready?'Modelo validado · evidência histórica e ao vivo; não é garantia':contextView?(context.state==='sem-lider-claro'?'Empate real ou líder branco · Cores sem referência única':context.state==='sem-contexto'?'Sem contexto suficiente':context.state==='referencia-proxima'?'V251 · diferença '+(100*context.marginColor).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' p.p. entre cores · sem vantagem validada':'V251 · frequência contextual, sem vantagem validada'):model?.historicalEligible?'Validação ao vivo ('+(model.prospective?.color?.n||0)+'/100 mínimos) · sem envio':'Sem vantagem validada'):ref?.window?'Observação de branco em até 3 casas; não é certeza.':v?.prospectiveBlocked?'Método suspenso · desempenho ao vivo abaixo da referência':ref?.validated?'Vantagem retrospectiva · não é garantia':'Sem vantagem validada · referência descritiva');
  if(w?.weekly){const week=w.weekly,prior=week.sameDay,current=week.current.at(-1);
   put('weekly','Branco · '+time(local240(r.head.minute_epoch).minute)+' · semana anterior: '+(prior?prior.exact+' branco(s) / '+prior.recorded+' pedras':'sem dados')+' · hoje: '+(current?.exact??0)+' branco(s) / '+(current?.recorded??0)+' pedras');
   put('weekly-detail','Mesmo dia da semana: '+week.exactDays+'/'+week.comparableDays+' datas com branco no minuto exato. Margem ±1 min · '+week.repeatPairs+' pares de datas repetidas.');
  }else{put('weekly','Branco · aguardando análise independente');put('weekly-detail','Referência rápida de Cores não substitui o Branco.');}
  const a=whiteMode?r.audit246:contextView?original.auditContext250:(original.audit249?{...original.audit249,color:original.audit249.allColor,number:original.audit249.allNumber}:null),prev=a?.last,priorAudit=original.audit243,byMethod=a?.methods?.[r.learner243?.color?.methodId];
  const metric=k=>k?.n?fmt(k.hit)+'/'+fmt(k.n)+' ('+observed(k)+')':'—';
  put('audit','Conferência ao vivo · cor '+metric(a?.color)+' · número da cor '+metric(a?.number));
  el('nx246-audit-prior').textContent='Conferências V243 preservadas · cor '+metric(priorAudit?.color)+' · número geral (não restrito à cor) '+metric(priorAudit?.number)+' · branco '+metric(priorAudit?.white)+(byMethod?' · Método atual: cor '+metric(byMethod.color)+' · número '+metric(byMethod.number):'');
  put('audit-recent',a?.recent?.length?a.recent.slice(-8).reverse().map(x=>'#'+x.source+' → '+x.actual+' · cor '+(names[x.expectedColor]||'—')+(x.color?' ✓':' ×')+' · número da cor '+(x.expectedNumber===null?'—':x.expectedNumber+(x.number?' ✓':' ×'))+(x.method?' · '+x.method:'')).join('\n'):whiteMode?'Aguardando conferências da referência V246.':'Aguardando conferências V249.');
  if(prev){mark('Rodada conferida','done');put('marker-info','Cores · saiu '+prev.actual+' · cor '+(names[prev.expectedColor]||'—')+(prev.color?' ✓':' ×')+' · número '+(prev.expectedNumber===null?'—':prev.expectedNumber+(prev.number?' ✓':' ×')));}
  else{mark('Nova análise','idle');put('marker-info',whiteMode?'Aguardando primeira conferência V246.':'Aguardando primeira conferência V249.');}

 }
 function receive(r){last=r;render(r);}
 async function request(pass,key){
  if(!active||generation!==pass||headKey240(head)!==key||!fresh(head))return;
  const ac=new AbortController();abort=ac;const timeout=setTimeout(()=>ac.abort(),4000);
  try{
   const res=await fetch('/api/monitor-v241',{cache:'no-store',signal:ac.signal});
   const data=res.ok?await res.json():null,r=data?.result;
   if(!active||generation!==pass||headKey240(head)!==key)return;
   if(data?.version===241&&data.modelVersion===243&&data.boundaryVersion===244&&data.coresVersion===249&&r?.boundary244&&r?.white&&r.tracking&&headKey240(r.head)===key&&fresh(head)){attempt=0;receive(r);return;}
   // The independent Cores projection may finish before the full monitor.
   // Keep polling the complete projection for White and validated metrics.
   if(mode!=='white'){
    if(!last?.fastPartial253||headKey240(last.head)!==key){
     const quick=await fetch('/api/cores-context-v253',{cache:'no-store',signal:ac.signal});
     const q=quick.ok?await quick.json():null,x=q?.result;
     if(!active||generation!==pass||headKey240(head)!==key)return;
     if(q?.transportVersion===253&&q.contextVersion===251&&q.partial===true&&x?.context250?.version===250&&x.tracking&&headKey240(x.head)===key&&fresh(head)){attempt=0;receive({...x,fastPartial253:true});}
    }
   }
   if(!last?.fastPartial253||headKey240(last.head)!==key||mode==='white')state(last?'Atualizando · aguardando referência atual':'Preparando índice no servidor');
  }catch{if(generation===pass&&(!last?.fastPartial253||headKey240(last.head)!==key||mode==='white'))state(last?'Sincronizando · aguardando referência atual':'Sincronizando com o servidor');}
  finally{clearTimeout(timeout);if(abort===ac)abort=null;}
  if(active&&generation===pass&&fresh(head)){const delay=Math.min(1800,450+attempt++*250);timer=setTimeout(()=>{timer=null;void request(pass,key);},delay);}
 }
 panel.querySelectorAll('[data-nx240-mode]').forEach(b=>b.addEventListener('click',()=>{const m=b.dataset.nx240Mode;if(m===mode)return;mode=m;panel.querySelectorAll('[data-nx240-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(active&&last&&fresh(head)&&headKey240(last.head)===headKey240(head)){render(last);}}));
 window.addEventListener('nexo:history-head-v223',e=>{sync();adopt(e.detail);});
 window.addEventListener('nexo:history-pause-v223',e=>{paused=e.detail?.paused===true;sync();});
 new MutationObserver(()=>{paused=el('nx137-pause')?.getAttribute('aria-pressed')==='true';sync();}).observe(history,{attributes:true,attributeFilter:['hidden','data-nexo-game']});
 el('n67-date')?.addEventListener('change',()=>setTimeout(sync,0));el('nx6-reset')?.addEventListener('click',()=>setTimeout(sync,0));
 document.addEventListener('visibilitychange',sync);
 setInterval(()=>{sync();if(active&&head&&!fresh(head)){cancel();suspended('Histórico atrasado');}},1500);
 sync();
}
