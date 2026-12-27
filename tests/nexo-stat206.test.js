import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newIndex206,observe206,forecast206,mode206,enabled206,settle206,build206,load206,save206,live206,sync206} from '../worker/src/nexo-stat206.js';
const now=Math.floor(Date.now()/1000);
const row=(seq,number,minute_epoch=now-20)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black',id:String(seq).padStart(32,'0')});
function storage(){const map=new Map();return {get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};}
const prefix='nexo-v1/games/blitz-double/';
function bucket(docs,pageSize=6){return {get:async k=>docs[k]?{json:async()=>structuredClone(docs[k])}:null,list:async ({prefix,startAfter,limit})=>{const all=Object.keys(docs).filter(k=>k.startsWith(prefix)&&(!startAfter||k>startAfter)).sort();const size=Math.min(limit,pageSize);return {objects:all.slice(0,size).map(key=>({key})),truncated:all.length>size};}};}
const feed=(s,nums,start=1)=>nums.forEach((n,i)=>observe206(s,row(start+i,n)));
 const feedDays=(s,nums)=>{const periods=(nums.length-2)/4;for(let i=0;i<nums.length;i++){let elapsed=i>=nums.length-2?0:3-Math.min(2,Math.floor(i/(4*Math.floor(periods/3))));observe206(s,row(i+1,nums[i],now-20-elapsed*86400));}};
