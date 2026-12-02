(()=>{'use strict';
 const host=document.getElementById('nx123-history');if(!host)return;
 const page=document.getElementById('page-telegram'),open=document.getElementById('nx123-open'),status=document.getElementById('nx123-status'),list=document.getElementById('nx123-groups'),save=document.getElementById('nx123-save'),refresh=document.getElementById('nx123-refresh');
 let busy=false,loaded=false,dirty=false,previous=null,unavailable=[];
 const setStatus=t=>{status.textContent=t};
 async function request(body){const r=await fetch('/api/adm/history-cores-v123',{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});let j={};try{j=await r.json()}catch{}if(!r.ok||j.ok!==true)throw Error('HTTP '+r.status+(j.error?' — '+j.error:''));return j;}
 function lock(value){busy=value;refresh.disabled=value;save.disabled=value||!loaded;for(const input of list.querySelectorAll('input'))input.disabled=value||!loaded;}
 function show(j){if(!Array.isArray(j.groups)||!Array.isArray(j.unavailable))throw Error('Resposta invalida');previous=j.pref;unavailable=j.unavailable;list.replaceChildren();
 for(const g of j.groups){const row=document.createElement('label');row.style.cssText='display:flex;align-items:center;gap:12px;padding:13px;border:1px solid #475569;border-radius:12px;margin:8px 0;';const cb=document.createElement('input');cb.type='checkbox';cb.dataset.chat=g.id;cb.checked=previous?.enabled===true&&previous.groups.includes(g.id);cb.onchange=()=>{dirty=true;setStatus('Alteracoes ainda nao salvas.');};const info=document.createElement('span');const name=document.createElement('strong');name.textContent=g.name;const note=document.createElement('small');note.style.display='block';note.textContent='Exibir historico fixado · '+(g.selected?'Sinais selecionados':'Sinais nao selecionados');info.append(name,note);row.append(cb,info);list.append(row);}
 loaded=true;dirty=false;setStatus((j.groups.length?j.groups.length+' grupo(s) autorizado(s). Marque os desejados e salve.':'Nenhum grupo Cores autorizado disponivel. Adicione o bot como administrador e atualize.')+(previous===null?' Primeiro uso: o historico anterior continua ate salvar.':'')+(unavailable.length?' '+unavailable.length+' destino(s) salvo(s) indisponivel(is); confirme antes de retirar.':''));}
 async function load(force=false){if(busy||(!force&&dirty))return;lock(true);try{show(await request())}catch(e){loaded=false;setStatus('Consulta nao confirmada: '+e.message+'. Use Atualizar grupos. Nenhuma configuracao foi alterada.');}finally{lock(false)}}
 refresh.onclick=()=>{if(!dirty||confirm('Descartar somente as alteracoes ainda nao salvas?'))load(true);};
 save.onclick=async()=>{if(busy||!loaded)return;const groups=[...list.querySelectorAll('input:checked')].map(x=>x.dataset.chat);if(!groups.length&&!confirm('Desativar o historico fixado de Cores em todos os grupos?'))return;if(unavailable.length&&!confirm('Retirar os '+unavailable.length+' destinos atualmente indisponiveis da selecao de historico?'))return;lock(true);try{show(await request({groups,previous,confirmUnavailable:unavailable.length>0}));setStatus('Salvo: '+groups.length+' grupo(s). O observador Termux aplicara a configuracao.');}catch(e){setStatus('Nao salvo: '+e.message+'. Atualize os grupos antes de tentar novamente.');}finally{lock(false)}};
 function visible(){return page&&!page.hidden&&page.getClientRects().length>0&&!document.hidden;}
 let was=false;function check(){const on=visible();if(on&&!was)load();was=on;}
 if(open)open.onclick=()=>{const nav=document.querySelector('#nav button[data-page="telegram"]');if(nav)nav.click();requestAnimationFrame(()=>{host.scrollIntoView({block:'start'});check();});};
 // The section is static HTML, visible even if JS or the API fails. No polling.
 if(page)new MutationObserver(check).observe(page,{attributes:true,attributeFilter:['hidden','class','style']});
 const shell=document.getElementById('shell');if(shell)new MutationObserver(check).observe(shell,{attributes:true,attributeFilter:['hidden','class','style']});
 document.addEventListener('visibilitychange',check);check();
})();
