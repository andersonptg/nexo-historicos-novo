/* V189 — an extension of the original ADM patterns page. */
(function(){
'use strict';
const $=id=>document.getElementById(id),fmt=new Intl.NumberFormat('pt-BR');
const time=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
const stoneNames={white:'Branco',red:'Laranja/vermelho',black:'Preto'},kindNames={numbers:'Números',colors:'Cores',mixed:'Misto',custom:'Personalizado'};
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
const btn=(text,fn)=>{const b=el('button','nx189-button',text);b.type='button';b.addEventListener('click',fn);return b;};
const field=(name,input)=>{const l=el('label','nx189-field');l.append(el('span','',name),input);return l;};
const select=items=>{const s=el('select');for(const [v,n] of items){const o=el('option','',n);o.value=v;s.append(o);}return s;};
const number=(min,placeholder,value)=>{const i=el('input');i.type='number';i.min=min;i.step='1';i.placeholder=placeholder;i.value=value;return i;};
const date=t=>t==null?'—':time.format(new Date(t*1000));
function stone(t,game){
 const n=String(t).startsWith('n:')?Number(String(t).slice(2)):null;
 const c=n===null?t:n===0?'white':n<=7?'red':'black';
 const s=el('span','nx189-stone nx189-'+c+(c==='red'&&game==='brabet-double'?' nx189-brabet':''));
 if(c==='white'){s.dataset.nx215Game=game;if(n===0)s.append(el('span','nx189-zero','0'));}
 else s.append(el('span','nx189-stone-ring',n===null?'':String(n)));
 s.title=n===null?stoneNames[c]:String(n)+' · '+stoneNames[c];s.setAttribute('aria-label',s.title);return s;
}
function numberedStrip(numbers,rules,game){
 const x=el('div','nx189-strip');x.setAttribute('aria-label','Pedras reais em ordem cronológica');
 for(let i=0;i<numbers.length;i++){
  const tile=stone('n:'+numbers[i],game);
  if(rules[i]&&!rules[i].startsWith('n:')&&rules[i]!=='white'){
   tile.classList.add('nx189-color-match');tile.title+=' · correspondência por cor';tile.setAttribute('aria-label',tile.title);
  }
  x.append(tile);
 }
 return x;
}
const rangeLabel=(start,count,total)=>'Pedras '+fmt.format(start+1)+'–'+fmt.format(start+count)+' de '+fmt.format(total);
const variableRules=rules=>rules.some(r=>!r.startsWith('n:')&&r!=='white');
function init(){
 const page=$('page-padroes');if(!page||$('nx189-week'))return;
 const main=el('div','nx189-week');main.id='nx189-week';
 const form=el('form','nx189-panel nx189-filters');
 const game=select([['blitz-double','Blitz · Double'],['brabet-double','Brabet · Double']]);
 if(new URLSearchParams(location.search).get('nx189game')==='brabet')game.value='brabet-double';
 const type=select([['all','Todos os tipos'],['numbers','Números exatos'],['colors','Cores exatas'],['mixed','Números + cores']]);
 const length=number(1,'Qualquer tamanho',''),min=number(2,'2','2'),custom=el('input');custom.type='search';custom.placeholder='Ex.: 4 preto 1 branco';
 const filterGrid=el('div','nx189-grid');filterGrid.append(field('Plataforma',game),field('Tipo de padrão',type),field('Tamanho exato (opcional)',length),field('Mínimo de ocorrências',min));
 const search=el('button','nx189-button nx189-primary','Buscar padrões');search.type='submit';
 const refresh=btn('Atualizar histórico',()=>load(true));
 form.append(filterGrid,field('Sequência personalizada (opcional)',custom),el('p','nx189-muted','A sequência personalizada ignora os filtros de tipo e tamanho. Use números de 0 a 14 ou cores.'),search,refresh);
 const coverage=el('div','nx189-panel nx189-coverage'),status=el('p','nx189-status','Aguardando abertura da página.');status.setAttribute('role','status');
 const results=el('div','nx189-results'),head=el('div','nx189-results-head'),summary=el('h2','','Padrões encontrados'),pg=el('span','nx189-muted');
 head.append(summary,pg);
 const prev=btn('Anterior',()=>requestPage(Math.max(0,offset-12))),next=btn('Próxima',()=>requestPage(offset+12));
 const pager=el('div','nx189-pager');pager.append(prev,next);prev.disabled=next.disabled=true;
 const warning=el('p','nx189-warning');warning.hidden=true;
 const dialog=el('dialog','nx189-detail');dialog.addEventListener('cancel',()=>{selected=null;});dialog.addEventListener('close',()=>{selected=null;});
 const detailHead=el('div','nx189-detail-head');detailHead.append(el('h2','','Padrão completo'),btn('Fechar',()=>dialog.close()));
 const detailBody=el('div','nx189-detail-body');dialog.append(detailHead,detailBody);
 main.append(form,coverage,status,head,warning,results,pager,dialog,el('p','nx189-muted','Estatística retrospectiva: frequências observadas não preveem a próxima rodada. Nenhum sinal é criado.'));
 page.insertBefore(main,page.firstElementChild?.nextSibling||null);
 const foldOld=()=>{const old=$('v17-pattern-panel');if(!old||old.closest('details.nx189-legacy'))return;const d=el('details','nx189-legacy');d.append(el('summary','','Estudo de estratégias e exportação (análise anterior)'));old.parentNode.insertBefore(d,old);d.append(old);};
 foldOld();new MutationObserver(foldOld).observe(page,{childList:true}); 
 let worker=null,serial=0,job=0,busy=false,loaded=false,key='',offset=0,total=0,selected=null,chosen=null,ctrl=null,fetchId=0,fetching=false;
 const filters=()=>({type:type.value,length:length.value===''?0:Number(length.value),min:Number(min.value),custom:custom.value.trim()});
 function lock(on){busy=on;search.disabled=on||fetching;refresh.disabled=on||fetching;prev.disabled=on||fetching||offset===0;next.disabled=on||fetching||offset+12>=total;}
 function stop(){if(worker)worker.terminate();worker=null;job=++serial;}
 function fail(msg){stop();key='';lock(false);status.textContent=msg;results.replaceChildren();summary.textContent='Padrões encontrados';warning.hidden=true;total=offset=0;pg.textContent='';lock(false);}
 function startWorker(rows){
  stop();worker=new Worker('/nexo-week-pattern-v189-worker.js?v=189&rev=b');worker.onmessage=({data:m})=>{
   if(m.id!==job)return;
   if(m.action==='progress'){status.textContent='Analisando combinações mistas · '+fmt.format(m.visited)+' grupos examinados';return;}
   if(m.action==='error'){fail(m.error);return;}
   if(m.action==='built'||m.action==='page'){render(m);lock(false);return;}
   if(m.action==='detail'){if(selected===m.data.id&&dialog.open)renderDetail(m.data);lock(false);}
  };
  worker.onerror=()=>fail('Não foi possível executar a análise. Atualize o histórico para tentar novamente.');
  send({action:'build',rows,filters:chosen},'Analisando padrões da semana…');
 }
 function send(m,message){if(!worker)return;job=++serial;lock(true);if(message)status.textContent=message;worker.postMessage({...m,id:job});}
 function renderCoverage(data){
  const c=data.coverage;coverage.replaceChildren();
  const line=el('div','nx189-coverage-line');line.append(el('strong','',c.complete?'Semana completa':'Cobertura parcial'),el('span','nx189-muted',fmt.format(c.rounds)+' pedras confirmadas'));
  coverage.append(line,el('p','nx189-muted','Janela: '+date(data.start)+' — '+date(data.end)+' (Brasília)'),el('p','nx189-muted','Disponível: '+date(c.first)+' — '+date(c.last)),el('p','nx189-muted',c.source+' · '+c.gaps+' interrupções'));
  if(!c.complete)coverage.append(el('p','nx189-warning','A análise usa somente registros disponíveis e não cruza lacunas. '+(c.missingDays.length?'Dias sem registros: '+c.missingDays.join(', ')+'. ':'')+(c.conflicts?'Conflitos excluídos: '+c.conflicts+'. ':'')+(c.invalid?'Registros inválidos excluídos: '+c.invalid+'. ':'')+(c.archiveLimited?'Consulta de arquivos de recuperação limitada.':'')));
 }
 async function load(force=false){
  if(dialog.open&&!force)return;
  if(fetching&&!force)return;
  if(!chosen)chosen=filters();
  const selectedGame=game.value,request=++fetchId;
  if(ctrl)ctrl.abort();ctrl=new AbortController();fetching=true;lock(busy);
  status.textContent='Consultando histórico confirmado…';
  try{
   const r=await fetch('/api/adm/padroes-semana-v189?game_id='+encodeURIComponent(selectedGame),{credentials:'same-origin',cache:'no-store',signal:ctrl.signal});
   const data=await r.json();
   if(request!==fetchId)return;
   if(!r.ok||!data.ok||!Array.isArray(data.rows))throw Error(data.error||'Histórico indisponível. Confira sua sessão ADM.');
   renderCoverage(data);
   let hash=0;for(const x of data.rows)hash=(Math.imul(hash,31)+x[0]*17+x[1]*7+x[2]+x[3])|0;
   const newKey=selectedGame+'|'+data.rows.length+'|'+hash;
   loaded=true;fetching=false;
   if(newKey===key&&worker){status.textContent='Histórico atualizado · '+fmt.format(data.rows.length)+' registros';lock(false);return;}
   key=newKey;startWorker(data.rows);
  }catch(e){if(request!==fetchId||e.name==='AbortError')return;fetching=false;fail(String(e.message||e));}
  finally{if(request===fetchId){fetching=false;lock(busy);}}
 }
 function render(m){
  total=m.total;offset=m.offset;results.replaceChildren();summary.textContent=fmt.format(total)+' padrões encontrados';pg.textContent=total?fmt.format(offset+1)+'–'+fmt.format(Math.min(total,offset+m.items.length))+' de '+fmt.format(total):'';
  warning.hidden=!m.mixedPartial;warning.textContent=m.mixedPartial?'Busca mista ampla limitada por volume. Números e cores exatos estão completos para os dados disponíveis; refine por tamanho ou sequência para explorar combinações mistas.':'';
  for(const p of m.items){
   const card=el('article','nx189-panel nx189-pattern'),top=el('div','nx189-pattern-head');
   top.append(el('span','nx189-tag',kindNames[p.kind]+' · '+fmt.format(p.length)+' pedra(s)'),el('strong','',fmt.format(p.count)+' ocorrências'));
   const tail=el('div','nx189-pattern-tail');
   tail.append(el('span','nx189-muted',fmt.format(p.confirmed)+' seguintes confirmadas'+(p.missing?' · '+fmt.format(p.missing)+' sem próxima confirmada':'')),btn('Ver padrão completo e próximas pedras',()=>open(p.id)));
   const sampleCaption=el('p','nx189-muted',p.kind==='numbers'?'Sequência de números':'Sequência real de exemplo · '+date(p.sampleDate)+' · números podem variar conforme a regra');
   card.append(top,sampleCaption,numberedStrip(p.sample,p.sampleRules,game.value));
   if(p.length>p.sample.length)card.append(el('p','nx189-muted',rangeLabel(0,p.sample.length,p.length)+' · abra os detalhes para ver todas.'));
   if(variableRules(p.sampleRules))card.append(el('p','nx189-muted','Borda tracejada: apenas a cor precisa coincidir.'));
   card.append(tail);results.append(card);
  }
  if(!m.items.length)results.append(el('p','nx189-panel','Nenhuma recorrência com os filtros selecionados.'));
  status.textContent='Análise concluída · '+date(Math.floor(Date.now()/1000));
 }
 function requestPage(n){if(!busy&&n<total)send({action:'page',offset:n},'Carregando padrões…');}
 function open(id){if(busy||fetching)return;selected=id;detailBody.replaceChildren(el('p','','Consultando ocorrências…'));dialog.showModal();detailRequest(0,0);}
 function detailRequest(o,t){if(selected)send({action:'detail',pattern:selected,offset:o,tokenOffset:t});}
 function renderDetail(p){
  detailBody.replaceChildren(el('p','nx189-muted',kindNames[p.kind]+' · '+fmt.format(p.length)+' pedras · '+fmt.format(p.count)+' ocorrências'));
  detailBody.append(el('h3','','Sequência real de exemplo'),numberedStrip(p.sampleChunk,p.tokenChunk,game.value));
  if(variableRules(p.tokenChunk))detailBody.append(el('p','nx189-muted','Borda tracejada: correspondência por cor, não por número. Os números são resultados reais.'));
  if(p.length>100){
   detailBody.append(el('p','nx189-muted',rangeLabel(p.tokenOffset,p.sampleChunk.length,p.length)+' · o mesmo trecho é exibido em todas as ocorrências abaixo.'));
   const tokensNav=el('div','nx189-pager'),a=btn('Pedras anteriores',()=>detailRequest(p.offset,Math.max(0,p.tokenOffset-100))),b=btn('Mais pedras',()=>detailRequest(p.offset,p.tokenOffset+100));
   a.disabled=p.tokenOffset===0;b.disabled=p.tokenOffset+100>=p.length;tokensNav.append(a,b);detailBody.append(tokensNav);
  }
  detailBody.append(el('h3','','Distribuição das próximas pedras'),el('p','nx189-muted',fmt.format(p.confirmed)+' confirmadas · '+fmt.format(p.missing)+' sem sequência confirmada'));
  const charts=el('div','nx189-distribution');
  function bar(token,n){
   const r=el('div','nx189-bar-row'),m=el('meter');m.min=0;m.max=Math.max(1,p.confirmed);m.value=n;
   const ratio=p.confirmed?(100*n/p.confirmed).toLocaleString('pt-BR',{maximumFractionDigits:1}):'0';
   const label=token==='red'?(game.value==='brabet-double'?'Vermelho':'Laranja'):stoneNames[token];
   r.append(stone(token,game.value),m,el('strong','',(label?label+' · ':'')+fmt.format(n)+' · '+ratio+'%'));return r;
  }
  for(const c of ['white','red','black'])charts.append(bar(c,p.byColor[c]));
  detailBody.append(charts,el('h3','','Por número'));
  const numbers=el('div','nx189-distribution');for(let n=0;n<=14;n++)numbers.append(bar('n:'+n,p.byNumber[n]));detailBody.append(numbers,el('h3','','Todas as ocorrências'));
  const events=el('div','nx189-events');
  for(const e of p.entries){
   const item=el('div','nx189-event nx189-occurrence'),info=el('div');info.append(el('strong','','Formado em '+date(e.end)),el('p','nx189-muted','Início '+date(e.start)+' · seq. '+e.firstSeq+'–'+e.lastSeq));
   const after=el('div','nx189-event-after nx189-next');
   after.append(el('span','nx189-muted','Pedra seguinte'));
   if(e.next)after.append(stone('n:'+e.next.number,game.value),el('span','',date(e.next.minute_epoch)));else after.append(el('span','nx189-muted','Sem próxima confirmada'));
   item.append(info,numberedStrip(e.numbers,p.tokenChunk,game.value),after);events.append(item);
  }
  const nav=el('div','nx189-pager'),a=btn('Anterior',()=>detailRequest(Math.max(0,p.offset-20),p.tokenOffset)),b=btn('Próxima',()=>detailRequest(p.offset+20,p.tokenOffset));
  a.disabled=p.offset===0;b.disabled=p.offset+20>=p.count;nav.append(a,el('span','nx189-muted',fmt.format(p.offset+1)+'–'+fmt.format(p.offset+p.entries.length)),b);
  detailBody.append(events,nav);
 }
 form.addEventListener('submit',e=>{e.preventDefault();if(busy||fetching)return;chosen=filters();if(worker)send({action:'search',filters:chosen},'Buscando recorrências…');else load(true);});
 game.addEventListener('change',()=>{++fetchId;if(ctrl)ctrl.abort();fetching=false;stop();key='';loaded=false;results.replaceChildren();coverage.replaceChildren();total=offset=0;pg.textContent='';warning.hidden=true;chosen=filters();lock(false);load(true);});
 function visible(){const shell=$('shell');return !page.hidden&&(!shell||!shell.hidden);}
 function activate(){if(visible()&&!loaded&&!fetching&&!busy)load();}
 new MutationObserver(activate).observe(page,{attributes:true,attributeFilter:['hidden']});
 if($('shell'))new MutationObserver(activate).observe($('shell'),{attributes:true,attributeFilter:['hidden']});
 setInterval(()=>{if(visible()&&!busy&&!fetching&&!dialog.open)load();},60000);
 activate();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