test('exact number triple, not only color; probabilities and minimum evidence',()=>{
 const s=newIndex206();feed(s,[1,8,0,4,1,8,0,12,2,8,0,4,1,8,0]);
 const p=forecast206(s,1);
 assert.deepEqual(p.sequence,[1,8,0]);assert.equal(p.total,2);
 assert.deepEqual(p.colors.map(x=>x.count),[1,1,0]);assert.equal(p.target,null);
 assert.equal(forecast206(s).minimum,10);
});
test('a result is counted once, no future result, no crossing seq or time gaps',()=>{
 const s=newIndex206();feed(s,[1,8,0,4]);assert.equal(s.transitions,1);
 assert.equal(observe206(s,row(4,4)),false);
 observe206(s,row(6,5));feed(s,[1,8,0],7);assert.equal(s.transitions,2);
 assert.equal(forecast206(s,1).total,1);
 observe206(s,row(10,4,now+500));assert.equal(s.transitions,2);
});
test('explicit source gap with contiguous seq resets the sequence',()=>{
 const s=newIndex206();s.gapAfter=[3];feed(s,[1,8,0,4]);assert.equal(s.transitions,0);assert.equal(s.tail.length,1);
});
test('mutual exclusion; even a corrupt double flag permits neither',()=>{
 for(const [settings,mode] of [[{},'off'],[{botEnabled:true},'legacy'],[{botEnabled:false,stat206Enabled:true},'stat'],[{botEnabled:true,stat206Enabled:true},'off']]){
  assert.equal(mode206(settings),mode);assert.equal(enabled206(settings,false),mode==='legacy');assert.equal(enabled206(settings,true),mode==='stat');
 }
});
test('backfill all daily pages, chronological order across midnight, no duplicate latest or new signal',async()=>{
 const store=storage();const rows=[1,8,0,4,1,8,0].map((n,i)=>row(i+1,n));
 const docs={[prefix+'days/2026-12-23.json']:{game_id:'blitz-double',items:rows.slice(0,3).reverse()},[prefix+'days/2026-12-24.json']:{game_id:'blitz-double',items:rows.slice(3).reverse()},[prefix+'latest.json']:{items:[...rows].reverse()}};
 const env={R2:bucket(docs,1)};let s=await build206(env,store,newIndex206());assert.equal(s.ready,false);
 s=await build206(env,store,s);assert.equal(s.ready,true);assert.equal(s.days,2);assert.equal(s.rows,7);assert.equal(s.transitions,4);assert.equal(s.forecast.total,0);assert.equal(s.forecast.target,null);assert.equal(s.daySpans.length,2); // V211: a reference across training/test boundaries is not independent
 assert.equal((await load206(store)).counts[0],s.counts[0]);
});
test('forward-only: fresh live entry, exact result, repeated job cannot send again',async()=>{
 const st=storage();let s=newIndex206();let nums=[];
 for(let i=0;i<12;i++)nums.push(1,8,0,4);
 nums.push(1,8);
 feedDays(s,nums);s.ready=true;await save206(st,s);
 const docs={};const env={R2:bucket(docs)};const config={runSession:'current',stat206Enabled:true};const sent=[];
 const a=row(nums.length+1,0);
 docs[prefix+'latest.json']={items:[a,...s.tail.slice().reverse()]};
 const send=async(t,r,f)=>sent.push([t,r.seq,f.total]);
 await live206(env,st,config,[a],Date.now()+10000,send,0,false);
 await live206(env,st,config,[a],Date.now()+10000,send,0,false);
 assert.equal(sent.length,1);assert.deepEqual(sent[0].slice(0,2),['entry_red',a.seq]);assert.ok(sent[0][2]>=10); // V208 chooses the smallest supported formation
 const b=row(a.seq+1,4);
 docs[prefix+'latest.json']={items:[b,a]};
 await live206(env,st,config,[b],Date.now()+10000,send,0,false);
 assert.equal(sent[1][0],'win_red');assert.equal((await load206(st)).stats.exact,1);
});
test('catchup, stale jobs, preactivation seeds and insufficient samples never emit',async()=>{
 for(const reason of ['catchup','expired','baseline','few','newer']){
  const st=storage(),s=newIndex206();const nums=[];
  for(let i=0;i<(reason==='few'?1:12);i++)nums.push(1,8,0,4);
  nums.push(1,8);if(reason==='few')feed(s,nums);else feedDays(s,nums);s.ready=true;await save206(st,s);
  const a=row(nums.length+1,0);const docs={[prefix+'latest.json']:{items:reason==='newer'?[row(a.seq+1,4),a]:[a]}};
  let calls=0;
  await live206({R2:bucket(docs)},st,{runSession:'s'},[a],reason==='expired'?Date.now()-1:Date.now()+10000,async()=>calls++,reason==='baseline'?a.seq:0,reason==='catchup');
  assert.equal(calls,0,reason);
 }
});
test('never resolves a previous session or skips across rounds',()=>{
 const s=newIndex206();s.pending={seq:10,target:'red',session:'old',minute_epoch:now-20};
 assert.equal(settle206(s,row(11,3),'new'),null);assert.equal(s.stats.unresolved,1);
 s.pending={seq:11,target:'black',session:'new',minute_epoch:now-20};assert.equal(settle206(s,row(13,10),'new'),null);assert.equal(s.stats.unresolved,2);
});
test('missing recent bridge forces a full rebuild rather than guessing missing results',async()=>{
 const s=newIndex206();s.ready=true;feed(s,[1,8,0]);const st=storage();
 const next=await sync206({R2:bucket({[prefix+'latest.json']:{items:[row(500,3)]}})},st,s);
 assert.equal(next.ready,false);assert.equal((await load206(st)).lastSeq,0);
});
test('source wiring, shared delivery, routes and separate controls',()=>{
 const js=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const index=js('worker/src/index.js'),adm=js('worker/src/adm.js'),dock=js('worker/public/nexo-dock-v1693.js'),ui=js('worker/public/nexo-stat206-ui.js');
 assert.match(index,/this\.serial\.then\(\(\)=>this\.signalAlarm206\(\)\)/);
 assert.match(index,/stat206Job\(env,storage206/);assert.match(index,/stat206Maintenance/);
 assert.match(adm,/stat206Enabled:true,stat206Baseline/);assert.match(adm,/stat206Enabled:false,botEnabled:false/);
 assert.match(adm,/current\.stat206Enabled=false;current\.botEnabled=true/);
 assert.match(adm,/await fireEvent\(env,cfg,strategy,r,type/);
 assert.match(adm,/enabled206\(currentV97,evt\.stat206===true\)/);
 assert.match(dock,/nx206Dock/);assert.match(ui,/action\('on'\)/);assert.match(ui,/action\('off'\)/);
});
test('coordinator API: authenticated switch is exclusive and OFF never restarts legacy',async()=>{
 const {default:worker,NexoCoordinator}=await import('../worker/src/index.js');
 const docs={};const store=storage();
 const R2={...bucket(docs),put:async(k,b)=>{docs[k]=JSON.parse(b);return {etag:'x'};},delete:async k=>{delete docs[k]}};
 const env={R2,NEXO_ACTIVE_GAME:'blitz-double',NEXO_CORES_LOCAL_RETIRED:'1',NEXO_ADM_PASSWORD:'test-password-'.repeat(4),NEXO_TELEGRAM_BOT_TOKEN:'123456:fake_only_no_actual_calls'};
 const server=new NexoCoordinator({storage:store},env);
 env.NEXO_COORDINATOR={idFromName:n=>n,get:()=>({fetch:r=>server.fetch(r)})};
 const settings='nexo-v3/admin/settings.json';
 docs[settings]={botEnabled:true,runSession:'legacy',privateOnly:false};
 docs['nexo-v3/admin/strategies-blitz-v1.json']=[{id:'a'.repeat(32),enabled:true,gameId:'blitz-double'}];
 docs['nexo-v3/telegram/groups.json']=[{id:'-10012345678',selected:true,admin:true}];
 docs[prefix+'latest.json']={items:[row(10,4)]};
 const request=(path,method='GET',body,cookie='',origin='https://nexo.test')=>new Request('https://nexo.test'+path,{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},...(method==='GET'?{}:{body:JSON.stringify(body||{})})});
 assert.equal((await worker.fetch(request('/api/adm/stat206'),env)).status,401);
 const login=await worker.fetch(request('/api/adm/login','POST',{password:env.NEXO_ADM_PASSWORD}),env);
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const call=(action)=>worker.fetch(request('/api/adm/stat206','POST',{action,confirm:true},cookie),env);
 assert.equal((await worker.fetch(request('/api/adm/stat206','POST',{action:'on',confirm:true},cookie,'https://other.test'),env)).status,403);
 const on=await call('on');assert.equal(on.status,200);assert.equal((await on.json()).mode,'stat');assert.equal(docs[settings].botEnabled,false);assert.equal(docs[settings].stat206Enabled,true);
 const off=await call('off');assert.equal(off.status,200);assert.equal((await off.json()).mode,'off');assert.equal(docs[settings].botEnabled,false);assert.equal(docs[settings].stat206Enabled,false);
 assert.equal((await call('on')).status,200);
 const enable=await worker.fetch(request('/api/adm/telegram/activate','POST',{confirm:true},cookie),env);
 assert.equal(enable.status,200);assert.equal(docs[settings].botEnabled,true);assert.equal(docs[settings].stat206Enabled,false);
});
