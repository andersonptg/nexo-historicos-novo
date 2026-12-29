import {color240,headKey240,fresh240,validHead240,local240,begin240,advance240} from './nexo-monitor-core-v241.js?v=241';
const el=id=>document.getElementById(id),panel=el('nx240'),history=el('n67-history');
if(panel&&history){
 const names=['Laranja','Preto','Branco'],fmt=n=>Number(n).toLocaleString('pt-BR'),pct=(k,n)=>n?(100*k/n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'—';
 const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const fresh=h=>fresh240(h,Date.now())&&Date.now()/1000-h.minute_epoch<=95;
 let head=null,cycle=null,last=null,mode='auto',generation=0,abort=null,timer=null,paused=false,active=false,lastAutoWhiteMinute='',attempt=0;
 const put=(k,v)=>{const n=el('nx240-'+k),s=String(v);if(n.textContent!==s)n.textContent=s;};
 const mark=(text,state)=>{put('marker',text);el('nx240-marker').dataset.state=state;};
 const stone=n=>{const e=document.createElement('span');e.className='nx240-stone';e.dataset.color=String(color240(n));e.setAttribute('aria-label',n+' '+names[color240(n)]);if(n===0){const img=document.createElement('img');img.src='/nexo-v216-blitz-white.png';img.alt='0';e.append(img);}else{const c=document.createElement('b');c.textContent=String(n);e.append(c);}return e;};
 function tape(nums){const e=el('nx240-tape'),sig=nums.join(',');if(e.dataset.key!==sig){e.dataset.key=sig;e.dataset.count=String(nums.length);e.replaceChildren(...nums.map(stone));}}
 function target(v){const e=el('nx240-target'),sig=v?[v.target,v.number??''].join(':'):'';e.dataset.color=v?String(v.target):'';e.dataset.validated=v?.validated?'1':'0';if(e.dataset.key===sig)return;e.dataset.key=sig;
  if(v&&v.number!==null)e.replaceChildren(stone(v.number));else if(v){const b=document.createElement('span');b.className='nx240-stone';b.dataset.color=String(v.target);b.textContent='—';e.replaceChildren(b);}else e.textContent='—';}
 function state(s){put('status',s);}
 function suspended(s){state(s);panel.dataset.state='waiting';mark('—','idle');put('marker-info',s);}
 function visible(){return !history.hidden&&history.dataset.nexoGame==='blitz-double';}
 function enabled(){return visible()&&!document.hidden&&!paused&&!el('n67-date')?.value&&el('nx137-pause')?.getAttribute('aria-pressed')!=='true';}
 function cancel(){generation++;if(timer!==null){clearTimeout(timer);timer=null;}abort?.abort();abort=null;}
 function sync(){
  panel.hidden=!visible();el('nx240-track').hidden=!visible();const on=enabled();
  if(!on){if(active){cancel();cycle=null;}active=false;if(visible())suspended('Acompanhamento pausado');return;}
  if(!active){active=true;head=null;last=null;cycle=null;state('Aguardando histórico');}
  const h=window.NexoAnalysisHead223;if(validHead240(h))adopt(h);
 }
 function adopt(h){
  if(!active||!validHead240(h)||head&&h.seq<head.seq)return;
  if(head&&h.seq===head.seq&&headKey240(h)!==headKey240(head)){cycle=null;last=null;}
  if(headKey240(h)===headKey240(head))return;
  head=h;cancel();attempt=0;
  if(!fresh(h)){cycle=null;suspended('Histórico atrasado');return;}
  panel.dataset.state='waiting';state(last?'Atualizando · referência anterior':'Sincronizando com o servidor');
  if(cycle&&!cycle.done){mark((cycle.count+1)+'ª casa','idle');put('marker-info','Conferindo a rodada confirmada');}
  void request(generation,headKey240(head));
 }
 function whiteMinute(r){const t=local240(r.head.minute_epoch);return t.day+':'+t.minute;}
 function automaticWhite(r){const w=r.white;return w.train.n>0&&w.test.n>0&&(w.validated||w.weekly.sameDay?.exact>0);}
 function choice(r){return mode==='white'?'white':mode==='color'?'color':automaticWhite(r)?'white':'color';}
 function begin(r){const m=choice(r);if(mode==='auto'&&m==='white'&&lastAutoWhiteMinute===whiteMinute(r))return null;const c=begin240(m,r);if(c&&mode==='auto'&&m==='white')lastAutoWhiteMinute=whiteMinute(r);return c;}
 function render(r,c){
  // The visible candidate ALWAYS belongs to the latest confirmed head.
  // The lower marker is a separate frozen observation, and can be older.
  const selected=choice(r),v=selected==='white'?r.white:r.colors,sample=v?.test;
  tape(v?.sequence||r.tail);target(v);panel.dataset.state='ready';
  put('status','Atualizado · '+time(local240(r.head.minute_epoch).minute)+' · #'+r.head.seq);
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
  put('weekly-detail','Mesmo dia da semana: '+w.exactDays+'/'+w.comparableDays+' datas com branco no minuto exato. Margem ±1 min · '+w.repeatPairs+' pares de datas repetidas.');
  if(!c){mark('—','idle');put('marker-info','Aguardando amostra comparável');}
  else if(c.done){mark(c.hit?'✓ '+c.count+'ª casa':'Encerrado','done');put('marker-info',names[c.target]+' · '+(c.reason==='lacuna'?'Janela interrompida: lacuna':c.hit?('Cor observada'+(c.number===null?'':c.exact?' · número observado':' · número diferente')):'Sem correspondência na janela'));}
  else{mark((c.count+1)+'ª casa','active');put('marker-info','Observação anterior: '+names[c.target]+(c.number===null?'':' '+c.number)+' · '+c.count+'/'+c.limit+' rodadas');}
 }
 function receive(r){
  last=r;const prev=cycle;
  if(prev&&!prev.done){cycle=advance240(prev,r.tracking?[r.tracking]:[],r.head);if(cycle?.done)cycle.closedAt=r.head.seq;}
  else if(!prev||prev.done&&r.head.seq>(prev.closedAt??prev.start)){cycle=begin(r);}
  if(mode==='auto'&&cycle?.mode==='color'&&!cycle.done&&automaticWhite(r)&&lastAutoWhiteMinute!==whiteMinute(r)){const w=begin(r);if(w)cycle=w;}
  render(r,cycle);
 }
 async function request(pass,key){
  if(!active||generation!==pass||headKey240(head)!==key||!fresh(head))return;
  const ac=new AbortController();abort=ac;const timeout=setTimeout(()=>ac.abort(),4000);
  try{
   const res=await fetch('/api/monitor-v241',{cache:'no-store',signal:ac.signal});
   const data=res.ok?await res.json():null,r=data?.result;
   if(!active||generation!==pass||headKey240(head)!==key)return;
   if(data?.version===241&&r?.white&&r.tracking&&headKey240(r.head)===key&&fresh(head)){attempt=0;receive(r);return;}
   state(last?'Atualizando · referência anterior':'Preparando índice no servidor');
  }catch{if(generation===pass)state(last?'Sincronizando · referência anterior':'Sincronizando com o servidor');}
  finally{clearTimeout(timeout);if(abort===ac)abort=null;}
  if(active&&generation===pass&&fresh(head)){const delay=Math.min(1800,450+attempt++*250);timer=setTimeout(()=>{timer=null;void request(pass,key);},delay);}
 }
 panel.querySelectorAll('[data-nx240-mode]').forEach(b=>b.addEventListener('click',()=>{const m=b.dataset.nx240Mode;if(m===mode)return;mode=m;panel.querySelectorAll('[data-nx240-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));cycle=null;if(active&&last&&fresh(head)&&headKey240(last.head)===headKey240(head)){cycle=begin(last);render(last,cycle);}}));
 window.addEventListener('nexo:history-head-v223',e=>{sync();adopt(e.detail);});
 window.addEventListener('nexo:history-pause-v223',e=>{paused=e.detail?.paused===true;sync();});
 new MutationObserver(()=>{paused=el('nx137-pause')?.getAttribute('aria-pressed')==='true';sync();}).observe(history,{attributes:true,attributeFilter:['hidden','data-nexo-game']});
 el('n67-date')?.addEventListener('change',()=>setTimeout(sync,0));el('nx6-reset')?.addEventListener('click',()=>setTimeout(sync,0));
 document.addEventListener('visibilitychange',sync);
 setInterval(()=>{sync();if(active&&head&&!fresh(head)){if(cycle)cycle=null;cancel();suspended('Histórico atrasado');}},1500);
 sync();
}
