// NEXO_BLITZ_V110
// NEXO_HISTORICO_UNICO_V108

(()=>{'use strict';
 const root='/api/adm/recovery/history-prefs';
 const robot=document.querySelector('meta[name="nexo-history-robot"]')?.content;
 const endpoints={'blitz-cores':'/api/adm/groups','brabet-cores':'/api/adm/brabet-cores/groups','blitz-branco':'/api/adm/branco-vip','brabet-branco':'/api/adm/brabet-branco'};
 if(!endpoints[robot]||document.getElementById('nxhist-adm'))return;
 if(robot==='blitz-cores'&&document.getElementById('nx123-history'))return; // NEXO_V123_HISTORY_PANEL
 const anchor=document.getElementById(robot.endsWith('cores')?'group-list':'groups');if(!anchor)return;
 const card=document.createElement('section');card.id='nxhist-adm';card.hidden=true;card.style.cssText='margin:12px 0;padding:12px;border:1px solid #38bdf8;border-radius:12px';
 card.innerHTML='<label style="display:flex;align-items:center;gap:10px"><input type="checkbox" id="nxhist-master" disabled> <strong>Enviar histórico fixado automaticamente</strong></label><small>6 pedras anteriores + resultado atual à direita. Independente dos sinais. Marque os grupos autorizados.</small><p id="nxhist-preview" style="font-size:.85em;overflow-wrap:anywhere"></p><div id="nxhist-groups"></div><button type="button" id="nxhist-save" disabled>Salvar histórico</button> <button type="button" id="nxhist-refresh">Atualizar grupos</button><p id="nxhist-note" role="status"></p>';
 anchor.insertAdjacentElement('afterend',card);
 const blitz110=robot.startsWith('blitz-');card.querySelector('#nxhist-preview').textContent=robot.startsWith('blitz')?'⚫8 | 🟠2 | 🟠5 | ⚪0 | ⚫12 | 🟠3 ➜ 🟠7':'⚫8 | 🔴2 | 🔴5 | ⚪0 | ⚫12 | 🔴3 ➜ 🔴7';if(blitz110){card.querySelector('#nxhist-preview').textContent=robot.endsWith('branco')?'⚫30 | ⚫30 | ⚫31 | 🟠31 ➜ 🔹⚪32🔹':'⚫8 | 🟠2 | 🟠5 | ⚪0 | ⚫12 | 🟠3 ➜ 🟠7';card.querySelector('small').textContent='Ative ou desative o histórico por grupo autorizado e salve. Desativar retira somente o pin; ativar recupera a mesma mensagem.';card.querySelector('#nxhist-master').closest('label').style.display='none';}const $=id=>card.querySelector('#nxhist-'+id);let dirty=false,busy=false,known=[];
 async function api(url,body){const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(j.ok!==true)throw Error('API');return j;}
 async function refresh(force=false){if(busy||(!force&&dirty))return;busy=true;try{
 const [p,g]=await Promise.all([api(root),api(endpoints[robot])]);if(!Array.isArray(g.groups))throw Error('Grupos indisponíveis');
 const pref=p.prefs?.[robot];known=g.groups.filter(x=>x.admin===true&&/^-\d{5,20}$/.test(String(x.id)));card.hidden=false;
 $('master').checked=pref?.enabled===true;$('master').disabled=false;$('groups').replaceChildren();
 for(const group of known){const row=document.createElement('div');row.style.cssText='padding:8px 0;border-bottom:1px solid #64748b44';const title=document.createElement('div');title.textContent=String(group.title||group.name||group.id);row.append(title);
 const lab=document.createElement('label');lab.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap';const cb=document.createElement('input');cb.type='checkbox';cb.dataset.chat=String(group.id);cb.checked=!!pref?.groups?.includes(cb.dataset.chat)&&(!blitz110||pref?.enabled===true);cb.onchange=()=>{dirty=true;};lab.append(cb,document.createTextNode('Exibir histórico fixado'));const sig=document.createElement('small');sig.textContent=group.selected===true?'Sinais: selecionado acima':'Sinais: não selecionado acima';row.append(lab,sig);$('groups').append(row);}
 $('save').disabled=false;$('note').textContent=pref?'Configuração carregada. Novos grupos: marque e salve para autorizar o histórico.':'Primeiro uso: o histórico anterior permanece até você salvar esta seleção.';dirty=false;
 }catch(e){$('note').textContent='Não foi possível carregar: '+e.message;$('save').disabled=true;$('master').disabled=true;card.hidden=card.hidden||String(e.message).includes('401');}finally{busy=false;}}
 $('master').onchange=()=>{dirty=true;};$('refresh').onclick=()=>{if(!dirty||confirm('Descartar alterações ainda não salvas?'))refresh(true);};
 $('save').onclick=async()=>{if(busy)return;busy=true;$('save').disabled=true;try{const ids=[...$('groups').querySelectorAll('input:checked')].map(x=>x.dataset.chat);await api(root,{robot,enabled:blitz110?ids.length>0:$('master').checked,groups:ids});dirty=false;$('note').textContent='Salvo. O observador Termux aplicará ao próximo ciclo.';}catch(e){$('note').textContent='Não salvo: '+e.message;}finally{busy=false;$('save').disabled=false;}};
 refresh();setInterval(()=>{if(!document.hidden)refresh();},15000);
})();
