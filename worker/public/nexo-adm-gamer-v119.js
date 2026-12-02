(()=>{'use strict';
 const host=document.getElementById('page-geral');if(!host||document.getElementById('nx119-modules'))return;
 const wrap=document.createElement('section');wrap.id='nx119-modules';wrap.className='nx119-section';
 const el=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text||'';if(cls)x.className=cls;return x};
 const nav=(target)=>{const b=document.querySelector('#nav button[data-page="'+target+'"]');if(b)b.click()};
 const item=(title,kind,desc,links)=>{const a=el('article','','nx119-module '+kind);a.append(el('div','BLITZ DOUBLE · CLOUD','eyebrow'),el('h3',title),el('p',desc));const bar=el('div','','nx119-links');for(const [label,fn] of links){const b=el('button',label);b.type='button';b.addEventListener('click',fn);bar.append(b)}a.append(bar);return a};
 wrap.append(item('Cores Blitz','cores','Estratégias, padrões, mensagens, grupos e placares. Uma entrada por ciclo; nova confirmação somente após finalizar o anterior.',[['Estratégias',()=>nav('estrategias')],['Padrões',()=>nav('padroes')],['Mensagens',()=>nav('mensagens')],['Grupos',()=>nav('telegram')],['Placares',()=>nav('placares')]]));
 wrap.append(item('Branco Blitz','white','Horários, proteção, mensagens, mídias e captura. Use os controles originais do módulo Branco.',[['Abrir módulo Branco',()=>{location.href='/branco-vip.html'}]]));
 host.querySelector('.pagehead')?.after(wrap);
 const groups=document.getElementById('group-list');if(groups){const p=el('p','Os grupos aparecem quando o Telegram confirma o bot como administrador. A atualização não seleciona automaticamente novos destinos; revise e salve os grupos desejados.','nx119-info');groups.before(p)}
})();
