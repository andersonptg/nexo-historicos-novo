/* NEXO V187 — interface only. Never changes results, filters' values or network APIs. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else api.install(root);
})(globalThis,()=>{
  'use strict';
  function toggle(history,button){
    if(!history||!button)return false;
    const open=history.dataset.nx187Filters!=='open';
    history.dataset.nx187Filters=open?'open':'closed';
    button.setAttribute('aria-expanded',String(open));
    button.textContent=open?'Fechar opções':'Filtros e opções';
    return open;
  }
  function install(w){
    const d=w.document;
    const start=()=>{const history=d.getElementById('n67-history'),button=d.getElementById('nx187-options');
      if(!history||!button||button.dataset.nx187Bound)return;
      button.dataset.nx187Bound='1';
      button.addEventListener('click',()=>toggle(history,button));
    };
    if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start,{once:true});else start();
  }
  return {install,toggle};
});
