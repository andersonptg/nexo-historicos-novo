import test from 'node:test';import assert from 'node:assert/strict';
import {new213,append213,save213,load213,maintain213,recent213} from '../worker/src/nexo-gerador-index-v213.js';
import {generateColors213,whiteMinutes213} from '../worker/src/nexo-gerador-modelo-v213.js';
import {admin213,telegram213,publicHook213,colorText213,whiteText213,HOOK213} from '../worker/src/nexo-gerador-telegram-v213.js';
const prefix='nexo-v1/games/blitz-double/',cfgkey='nexo-gerador-v213/config.json';
const storage=()=>{const m=new Map();return {get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v)),delete:async k=>m.delete(k),list:async()=>new Map(),transaction:async function(f){return f(this)}}};
const bucket=()=>{const m=new Map();return {m,get:async k=>m.has(k)?{json:async()=>structuredClone(m.get(k))}:null,put:async(k,v)=>m.set(k,JSON.parse(v)),list:async({prefix,startAfter,limit=1000})=>{const a=[...m.keys()].filter(k=>k.startsWith(prefix)&&(!startAfter||k>startAfter)).sort();return {objects:a.slice(0,limit).map(key=>({key})),truncated:a.length>limit}}}};
const row=(seq,number,minute_epoch)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black'});
function fixture(white=false,fail=false){
 const s=new213();let seq=0,base=1797465600;base-=base%60;
 const push=(n,t,d)=>append213(s,row(++seq,n,t),false,d);
 for(let d=0;d<9;d++)for(let i=0;i<30;i++)for(let j=0;j<12;j++){
  const ns=j===0?[4,9]:j===1?[white&&(!fail||d<6)?0:12,12]:[2,13];for(const n of ns)push(n,base+d*86400+(i*12+j)*60,'2026-12-'+(10+d));
 }
 push(4,base+9*86400,'2026-12-19');push(9,base+9*86400,'2026-12-19');return s;
}
test('V213: adjusted number estimates total 100%, matches V211 actual selected formation',()=>{
 // V211 individual color target may be null, yet actual matched counts are audited.
 const s=fixture(),g=generateColors213(s);assert.ok(g.forecast);assert.equal(g.numbers.length,15);
 assert.equal(g.numbers.reduce((a,b)=>a+b.count,0),g.forecast.total);
 assert.ok(Math.abs(g.numbers.reduce((a,b)=>a+b.estimated,0)-1)<1e-9);
 assert.match(colorText213(g,{seq:s.lastSeq,minute_epoch:s.lastAt}),/não validados individualmente/);
});
test('V213: white minute uses actual archived time and reserved days; future minute only',()=>{
 const s=fixture(true),f=whiteMinutes213(s,(s.lastAt+1)*1000);
 assert.equal(f.target,'white');assert.equal(f.minute,s.lastAt+60);assert.equal(f.offset,1);assert.ok(f.estimated<1);assert.ok(f.testLoss<f.baseLoss);
 assert.match(whiteText213(f,{seq:s.lastSeq,minute_epoch:s.lastAt}),/Minuto candidato/);
 const failed=whiteMinutes213(fixture(true,true),(s.lastAt+1)*1000);assert.equal(failed.target,null);
 const expired=whiteMinutes213(s,(s.lastAt+601)*1000);assert.equal(expired.target,null);
 assert.equal(whiteMinutes213(s,(s.lastAt+1)*1000,1).target,null);
});
test('V213: persist exact ticks, zero and gap; same archive does not append twice',async()=>{
 const s=new213(),st=storage(),t=1797465600;append213(s,row(1,4,t),false,'2026-12-17');append213(s,row(3,0,t+60),false,'2026-12-17');await save213(st,s);
 const a=await load213(st);assert.deepEqual([...a.corpus.slice(0,3)],[4,255,0]);assert.deepEqual([...a.ticks.slice(0,3)],[t,0,t+60]);assert.equal(append213(a,row(3,0,t+60)),false);
 const R2=bucket(),env={R2};R2.m.set(prefix+'days/2026-12-17.json',{game_id:'blitz-double',items:[row(1,4,t),row(2,0,t)]});R2.m.set(prefix+'latest.json',{items:[row(2,0,t),row(1,4,t)]});
 const fresh=storage(),b=await maintain213(env,fresh);assert.equal(b.ready,true);assert.equal(b.rows,2);assert.equal((await maintain213(env,fresh)).rows,2);
 assert.equal(recent213(row(2,0,t),(t+96)*1000),false);
});
function fake(){
 const R2=bucket(),st=storage(),env={R2,NEXO_BOT_ENCRYPTION_KEY:'test-secret-'.repeat(4)},calls=[];let hook='';
 const orig=globalThis.fetch;globalThis.fetch=async(url,opts)=>{
  const method=String(url).split('/').at(-1),body=JSON.parse(opts.body);calls.push({method,body});
  let result=true;if(method==='getMe')result={id:123456789,is_bot:true,username:'nexo_test_bot'};
  if(method==='getWebhookInfo')result={url:hook};
  if(method==='setWebhook')hook=body.url;
  if(method==='deleteWebhook')hook='';
  return new Response(JSON.stringify({ok:true,result}),{status:200,headers:{'Content-Type':'application/json'}});
 };
 R2.m.set('nexo-v3/telegram/owner.json',{id:'111111111'});
 const api=(b,tokens=[])=>admin213(new Request('https://test.example/api/adm/gerador-v213',b?{method:'POST',body:JSON.stringify({...b,confirm:true})}:{}),env,st,async()=>tokens);
 const update=(u,secret)=>telegram213(new Request('https://nexo.internal/v213/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify(u)}),env,st);
 return {R2,st,env,calls,api,update,setHook:x=>hook=x,restore:()=>globalThis.fetch=orig};
}
const token='123456789:'+'a'.repeat(35);
test('V213: new bot encrypted, foreign webhook and reused IDs blocked; enable and pause explicit',async()=>{
 const h=fake();try{
  assert.equal((await h.api({action:'save',token},['123456789:old'])).status,409);
  h.setHook('https://other.example/foreign');assert.equal((await h.api({action:'save',token})).status,409);assert.ok(!h.calls.some(x=>x.method==='setWebhook'));
  h.setHook('');assert.equal((await h.api({action:'save',token})).status,200);
  const c=h.R2.m.get(cfgkey);assert.equal(c.enabled,false);assert.ok(c.encrypted);assert.ok(!JSON.stringify(c).includes(token));
  const state=await(await h.api()).json();assert.ok(!JSON.stringify(state).includes(c.secret));assert.ok(!JSON.stringify(state).includes(c.encrypted.data));
  assert.equal((await h.api({action:'on'})).status,200);assert.equal(h.R2.m.get(cfgkey).enabled,true);
  assert.equal((await h.api({action:'off'})).status,200);assert.equal(h.R2.m.get(cfgkey).enabled,false);assert.ok([...h.R2.m.keys()].every(x=>x===cfgkey||x==='nexo-v3/telegram/owner.json'));
 }finally{h.restore();}
});
test('V213: private Telegram menu, auth, duplicate update and stale source; no group broadcast',async()=>{
 const h=fake();try{
  await h.api({action:'save',token});await h.api({action:'on'});const secret=h.R2.m.get(cfgkey).secret;
  const msg=(id,update_id,type='private')=>({update_id,message:{chat:{id,type},from:{id},text:'/sinais'}});
  assert.equal((await h.update(msg(111111111,1),'bad')).status,401);
  await h.update(msg(111111111,1),secret);const count=h.calls.filter(x=>x.method==='sendMessage').length;
  await h.update(msg(111111111,1),secret);assert.equal(h.calls.filter(x=>x.method==='sendMessage').length,count);
  await h.update(msg(222222222,2,'group'),secret);assert.equal(h.calls.filter(x=>x.method==='sendMessage').length,count);
  await h.update(msg(222222222,3),secret);assert.match(h.calls.at(-1).body.text,/Acesso restrito/);
  await h.update({update_id:4,callback_query:{id:'cb',from:{id:111111111},data:'nx213:generate:cores',message:{message_id:1,chat:{id:111111111,type:'private'}}}},secret);
  assert.match(h.calls.at(-1).body.text,/Histórico atrasado/);
 }finally{h.restore();}
});
test('V213: public hook rejects invalid secrets before accessing coordinator',async()=>{
 const h=fake();try{await h.api({action:'save',token});let called=false;h.env.NEXO_COORDINATOR={idFromName:x=>x,get:()=>({fetch:()=>{called=true;return new Response('ok')}})};
 assert.equal((await publicHook213(new Request('https://test.example'+HOOK213,{method:'POST',body:'{}'}),h.env)).status,401);assert.equal(called,false);
 const secret=h.R2.m.get(cfgkey).secret;assert.equal((await publicHook213(new Request('https://test.example'+HOOK213,{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:'{}'}),h.env)).status,200);assert.equal(called,true);
 }finally{h.restore();}
});
test('V213: full fresh private generation with one result per user, mode and round',async()=>{
 const h=fake();try{
  await h.api({action:'save',token});await h.api({action:'on'});const secret=h.R2.m.get(cfgkey).secret;
  const t=Math.floor(Date.now()/60000)*60,archiveDays=9;let seq=0;
  const dayFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
  // Dates are explicit archive days; timestamps preserve actual chronological minutes.
  for(let d=0;d<archiveDays;d++){
   const base=t-(archiveDays-d)*86400,ds=dayFmt.format(base*1000),items=[];
   for(let i=0;i<30;i++)for(let j=0;j<12;j++){const ns=j===0?[4,9]:j===1?[0,12]:[2,13];for(const n of ns)items.push(row(++seq,n,base+(i*12+j)*60));}
   h.R2.m.set(prefix+'days/'+ds+'.json',{game_id:'blitz-double',items:items.reverse()});
  }
  const last=[row(++seq,4,t),row(++seq,9,t)],ds=dayFmt.format(t*1000);
  h.R2.m.set(prefix+'days/'+ds+'.json',{game_id:'blitz-double',items:[...last].reverse()});h.R2.m.set(prefix+'latest.json',{items:[...last].reverse()});
  await maintain213(h.env,h.st);await maintain213(h.env,h.st);
  const cb=(id,mode)=>({update_id:id,callback_query:{id:'cb'+id,from:{id:111111111},data:'nx213:generate:'+mode,message:{message_id:1,chat:{id:111111111,type:'private'}}}});
  await h.update(cb(20,'cores'),secret);assert.match(h.calls.at(-1).body.text,/NEXO · CORES/);
  await h.update(cb(21,'cores'),secret);assert.match(h.calls.at(-1).body.text,/já foi analisada/);
  await h.update(cb(22,'branco'),secret);assert.match(h.calls.at(-1).body.text,/NEXO · BRANCO/);
  assert.ok(h.calls.filter(x=>x.method==='sendMessage').every(x=>x.body.chat_id==='111111111'));
 }finally{h.restore();}
});
