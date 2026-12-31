import {validatedFixture214} from './nexo-stat214-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {method207,forecast207,newCorpus207,append207,GAP207,hydrate207,persist207} from '../worker/src/nexo-stat207-patterns.js';
import {newIndex206,observe206,options207,validOptions207,load206,save206,live206,STAT_KEY,settle206} from '../worker/src/nexo-stat206.js';
const now=Math.floor(Date.now()/1000),prefix='nexo-v1/games/blitz-double/';
const row=(seq,number,minute_epoch=now-10)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black',id:seq.toString(16).padStart(32,'0')});
function storage(map=new Map()){return {get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v)),transaction:async fn=>fn({put:async(k,v)=>map.set(k,structuredClone(v))})};}
const color=n=>n===0?2:n<=7?0:1;
const project=(v,kind)=>kind==='color'?color(v):v;
function brute(a,m,kind,mirror,min=2,minLength=2){
 const n=a.length;let observed=null,eligible=null;
 for(let len=m;len>=2;len--){
  const suffix=a.slice(n-len),counts=[0,0,0];
  for(let i=0;i+len<=n-1;i++){
   const sample=a.slice(i,i+len);
   const next=mirror?a[i-1]:a[i+len];
   if(next==null||next===GAP207||sample.includes(GAP207))continue;
   const trend=mirror?[...sample].reverse():sample;
   if(trend.every((v,j)=>project(v,kind)===project(suffix[j],kind)))counts[color(next)]++;
  }
  const total=counts.reduce((x,y)=>x+y,0);
  const best=[...counts].sort((a,b)=>b-a);
  if(!total)continue;
  if(!observed)observed={length:len,total,counts};
  if(!eligible&&len>=minLength&&total>=min&&best[0]>best[1])eligible={length:len,total,counts};
 }
 return {observed,eligible};
}
const simplify=x=>x?{length:x.length,total:x.total,counts:x.colors.map(c=>c.count)}:null;
test('all four variable-length methods agree with exhaustive reference, including reversed direction and gaps',()=>{
 let seed=123;const rand=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
 for(let t=0;t<120;t++){
  const a=Array.from({length:12+rand(65)},()=>rand(15));for(let i=3;i<a.length-5;i++)if(rand(17)===0)a[i]=GAP207;
  const m=Math.min(a.length-1,a.length-1-a.lastIndexOf(GAP207));
  for(const k of ['number','color'])for(const mirror of [false,true]){
   const expected=brute(a,m,k,mirror,2,2),r=method207(Uint8Array.from(a),a.length,m,k,mirror,2,2);
   assert.deepEqual(simplify(r.observed),expected.observed);
   assert.deepEqual(simplify(r.eligible),expected.eligible);
  }
 }
});
test('detects a long exact repetition and a reverse pattern using its historical predecessor, without length cap',()=>{
 const pattern=Array.from({length:73},(_,i)=>(i*i+i*3+7)%15);
 const direct=[...pattern,13,GAP207,...pattern];
 const f=method207(Uint8Array.from(direct),direct.length,pattern.length,'number',false,1);
 assert.equal(f.eligible.length,73);assert.equal(f.eligible.target,'black');assert.equal(f.eligible.total,1);
 const mirror=[4,...pattern,GAP207,...pattern.slice().reverse()];
 const g=method207(Uint8Array.from(mirror),mirror.length,pattern.length,'number',true,1);
 assert.equal(g.eligible.length,73);assert.equal(g.eligible.target,'red');assert.equal(g.eligible.total,1);
});
test('matching colors independent of the exact numbers, and mirror cannot count current palindrome as own example',()=>{
 const a=[1,8,2,10,3,GAP207,7,14,6,12];
 assert.equal(method207(Uint8Array.from(a),a.length,4,'number',false,1).eligible,null);
 const c=method207(Uint8Array.from(a),a.length,4,'color',false,1);assert.equal(c.eligible.length,4);assert.equal(c.eligible.target,'red');
 const b=[9,1,8,1];assert.equal(method207(Uint8Array.from(b),b.length,3,'number',true,1,3).eligible,null);
});
test('minimum length and evidence are real; unsupported methods never create a signal',()=>{
 const p=[1,9,0,4,12];const a=[...p,2,GAP207,...p];
 const r=method207(Uint8Array.from(a),a.length,5,'number',false,10,2);
 assert.equal(r.observed.length,5);assert.equal(r.eligible,null);
 const q=method207(Uint8Array.from(a),a.length,5,'number',false,1,6);assert.equal(q.eligible,null);
});
test('corpus persists incrementally across chunk boundaries and cold restart',async()=>{
 const m=new Map(),store=storage(m),s=newIndex206();
 for(let i=0;i<20010;i++)observe206(s,row(i+1,i%15));
 await save206(store,s);
 const doc=m.get(STAT_KEY);assert.equal(doc.corpus,undefined);assert.equal(doc.savedLength,undefined);assert.equal(doc.corpusLength,20010);
 const restored=await load206(storage(m));assert.equal(restored.corpusLength,20010);assert.equal(restored.corpus[19999],19999%15);
 observe206(restored,row(20011,11));await save206(storage(m),restored);
 const again=await load206(storage(m));assert.equal(again.corpusLength,20011);assert.equal(again.corpus[20010],11);
 assert.equal(Array.from(m.keys()).filter(x=>x.includes('/corpus/')).length,3);
});
test('migration from V206 preserves prior evaluation, then rebuilds without an active old cycle',async()=>{
 const store=storage();await store.put(STAT_KEY,{version:206,ready:true,stats:{predictions:5,exact:2,miss:2,unresolved:0},pending:{seq:1}});
 const migrated=await load206(store);
 assert.equal(migrated.version,208);assert.equal(migrated.ready,false);assert.equal(migrated.pending,null);assert.equal(migrated.priorStats.predictions,5);assert.equal(migrated.priorStats.unresolved,1);assert.equal(migrated.stats.predictions,0);
});
test('Gale 0, 1, 2 and optional messages validation',()=>{
 const defaults=options207({});assert.equal(defaults.maxGale,0);assert.equal(defaults.minMatches,undefined);assert.equal(defaults.minLength,undefined);
 assert.equal(validOptions207({...defaults,maxGale:2,showAfterPattern:false,showProbability:false,showCapture:false}),true);
 assert.equal(validOptions207({...defaults,maxGale:3}),false);assert.equal(validOptions207({...defaults,minMatches:1}),true);assert.equal(options207({stat207Options:{minMatches:1}}).minMatches,undefined);
});
test('real forward cycle: Gale 1 and 2, exact-next score stays separate, no overlapping entries or same-round entry',async()=>{
 const store=storage();const s=newIndex206(),nums=[];
 validatedFixture214(s,nums,row,now);await save206(store,s);
 let latest=[];const env={R2:{get:async()=>({json:async()=>({items:latest})})}};
 const opts=options207({stat207Options:{maxGale:2,showAfterPattern:false,showProbability:false}});
 let settings={runSession:'session',stat206Enabled:true,stat207Options:opts};
 const calls=[],send=async(type,r,f)=>calls.push({type,seq:r.seq,f:structuredClone(f)});
 let seq=nums.length;
 async function live(n){const r=row(++seq,n);latest=[r,...latest].slice(0,200);await live206(env,store,settings,[r],Date.now()+10000,send);}
 await live(0);
 assert.equal(calls[0].type,'entry_red');assert.equal(calls[0].f.options.maxGale,2);assert.equal(calls[0].f.options.showProbability,false);
 settings={...settings,stat207Options:{...opts,maxGale:0,showProbability:true}};
 await live(12);await live(13);await live(4);
 assert.deepEqual(calls.map(v=>v.type),['entry_red','gale1','gale2','win_red']);
 assert.equal(calls[1].f.options.maxGale,2);assert.equal(calls[2].f.options.showProbability,false);
 const result=await load206(store);assert.equal(result.stats.predictions,1);assert.equal(result.stats.miss,1);assert.equal(result.stats.exact,0);assert.equal(result.cycles.win,1);assert.equal(result.pending,null);assert.equal(result.lastCloseSeq,seq);
 // Replay of already settled round cannot issue another message.
 await live206(env,store,settings,[latest[0]],Date.now()+10000,send);
 assert.equal(calls.length,4);
});
test('exact next round and white protection remain distinct; Gale stops at configured limit',()=>{
 const s=newIndex206();s.pending={seq:10,session:'a',minute_epoch:now-20,target:'red',options:{maxGale:1},step:0};
 assert.equal(settle206(s,row(11,9),'a').type,'gale1');assert.equal(settle206(s,row(12,0),'a').type,'win_white');assert.equal(s.stats.miss,1);assert.equal(s.stats.exact,0);assert.equal(s.cycles.white,1);
 s.pending={seq:13,session:'a',minute_epoch:now-20,target:'black',options:{maxGale:0},step:0};
 assert.equal(settle206(s,row(14,4),'a').type,'red');assert.equal(s.cycles.red,1);
});
test('long-color and number search performance is bounded by corpus size, no maximum-pattern truncation',()=>{
 const s={...newCorpus207(),lastSeq:70000};for(let i=0;i<70000;i++)append207(s,(i*7+Math.floor(i/37))%15);
 const f=forecast207(s);assert.equal(f.methods.length,4);assert.ok(f.methods.some(m=>m.observedLength>100));assert.ok(f.sequence.length<=33);
});
test('V248 dashboard and Telegram delivery: separate Gale and terminal edits',async()=>{
 const {stat206Job}=await import('../worker/src/adm.js');
 const st=storage(),s=newIndex206(),nums=[];
 validatedFixture214(s,nums,row,now);await save206(st,s);
 const docs=new Map(),group='-1001234567890',settings='nexo-v3/admin/settings.json';
 const opts={...options207({}),maxGale:1,showAfterPattern:false,showProbability:false,showDetails:false,showStoneAfter:false,showRegistration:false,showHistoryLink:false,showCapture:false};
 docs.set(settings,{runSession:'stat-session',runStartedAt:now-20,botEnabled:false,stat206Enabled:true,privateOnly:true,stat207Options:opts,stat247NumberConfigured:true});
 docs.set('nexo-v3/telegram/groups.json',[{id:group,selected:true,admin:true}]);
 docs.set('nexo-v3/telegram/owner.json',{id:'123456789'});
 docs.set('nexo-v3/admin/global-signals.json',{sendMainEntryV102:false,templates:{}});
 const R2={get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k),list:async({prefix,limit=100})=>({objects:[...docs.keys()].filter(k=>k.startsWith(prefix)).slice(0,limit).map(key=>({key})),truncated:false})};
 const env={R2,NEXO_HISTORY_INDEPENDENT_V176:'1',NEXO_ACTIVE_GAME:'blitz-double',NEXO_TELEGRAM_BOT_TOKEN:'123456:fake_only_no_actual_calls'};
 env.NEXO_COORDINATOR={idFromName:x=>x,get:()=>({fetch:async()=>{assert.fail('O índice do painel já está pronto; não deve chamar outro motor');}})};
 const calls=[],old=globalThis.fetch;let msg=900;
 globalThis.fetch=async(url,init)=>{
  const method=String(url).split('/').at(-1),args=init?.body instanceof FormData?{}:JSON.parse(init?.body||'{}');calls.push({method,args});
  if(method==='getMe')return Response.json({ok:true,result:{id:150,username:'nexo_test'}});
  if(method==='getChatMember')return Response.json({ok:true,result:{status:'administrator'}});
  if(method==='sendMessage')return Response.json({ok:true,result:{message_id:++msg}});
  return Response.json({ok:true,result:true});
 };
 try{
  let seq=nums.length;let latest=[];
  async function go(n){const r=row(++seq,n);observe206(s,r);latest=[r,...latest];docs.set(prefix+'latest.json',{items:latest});
   const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
   // Change the leader mid-cycle. Telegram must send a separate Gale message.
   const target=n===12||n===8?1:0;
   if(target===1){for(let i=1;i<=7;i++){const tmp=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=tmp;}}
   const colors=[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]];
   docs.set('nexo-v241-monitor/latest.json',{version:241,modelVersion:243,result:{head:{...r,game:'blitz-double'},learner243:{color:{target,sequence:[n],estimate:colors[target],method:'fixture do painel',validated:false,test:{n:200,hit:92,days:9}},distribution:{numbers,colors,support:1000}}}});
   assert.equal(await stat206Job(env,st,{id:'blitz-double'},[r],Date.now()+10000,null,false,248),true);}
  await go(0);await go(12);await go(4);
  const events=[...docs.entries()].filter(([k])=>k.startsWith('nexo-v3/events/')).map(([,v])=>v);
  assert.deepEqual(events.map(e=>e.type),['entry_red','gale1','red']);assert.ok(events.every(e=>e.stat207));
  assert.equal(events[0].afterPattern,'');assert.match(events[0].message,/Estimativa histórica, sem garantia/);assert.doesNotMatch(events[0].message,/Número mais observado/);assert.equal(events[0].hideMainEntryV102,false);assert.equal(events[0].registration,undefined);assert.equal(events[0].historyLink168,undefined);
  assert.equal(events[2].stoneAfter,undefined);
  assert.equal(calls.filter(c=>c.method==='sendMessage').length,3);
  const edits=calls.filter(c=>c.method==='editMessageText');assert.equal(edits.length,2);
  assert.equal(edits[0].args.message_id,902);assert.equal(edits[1].args.message_id,901);
  assert.match(edits[0].args.text,/GALE 1/);assert.match(edits[0].args.text,/RED/);assert.match(edits[1].args.text,/RED · Gale 1/);
  const gale=calls.find(c=>c.method==='sendMessage'&&c.args.text.startsWith('GALE 1'));assert.match(gale.args.text,/PRETO/);assert.match(gale.args.text,/⚫ \| ⏳/);
  assert.equal(events[1].stat207EntryId,events[0].id);assert.equal(events[2].stat207EntryId,events[0].id);
  assert.equal(events[1].panel247Audit.expectedColor,'red');assert.equal(events[2].panel247Audit.expectedColor,'black');assert.ok(calls.filter(c=>c.method==='sendMessage').every(c=>c.args.chat_id===group));
  assert.equal(docs.get(settings).botEnabled,false);assert.equal(docs.get(settings).stat206Enabled,true);
  docs.get(settings).stat207Options={...opts,showNextNumber:true};
  await go(8);
  const next=[...docs.values()].find(x=>x.type==='entry_black'&&x.stat206);assert.ok(next);assert.match(next.message,/⚫ 11 · 13,0%/);
  assert.ok(calls.some(c=>c.method==='sendMessage'&&c.args.chat_id===group&&c.args.text.includes('⚫ 11 · 13,0%')));
 }finally{globalThis.fetch=old;}
});
test('configuration route is authenticated, validates fields, and keeps manual/stat mode untouched',async()=>{
 const {default:worker,NexoCoordinator}=await import('../worker/src/index.js');
 const store=storage(),docs=new Map();
 const env={NEXO_ACTIVE_GAME:'blitz-double',NEXO_ADM_PASSWORD:'test-x-'.repeat(8),R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k),list:async()=>({objects:[],truncated:false})}};
 docs.set('nexo-v3/admin/settings.json',{botEnabled:false,stat206Enabled:true,runSession:'a'});
 const coordinator=new NexoCoordinator({storage:store},env);
 env.NEXO_COORDINATOR={idFromName:n=>n,get:()=>({fetch:r=>coordinator.fetch(r)})};
 const req=(method,path,body,cookie='')=>new Request('https://nexo.test'+path,{method,headers:{Origin:'https://nexo.test',Cookie:cookie,'Content-Type':'application/json'},...(method==='GET'?{}:{body:JSON.stringify(body)})});
 const login=await worker.fetch(req('POST','/api/adm/login',{password:env.NEXO_ADM_PASSWORD}),env);assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const call=(options,c=cookie)=>worker.fetch(req('POST','/api/adm/stat206',{action:'configure',confirm:true,options},c),env);
 const o={...options207({}),maxGale:2,showAfterPattern:false,showProbability:false,showNextNumber:true};
 assert.equal((await call(o,'')).status,401);
 assert.equal((await call({...o,maxGale:3})).status,400);
 const ok=await call(o);assert.equal(ok.status,200);const value=await ok.json();assert.equal(value.options.maxGale,2);assert.equal(value.options.showProbability,false);assert.equal(value.options.showNextNumber,true);
 const state=docs.get('nexo-v3/admin/settings.json');assert.equal(state.botEnabled,false);assert.equal(state.stat206Enabled,true);assert.equal(state.runSession,'a');
});
test('after a cycle closes, the next single stone cannot open another entry; subsequent complete new formations are eligible',async()=>{
 const st=storage(),s=newIndex206(),nums=[];
 validatedFixture214(s,nums,row,now);await save206(st,s);
 let latest=[],seq=nums.length;const env={R2:{get:async()=>({json:async()=>({items:latest})})}};
 const opts=options207({});const settings={runSession:'session',stat207Options:opts};const calls=[];
 async function go(n){const r=row(++seq,n);observe206(s,r);latest=[r,...latest].slice(0,200);await live206(env,st,settings,[r],Date.now()+10000,async(type,r,f)=>calls.push({type,seq:r.seq,length:f.length}));}
 await go(0);await go(4);assert.deepEqual(calls.map(v=>v.type),['entry_red','win_red']);
 const close=seq;await go(1);assert.equal(calls.length,2);assert.match((await load206(st)).signalStatus,/encerramento/);
 await go(8);assert.equal(calls.length,2); // The next historical leader is white: Cores cannot send a Branco entry.
 await go(0);
 assert.equal(calls.length,3);assert.equal(calls[2].type,'entry_red');assert.ok(calls[2].seq-calls[2].length+1>close);
});
