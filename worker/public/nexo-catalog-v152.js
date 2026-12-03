(()=>{
'use strict';
const root=document.getElementById('nx152-catalog');if(!root)return;
const status=root.querySelector('[data-status]'), archive=root.querySelector('[data-archive]'), restore=root.querySelector('[data-restore]'), old=document.getElementById('nx152-old');
let current=null,busy=false;
function paint(cfg){current=cfg;const archived=cfg.catalogV152?.archived===true;archive.hidden=archived;restore.hidden=!archived;archive.disabled=busy||cfg.enabled===true;restore.disabled=busy;old.open=!archived;old.querySelector('summary').textContent=archived?'Estratégias anteriores · arquivadas':'Estratégias anteriores · ainda cadastradas';for(const el of old.querySelectorAll('input,textarea,button'))el.disabled=archived;status.textContent=archived?'Catálogo anterior arquivado. Branco pausado; a nova regra é uma documentação pendente de validação do motor.':cfg.enabled?'Pause o Branco completo antes de arquivar as regras antigas.':'Pronto para arquivar as regras anteriores após o motor confirmar a pausa.';}
async function change(action){if(busy||!current)return;const msg=action==='archive'?'Arquivar todas as regras antigas do Branco Blitz e manter os envios pausados? Os placares serão preservados.':'Restaurar as regras antigas, mantendo o motor pausado?';if(!confirm(msg))return;busy=true;archive.disabled=restore.disabled=true;try{await api('/catalog-v152','POST',{action,revision:current.revision});await reload();}catch(e){status.textContent=e.message;}finally{busy=false;archive.disabled=current?.enabled===true;restore.disabled=false;}}
archive.addEventListener('click',()=>change('archive'));restore.addEventListener('click',()=>change('restore'));
window.NexoCatalogV152={paint};if(typeof state!=='undefined'&&state?.config)paint(state.config);
})();
