// NEXO_INDEPENDENTE_V176
(()=>{'use strict';
const q=id=>document.getElementById(id),nav=q('nav');
const rootNav=q('nav')||document.querySelector('#shell nav');
if(!rootNav)return;
const b=document.createElement('button');b.type='button';b.dataset.page='cloud';b.innerHTML='☁ <span>Motor NEXO Cloud V5</span>';rootNav.append(b);
const main=document.querySelector('#shell main')||document.querySelector('main');
const p=document.createElement('section');p.className='page';p.id='page-cloud';p.hidden=true;
p.innerHTML=`<div class="pagehead"><div><p class="eyebrow">NOVO MOTOR INDEPENDENTE · CLOUDFLARE</p><h1>☁ NEXO Cloud V5</h1><p>Catálogo por plataforma, histórico e diagnóstico de cada coletor. Double e Telegram existentes preservados.</p></div></div><div id="nexo-cloud-adm"><div class="nx5-panel"><h2>Controle do motor</h2><p class="nx5-note">Alarmes de Durable Objects executam na nuvem, sem depender do navegador. As fontes externas podem bloquear o acesso; a coleta não garante segundos ou tempo real. Alarmes e requisições podem ter custo. O envio de sinais do Crash continua desligado.</p><div class="nx5-control"><button type="button" id="nx5-start">Restabelecer histórico</button><button type="button" id="nx5-reload">↻ Atualizar diagnóstico</button></div><p id="nx5-control-status" class="nx5-note">Motor ainda não consultado.</p></div><div class="nx5-panel"><h2>Plataformas e jogos</h2><p class="nx5-note">Todos os jogos catalogados aparecem na seleção pública. A coleta é experimental para Double, Crash e multiplicadores; roletas, Fortune Double, Wheel e Ice Fishing precisam de adaptadores específicos. Status reais, sem resultados fabricados.</p><div class="nx5-control"><label>Plataforma <select id="nx5-platform"><option value="all">Todas</option></select></label><span id="nx5-game-count"></span></div><div class="nx5-scroll"><table><thead><tr><th>Plataforma</th><th>Jogo</th><th>Coleta</th><th>Última confirmação</th><th>Teste</th></tr></thead><tbody id="nx5-games"></tbody></table></div></div></div>`;
main.append(p);
let visible=false,games=[];
async function get(url,opt={}){const res=await fetch(url,{cache:'no-store',credentials:'same-origin',...opt});const data=await res.json();if(!res.ok||data.ok===false)throw Error(data.error||'HTTP '+res.status);return data;}
const post=(path,payload={})=>get('/api/adm/cloud/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
const fmt=millis=>millis?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(millis)):'—';
function render(){const filter=q('nx5-platform').value,body=q('nx5-games');body.replaceChildren();const selected=games.filter(x=>filter==='all'||x.platform===filter);q('nx5-game-count').textContent=selected.length+' jogos';for(const g of selected){const row=document.createElement('tr');for(const txt of [g.platform,g.game,g.status||'aguardando',fmt(g.last_success)]){const td=document.createElement('td');td.textContent=txt;row.append(td)}const td=document.createElement('td');const btn=document.createElement('button');btn.type='button';btn.textContent='Testar';btn.disabled=!g.eligible;btn.onclick=async()=>{btn.disabled=true;btn.textContent='Testando';try{const ret=await post('run-once',{game_id:g.id});q('nx5-control-status').textContent=ret.succeeded?'✅ Resultado de '+g.id+' recebido.':'⚠ '+g.id+': '+(ret.status?.last_error||ret.status?.status||'sem resultado');await load()}catch(e){q('nx5-control-status').textContent=e.message}finally{btn.disabled=false;btn.textContent='Testar'}};td.append(btn);row.append(td);body.append(row)}}
async function load(){try{const [cfg,cat]=await Promise.all([get('/api/adm/cloud/status'),get('/api/cloud/catalog')]);games=cat.games||[];q('nx5-control-status').textContent=(cfg.config?.running?'🟢 Motor ligado':'◯ Motor pausado')+' · '+cat.count+' jogos · '+cat.platforms+' plataformas · '+games.filter(g=>g.status==='atualizado').length+' com coleta confirmada';const ps=q('nx5-platform');if(ps.options.length<2)for(const name of [...new Set(games.map(g=>g.platform))]){const o=document.createElement('option');o.value=name;o.textContent=name;ps.append(o)}render()}catch(e){q('nx5-control-status').textContent='Falha no diagnóstico: '+e.message;}}
function show(){document.querySelectorAll('#shell .page').forEach(x=>x.hidden=x!==p);p.hidden=false;visible=true;const top=q('top-title');if(top)top.textContent='CLOUD · MOTORES E JOGOS';void load()}
b.onclick=()=>setTimeout(show,0);
rootNav.addEventListener('click',e=>{if(e.target.closest('button[data-page]')!==b){visible=false;setTimeout(()=>{p.hidden=true},0)}},true);
q('nx5-platform').onchange=render;
q('nx5-reload').onclick=()=>void load();
q('nx5-start').onclick=async()=>{
 if(!confirm('Restabelecer somente o histórico? Branco e Cores não serão ligados nem pausados.'))return;
 try{const r=await post('recover-v176');q('nx5-control-status').textContent=r.warning||'Motor ligado';await load()}catch(e){q('nx5-control-status').textContent=e.message}
};

setInterval(()=>{if(visible&&!document.hidden)void load()},30000);
})();
