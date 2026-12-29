import {color240,headKey240,fresh240,validHead240,local240,begin240} from './nexo-monitor-core-v240.js?v=240';
const el=id=>document.getElementById(id),panel=el('nx240'),history=el('n67-history');
if(panel&&history){
 const names=['Laranja','Preto','Branco'],fmt=n=>Number(n).toLocaleString('pt-BR'),pct=(k,n)=>n?(100*k/n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'—';
 const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 let worker=null,head=null,cycle=null,last=null,mode='auto',id=0,inflight=false,requested='',lastRequest=0,retry=0,paused=false,active=false,lastAutoWhiteMinute='';
 const put=(k,v)=>{const n=el('nx240-'+k),s=String(v);if(n.textContent!==s)n.textContent=s;};
 const mark=(text,state)=>{put('marker',text);el('nx240-marker').dataset.state=state;};
 const stone=n=>{const e=document.createElement('span');e.className='nx240-stone';e.dataset.color=String(color240(n));e.setAttribute('aria-label',n+' '+names[color240(n)]);if(n===0){const img=document.createElement('img');img.src='/nexo-v216-blitz-white.png';img.alt='0';e.append(img);}else{const c=document.createElement('b');c.textContent=String(n);e.append(c);}return e;};
 function tape(nums){const e=el('nx240-tape'),sig=nums.join(',');if(e.dataset.key!==sig){e.dataset.key=sig;e.dataset.count=String(nums.length);e.replaceChildren(...nums.map(stone));}}
 function target(v){const e=el('nx240-target'),sig=v?[v.target,v.number??''].join(':'):'';if(e.dataset.key===sig)return;e.dataset.key=sig;
  if(v&&v.number!==null)e.replaceChildren(stone(v.number));else if(v){const b=document.createElement('span');b.className='nx240-stone';b.dataset.color=String(v.target);b.textContent='—';e.replaceChildren(b);}else e.textContent='—';}
 function state(s){put('status',s);}
 function suspended(s){state(s);panel.dataset.state='waiting';mark('—','idle');put('marker-info',s);}
 function visible(){return !history.hidden&&history.dataset.nexoGame==='blitz-double';}
 function enabled(){return visible()&&!document.hidden&&!paused&&!el('n67-date')?.value&&el('nx137-pause')?.getAttribute('aria-pressed')!=='true';}
 function sync(){
  panel.hidden=!visible();el('nx240-track').hidden=!visible();const on=enabled();if(!on){if(active){id++;inflight=false;requested='';cycle=null;}active=false;if(visible())suspended('Acompanhamento pausado');return;}
  if(!active){active=true;head=null;last=null;cycle=null;requested='';state('Aguardando histórico');}
  const h=window.NexoAnalysisHead223;if(validHead240(h))adopt(h);
 }
 function adopt(h){
  if(!active||!validHead240(h)||head&&h.seq<head.seq)return;
  if(head&&h.seq===head.seq&&headKey240(h)!==headKey240(head)){cycle=null;last=null;requested='';}
  head=h;if(!fresh240(h,Date.now())){suspended('Histórico atrasado');cycle=null;return;}
  if(headKey240(h)!==requested||(!inflight&&retry&&Date.now()>=retry))request();
 }
 function request(force=false){
  if(!active||!fresh240(head,Date.now()))return;
  const k=headKey240(head);if(!force&&inflight&&k===requested)return;
  try{if(!worker){worker=new Worker('/nexo-monitor-worker-v240.js?v=240',{type:'module'});worker.onmessage=receive;worker.onerror=()=>{worker?.terminate();worker=null;inflight=false;retry=Date.now()+5000;suspended('Monitor indisponível · tentando novamente');};}}
  catch{state('Monitor indisponível neste navegador');return;}
  requested=k;lastRequest=Date.now();inflight=true;retry=0;panel.dataset.state='waiting';state(last?'Atualizando · anterior preservada':'Carregando histórico');if(cycle&&!cycle.done)mark((cycle.count+1)+'ª casa','idle');
  worker.postMessage({type:'head',id:++id,head,cycle});
 }
 function whiteMinute(r){const t=local240(r.head.minute_epoch);return t.day+':'+t.minute;}
 function autoWhite(r){const w=r.white;return lastAutoWhiteMinute!==whiteMinute(r)&&w.train.n>0&&w.test.n>0&&(w.validated||w.weekly.sameDay?.exact>0);}
 function choice(r){if(mode==='white')return 'white';if(mode==='color')return 'color';return autoWhite(r)?'white':'color';}
 function begin(r){const selected=choice(r),c=begin240(selected,r);if(c&&mode==='auto'&&selected==='white')lastAutoWhiteMinute=whiteMinute(r);return c;}
 function render(r,c){
  const selected=c?.mode||choice(r),v=c?.candidate||(selected==='white'?r.white:r.colors),sample=v?.test;
  tape(v?.sequence||r.tail);target(v);panel.dataset.state='ready';
  put('status','Histórico confirmado · '+time(local240(r.head.minute_epoch).minute));
  put('title',v?names[v.target]+(v.number===null?' · sem líder numérico':' · '+v.number):'Sem formação comparável');
  put('kind',selected==='white'?'Branco · até 6 rodadas':'Cores · até 3 rodadas');
  put('method',v?.label||'Amostra insuficiente');
  put('validation',v?.validated?'Vantagem retrospectiva no teste reservado':selected==='white'&&r.white.weekly.sameDay?.exact?'Coincidência semanal · sem vantagem validada':'Frequência histórica · sem vantagem validada');
  const ci=v?.target,h=selected==='white'?6:3;
  put('direct',sample?.n?pct(sample.colors[0][ci],sample.n):'—');
  put('total',sample?.n?pct(sample.colors[h-1][ci],sample.n):'—');put('horizon-label','Até '+h+' rodadas');
  put('number',sample?.n&&v.number!==null?pct(sample.numbers[0][v.number],sample.n):'—');
  put('sample',sample?.n?fmt(sample.n)+' janelas de teste · '+sample.days+' dias · '+fmt(v.train.n)+' treino':'Sem janelas suficientes no teste reservado');
  const w=r.white.weekly,prior=w.sameDay,current=w.current.at(-1);
  put('weekly','Branco · '+time(local240(r.head.minute_epoch).minute)+' · semana anterior: '+(prior?prior.exact+' branco(s) / '+prior.recorded+' pedras':'sem dados')+' · hoje: '+(current?.exact??0)+' branco(s) / '+(current?.recorded??0)+' pedras');
  put('weekly-detail','Mesmo dia da semana: '+w.exactDays+'/'+w.comparableDays+' datas com branco no minuto exato. Margem ±1 min na análise; '+w.previous.length+' dias da semana anterior, '+w.current.length+' dias da atual comparados. '+w.repeatPairs+' pares de datas com branco repetido no mesmo minuto.');
  if(!c){mark('—','idle');put('marker-info','Aguardando amostra comparável');}
  else if(c.done){mark(c.hit?'✓ '+c.count+'ª casa':'Encerrado','done');put('marker-info',c.reason==='lacuna'?'Janela interrompida: lacuna':c.hit?('Cor observada'+(c.number===null?'':c.exact?' · número observado':' · número diferente')):'Sem correspondência na janela');}
  else{mark((c.count+1)+'ª casa','active');put('marker-info','Aguardando resultado confirmado · '+c.count+'/'+c.limit+' observadas');}
 }
 function receive(e){
  const d=e.data;if(!active)return;
  if(d.type==='progress'){if(!last)state('Carregando '+d.done+'/'+d.total+' dias');return;}
  if(d.id!==id||d.key!==headKey240(head))return;inflight=false;
  if(d.type==='error'){retry=Date.now()+2500;suspended(d.message);return;}
  if(d.type!=='result'||!fresh240(head,Date.now()))return;
  last=d.result;retry=0;
  // Keep completed window visible for its closing round. Never start a second
  // observation on that same round, even if the collector repeats the event.
  const prev=cycle;
  if(prev&&!prev.done){cycle=d.cycle;if(cycle?.done)cycle.closedAt=head.seq;}
  else if(!prev||prev.done&&head.seq>(prev.closedAt??prev.start)){cycle=begin(last);}
  // In Auto, a real same-minute white comparison takes precedence over an
  // unresolved descriptive color observation; it is not counted as a loss.
  if(mode==='auto'&&cycle?.mode==='color'&&!cycle.done&&autoWhite(last)){const w=begin(last);if(w)cycle=w;}
  render(last,cycle);
 }
 panel.querySelectorAll('[data-nx240-mode]').forEach(b=>b.addEventListener('click',()=>{const m=b.dataset.nx240Mode;if(m===mode)return;mode=m;panel.querySelectorAll('[data-nx240-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));cycle=null;if(active&&fresh240(head,Date.now())){request(true);}}));
 window.addEventListener('nexo:history-head-v223',e=>{sync();adopt(e.detail);});
 window.addEventListener('nexo:history-pause-v223',e=>{paused=e.detail?.paused===true;sync();});
 new MutationObserver(()=>{paused=el('nx137-pause')?.getAttribute('aria-pressed')==='true';sync();}).observe(history,{attributes:true,attributeFilter:['hidden','data-nexo-game']});
 el('n67-date')?.addEventListener('change',()=>setTimeout(sync,0));el('nx6-reset')?.addEventListener('click',()=>setTimeout(sync,0));
 document.addEventListener('visibilitychange',sync);
 setInterval(()=>{sync();if(!active)return;if(head&&!fresh240(head,Date.now())){if(cycle)cycle=null;suspended('Histórico atrasado');return;}if(inflight&&Date.now()-lastRequest>90000){worker?.terminate();worker=null;inflight=false;retry=Date.now()+1000;requested='';}if(!inflight&&retry&&Date.now()>=retry)request(true);},2500);
 sync();
}
