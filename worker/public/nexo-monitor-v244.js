import {color240,headKey240,fresh240,validHead240,local240} from './nexo-monitor-core-v241.js?v=241';
import {createSlot244} from './nexo-next-slot-v244.js?v=244';
const el=id=>document.getElementById(id),panel=el('nx240'),history=el('n67-history');
if(panel&&history){
 const slot=createSlot244(document);window.NexoNext243=slot;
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
  slot.clear();clearChart();panel.dataset.state='waiting';state(last?'Atualizando · referência anterior':'Sincronizando com o servidor');
  mark('Atualizando','idle');put('marker-info','Conferindo a rodada confirmada');
  void request(generation,headKey240(head));
 }
 function choice(r){return mode==='white'?'white':mode==='color'?'color':r.learner243?.white?.validated?'white':'color';}
 function observed(k){return k?.n?pct(k.hit,k.n):'—';}
 const chartColors=el('nx243-colors'),chartNumbers=el('nx243-numbers');
 const fmtP=p=>Number.isFinite(p)?pct(p,1):'—';
 function clearChart(){if(chartColors)chartColors.dataset.stale='1';if(chartNumbers)chartNumbers.dataset.stale='1';el('nx244-spotlight').dataset.stale='1';el('nx244-leader-name').textContent='Atualizando';el('nx244-white-name').textContent='Atualizando';put('chart-caption','Aguardando distribuição da rodada');}
 function chart(d,v){
  if(!d||d.numbers?.length!==15||d.colors?.length!==3||!d.numbers.every(x=>Number.isFinite(x)&&x>=0&&x<=1)){clearChart();chartColors.replaceChildren();chartNumbers.replaceChildren();return;}
  const a=d.colors,ps=d.numbers,max=Math.max(.1,Math.ceil(Math.max(...ps)*20)/20);
  const colors=a.map((p,i)=>{const box=document.createElement('div'),name=document.createElement('span'),value=document.createElement('b'),track=document.createElement('span'),bar=document.createElement('i');box.className='nx243-color-row';box.dataset.color=String(i);name.textContent=names[i];value.textContent=fmtP(p);track.className='nx243-track';bar.style.width=(p*100)+'%';track.append(bar);box.append(name,value,track);return box;});
  const nums=ps.map((p,i)=>{const box=document.createElement('div'),val=document.createElement('small'),track=document.createElement('span'),bar=document.createElement('i'),name=document.createElement('b');box.className='nx243-number-col';box.dataset.color=String(color240(i));val.textContent=fmtP(p);name.textContent=String(i);track.className='nx243-num-track';bar.style.height=(p/max*100)+'%';track.append(bar);box.append(val,track,name);return box;});
  chartColors.replaceChildren(...colors);chartNumbers.replaceChildren(...nums);chartColors.dataset.stale='0';chartNumbers.dataset.stale='0';
  put('chart-caption',(d.baseline?'Frequência geral de treino':'Estimativa do modelo')+' · '+d.method+(v?.validated?' · evidência histórica validada':' · sem vantagem validada')+' · escala das pedras 0–'+fmtP(max));
 }
 function spotlight(r){
  const d=r.learner243?.distribution,ps=d?.numbers,n=r.learner243?.number,lead=el('nx244-leader'),tile=el('nx244-leader-stone'),valid=Array.isArray(ps)&&ps.length===15&&ps.every(x=>Number.isFinite(x)&&x>=0&&x<=1),max=valid?Math.max(...ps):null;
  const leaders=valid?ps.map((p,i)=>Math.abs(p-max)<1e-10?i:null).filter(x=>x!==null):[],k=leaders.length===1?leaders[0]:null;
  const sig=k===null?'':String(k);
  if(tile.dataset.key!==sig){tile.dataset.key=sig;if(k===null)tile.textContent='—';else tile.replaceChildren(stone(k));}
  lead.dataset.color=k===null?'':String(color240(k));lead.dataset.validated=k!==null&&n?.target===k&&n.validated?'1':'0';
  el('nx244-leader-name').textContent=k!==null?String(k)+' · '+names[color240(k)]:valid?'Empate':'Sem estimativa';
  el('nx244-leader-pct').textContent=k!==null?fmtP(max):'—';el('nx244-leader-bar').style.width=(k!==null?100*max:0)+'%';
  el('nx244-leader-note').textContent=k!==null&&n?.target===k&&n.validated?'Evidência histórica validada':'Sem vantagem validada';
  const b=r.boundary244,w=b?.window,rule=w?.rule||b?.eleven,obs=rule?.observed,rem=w?.remaining,rate=w?rem?.rate:obs?.n?obs.hits[2]/obs.n:null;
  el('nx244-white').dataset.active=w?'1':'0';
  el('nx244-white-label').textContent=w?'Branco · janela '+(w.elapsed+1)+' de 3':'Branco · até 3 após o 11';
  el('nx244-white-name').textContent=w?(rule?.label?.startsWith('4 … 11')?'4 … 11':'Após 11'):'Aguardando 11';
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
  el('nx244-window-audit').textContent='Janelas ao vivo: '+(a?.n??0)+' conferidas · '+(a?.hit??0)+' com branco · '+(a?.miss??0)+' sem branco · '+(a?.canceled??0)+' canceladas'+(last?' · última: '+(last.status==='seen'?'branco na '+last.house+'ª casa':last.status==='expired'?'fechada sem branco':'cancelada'):'');
  el('nx244-spotlight').dataset.stale=valid?'0':'1';
 }
 function render(r){
  const selected=choice(r),learn=r.learner243,w=r.white,white=selected==='white',v=white?learn?.white:learn?.color,n=learn?.number,d=learn?.distribution;
  tape(v?.sequence||r.tail);target(white&&v?{...v,number:0}:v?{target:v.target,number:null,validated:v.validated}:null);
  const window=r.boundary244?.window;slot.update(r.head,window&&mode!=='color'?{target:2,window:true,house:window.elapsed+1}:v);chart(d,v);spotlight(r);panel.dataset.state='ready';
  put('status','Atualizado · '+time(local240(r.head.minute_epoch).minute)+' · #'+r.head.seq);
  put('title',v?names[v.target]+(v.validated?' · evidência histórica':' · referência histórica'):'Sem evidência suficiente');
  put('kind','Próxima rodada');
  put('method',v?.method||'Treinando identificador');
  put('direct',fmtP(v?.estimate));put('horizon-label','Acerto no teste reservado');put('total',observed(v?.test));
  put('number',n?String(n.target)+' · '+fmtP(n.estimate):'—');
  put('number-method',n?n.method+(n.validated?' · evidência histórica':' · não validado'):'Sem líder numérico');
  put('sample',v?fmt(v.test.n)+' ocorrências no critério · '+learn.methods+' métodos · '+learn.trainingDays+' dias de treino / '+learn.testDays+' de teste':'Aguardando histórico suficiente para treino e teste');
  put('validation',v?.prospectiveBlocked?'Método suspenso · desempenho ao vivo abaixo da referência':v?.validated?'Vantagem retrospectiva · não é garantia':'Sem vantagem validada · referência descritiva');
  const week=w.weekly,prior=week.sameDay,current=week.current.at(-1);
  put('weekly','Branco · '+time(local240(r.head.minute_epoch).minute)+' · semana anterior: '+(prior?prior.exact+' branco(s) / '+prior.recorded+' pedras':'sem dados')+' · hoje: '+(current?.exact??0)+' branco(s) / '+(current?.recorded??0)+' pedras');
  put('weekly-detail','Mesmo dia da semana: '+week.exactDays+'/'+week.comparableDays+' datas com branco no minuto exato. Margem ±1 min · '+week.repeatPairs+' pares de datas repetidas.');
  const a=r.audit243,prev=a?.last;
  put('audit-recent',a?.recent?.length?a.recent.slice(-8).reverse().map(x=>'#'+x.source+' → '+x.actual+' · cor '+(x.color===undefined?'—':(names[x.expectedColor]||'—')+(x.color?' ✓':' ×'))+' · número '+(x.number===undefined?'—':x.expectedNumber+(x.number?' ✓':' ×'))).join('\n'):'Nenhuma conferência registrada ainda.');
  put('audit','Ao vivo V243 · cor '+(a?.color?.n?fmt(a.color.hit)+'/'+fmt(a.color.n)+' ('+observed(a.color)+')':'—')+' · número '+(a?.number?.n?fmt(a.number.hit)+'/'+fmt(a.number.n)+' ('+observed(a.number)+')':'—')+' · branco '+(a?.white?.n?fmt(a.white.hit)+'/'+fmt(a.white.n):'—'));
  if(prev){mark('Rodada conferida','done');put('marker-info','Saiu '+prev.actual+' · cor '+(prev.color===undefined?'—':names[prev.expectedColor]+(prev.color?' ✓':' ×'))+' · número '+(prev.number===undefined?'—':prev.expectedNumber+(prev.number?' ✓':' ×')));}
  else{mark('Nova análise','idle');put('marker-info','Sem comparação da rodada anterior disponível.');}
 }
 function receive(r){last=r;render(r);}
 async function request(pass,key){
  if(!active||generation!==pass||headKey240(head)!==key||!fresh(head))return;
  const ac=new AbortController();abort=ac;const timeout=setTimeout(()=>ac.abort(),4000);
  try{
   const res=await fetch('/api/monitor-v241',{cache:'no-store',signal:ac.signal});
   const data=res.ok?await res.json():null,r=data?.result;
   if(!active||generation!==pass||headKey240(head)!==key)return;
   if(data?.version===241&&data.modelVersion===243&&data.boundaryVersion===244&&r?.boundary244&&r?.white&&r.tracking&&headKey240(r.head)===key&&fresh(head)){attempt=0;receive(r);return;}
   state(last?'Atualizando · referência anterior':'Preparando índice no servidor');
  }catch{if(generation===pass)state(last?'Sincronizando · referência anterior':'Sincronizando com o servidor');}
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
