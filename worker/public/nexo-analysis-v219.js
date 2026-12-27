(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const names=['Laranja','Preto','Branco'],colors=['#f2a72c','#8da4bd','#dce5f2'],models={number:'Números idênticos',color:'Cores idênticas',anchor:'Número inicial + cores',numberMirror:'Números espelhados',colorMirror:'Cores espelhadas'};
 const c=n=>n===0?2:n<=7?0:1,fmt=n=>Number(n).toLocaleString('pt-BR');
 const pct=(k,n)=>!n?'—':k===n?'100%':Math.min(99.9,k*100/n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
 const stamp=e=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(e*1000));
 const bar=(label,k,n,col)=>'<div class="a-metric"><span>'+label+'</span><strong>'+pct(k,n)+' <small>('+fmt(k)+')</small></strong></div><span class="a-bar"><i style="width:'+(n?k/n*100:0)+'%;background:'+col+'"></i></span>';
 const stones=seq=>'<div class="a-tape" aria-label="Sequência em ordem cronológica">'+seq.map(n=>'<span class="a-stone" data-c="'+c(n)+'" aria-label="'+n+' · '+names[c(n)]+'">'+(n===0?'<img src="/nexo-v216-blitz-white.png" alt="Branco">':n)+'</span>').join('')+'</div>';
 const direct=v=>v.hits[0].map((k,i)=>bar(names[i],k,v.n,colors[i])).join('');
 const topColor=v=>{const m=Math.max(...v.hits[0]);return m?v.hits[0].flatMap((k,i)=>k===m?[names[i]]:[]).join(' / ')+' · '+pct(m,v.n):'—';};
 const numbers=v=>'<div class="a-num-grid" aria-label="Frequências do próximo número 0 a 14">'+v.first.map((x,i)=>'<span><b>'+i+'</b>'+pct(x,v.n)+'<i style="--p:'+(v.n?x/v.n*100:0)+'%"></i></span>').join('')+'</div>';
 const dates=s=>'<small>Histórico: '+fmt(s.all.n)+' ocorrências · '+fmt(s.all.days)+' dias distintos</small>';
 const validation=(s,h)=>'<p class="a-note">Período reservado: '+fmt(s.test.hits[h][s.target])+'/'+fmt(s.test.n)+' ('+pct(s.test.hits[h][s.target],s.test.n)+') · Referência sem padrão: '+(100*s.benchmark).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%. '+(s.validated?'Critério estatístico de exibição atendido.':'Sem vantagem preditiva validada.')+'</p>';
 const horizons=(s,n)=>Array.from({length:n},(_,i)=>bar(i===0?'1ª casa':'Até '+(i+1)+'ª casa',s.all.hits[i][s.target],s.all.n,colors[s.target])).join('');
 const maxNum=v=>{const m=Math.max(...v.first);return m?v.first.flatMap((k,i)=>k===m?[i]:[]).join(' · ')+' ('+pct(m,v.n)+')':'—';};
 let worker=null,enabled=false,result=null;
 function status(text,waiting=false){const e=$('nx219-status');e.textContent=text;e.classList.toggle('a-pending',waiting);}
 function stale(message){status('Aguardando atualização',true);$('nx219-message').textContent=message;$('nx219-message').hidden=false;$('nx219-body').hidden=true;$('nx219-white').hidden=true;}
 function draw(r){
  result=r;status('Histórico atualizado');$('nx219-message').hidden=true;$('nx219-progress').hidden=true;$('nx219-body').hidden=false;
  $('nx219-coverage').textContent=fmt(r.rows)+' pedras · '+fmt(r.days)+' dias · '+stamp(r.head.minute)+' · última pedra '+r.head.number;$('nx219-tail').innerHTML=stones(r.tail);
  const s=r.color;
  $('nx219-color').innerHTML=s?'<div class="a-top"><h3>Formação selecionada · '+models[s.method]+'</h3><small>'+s.length+' pedras</small></div>'+stones(s.sequence)+dates(s)+'<div class="a-cols"><div class="a-subcard"><h3>Frequência da próxima cor</h3><div class="a-big">'+topColor(s.all)+'</div>'+direct(s.all)+'</div><div class="a-subcard"><h3>Ocorrência acumulada · '+names[s.target]+'</h3>'+horizons(s,3)+'</div></div><div class="a-cols"><div class="a-subcard"><h3>Número mais observado depois da formação</h3><div class="a-big">'+maxNum(s.all)+'</div><p>Frequência observada, não previsão.</p></div><div class="a-subcard"><h3>Distribuição dos 15 números</h3>'+numbers(s.all)+'</div></div>'+validation(s,0):'<p>Sem formação com amostra mínima de 100 ocorrências em oito dias antes do período reservado.</p>';
  const x=r.exact;
  $('nx219-exact').innerHTML=x?'<h3>Números idênticos · '+x.length+' pedras</h3>'+stones(x.sequence)+dates(x)+direct(x.all)+'<div class="a-cols">'+names.map((name,i)=>'<div class="a-subcard"><h3>'+name+' · até 3 casas</h3>'+horizons({...x,target:i},3)+'</div>').join('')+'</div><p>Número seguinte mais observado: <strong>'+maxNum(x.all)+'</strong>.</p><p>100% significa todas as ocorrências da amostra; '+(x.all.n<100?'amostra insuficiente para inferência.':'não implica certeza no próximo giro.')+'</p>':'<p>Nenhuma repetição numérica idêntica localizada.</p>';
  $('nx219-methods').innerHTML='<table class="a-table"><thead><tr><th>Método</th><th>Tamanho</th><th>Ocorrências</th></tr></thead><tbody>'+Object.keys(models).map(k=>{const m=r.modes.find(v=>v?.method===k);return '<tr><td>'+models[k]+'</td><td>'+(m?m.length:'—')+'</td><td>'+(m?fmt(m.all.n):'—')+'</td></tr>';}).join('')+'</tbody></table>';
  $('nx219-scope').textContent='Dias de '+r.from.split('-').reverse().join('/')+' a '+r.to.split('-').reverse().join('/')+'. Período reservado desde '+r.split.split('-').reverse().join('/')+'. Formações de 2 a '+r.limit+' pedras; não atravessamos lacunas ou dias. Frequências não são garantias de próximos resultados.';
  const w=r.white;$('nx219-white').hidden=!w?.validated;$('nx219-white-note').textContent=w?.validated?'':'Branco: nenhum padrão atende simultaneamente à amostra mínima e ao critério no período reservado.';
  if(w?.validated)$('nx219-white-content').innerHTML='<h3>'+models[w.method]+' · '+w.length+' pedras</h3>'+stones(w.sequence)+dates(w)+'<div class="a-big">'+pct(w.all.hits[3][2],w.all.n)+'</div><p>Frequência acumulada de branco em até 4 rodadas.</p>'+horizons(w,4)+validation(w,3);
 }
 function start(){
  if(worker){worker.postMessage({type:'start'});return;}
  try{worker=new Worker('/nexo-analysis-worker-v219.js?v=219',{type:'module'});
   worker.onmessage=e=>{if(!enabled)return;const d=e.data;if(d.type==='progress'){status('Lendo histórico',true);$('nx219-message').hidden=false;$('nx219-message').textContent=fmt(d.rows)+' pedras · '+d.done+'/'+d.total+' arquivos diários';$('nx219-progress').hidden=false;$('nx219-progress').firstElementChild.style.width=(d.total?100*d.done/d.total:0)+'%';}else if(d.type==='analysis')draw(d.result);else if(d.type==='current'&&result&&$('nx219-body').hidden)draw(result);else if(d.type==='error')stale(d.message);};
   worker.onerror=()=>stale('Análise indisponível neste navegador. O histórico continua funcionando.');worker.postMessage({type:'start'});
  }catch{stale('Este navegador não suporta a análise em segundo plano.');}
 }
 function sync(){const h=$('n67-history'),panel=$('nx219');if(!h||!panel)return;const visible=!h.hidden&&h.dataset.nexoGame==='blitz-double';panel.hidden=!visible;const run=visible&&!document.hidden;if(run===enabled)return;enabled=run;if(run){stale('Consultando arquivos diários do NEXO.');start();}else worker?.postMessage({type:'stop'});}
 const h=$('n67-history');if(h){const board=h.querySelector('.n67-board'),list=board?.querySelector('.n67-listhead');const place=()=>{const panel=$('nx219');if(list&&panel&&panel.nextElementSibling!==list)list.before(panel);};if(board){new MutationObserver(place).observe(board,{childList:true});place();}new MutationObserver(sync).observe(h,{attributes:true,attributeFilter:['hidden','data-nexo-game']});document.addEventListener('visibilitychange',sync);sync();}
})();
