/* V190. Reuse the existing four isolated ADM modules and their original handlers.
   This file does not call an API, send Telegram messages or write configuration. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else api.start(root.document,root);})(globalThis,()=>{
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
const base=p=>String(p||'').replace(/\.html$/,'').replace(/\/$/,'');
const modules={
 '/adm':{title:'BLITZ CORES',file:'/adm.html',type:'colors',start:'telegram'},
 '/brabet-cores':{title:'BRABET CORES',file:'/brabet-cores.html',type:'colors',start:'telegram'},
 '/branco-vip':{title:'BLITZ BRANCO',file:'/branco-vip.html',type:'white',start:'strategies'},
 '/brabet-branco':{title:'BRABET BRANCO',file:'/brabet-branco.html',type:'white',start:'strategies'},
};
const mainTabs=[['telegram','Robô e grupos'],['estrategias','Estratégias'],['mensagens','Mensagens'],['pedras','Pedras e captura'],['midias','Stickers / GIFs'],['placares','Placares'],['configuracoes','Configurações']];
const whiteLabels={strategies:'Robô e estratégias',bot:'Telegram e grupos',messages:'Mensagens',media:'Stickers / GIFs',score:'Placares',capture:'Captura'};
const route=(label,path)=>{
 const k=norm(label),here=base(path),current=modules[here];if(!current)return null;
 if(k==='INICIO')return {path:'/adm.html',tab:'geral'};
 if(k==='MIDIAS')return {path:current.file,tab:current.type==='white'?'media':'midias'};
 for(const m of Object.values(modules))if(k===m.title)return {path:m.file,tab:m.start};
 return null;
};
function start(doc,win){
 const here=base(win.location.pathname),mod=modules[here];if(!doc||!mod)return;
 if(doc.documentElement.dataset.nx190Ready==='1')return;doc.documentElement.dataset.nx190Ready='1';
 const $=id=>doc.getElementById(id);
 const make=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const button=(text,fn)=>{const b=make('button','nx190-tab',text);b.type='button';b.addEventListener('click',fn);return b;};
 const anchor=(text,path,tab)=>{const a=make('a','nx190-shortcut',text);a.href=path+'#'+tab;return a;};
 const activePage=()=>mod.type==='colors'?[...doc.querySelectorAll('main section.page[id^="page-"]')].find(e=>!e.hidden)?.id.slice(5)||'geral':[...doc.querySelectorAll('section[id^="tab-"]')].find(e=>!e.classList.contains('hidden'))?.id.slice(4)||'strategies';
 function localGo(tab){
  const selector=mod.type==='colors'?'#nav button[data-page="'+tab+'"]':'#tabs button[data-tab="'+tab+'"]';
  const b=doc.querySelector(selector);
  if(b){b.click();sync();return;}
  if(win.location.hash!=='#'+tab)win.location.hash=tab;
 }
 function openTarget(t){
  if(base(t.path)===here){localGo(t.tab);return;}
  win.location.assign(t.path+'#'+t.tab);
 }
 function setupDock(){
  const dock=$('v5-dock');if(!dock)return;
  if(dock.dataset.nx190Bound!=='1'){
   dock.dataset.nx190Bound='1';
   // Capture only known module shortcuts; prevent the former floating menu from reopening.
   dock.addEventListener('click',e=>{
    const entry=e.target.closest?.('.v5-dock-item');if(!entry||!dock.contains(entry))return;
    const t=route(entry.lastElementChild?.textContent,win.location.pathname);if(!t)return;
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();e.stopImmediatePropagation();openTarget(t);
   },true);
  }
  for(const entry of dock.querySelectorAll('.v5-dock-item')){
   const label=norm(entry.lastElementChild?.textContent),t=route(label,win.location.pathname);if(!t)continue;
   if(entry.tagName==='A'){const href=t.path+'#'+t.tab;if(entry.getAttribute('href')!==href)entry.setAttribute('href',href);}
   if(label==='MIDIAS')entry.setAttribute('aria-label','Biblioteca de mídias · '+mod.title);
  }
 }
 function settleDock(){
  const dock=$('v5-dock');if(!dock)return;
  const current=activePage(),isHome=here==='/adm'&&current==='geral',isPatterns=here==='/adm'&&current==='padroes';
  for(const entry of dock.querySelectorAll('.v5-dock-item')){
   const label=norm(entry.lastElementChild?.textContent);if(!['INICIO','BLITZ CORES','BRABET CORES','BLITZ BRANCO','BRABET BRANCO','MIDIAS','PADROES'].includes(label))continue;
   const selected=label==='INICIO'?isHome:label==='PADROES'?isPatterns:label===mod.title&&!isHome&&!isPatterns;
   // Media is a shortcut inside the currently selected robot, not a common library.
   for(const c of ['current','is-active','nx110-selected'])entry.classList.toggle(c,selected);
   if(selected){if(entry.getAttribute('aria-current')!=='page')entry.setAttribute('aria-current','page');}
   else if(entry.hasAttribute('aria-current'))entry.removeAttribute('aria-current');
  }
 }
 function jump(el){if(!el)return;el.scrollIntoView?.({block:'start',behavior:'auto'});el.focus?.({preventScroll:true});}
 function setupColors(){
  const general=$('page-geral'),tg=$('page-telegram'),menu=$('nexo-cores-menu');if(!general||!tg||!menu)return;
  if(menu.dataset.nx190Ready!=='1'){
   menu.dataset.nx190Ready='1';menu.classList.add('nx190-module-menu');menu.setAttribute('aria-label','Funções de '+mod.title);
   const title=make('h2','nx190-module-title',mod.title);
   const nav=make('nav','nx190-subnav');nav.setAttribute('aria-label','Abas exclusivas de '+mod.title);
   const tabs=here==='/brabet-cores'?[...mainTabs.slice(0,2),['padroes','Padrões'],...mainTabs.slice(2)]:mainTabs;
   for(const [id,label] of tabs){const b=button(label,()=>localGo(id));b.dataset.nx190Page=id;nav.append(b);}
   menu.replaceChildren(title,nav);general.parentNode.insertBefore(menu,general);
  }
  if(tg.dataset.nx190Ready!=='1'){
   const header=tg.querySelector('.pagehead'),control=$('bot-activate')?.closest('.panel'),groups=$('group-list')?.closest('.panel'),wizard=$('bot-form')?.closest('.bot-wizard');
   if(control&&groups&&wizard&&header&&control!==groups&&control!==wizard&&groups!==wizard){
    tg.dataset.nx190Ready='1';
    const top=make('div','nx190-tg-top');top.id='nx190-tg-top';header.after(top);
    // Move the original DOM nodes intact. Old listeners, IDs and API namespace stay unchanged.
    const stats=$('sum-bot')?.closest('.cards');
    if(stats)top.append(stats);
    control.id=control.id||'nx190-control';groups.id=groups.id||'nx190-groups';wizard.id=wizard.id||'nx190-connect';
    [control,groups,wizard].forEach(p=>{p.classList.add('nx190-tg-panel');p.tabIndex=-1;});
    const quick=make('nav','nx190-quick');quick.setAttribute('aria-label','Acessos rápidos do robô');
    quick.append(button('Ligar / desligar',()=>jump(control)),button('Grupos conectados',()=>jump(groups)),button('Conectar bot / grupo',()=>jump(wizard)));
    top.append(quick,control);const connection=$("v5-tg-status");if(connection)top.append(connection);top.append(groups,wizard);
    const title=header.querySelector('h1');if(title)title.textContent='Robô e grupos · '+mod.title;
    const titleRobot=control.querySelector('h2');if(titleRobot)titleRobot.textContent='Controle dos sinais de cores';
    $('bot-activate').textContent='Ligar sinais de cores';$('bot-deactivate').textContent='Desligar sinais de cores';
    // Keep the actual original warning and original actions (including confirmation).
    const info=make('p','nx190-info','Este controle liga ou desliga apenas os envios de cores deste bot; a coleta do histórico permanece separada.');
    control.prepend(info);
    const groupHelp=make('p','nx190-info','Para adicionar outro grupo, inclua este bot como administrador, confirme o webhook e envie /nexo_grupo se necessário. Atualize e salve os destinos desejados.');
    $('group-list').before(groupHelp);
    if(here==='/adm'){
     const pin=$('nx123-history');if(pin)tg.append(pin);
     const oldShortcut=$('nx123-open');if(oldShortcut){const box=oldShortcut.parentElement;if(box?.children.length===1)box.hidden=true;else oldShortcut.hidden=true;}
     const configuration=$('page-configuracoes');
     const users=[...configuration?.children||[]].find(p=>p.querySelector?.('a[href="/nexo-membros-adm.html"]'));
     if(users)users.hidden=true; // The same global link is already on the Home page.
    }
    for(const box of tg.querySelectorAll(':scope > .two'))if(!box.children.length)box.hidden=true;
   }
  }
  // The global Home keeps only module-level shortcuts, not individual robot commands.
  if(here==='/adm'){
   const old=$('nx119-modules');if(old&&old.dataset.nx190Ready!=='1'){
    old.dataset.nx190Ready='1';old.classList.add('nx190-home-modules');old.replaceChildren(make('h2','nx190-module-title','Módulos independentes'));
    const links=make('div','nx190-module-grid');
    for(const m of Object.values(modules))links.append(anchor(m.title,m.file,m.start));
    old.append(links);
   }
  }
  const current=activePage(),visible=here==='/adm'?current!=='geral'&&current!=='padroes':true;
  if(menu.hidden===visible)menu.hidden=!visible;
  for(const b of menu.querySelectorAll('[data-nx190-page]')){
   const yes=b.dataset.nx190Page===current;
   b.classList.toggle('nx190-active',yes);b.setAttribute('aria-current',yes?'page':'false');
  }
 }
 function setupWhite(){
  const tabs=$('tabs');if(!tabs)return;
  if(tabs.dataset.nx190Ready!=='1'){
   tabs.dataset.nx190Ready='1';tabs.classList.add('nx190-white-tabs');tabs.setAttribute('aria-label','Funções de '+mod.title);
   for(const b of tabs.querySelectorAll('button[data-tab]'))if(whiteLabels[b.dataset.tab])b.textContent=whiteLabels[b.dataset.tab];
   const bot=$('tab-bot'),groups=$('groups');
   if(bot&&groups){
    const h=bot.querySelector('h2');if(h)h.textContent='Bot exclusivo · '+mod.title;
    if(!$('nx190-white-refresh')){
     const refresh=button('Atualizar grupos',async()=>{
      if(typeof reload!=='function')return;
      const current=typeof state!=='undefined'?state:null;
      if(current?.groups&&[...groups.querySelectorAll('.groupToggle')].some(c=>c.checked!==!!current.groups.find(g=>String(g.id)===c.dataset.id)?.selected)){
       if(typeof say==='function')say('Salve os grupos selecionados antes de atualizar.',true);return;
      }
      // A manual reload uses this module's original read endpoint; no settings are written.
      if(!win.confirm('Atualizar os dados deste robô Branco? Alterações ainda não salvas em outras abas serão descartadas.'))return;
      refresh.disabled=true;
      try{await reload();if(typeof say==='function')say('Grupos deste Branco atualizados.');}
      catch(e){if(typeof say==='function')say(e.message||'Falha ao atualizar grupos.',true);}
      finally{refresh.disabled=false;}
     });refresh.id='nx190-white-refresh';groups.before(refresh);
    }
   }
  }
 }
 function sync(){setupDock();if(mod.type==='colors')setupColors();else setupWhite();settleDock();}
 let frame=0;const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;sync();});};
 function init(){
  sync();
  const obs=new win.MutationObserver(schedule);
  obs.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  win.addEventListener('hashchange',schedule);win.addEventListener('popstate',schedule);win.addEventListener('pageshow',schedule);
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
}
return {route,modules,mainTabs,whiteLabels,start};
});
