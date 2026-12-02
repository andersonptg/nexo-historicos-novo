(()=>{'use strict';
 const host=document.getElementById('page-mensagens');if(!host||document.getElementById('nx121-attention'))return;
 const section=document.createElement('section');section.id='nx121-attention';section.className='panel';
 const title=document.createElement('h2');title.textContent='ATENÇÃO · Cores Blitz';
 const detail=document.createElement('p');detail.textContent='Pause somente os avisos de possível sinal (texto, sticker ou GIF). Entradas e resultados continuam. Avisos liberados: intervalo mínimo de 60 segundos.';
 const button=document.createElement('button');button.type='button';button.className='outline';button.disabled=true;button.textContent='Consultando ATENÇÃO…';
 const status=document.createElement('p');status.setAttribute('role','status');section.append(title,detail,button,status);host.querySelector('.pagehead')?.after(section);if(!section.isConnected)host.prepend(section);
 let paused=null,busy=false;
 async function api(body){const r=await fetch('/api/adm/global-signals',{credentials:'same-origin',cache:'no-store',...(body?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(!j.ok||!j.config)throw Error('Resposta inválida');return j.config;}
 function show(cfg){paused=cfg.attentionPausedV121===true;button.textContent=paused?'▶ Retomar ATENÇÃO':'⏸ Pausar ATENÇÃO';status.textContent=paused?'Avisos pausados. Entradas e resultados preservados.':'Avisos liberados. Intervalo mínimo de 60 segundos.';button.disabled=false;}
 async function refresh(){if(busy)return;busy=true;try{show(await api())}catch(e){button.disabled=true;status.textContent='Consulta não confirmada: '+e.message;}finally{busy=false}}
 button.onclick=async()=>{if(busy||paused===null)return;busy=true;button.disabled=true;try{show(await api({mode:'attentionPauseV121',paused:!paused}))}catch(e){status.textContent='Alteração não confirmada: '+e.message;button.disabled=false}finally{busy=false}};
 let visible=false;function check(){const next=!host.hidden&&!document.hidden;if(next&&!visible)refresh();visible=next;}new MutationObserver(check).observe(host,{attributes:true,attributeFilter:['hidden','class','style']});document.addEventListener('visibilitychange',check);check();
})();
