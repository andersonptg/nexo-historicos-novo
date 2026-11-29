/* NEXO V8.7 — entrada única no submenu Cores, sem mudar autorização. */
(()=>{'use strict';
const path=location.pathname.replace(/\.html$/,'');
const colors=path==='/adm'||path==='/brabet-cores';
if(!colors)return;
const boot=document.getElementById('nexo-v87-start');
const shell=document.getElementById('shell');
const login=document.getElementById('login');
if(!shell||!login)return;
let pending=new URL(location.href).searchParams.get('nexo-menu')==='cores';
function sync(){
 const loginVisible=!login.hidden&&getComputedStyle(login).visibility!=='hidden'&&getComputedStyle(login).display!=='none';
 if(boot&&(!shell.hidden||loginVisible))boot.hidden=true;
 if(!pending||shell.hidden)return;
 const menu=document.getElementById('nexo-cores-menu');
 if(!menu)return;
 menu.hidden=false;pending=false;
 const u=new URL(location.href);u.searchParams.delete('nexo-menu');
 history.replaceState(history.state,'',u.pathname+u.search+u.hash);
}
const observer=new MutationObserver(sync);
observer.observe(shell,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
observer.observe(login,{attributes:true,attributeFilter:['hidden','style','class']});
sync();
// Não carrega informações privadas nem mantém sessão em armazenamento local.
window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
window.addEventListener('pageshow',e=>{if(e.persisted){observer.observe(shell,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});observer.observe(login,{attributes:true,attributeFilter:['hidden','style','class']});sync();}});
})();
