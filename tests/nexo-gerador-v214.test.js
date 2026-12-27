import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {admin214,telegram214,publicHook214,registry214,HOOK214,OLDHOOK214,colorText214} from '../worker/src/nexo-gerador-telegram-v214.js';
import {admin213} from '../worker/src/nexo-gerador-telegram-v213.js';
import {newIndex206,observe206,live206,save206,load206} from '../worker/src/nexo-stat206.js';
import {forecast214,auditStatus214,auditRound214} from '../worker/src/nexo-stat214-analise.js';
import {generateColors214,whiteMinutes214} from '../worker/src/nexo-gerador-modelo-v214.js';
import {validatedFixture214} from './nexo-stat214-fixture.js';
import {new213,append213} from '../worker/src/nexo-gerador-index-v213.js';
const now=Math.floor(Date.now()/1000),prefix='nexo-v1/games/blitz-double/',owner='111111111',aid='123456789',bid='987654321',reg='nexo-gerador-v214/registry.json';
const token=id=>id+':'+('a'.repeat(35));
const row=(seq,number,minute_epoch=now-20)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black',id:String(seq).padStart(32,'0')});
const store=()=>{const m=new Map();return {get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),transaction:async f=>f({put:async(k,v)=>m.set(k,structuredClone(v))})}};
const bucket=()=>{const m=new Map();return {m,get:async k=>m.has(k)?{json:async()=>structuredClone(m.get(k))}:null,put:async(k,v)=>m.set(k,JSON.parse(v)),list:async({prefix,startAfter,limit=1000})=>{const a=[...m.keys()].filter(k=>k.startsWith(prefix)&&(!startAfter||k>startAfter)).sort();return {objects:a.slice(0,limit).map(key=>({key})),truncated:a.length>limit}}}};
function fake(){
 const R2=bucket(),st=store(),env={R2,NEXO_BOT_ENCRYPTION_KEY:'test-secret-'.repeat(4)},calls=[],hooks=new Map(),orig=globalThis.fetch;
 R2.m.set('nexo-v3/telegram/owner.json',{id:owner});
 globalThis.fetch=async(url,opts)=>{
  const [,id,method]=/bot(\d+):[^/]+\/([^/]+)$/.exec(String(url)),body=JSON.parse(opts.body);calls.push({id,method,body});let result=true;
  if(method==='getMe')result={id:Number(id),is_bot:true,username:'nexo_bot_'+id};
  if(method==='getWebhookInfo')result={url:hooks.get(id)||''};
  if(method==='setWebhook')hooks.set(id,body.url);
  if(method==='deleteWebhook')hooks.delete(id);
  return Response.json({ok:true,result});
 };
 const req=(b,version)=>new Request('https://test.example/api/adm/gerador-v'+version,b?{method:'POST',body:JSON.stringify({...b,confirm:true})}:{});
 const api=(b,tokens=[])=>admin214(req(b,214),env,st,async()=>tokens);
 const old=b=>admin213(req(b,213),env,st,async()=>[]);
 const upd=(id,u,secret)=>telegram214(new Request('https://nexo.internal/v214/telegram/'+id,{method:'POST',body:JSON.stringify(u),headers:{'X-Telegram-Bot-Api-Secret-Token':secret}}),env,st,id);
 return {env,R2,st,calls,hooks,api,old,upd,restore:()=>globalThis.fetch=orig};
}
const msg=(id,n,type='private')=>({update_id:n,message:{chat:{id:Number(id),type},from:{id:Number(id)},text:'/start'}});
const cb=(n,data)=>({update_id:n,callback_query:{id:'cb'+n,from:{id:Number(owner)},data,message:{message_id:1,chat:{id:Number(owner),type:'private'}}}});
test('V214: multiple tokens, same verified owner, independent controls and private updates',async()=>{
 const h=fake();try{
  const original={botEnabled:true,stat206Enabled:false};h.R2.m.set('nexo-v3/admin/settings.json',original);
  assert.equal((await h.api({action:'save',token:token(aid)},[token(aid)])).status,409);
  h.hooks.set(aid,'https://third-party.test/x');assert.equal((await h.api({action:'save',token:token(aid)})).status,409);h.hooks.delete(aid);
  for(const id of [aid,bid]){assert.equal((await h.api({action:'save',token:token(id)})).status,200);assert.equal((await h.api({action:'on',botId:id})).status,200);}
  const r=h.R2.m.get(reg),a=r.bots.find(c=>c.botId===aid),b=r.bots.find(c=>c.botId===bid);
  assert.notEqual(a.secret,b.secret);assert.equal(h.hooks.get(aid),'https://test.example'+HOOK214+aid);
  const safe=await(await h.api()).json();assert.equal(safe.ownerId,owner);assert.equal(safe.bots.length,2);assert.ok(!JSON.stringify(safe).includes(a.secret));assert.ok(!JSON.stringify(r).includes(token(aid)));
  assert.equal((await h.upd(aid,msg(owner,1),'wrong')).status,401);
  await h.upd(aid,msg(owner,1),a.secret);await h.upd(bid,msg(owner,1),b.secret);
  assert.equal(h.calls.filter(x=>x.method==='sendMessage').length,2);
  await h.upd(aid,msg(owner,1),a.secret);await h.upd(aid,msg(owner,2,'group'),a.secret);
  assert.equal(h.calls.filter(x=>x.method==='sendMessage').length,2);
  await h.upd(aid,msg('222222222',3),a.secret);assert.match(h.calls.at(-1).body.text,/Acesso restrito/);
  await h.api({action:'configure',botId:aid,allowed:['222222222'],follow:2});await h.upd(aid,msg('222222222',4),a.secret);assert.match(h.calls.at(-1).body.text,/Escolha a análise/);
  await h.upd(aid,cb(5,'nx214:generate:cores'),a.secret);assert.match(h.calls.at(-1).body.text,/Histórico atrasado/);
  await h.api({action:'off',botId:aid});await h.upd(aid,msg(owner,6),a.secret);assert.match(h.calls.at(-1).body.text,/pausado/);
  await h.upd(bid,msg(owner,8),b.secret);assert.match(h.calls.at(-1).body.text,/Escolha a análise/);
  assert.equal((await h.api({action:'remove',botId:aid})).status,200);assert.equal(h.hooks.has(aid),false);assert.equal(h.hooks.has(bid),true);
  assert.deepEqual(h.R2.m.get('nexo-v3/admin/settings.json'),original);
 }finally{h.restore();}
});
test('V214: legacy registry and callback migration, replay protection, old webhook retained until explicit recadastro',async()=>{
 const h=fake();try{
  assert.equal((await h.old({action:'save',token:token(aid)})).status,200);assert.equal((await h.old({action:'on'})).status,200);
  const a=(await registry214(h.env)).bots[0];assert.equal(a.enabled,true);assert.equal(a.webhook,'https://test.example'+OLDHOOK214);
  await h.st.put('nx213/update-ids',[11]);await h.upd(aid,msg(owner,11),a.secret);assert.ok(!h.calls.some(x=>x.method==='sendMessage'));
  let forwarded='';h.env.NEXO_COORDINATOR={idFromName:x=>x,get:()=>({fetch:(p)=>{forwarded=p;return Response.json({ok:true})}})};
  const req=new Request('https://test.example'+OLDHOOK214,{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':a.secret},body:'{}'});assert.equal((await publicHook214(req,h.env)).status,200);assert.match(forwarded,new RegExp(aid+'$'));
  await h.upd(aid,cb(12,'nx213:cores'),a.secret);assert.match(h.calls.at(-1).body.text,/CORES/);
  await h.api({action:'off',botId:aid});assert.equal((await h.api({action:'save',token:token(aid)})).status,200);
  assert.equal(h.hooks.get(aid),'https://test.example'+HOOK214+aid);
 }finally{h.restore();}
});
test('V214: existing buttons untouched, old route authenticated, one new central button',async()=>{
 const {default:worker,NexoCoordinator}=await import('../worker/src/index.js'),st=store(),R2=bucket(),env={R2,NEXO_ACTIVE_GAME:'blitz-double',NEXO_ADM_PASSWORD:'secret-test-'.repeat(4)};
 const coord=new NexoCoordinator({storage:st},env);env.NEXO_COORDINATOR={idFromName:x=>x,get:()=>({fetch:r=>coord.fetch(r)})};
 const req=(method,path,b,cookie='',origin='https://test.example')=>new Request('https://test.example'+path,{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},...(b?{body:JSON.stringify(b)}:{})});
 assert.equal((await worker.fetch(req('GET','/api/adm/gerador-v214'),env)).status,401);
 const login=await worker.fetch(req('POST','/api/adm/login',{password:env.NEXO_ADM_PASSWORD}),env),cookie=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await worker.fetch(req('GET','/api/adm/gerador-v214',null,cookie),env)).status,200);
 assert.equal((await worker.fetch(req('GET','/api/adm/gerador-v213',null,cookie),env)).status,410);
 assert.equal((await worker.fetch(req('POST','/api/adm/gerador-v214',{action:'off',confirm:true},cookie,'https://wrong.example'),env)).status,403);
 const html=fs.readFileSync(new URL('../worker/public/adm.html',import.meta.url),'utf8');assert.equal((html.match(/id="nx214-open"/g)||[]).length,1);assert.ok(!html.includes('id="nx213-generator"'));assert.ok(!html.includes('/nexo-gerador-v213.js'));
});
test('V214: independent long formation selection, descriptive number probabilities, reserve days and audit gate',async()=>{
 const s=newIndex206(),nums=[];validatedFixture214(s,nums,row,now);observe206(s,row(nums.length+1,0));const g=generateColors214(s),f=g.forecast;
 assert.equal(f.target,'red');assert.ok(f.validated);assert.ok(f.length>=3);assert.ok(f.trainTotal>=30&&f.validationTotal>=20);assert.ok(f.validation.score<f.validation.baselineScore);
 assert.equal(g.numbers.length,15);assert.equal(g.numbers.reduce((a,b)=>a+b.count,0),f.total);assert.ok(Math.abs(g.numbers.reduce((a,b)=>a+b.estimated,0)-1)<1e-9);assert.ok(f.probabilities.every(p=>p>0&&p<1));assert.match(colorText214(g,row(s.lastSeq,0),2),/não validados individualmente/);
 assert.equal(forecast214(s,Infinity,1).target,null);assert.equal(auditStatus214(null).ready,false);assert.equal(auditStatus214(s.audit214).ready,true);
 const a=auditRound214(null,{...f,auditEligible:true},row(s.lastSeq+1,4),'2026-12-27');assert.equal(a.items.length,1);assert.equal(auditRound214(a,{...f,auditEligible:true},row(s.lastSeq+1,4),'2026-12-27').items.length,1);
 // Same qualifying formation without prospective evidence cannot emit.
 const x=newIndex206(),fresh=[];validatedFixture214(x,fresh,row,now);x.audit214=null;const st=store();await save206(st,x);const r=row(fresh.length+1,0),R2=bucket();R2.m.set(prefix+'latest.json',{items:[r]});
 let emitted=0;await live206({R2},st,{runSession:'test'},[r],Date.now()+10000,async()=>emitted++);assert.equal(emitted,0);assert.match((await load206(st)).signalStatus,/validação prospectiva/);
});
test('V214: actual complete minute, independent historical windows; no past-minute forecast',()=>{
 const s=new213(),base=Math.floor(now/60)*60-16*86400;let seq=0;
 for(let d=0;d<16;d++)for(let i=0;i<24;i++)for(let j=0;j<12;j++){
  const t=base+d*86400+(i*12+j)*60,ds=new Date((base+d*86400)*1000).toISOString().slice(0,10);
  for(const n of (j===0?[4,9]:j===1?[0,12]:[2,13]))append213(s,row(++seq,n,t),false,ds);
 }
 let t=base+16*86400;for(const n of [4,9])append213(s,row(++seq,n,t),false,new Date(t*1000).toISOString().slice(0,10));
 const f=whiteMinutes214(s,(t+1)*1000);assert.equal(f.target,'white');assert.ok(f.minute>t);assert.ok(f.estimated<1);assert.ok(f.testLoss<f.baseLoss);
 assert.equal(whiteMinutes214(s,(t+601)*1000).target,null);assert.equal(whiteMinutes214(s,(t+1)*1000,1).target,null);
});
test('V214: long patterns beyond 100 compete with shorter formations, no forced small sequence',()=>{
 const s=newIndex206(),p=[...Array.from({length:104},(_,i)=>8+(i%7)),1,8,0];let seq=0;
 for(let day=16;day>=1;day--)for(let i=0;i<24;i++)for(const [j,n] of [...p,4].entries())observe206(s,row(++seq,n,now-20-day*86400),j===0);
 for(const [j,n] of p.entries())observe206(s,row(++seq,n,now-20),j===0);
 const f=forecast214(s);assert.equal(f.target,'red');assert.ok(f.length>100);assert.ok(f.trainTotal>=30);assert.ok(f.validationTotal>=20);
});
test('V214: fresh private analysis, per-mode per-bot deduplication, observed direct and G1 results',async()=>{
 const h=fake(),timeOrig=Date.now,t=Math.floor(now/60)*60;
 try{
  Date.now=()=>1000*(t+5);
  const s=new213(),fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});let seq=0;
  for(let d=16;d>=1;d--){const items=[],base=t-d*86400;for(let i=0;i<24;i++)for(let j=0;j<12;j++)for(const n of (j===0?[4,9]:j===1?[0,12]:[2,13])){
   const r=row(++seq,n,base+(i*12+j)*60);items.push(r);
  }h.R2.m.set(prefix+'days/'+fmt.format(base*1000)+'.json',{game_id:'blitz-double',items:items.reverse()});}
  const head=[row(++seq,4,t),row(++seq,9,t)];h.R2.m.set(prefix+'days/'+fmt.format(t*1000)+'.json',{game_id:'blitz-double',items:[...head].reverse()});h.R2.m.set(prefix+'latest.json',{items:[...head].reverse()});
  const {maintainGenerator214}=await import('../worker/src/nexo-gerador-telegram-v214.js');
  for(const id of [aid,bid]){await h.api({action:'save',token:token(id)});await h.api({action:'configure',botId:id,allowed:[],follow:2});await h.api({action:'on',botId:id});}
  for(let i=0;i<5;i++)await maintainGenerator214(h.env,h.st);
  const r=await registry214(h.env),a=r.bots.find(c=>c.botId===aid),b=r.bots.find(c=>c.botId===bid);
  await h.upd(aid,cb(30,'nx214:generate:cores'),a.secret);assert.match(h.calls.at(-1).body.text,/NEXO · CORES/);
  await h.upd(aid,cb(31,'nx214:generate:cores'),a.secret);assert.match(h.calls.at(-1).body.text,/já foi analisada/);
  await h.upd(bid,cb(30,'nx214:generate:cores'),b.secret);assert.match(h.calls.at(-1).body.text,/NEXO · CORES/);
  await h.upd(aid,cb(32,'nx214:generate:branco'),a.secret);assert.match(h.calls.at(-1).body.text,/NEXO · BRANCO/);
  // Synthetic saved analysis to verify tracking only reads the real chronological records.
  await h.st.put('nx214/runs/'+aid,{[owner+':cores']:{seq,at:Date.now(),target:'black',follow:2}});
  h.R2.m.set(prefix+'latest.json',{items:[row(seq+2,12,t+60),row(seq+1,4,t),...head].reverse()});
  await h.upd(aid,cb(33,'nx214:track:cores'),a.secret);assert.match(h.calls.at(-1).body.text,/Resultado direto: 🟠4/);assert.match(h.calls.at(-1).body.text,/G1 \(observação\): ⚫12/);
 }finally{Date.now=timeOrig;h.restore();}
});
test('V214: held-out days that contradict the learning sample suppress the target',()=>{
 const s=newIndex206();let seq=0;
 for(let day=16;day>=1;day--)for(let i=0;i<24;i++)for(const [j,n] of [1,8,0,day>4?4:12].entries())observe206(s,row(++seq,n,now-20-day*86400),j===0);
 for(const [j,n] of [1,8,0].entries())observe206(s,row(++seq,n,now-20),j===0);
 const f=forecast214(s);assert.equal(f.target,null);assert.equal(f.validated,false);assert.ok(f.blockers.some(x=>x.startsWith('validation')));
});

