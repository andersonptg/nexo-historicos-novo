(()=>{'use strict';
const root=document.getElementById('nx157');if(!root)return;
const q=id=>document.getElementById(id),button=q('nx157-toggle'),status=q('nx157-status'),body=q('nx157-results'),summary=q('nx157-summary');
const names={'branco-subtracao-casas':'Subtração de Casas','branco-cerco':'Cerco do Branco','branco-sucessora-4':'Sucessora do 4','branco-antecessora-11':'Antecessora do 11'};
let active=false,busy=false,serial=0;
async function call(payload){const r=await fetch('/api/adm/branco-vip/inteligente-v159',{credentials:'same-origin',cache:'no-store',...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});const j=await r.json();if(!r.ok||j.ok!==true||j.version!==159)throw Error('API V159 indisponível');return j;}
const rate=x=>x.green+x.red?x.green/(x.green+x.red):null;
const fmt=x=>new Date(x*1000).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
function el(tag,text,cls){const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x;}
function render(j){active=j.enabled;button.textContent=active?'Desativar':'Ativar';button.dataset.active=String(active);button.disabled=busy;body.replaceChildren();summary.textContent='';
 if(!active){status.textContent='Desativado';return;}
 if(!j.snapshot){status.textContent='Ativo · aguardando análise do motor';return;}
 const s=j.snapshot,age=Math.max(0,Date.now()/1000-s.end);status.textContent=age>180?'Última análise desatualizada':'Ativo · análise atualizada';summary.textContent=`${s.rounds.toLocaleString('pt-BR')} rodadas · ${s.complete?'Cobertura completa':'Cobertura parcial'} · ${s.gaps} lacunas · ${fmt(s.start)} a ${fmt(s.end)}`;
 const rank=x=>{const n=x.green+x.red;if(n<10)return -1;const p=x.green/n,z=1.96;return (p+z*z/(2*n)-z*Math.sqrt((p*(1-p)+z*z/(4*n))/n))/(1+z*z/n);};
 const rows=[...s.results].sort((a,b)=>rank(b)-rank(a)||(b.green+b.red)-(a.green+a.red));
 for(const r of rows){const card=el('article','','nx157-card');card.append(el('h3',names[r.id]||r.id));const metrics=el('div','','nx157-kpis');for(const [label,value,cls] of [['BRANCOS',r.green,'green'],['RED',r.red,'red'],['% HISTÓRICA',rate(r)===null?'—':(rate(r)*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%','rate']]){const box=el('div','','nx157-'+cls);box.append(el('strong',String(value)),el('small',label));metrics.append(box);}card.append(metrics,el('p',`Padrões: ${r.entries} · Pendentes: ${r.pending} · Incompletos: ${r.incomplete}`),el('p',r.green+r.red>=10?'Amostra apta à comparação histórica':'Amostra insuficiente para prioridade'));if(r.byNumber?.length){const d=el('details','');d.append(el('summary','Desempenho por pedra'));for(const n of [...r.byNumber].sort((a,b)=>rank(b)-rank(a)||(b.green+b.red)-(a.green+a.red))){d.append(el('p',`Pedra ${n.number} · ${n.green} brancos / ${n.red} RED · ${rate(n)===null?'—':(rate(n)*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%'} · ${n.green+n.red<10?'amostra pequena':'amostra apta'}`));}card.append(d);}body.append(card);}
}
async function refresh(){if(busy||document.hidden)return;const n=++serial;try{const j=await call();if(n===serial&&!busy)render(j);}catch(e){if(n===serial){button.disabled=true;status.textContent=e.message;}}}
button.onclick=async()=>{if(busy)return;busy=true;++serial;button.disabled=true;try{const wanted=!active,j=await call({enabled:wanted});if(j.enabled!==wanted)throw Error('Não foi possível confirmar a gravação');render(j);}catch(e){status.textContent=e.message;}finally{busy=false;button.disabled=false;}};
refresh();setInterval(refresh,15000);window.addEventListener('focus',refresh);
})();
