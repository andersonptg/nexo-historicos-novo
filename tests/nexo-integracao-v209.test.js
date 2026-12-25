import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudTest} from '../worker/src/nexo-cloud-v5.js';
import {NexoCoordinator} from '../worker/src/index.js';
import {queueIndependent176} from '../worker/src/nexo-independencia-v176.js';
import {STAT_KEY} from '../worker/src/nexo-stat206.js';
const key='nexo-v3/admin/settings.json', latest='nexo-v1/games/blitz-double/latest.json';
const game=cloudTest.GAMES.find(g=>g.id==='blitz-double');
const nums=[7,12,1,3,1,12,0,13,14,2];
const pairs=nums.map((n,i)=>(n===0?'<img alt="Branco">':'<span>'+n+'</span>')+'<span>13:'+String(42-Math.floor(i/2)).padStart(2,'0')+'</span>').join('');
const page=marker=>'<h2>'+marker+'</h2><span>Abrir</span><span>Seleção Múltipla</span>'+pairs;
test('V209: cabeçalho real com quebra de linha e tabs, legado e inglês, preserva ordem e zero',()=>{
 for(const marker of ['Conectando - 200\n\tResultados','Conectando - 200 Resultados','Sem destaque','Connecting - 200\r\nResults']){
  const got=cloudTest.sourceRows(page(marker),game);
  assert.deepEqual(got.map(x=>x.number),nums);
  assert.equal(got[6].color,'white');
  assert.ok(got.every((r,i)=>!i||r.minute_epoch<=got[i-1].minute_epoch));
 }
});
test('V209: não adivinha pedras quando o marcador ou a janela está ausente',()=>{
 assert.throws(()=>cloudTest.sourceRows(page('Página sem título de resultados'),game),/marcador dos resultados ausente/);
 assert.throws(()=>cloudTest.sourceRows('<h2>Conectando - 200\nResultados</h2><p>7</p><p>13:42</p>',game),/JANELA_INSUFICIENTE/);
});
function harness(settings){
 const raw=new Map([[key,JSON.stringify(settings)]]),jobs=new Map(),tasks=[];
 const R2={
  get:async k=>raw.has(k)?{json:async()=>JSON.parse(raw.get(k))}:null,
  put:async(k,v)=>{raw.set(k,String(v));return {etag:'x'}},
  delete:async k=>raw.delete(k),
  list:async({prefix='',limit=100})=>({objects:[...raw.keys()].filter(k=>k.startsWith(prefix)).sort().slice(0,limit).map(key=>({key})),truncated:false})
 };
 const storage={
  get:async k=>structuredClone(jobs.get(k)),
  put:async(k,v)=>jobs.set(k,structuredClone(v)),
  delete:async k=>jobs.delete(k),
  list:async({prefix,limit=100})=>new Map([...jobs].filter(([k])=>k.startsWith(prefix)).sort(([a],[b])=>a.localeCompare(b)).slice(0,limit)),
  async transaction(fn){return fn(this)},
  async setAlarm(){}
 };
 const env={R2,NEXO_ACTIVE_GAME:'blitz-double',NEXO_HISTORY_INDEPENDENT_V176:'1'};
 const server=new NexoCoordinator({storage,waitUntil:p=>tasks.push(p)},env);
 const stamp=Math.floor(Date.now()/60000)*60;
 const row={id:'a'.repeat(32),seq:1,number:7,color:'red',minute_epoch:stamp};
 const ingest=()=>server.fetch(new Request('https://nexo.internal/v11/ingest',{method:'POST',body:JSON.stringify({game_id:'blitz-double',items:[row]})}));
 return {raw,jobs,tasks,storage,env,server,row,ingest};
}
test('V209: coleta e fila funcionam para os dois modos exclusivos, nenhum envio quando todos off ou ambos on',async()=>{
 for(const [manual,stat,queued] of [[true,false,true],[false,true,true],[false,false,false],[true,true,false]]){
  const h=harness({botEnabled:manual,stat206Enabled:stat});
  const response=await h.ingest();assert.equal(response.status,200);
  assert.equal(JSON.parse(h.raw.get(latest)).items[0].number,7);
  assert.equal((await h.storage.list({prefix:'nexo-v18-job/'})).size,queued?1:0);
  assert.equal(JSON.parse(h.raw.get(key)).stat206Enabled,stat);
 }
});
test('V209: a falha de fila estatística não impede o histórico; próxima fila rebasa sem retroenvio',async()=>{
 const h=harness({botEnabled:false,stat206Enabled:true});const rows=[h.row];
 let r=await queueIndependent176(h.env,'blitz-double',rows,false,async()=>{throw Error('falha simulada')});
 assert.equal(r.state,'degraded');
 let passed;
 r=await queueIndependent176(h.env,'blitz-double',[{...h.row,seq:2}],false,async v=>{passed=v;});
 assert.equal(r.state,'rebased');assert.equal(passed.catchup,true);
});
test('V209: histórico não aguarda manutençao/Telegram bloqueado em Cores',async()=>{
 const h=harness({botEnabled:false,stat206Enabled:true});let unblock;
 h.server.serial=new Promise(r=>{unblock=r;});
 try{
  const response=await Promise.race([h.ingest(),new Promise((_,reject)=>setTimeout(()=>reject(Error('histórico bloqueado')),500))]);
  assert.equal(response.status,200);
  assert.equal(JSON.parse(h.raw.get(latest)).items.length,1);
 }finally{unblock();}
});
test('V209: cron independente restaura manutenção e migração do índice mesmo com Cores pausadas',async()=>{
 const h=harness({botEnabled:false,stat206Enabled:false});
 await h.storage.put(STAT_KEY,{version:207,ready:true,stats:{predictions:2,exact:1,miss:1,unresolved:0}});
 const r=await h.server.fetch(new Request('https://nexo.internal/v11/cron',{method:'POST'}));
 assert.equal(r.status,200);
 await Promise.all(h.tasks);
 const s=await h.storage.get(STAT_KEY);assert.equal(s.version,208);
 assert.equal(s.priorStats207.predictions,2);assert.equal(s.ready,false);
 assert.equal(JSON.parse(h.raw.get(key)).stat206Enabled,false);
});