test('V214.1: background prepares both modes and button uses cache without opening daily archives or writing the index',async()=>{
 const h=fake(),timeOrig=Date.now,t=Math.floor(now/60)*60;
 try{
  Date.now=()=>1000*(t+5);
  const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});let seq=0;
  for(let d=16;d>=1;d--){const items=[],base=t-d*86400;for(let i=0;i<24;i++)for(let j=0;j<12;j++)for(const n of (j===0?[4,9]:j===1?[0,12]:[2,13]))items.push(row(++seq,n,base+(i*12+j)*60));
   h.R2.m.set(prefix+'days/'+fmt.format(base*1000)+'.json',{game_id:'blitz-double',items:items.reverse()});
  }
  const head=[row(++seq,4,t),row(++seq,9,t)];h.R2.m.set(prefix+'days/'+fmt.format(t*1000)+'.json',{game_id:'blitz-double',items:[...head].reverse()});h.R2.m.set(prefix+'latest.json',{items:[...head].reverse()});
  const {maintainGenerator214}=await import('../worker/src/nexo-gerador-telegram-v214.js');
  await h.api({action:'save',token:token(aid)});await h.api({action:'on',botId:aid});
  const first=await(await maintainGenerator214(h.env,h.st)).json();assert.equal(first.ready,false);assert.ok(first.rows>0);
  const second=await(await maintainGenerator214(h.env,h.st)).json();assert.equal(second.ready,true);assert.deepEqual(second.prepared,{cores:true,branco:true});
  const c=(await registry214(h.env)).bots[0],origGet=h.R2.get,origPut=h.st.put;let archiveReads=0,indexWrites=0;
  h.R2.get=async key=>{if(key.startsWith(prefix+'days/'))archiveReads++;return origGet(key)};
  h.st.put=async(k,v)=>{if(k.startsWith('nx213/index')||k.startsWith('nx213/chunk/')||k.startsWith('nx214/prepared/'))indexWrites++;return origPut(k,v)};
  await h.upd(aid,cb(100,'nx214:generate:cores'),c.secret);assert.equal(h.calls.at(-1).method,'editMessageText');assert.match(h.calls.at(-1).body.text,/NEXO · CORES/);
  await h.upd(aid,cb(101,'nx214:generate:cores'),c.secret);assert.match(h.calls.at(-1).body.text,/mesma consulta/);
  await h.upd(aid,cb(102,'nx214:generate:branco'),c.secret);assert.match(h.calls.at(-1).body.text,/NEXO · BRANCO/);
  assert.equal(archiveReads,0);assert.equal(indexWrites,0);assert.ok(!h.calls.some(x=>x.method==='sendMessage'));
  // A confirmed newer head must invalidate the old prepared result.
  const n=row(++seq,0,t);h.R2.m.set(prefix+'latest.json',{items:[n,...head].reverse()});
  await h.upd(aid,cb(103,'nx214:generate:cores'),c.secret);assert.match(h.calls.at(-1).body.text,new RegExp('#'+n.seq+'(?:\\D|$)'));assert.ok(indexWrites>0);
  // A very old head cannot be returned from cache.
  Date.now=()=>1000*(t+120);
  await h.upd(aid,cb(104,'nx214:generate:cores'),c.secret);assert.match(h.calls.at(-1).body.text,/Histórico atrasado/);
 }finally{Date.now=timeOrig;h.restore();}
});
test('V214.1: source persistence wakes the isolated generator; cron remains fallback',()=>{
 const s=fs.readFileSync(new URL('../worker/src/index.js',import.meta.url),'utf8');
 assert.match(s,/await storage\.delete\(key\);\s*if\(plan\.rows\.length&&typeof this\.state\.waitUntil==='function'\)this\.state\.waitUntil\(cronGenerator214/);
 assert.match(s,/async scheduled\(event,env,ctx\)\{\s*ctx\.waitUntil\(cronGenerator214/);
});

test('V214.2: private next-stone analysis can validate white; public Cores still excludes white',()=>{
 const s=newIndex206();let seq=0;const pattern=[1,8,0,4,12,5];
 for(let day=16;day>=1;day--)for(let i=0;i<24;i++)for(const [j,n] of [...pattern,0].entries())observe206(s,row(++seq,n,now-20-day*86400),j===0);
 for(const [j,n] of pattern.entries())observe206(s,row(++seq,n,now-20),j===0);
 const g=generateColors214(s),f=g.forecast;
 assert.equal(f.target,'white');assert.equal(f.validated,true);assert.equal(f.length,pattern.length);
 assert.deepEqual(f.numberedSequence,pattern);
 assert.ok(f.colors.find(v=>v.color==='white').estimated>Math.max(...f.colors.filter(v=>v.color!=='white').map(v=>v.estimated)));
 assert.notEqual(forecast214(s).target,'white');
 const report=colorText214(g,row(s.lastSeq,5),2);
 assert.match(report,/Última pedra confirmada: 🟠5/);
 assert.match(report,/🟠1 ⚫8 ⚪0 🟠4 ⚫12 🟠5/);
 assert.match(report,/Maior estimativa histórica validada: ⚪ Branco/);
 for(const m of ['Repetição de números','Espelhamento de números','Repetição de cores','Espelhamento de cores','Número inicial + cores','Número inicial + cores espelhadas'])assert.ok(report.includes(m),m);
 assert.ok(report.length<4096);
});
test('V214.3: all lengths compete on estimated percentage and the selected formation retains original numbers',()=>{
 const s=newIndex206();let seq=0;
 const pattern=[1,9,3,12,7,8,2,11,0,4,13];
 for(let day=16;day>=1;day--)for(let i=0;i<24;i++)for(const [j,n] of [...pattern,5].entries())observe206(s,row(++seq,n,now-20-day*86400),j===0);
 for(const [j,n] of pattern.entries())observe206(s,row(++seq,n,now-20),j===0);
 const {forecast:f}=generateColors214(s);
 assert.ok(f.validated);assert.equal(f.methods.find(m=>m.method==='number').observedLength,pattern.length);assert.deepEqual(f.numberedSequence,pattern.slice(-f.length));assert.equal(f.numberedSequence.at(-1),13);
});
test('V214.2: paginated formation retains exact previously indexed numbers; private report is not a new prediction',async()=>{
 const h=fake();try{
  const {save213}=await import('../worker/src/nexo-gerador-index-v213.js');
  const s=new213(),t=Math.floor(now/60)*60,nums=Array.from({length:190},(_,i)=>i%15);
  for(const [i,n] of nums.entries())append213(s,row(i+1,n,t),false,'2026-12-27');
  await save213(h.st,s);
  await h.api({action:'save',token:token(aid)});await h.api({action:'on',botId:aid});const c=(await registry214(h.env)).bots[0];
  const original={seq:190,at:Date.now(),target:'white',follow:0,formation:{generation:s.generation,end:s.corpusLength,length:190}};
  await h.st.put('nx214/runs/'+aid,{[owner+':cores']:original});
  await h.upd(aid,cb(200,'nx214:formation:cores:0'),c.secret);assert.match(h.calls.at(-1).body.text,/1–80 de 190/);
  await h.upd(aid,cb(201,'nx214:formation:cores:2'),c.secret);assert.match(h.calls.at(-1).body.text,/161–190 de 190/);
  assert.deepEqual((await h.st.get('nx214/runs/'+aid))[owner+':cores'],original);
  await h.upd(aid,cb(202,'nx214:formation:cores:3'),c.secret);assert.match(h.calls.at(-1).body.text,/indisponível/);
 }finally{h.restore();}
});
test('V214.2: reversed archival formation is independently compared, current sequence remains in real chronological order',()=>{
 const s=newIndex206();let seq=0,p=[1,8,0,11,4,12,5,13];
 for(let d=16;d>=1;d--)for(let i=0;i<24;i++)for(const [j,n] of [6,...p.slice().reverse()].entries())observe206(s,row(++seq,n,now-20-d*86400),j===0);
 for(const [j,n] of p.entries())observe206(s,row(++seq,n,now-20),j===0);
 const f=generateColors214(s).forecast;
 assert.equal(f.methods.find(m=>m.method==='numberMirror').observedLength,p.length);
 assert.deepEqual(f.numberedSequence,p.slice(-f.length));
 assert.equal(f.numberedSequence.at(-1),13);
});

test('V214.4 independent White live role: own token, same owner, private /start verified even paused, no additional IDs or role collision',async()=>{
 const h=fake();try{
  const settings={botEnabled:true},whiteCfg={enabled:true};h.R2.m.set('nexo-v3/admin/settings.json',settings);h.R2.m.set('nexo-branco-vip/v1/config.json',whiteCfg);
  assert.equal((await h.api({action:'save',token:token(aid)})).status,200);
  assert.equal((await h.api({action:'save',token:token(aid),role:'white-live'})).status,409);
  assert.equal((await h.api({action:'save',token:token(bid),role:'white-live'},[token(bid)])).status,409);
  assert.equal((await h.api({action:'save',token:token(bid),role:'white-live'})).status,200);
  let c=(await registry214(h.env)).bots.find(x=>x.botId===bid);assert.equal(c.role,'white-live');assert.equal(c.enabled,false);
  await h.upd(bid,msg('222222222',20),c.secret);assert.ok(!h.calls.some(x=>x.method==='sendMessage'));
  await h.upd(bid,msg(owner,21,'group'),c.secret);assert.ok(!h.calls.some(x=>x.method==='sendMessage'));
  await h.upd(bid,msg(owner,22),c.secret);assert.match(h.calls.at(-1).body.text,/BRANCO AO VIVO/);
  let j=await(await h.api()).json();assert.equal(j.bots.find(x=>x.botId===bid).live.linked,true);assert.ok(!JSON.stringify(j).includes(c.secret));
  assert.equal((await h.api({action:'configure',botId:bid,allowed:['222222222'],follow:2})).status,409);
  assert.equal((await h.api({action:'on',botId:bid})).status,200);assert.equal((await registry214(h.env)).bots.find(x=>x.botId===aid).enabled,false);
  assert.equal((await h.api({action:'off',botId:bid})).status,200);assert.deepEqual(h.R2.m.get('nexo-v3/admin/settings.json'),settings);assert.deepEqual(h.R2.m.get('nexo-branco-vip/v1/config.json'),whiteCfg);
  assert.equal((await h.api({action:'save',token:token(bid),role:'white-live'})).status,200);j=await(await h.api()).json();assert.equal(j.bots.find(x=>x.botId===bid).live.linked,false);
 }finally{h.restore();}
});

test('V214.4 background prepares both analysis sources with only dedicated White bot enabled, without sending public or unvalidated reports',async()=>{
 const h=fake(),old=Date.now,t=Math.floor(now/60)*60;
 try{
  Date.now=()=>1000*(t+5);
  const {save213}=await import('../worker/src/nexo-gerador-index-v213.js'),{maintainGenerator214}=await import('../worker/src/nexo-gerador-telegram-v214.js');
  const s=new213(),base=t-16*86400;let seq=0;
  for(let d=0;d<16;d++)for(let i=0;i<120;i++){const b=base+d*86400+i*180,dy=new Date(b*1000).toISOString().slice(0,10);for(const [j,n] of [1,8,5,i%3===0?0:4,12,12,8,2].entries())append213(s,row(++seq,n,b+Math.floor(j/3)*60),j===0,dy);}
  const rows=[1,8,5].map(n=>row(++seq,n,t));for(const r of rows)append213(s,r,false,new Date(t*1000).toISOString().slice(0,10));
  s.ready=true;s.gapsReady=true;s.lastKey='indexed';await save213(h.st,s);h.R2.m.set(prefix+'latest.json',{items:rows.slice().reverse()});
  await h.api({action:'save',token:token(bid),role:'white-live'});const c=(await registry214(h.env)).bots[0];await h.upd(bid,msg(owner,30),c.secret);await h.api({action:'on',botId:bid});
  const before=h.calls.filter(c=>c.method==='sendMessage').length,res=await(await maintainGenerator214(h.env,h.st,true)).json();assert.equal(res.ready,true);
  const combined=await h.st.get('nx2144/prepared');assert.equal(combined.head.seq,seq);assert.equal(combined.result.validated,true);
  assert.equal(h.calls.filter(c=>c.method==='sendMessage').length,before);
  assert.ok((await h.st.get('nx2144/audit')).previous);
 }finally{Date.now=old;h.restore();}
});
