(()=>{'use strict';
const $=id=>document.getElementById(id),panel=$('nx219'),history=$('n67-history');
if(!panel||!history||panel.dataset.analyticsVersion!=='224')return;
const names=['Laranja','Preto','Branco'],color=n=>n===0?2:n<=7?0:1,fmt=n=>Number(n).toLocaleString('pt-BR');
const pct=(k,n)=>!n?'—':(k===n?'100':Math.min(99.9,k*100/n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1}))+'%';
const clock=(e,sec=false)=>new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',...(sec?{second:'2-digit'}:{}),hourCycle:'h23'}).format(new Date(e*1000));
const key=h=>h?[h.seq,h.number,h.minute_epoch].join(':'):'';
const valid=h=>h?.game==='blitz-double'&&Number.isSafeInteger(h.seq)&&Number.isSafeInteger(h.minute_epoch)&&Number.isInteger(h.number)&&h.number>=0&&h.number<=14;
let worker,enabled=false,paused=false,head=null,result=null,expected='',ready=false,interval=null;
function put(id,value){const n=$('nx223-'+id),v=String(value);if(n.textContent!==v)n.textContent=v;}
function put224(id,value){const e=$('nx224-'+id),v=String(value);if(e.textContent!==v)e.textContent=v;}
function width(id,value){const e=$(id),v=Math.max(0,Math.min(100,value||0))+'%';if(e.style.width!==v)e.style.width=v;}
// Largest-remainder rounding, exactly 100.0% for a complete real distribution.
function percentages(counts,n){if(!n||!Array.isArray(counts)||counts.length!==3||counts.some(k=>!Number.isInteger(k)||k<0)||counts.reduce((a,b)=>a+b,0)!==n)return null;
 const raw=counts.map(k=>1000*k/n),rounded=raw.map(Math.floor);
 const ids=[0,1,2].sort((a,b)=>(raw[b]-rounded[b])-(raw[a]-rounded[a])||a-b);
 const rem=1000-rounded.reduce((a,b)=>a+b,0);for(let j=0;j<rem;j++)rounded[ids[j]]++;
 return rounded.map(x=>x/10);
}
const fmtP=p=>p.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
function tape(kind,seq,method){
 const e=$('nx224-'+kind+'-tape'),valid=Array.isArray(seq)&&seq.length>=2&&seq.length<=256&&seq.every(n=>Number.isInteger(n)&&n>=0&&n<=14),signature=valid?seq.join(','):'';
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
function numBars(source,n,target,label){
 const e=$('nx224-topnums'),g=target===null||!source||!n?[]:source.map((k,i)=>({i,k})).filter(x=>color(x.i)===target&&x.k>0).sort((a,b)=>b.k-a.k||a.i-b.i).slice(0,3);
 const sig=JSON.stringify([g,n,label]);put224('number-source',label);
 if(e.dataset.signature===sig)return;e.dataset.signature=sig;
 e.replaceChildren(...g.map(({i,k})=>{const row=document.createElement('div'),b=document.createElement('b'),small=document.createElement('small'),track=document.createElement('i'),bar=document.createElement('em');b.textContent=String(i);small.textContent=pct(k,n);track.append(bar);bar.style.width=(k/n*100)+'%';row.title=fmt(k)+' de '+fmt(n)+' resultados históricos';row.append(b,small,track);return row;}));
}
function clockGraph(r){
 const q=r.clockContext?.scopes?.find(x=>x.id==='exact'),v=q?.all,n=v?.n||0,values=percentages(v?.hits?.[0],n);
 put224('clock-title','Mesmo minuto '+clock(r.head.minute)+' · dias anteriores');
 put224('clock-sample',values?fmt(n)+' rodadas · '+fmt(v.days)+' dias':'Sem amostra disponível');
 for(let i=0;i<3;i++){put224('clock'+i,values?fmtP(values[i]):'—');width('nx224-clockbar'+i,values?v.hits[0][i]/n*100:0);}
}
function status(message,state){put('status',message);$('nx223-shell').dataset.state=state;}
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
 put('white-minute',clock(w.start));put('white-pct',pct(w.all.k,w.all.n));put('white-window',clock(w.start,true)+' – '+clock(w.end-1,true));
 put('white-status','Janela histórica identificada');put('white-sample','Período reservado '+fmt(w.test.k)+'/'+fmt(w.test.n));
 $('nx223-branco').dataset.highlight='validated';tape('white',w.sequence,w.timeLabel||'Formação + horário');put224('white-count',fmt(w.all.k)+'/'+fmt(w.all.n));width('nx224-white-bar',w.all.n?w.all.k/w.all.n*100:0);
}
function refresh(){
 if(!enabled)return;
 if(head&&!fresh(head)){ready=false;status('Histórico atrasado','stale');put('anchor',previous()+' · fonte atrasada');}
 white();
}
function updateHead(h){
 if(!enabled||!valid(h))return;
 const next=key(h),change=next!==expected;
 head=h;expected=next;
 if(change||!result){ready=false;status('Atualizando…','pending');put('anchor',previous()+' · nova pedra '+h.number);white();}
 worker?.postMessage({type:'head',head:h});
}
function draw(r){
 result=r;ready=true;status('Histórico atualizado','ready');
 put('anchor','Última pedra '+r.head.number+' · '+clock(r.head.minute)+' · '+fmt(r.days)+' dias · '+fmt(r.rows)+' pedras');
 const s=r.color,v=s?.all,counts=v?.hits?.[0],n=v?.n||0,values=percentages(counts,n);let target=null;
 if(values){
  const max=Math.max(...counts),leaders=counts.flatMap((x,i)=>x===max?[i]:[]);
  if(leaders.length===1)target=leaders[0];
 }
 const card=$('nx223-cor'),tile=$('nx223-number');
 const validated=s?.validated&&target===s.target;
 card.dataset.c=target===null?'none':String(target);card.dataset.highlight=target===null?'none':validated?'validated':'observed';
 put('color-name',target===null?(values?'Empate':'—'):names[target]);put('color-pct',target===null?'—':fmtP(values[target]));put('color-label',validated?'Critério histórico':'Mais observada');
 tape('color',s?.sequence,s?.label);clockGraph(r);
 for(let i=0;i<3;i++){put('pct'+i,values?fmtP(values[i])+' · '+fmt(counts[i]):'—');width('nx223-bar'+i,values?counts[i]/n*100:0);width('nx224-stack'+i,values?counts[i]/n*100:0);}
 let num=null,numK=0,numN=0,label='Número observado',numSource=v?.first,sourceN=n,sourceLabel='Números da cor · frequência na amostra';
 if(target!==null&&n){
  const fit=r.numberCandidates?.[target];
  if(fit?.validated&&color(fit.number)===target){num=fit.number;numK=fit.all.k;numN=fit.all.n;label='Formação própria';numSource=fit.all.first;sourceN=fit.all.n;sourceLabel='Números · formação própria de '+fit.length+' pedras';}
  else{const group=v.first.map((k,i)=>({k,i})).filter(x=>color(x.i)===target),m=Math.max(...group.map(x=>x.k)),top=group.filter(x=>x.k===m);
   if(m>0&&top.length===1){num=top[0].i;numK=m;numN=n;}else if(top.length>1)label='Números empatados';}
 }
 tile.dataset.c=num===null?'none':String(color(num));put('number',num===null?'—':num);put('number-pct',num===null?'—':pct(numK,numN));put('number-label',label);
 numBars(numSource,sourceN,target,sourceLabel);
 put('sample',values?fmt(n)+' ocorrências · '+fmt(s.all.days)+' dias · '+fmt(r.configurations)+' combinações'+(validated?' · reserva '+fmt(s.evidence.test.hits[0][target])+'/'+fmt(s.evidence.test.n):' · sem vantagem validada'):'Sem amostra histórica suficiente');
 white();refresh();
}
function start(){
 if(!worker){try{worker=new Worker('/nexo-analysis-worker-v224.js?v=224',{type:'module'});worker.onmessage=e=>{
  if(!enabled)return;const d=e.data;if(d.type==='progress'&&!result){status('Carregando '+d.done+'/'+d.total,'pending');return;}
  if(d.headKey!==expected)return;
  if((d.type==='analysis'||d.type==='current')&&d.result?.version===224&&key({seq:d.result.head.seq,number:d.result.head.number,minute_epoch:d.result.head.minute})===expected){draw(d.result);}
  else if(d.type==='error'){ready=false;status(d.message,'pending');put('anchor',previous());white();}
 };worker.onerror=()=>{ready=false;status('Análise indisponível','stale');white();};}catch{status('Análise indisponível','stale');return;}}
 worker.postMessage({type:'start'});const snapshot=window.NexoAnalysisHead223;if(valid(snapshot))updateHead(snapshot);
}
function sync(){
 const visible=!history.hidden&&history.dataset.nexoGame==='blitz-double';panel.hidden=!visible;
 paused=window.NexoPause137?.paused?.()??paused;const run=visible&&!document.hidden&&!paused;if(run===enabled)return;
 enabled=run;ready=false;
 if(run){status('Sincronizando…','pending');put('anchor',previous());start();interval=setInterval(refresh,1000);}
 else{worker?.postMessage({type:'stop'});if(interval!==null)clearInterval(interval);interval=null;status('Histórico pausado','stale');put('anchor',previous());white();}
}
window.addEventListener('nexo:history-head-v223',e=>updateHead(e.detail));
window.addEventListener('nexo:history-pause-v223',e=>{paused=e.detail?.paused===true;sync();});
new MutationObserver(sync).observe(history,{attributes:true,attributeFilter:['hidden','data-nexo-game']});
document.addEventListener('visibilitychange',sync);sync();
})();
