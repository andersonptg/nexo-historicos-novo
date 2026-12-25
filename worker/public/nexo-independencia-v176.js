(()=>{'use strict';
const mount=document.getElementById('nx176-status');if(!mount)return;
const out=mount.querySelector('[data-history]'),feed=mount.querySelector('[data-feed]'),cloud=mount.querySelector('[data-cloud]'),button=mount.querySelector('[data-recover]'),note=mount.querySelector('[data-note]');
let pending=false,timer=null,serial=0;
async function api(path,body){const r=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000),...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});const j=await r.json();if(!r.ok||j.ok===false)throw Error(j.error||'Consulta indisponível');return j;}
async function refresh(){
 if(pending||document.hidden||mount.closest('[hidden]'))return;const n=++serial;
 const [h,c]=await Promise.allSettled([api('/api/history?game_id=blitz-double&limit=1'),api('/api/adm/cloud/status')]);if(n!==serial||pending)return;
 if(h.status==='fulfilled'){const row=h.value.items?.[0],age=Math.floor(Date.now()/1000)-Number(row?.minute_epoch||0);const ok=!!row&&age>=-120&&age<=150;out.textContent=ok?'Histórico atualizado':'Histórico aguardando novas pedras';mount.dataset.live=String(ok);feed.textContent=row?'Última pedra: '+Math.max(0,age)+' s atrás':'Nenhuma rodada confirmada';}
 else {out.textContent='Histórico não confirmado';mount.dataset.live='false';feed.textContent='Consulta indisponível';}
 if(c.status==='fulfilled'){const st=c.value.statuses?.['blitz-double'];cloud.textContent=(c.value.config?.running?'Coletor Cloudflare solicitado':'Coletor Cloudflare parado')+(st?.last_error?' · '+String(st.last_error).slice(0,100):'');}
 else cloud.textContent='Coletor Cloudflare sem confirmação';
}
button.onclick=async()=>{if(pending)return;pending=true;++serial;button.disabled=true;note.textContent='Solicitando recuperação exclusiva da coleta…';try{await api('/api/adm/cloud/recover-v176',{});note.textContent='Ordem confirmada. Aguardando nova pedra real; robôs não foram alterados.';}catch(e){note.textContent='Recuperação não confirmada: '+e.message;}finally{pending=false;button.disabled=false;refresh();}};
refresh();timer=setInterval(refresh,20000);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(timer);});
})();
