import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('worker/public/historicos.html','utf8');
const css=readFileSync('worker/public/nexo-v67.css','utf8');
const js=readFileSync('worker/public/nexo-v67.js','utf8');
const index=readFileSync('worker/public/index.html','utf8');
const cloud=readFileSync('worker/src/nexo-cloud-v5.js','utf8');

test('V141: abertura direta e ADM protegido',()=>{
 const entry=readFileSync('worker/public/nexo-v141-entry.js','utf8');
 const owner=readFileSync('worker/public/nexo-v145-session.js','utf8');
 const manifest=JSON.parse(readFileSync('worker/public/nexo-pro.webmanifest','utf8'));

 assert.match(entry,/location\.replace\('\/historicos\.html'/);
 assert.match(index,/nexo-v141-entry\.js/);
 assert.doesNotMatch(index,/NEXO Local|NEXO Cloud/i);
 assert.doesNotMatch(index,/href="\/adm\.html"/);
 assert.equal(manifest.start_url,'/historicos.html');
 // NEXO V8.1: abertura direta, sem reintroduzir o overlay antigo.
 assert.doesNotMatch(html,/<div\b[^>]*\bid="nx141-launch"/);
 assert.doesNotMatch(html,/<script\b[^>]*nexo-v1615-launch\.js/);
 assert.match(html,/NEXO_NO_OLD_SPLASH_V8/);
 assert.match(html,/id="n67-start"/);
 assert.match(html,/id="n67-history"/);
 assert.match(html,/id="nx6-menu-open"/);
 assert.match(html,/nexo-v145-session\.js/);
 assert.match(owner,/\/api\/adm\/me/);
 assert.match(owner,/j\?\.ok!==true/);
 assert.match(owner,/cache:'no-store'/);
});
test('V6.7: menu lateral rolavel agrupa plataformas e jogos',()=>{
 for(const id of ['nx6-drawer','nx6-menu-close','nx6-nav','nx6-search','nx6-backdrop'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(css,/\.n67-nav\{overflow:auto/);assert.match(js,/gamesOf\(platform\)/);assert.match(js,/details/);assert.match(js,/renderMenu/);
});
test('V6.7: seletor de jogo so recebe os da plataforma atual',()=>{
 assert.match(js,/for\(const game of gamesOf\(g\.platform\)\)/);
 assert.match(html,/id="nx6-game"/);assert.match(html,/id="n67-number"/);assert.match(html,/id="n67-date"/);
});
test('V6.7: Double mantém exatamente oito pedras por linha em celulares',()=>{
 assert.match(css,/\.n67-grid\{display:grid;grid-template-columns:repeat\(8,minmax\(0,1fr\)\)/);
 assert.match(css,/@media\(max-width:650px\)[\s\S]*?\.n67-grid\{grid-template-columns:repeat\(8,minmax\(0,1fr\)\)/);
 assert.match(js,/n67-stone-double/);assert.match(js,/n67-white-bolt/);
});
test('V6.7: histórico Blitz Double e Crash consultam legado e Cloud e preferem mais recente',()=>{
 assert.match(js,/\/api\/history\?game_id=blitz-double&limit=200/);
 assert.match(js,/\/api\/crash\/history\?limit=200/);
 assert.match(js,/\/api\/cloud\/history\?game_id=/);
 assert.match(js,/function chooseBest/);assert.match(js,/latestOf\(legacy,kind\)/);
 assert.doesNotMatch(js,/Math\.random\(/);
});
test('V6.7: consulta de 1 s fica suspensa em segundo plano sem confundir com fonte',()=>{
 assert.match(js,/POLL_MS=1000/);assert.match(js,/document\.hidden/);assert.match(js,/stopPolling/);
 assert.match(html,/precis[aã]o de minuto/i);
});
test('V6.7: celebra apenas rodada nova e confirmada, nunca snapshot inicial',()=>{
 assert.match(js,/if\(prev&&mark&&prev!==mark&&age<160\)celebrate\(newer\)/);
 assert.match(js,/Number\(x\.multiplier\)>10/);assert.match(js,/x\.color==='gold'/);assert.match(js,/Number\(x\.number\)===0/);
 assert.match(css,/@keyframes n67-spark/);
});
test('V6.7: novas chamadas nao enviam Telegram e rotas ADM sao links',()=>{
 assert.doesNotMatch(js,/api\/adm|sendMessage|sendSticker|sendAnimation/);
 assert.doesNotMatch(js,/method:\s*['"]POST['"]/);
});
test('V6.9: coletor prioriza Crash e mantem jogos elegiveis',()=>{
 assert.match(cloud,/GAMES\.filter\(g=>g\.eligible\)/);assert.match(cloud,/selectDueGames\(GAMES\.filter\(g=>g\.id==='blitz-double'\|\|g\.id==='brabet-double'\),states,Date\.now\(\),2\)/);
 assert.match(cloud,/blitz-double/);
 assert.match(cloud,/batch:5/);
});

test('V3: o alarme coleta Blitz e Brabet, respeitando intervalo e pausas',async()=>{
 const {NexoCloudCollector}=await import('../worker/src/nexo-cloud-v5.js');
 const data=new Map([['config',{running:true,tickSeconds:5}]]);
 const storage={get:async k=>data.get(k),put:async(k,v)=>data.set(k,v),setAlarm:async()=>{}};
 const engine=new NexoCloudCollector({storage},{});
 const called=[];engine.publish=async()=>{};
 engine.runOne=async(g,states,mirror)=>{called.push([g.id,mirror]);states[g.id]={last_attempt:Date.now(),added:1};return {ok:true};};
 await engine.alarm();
 assert.deepEqual(called.map(x=>x[0]).sort(),['blitz-double','brabet-double']);
 assert.ok(called.every(x=>x[1]===true));
 called.length=0;await engine.alarm();assert.equal(called.length,0);
 data.set('config',{running:false});data.delete('statuses');await engine.alarm();assert.equal(called.length,0);
});
