/* NEXO PRO V13 - somente administrador autenticado */
(()=>{'use strict';
function setup(){const root=document.getElementById('page-geral');if(!root||document.getElementById('npro-admin-card'))return;
 const card=document.createElement('section');card.id='npro-admin-card';card.className='npro-adm-control';card.innerHTML=`<h2>1. Botão da plataforma no histórico</h2><p>Edite o texto e a URL pública. Somente o ADM pode salvar. Não inclui token nem dados privados no histórico.</p><label class="npro-switch"><input type="checkbox" id="npro-enable"> Exibir botão na página pública</label><label>Nome do botão<input id="npro-name" type="text" maxlength="55" placeholder="Acessar Blitz oficial"></label><label>Link da plataforma<input id="npro-url" type="url" maxlength="600" placeholder="https://..."></label><button type="button" id="npro-save">💾 Salvar link da plataforma</button><output id="npro-status" role="status"></output><p style="font-size:12px">Link externo abre em nova aba. Não é hospedado nem controlado pelo NEXO.</p>`;
 (root.querySelector('.pagehead')||root).after(card);
 const $=x=>document.getElementById(x);const status=$('npro-status');
 async function send(method,body){const r=await fetch(method==='GET'?'/api/adm/nexo-pro-public/edit':'/api/adm/nexo-pro-public',{method,cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const j=await r.json().catch(()=>({}));if(!r.ok||j.ok!==true)throw Error(j.error||'Falha HTTP '+r.status);return j;}
 // NEXO_V1692_ADMIN_LINK: suggested values only, never auto-save or auto-enable.
 $('npro-save').disabled=true;
 send('GET').then(j=>{$('npro-enable').checked=j.enabled===true;$('npro-name').value=j.url?(j.name||'Acessar Blitz'):'Acessar Blitz';$('npro-url').value=j.url||'https://blitz4.casino/r/myX5R';status.textContent=j.url?'Configuração carregada.':'Sugestão preenchida. Marque Exibir e salve para publicar.';$('npro-save').disabled=false;}).catch(e=>status.textContent='Não foi possível carregar: '+e.message);
 $('npro-save').onclick=async()=>{const name=$('npro-name').value.trim(),url=$('npro-url').value.trim(),enabled=$('npro-enable').checked;status.textContent='Salvando...';$('npro-save').disabled=true;try{const saved=await send('POST',{enabled,name,url});$('npro-enable').checked=saved.enabled===true;$('npro-name').value=saved.name;$('npro-url').value=saved.url;status.textContent=saved.enabled?'✓ Salvo. O botão aparecerá no histórico.':'✓ Salvo. Botão oculto, endereço preservado.';}catch(e){status.textContent='Erro: '+e.message;}finally{$('npro-save').disabled=false;}};
 const floated=document.querySelectorAll('.n12-float-nav,.v11-adm-history');if(floated.length>1)floated.forEach((el,i)=>{if(i>0)el.remove()});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
