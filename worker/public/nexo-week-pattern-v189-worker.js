/* Search runs away from the ADM UI thread; no network writes, no signals. */
'use strict';
importScripts('/nexo-v17-pattern-core.js?v=17.0.0&nx189=1&rev=b');
let engine=null;
self.onmessage=({data:m})=>{
 try{
  if(m.action==='build'){
   engine=new self.NEXO_V17_PATTERN.Weekly189(m.rows);
   const summary=engine.search({...m.filters,onProgress:p=>self.postMessage({id:m.id,action:'progress',...p})});
   self.postMessage({id:m.id,action:'built',...summary,...engine.page()});
  }else if(m.action==='search'){
   if(!engine)throw Error('Histórico ainda não carregado.');
   const summary=engine.search({...m.filters,onProgress:p=>self.postMessage({id:m.id,action:'progress',...p})});
   self.postMessage({id:m.id,action:'built',...summary,...engine.page()});
  }else if(m.action==='page'){
   if(!engine)throw Error('Histórico ainda não carregado.');
   self.postMessage({id:m.id,action:'page',...engine.page(m.offset)});
  }else if(m.action==='detail'){
   if(!engine)throw Error('Histórico ainda não carregado.');
   self.postMessage({id:m.id,action:'detail',data:engine.detail(m.pattern,m.offset,20,m.tokenOffset)});
  }
 }catch(e){self.postMessage({id:m.id,action:'error',error:String(e?.message||'Erro de análise').slice(0,180)});}
};
