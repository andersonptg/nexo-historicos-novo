import test from 'node:test';
import assert from 'node:assert/strict';
import {stat206Job} from '../worker/src/adm.js';
import {newIndex206,observe206,save206,load206,options207} from '../worker/src/nexo-stat206.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
import {trainCores249,applyAudit249,auditCores249} from '../worker/public/nexo-cores-v249.js';
import {finalText249,validStage249} from '../worker/src/nexo-mensagens-v249.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json',settings='nexo-v3/admin/settings.json';
const row=(seq,number)=>({seq,number,minute_epoch:now-5,color:number===0?'white':number<=7?'red':'black',id:'test'+seq});
function snapshot(h,target){
 const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const t=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=t;}
 const colors=[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]];
 const model={version:249,ready:true,historicalEligible:true,numberReady:true,color:{target,sequence:[h.number],estimate:colors[target],method:'Fixture V249',validated:true,test:{n:1000,hit:800,days:10}},number:{target:target===0?4:11,validated:true},distribution:{numbers,colors,support:1000}};
 return {version:241,modelVersion:243,coresVersion:249,result:{head:{...h,game:'blitz-double'},cores249:model}};
}
async function simulation(fn,{failSend=false,failDelete=false,maxGale=2,groups=['-100777','-100778'],blocked=false}={}){
 const map=new Map(),docs=new Map(),calls=[],ids=new Map();
 const storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};
 const R2={get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k)};
 const env={R2,NEXO_ACTIVE_GAME:'blitz-double',NEXO_HISTORY_INDEPENDENT_V176:'1',NEXO_TELEGRAM_BOT_TOKEN:'123456:fake_only_no_actual_calls'};
 docs.set(settings,{runSession:'s',runStartedAt:now-20,stat206Enabled:true,botEnabled:false,stat207Options:{...options207({}),maxGale,showAfterPattern:false,showProbability:false,showDetails:false,showStoneAfter:false,showRegistration:false,showHistoryLink:false,showCapture:false}});
 docs.set('nexo-v3/telegram/groups.json',groups.map(id=>({id,selected:true,admin:true})));
 docs.set('nexo-v3/admin/global-signals.json',{templates:{entry_red:{saved:true,type:'text',text:'ENTRAR: LARANJA 🟠 E BRANCO ⚪'},entry_black:{saved:true,type:'text',text:'ENTRAR: PRETO ⚫ E BRANCO ⚪'},green:{saved:true,type:'sticker',assetId:'green-media',text:''}},sendMainEntryV102:false});
 docs.set('nexo-v3/media/catalog.json',[{id:'green-media',kind:'sticker',fileId:'fictional'}]);
 const s=newIndex206();s.ready=true;observe206(s,row(1,0));await save206(storage,s);
 const old=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  const method=String(url).split('/').at(-1),args=JSON.parse(init?.body||'{}'),chat=String(args.chat_id);
  const call={method,args};calls.push(call);
  if(method==='getMe')return Response.json({ok:true,result:{id:123456}});
  if(method==='getChatMember')return Response.json({ok:true,result:{status:'administrator'}});
  if(method==='sendMessage'||method==='sendSticker'){
   if(failSend&&chat===groups[0]&&args.text?.startsWith('GALE 2'))return Response.json({ok:false,description:'test failure'});
   const id=(ids.get(chat)||Number(chat.slice(-3))*100)+1;ids.set(chat,id);call.id=id;
   return Response.json({ok:true,result:{message_id:id}});
  }
  if(method==='deleteMessage'&&failDelete)return Response.json({ok:false,description:'not deletable'});
  return Response.json({ok:true,result:true});
 };
 async function go(seq,n,target=0){
  const r=row(seq,n);docs.set(key,{items:[r,...(docs.get(key)?.items||[])]});
  const snap=snapshot(r,target);if(blocked)snap.result.cores249.ready=false;docs.set('nexo-v241-monitor/latest.json',snap);
  await stat206Job(env,storage,{id:'blitz-double'},[r],Date.now()+10000,null);
 }
 try{await fn({go,calls,docs,storage,groups});}finally{globalThis.fetch=old;}
}
test('V249: immutable main, separate estimate and Gales, final text before sticker, deletes only temporary IDs',async()=>{
 await simulation(async({go,calls,docs,storage,groups})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,1);await go(5,11,0);
  for(const chat of groups){
   const a=calls.filter(c=>c.args.chat_id===chat),entry=a.find(c=>c.args.text?.startsWith('ENTRAR:')),gales=a.filter(c=>c.args.text?.startsWith('GALE')),estimates=a.filter(c=>c.args.text?.startsWith('📊 Estimativa')),final=a.find(c=>c.args.text?.startsWith('GREEN · Gale 2')),sticker=a.find(c=>c.method==='sendSticker');
   assert.ok(entry&&final&&sticker);assert.equal(gales.length,2);assert.equal(estimates.length,3);
   assert.doesNotMatch(entry.args.text,/Possível pedra|Estimativa|Conferidas/);
   assert.match(final.args.text,/Número estimado: ⚫ 11/);assert.match(final.args.text,/Pedra sorteada: ⚫ 11/);assert.match(final.args.text,/Número exato: ✅/);
   assert.ok(a.indexOf(final)<a.indexOf(sticker));assert.ok(!a.some(c=>c.method==='editMessageText'));
   const temp=[...gales,...estimates].map(x=>x.id).sort((a,b)=>a-b),deleted=a.filter(c=>c.method==='deleteMessage').map(c=>c.args.message_id).sort((a,b)=>a-b);
   assert.deepEqual(deleted,temp);assert.ok(!deleted.includes(entry.id));assert.ok(!deleted.includes(final.id));
  }
  const s=await load206(storage,true);assert.equal(s.audit247.color.n,3);assert.equal(s.audit247.number.hit,1);
  assert.ok(![...docs.keys()].some(k=>k.startsWith('nexo-v245/group-cycle/')));
 });
});
test('V249: group with unconfirmed Gale stays fenced; other group closes independently',async()=>{
 await simulation(async({go,calls,groups,docs})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,1);await go(5,11,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]),b=calls.filter(c=>c.args.chat_id===groups[1]);
  assert.ok(!a.some(c=>c.method==='sendSticker'));assert.ok(b.some(c=>c.method==='sendSticker'));
  assert.ok(docs.has('nexo-v245/group-cycle/'+encodeURIComponent(groups[0])+'.json'));
 },{failSend:true});
});
test('V249: deletion denied does not rewrite main or alter result',async()=>{
 await simulation(async({go,calls})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,1);await go(5,11,0);
  assert.ok(calls.some(c=>c.method==='deleteMessage'));assert.ok(calls.some(c=>c.method==='sendSticker'));assert.ok(!calls.some(c=>c.method==='editMessageText'));
 },{failDelete:true,groups:['-100779']});
});
test('V249: white result is independent, no false exact color/numeric match',async()=>{
 await simulation(async({go,calls,storage})=>{
  await go(2,8,0);await go(3,0,1);
  const final=calls.find(c=>c.args.text?.startsWith('BRANCO · Entrada direta'));assert.ok(final);
  assert.match(final.args.text,/Pedra sorteada: ⚪ 0/);assert.match(final.args.text,/Número exato: ❌/);
  assert.ok(!calls.some(c=>c.method==='editMessageText'));
  const s=await load206(storage,true);assert.equal(s.cycles.white,1);assert.equal(s.audit247.color.hit,0);
 },{groups:['-100780']});
});
test('V249: model not live-ready generates no Telegram signals, history advances',async()=>{
 await simulation(async({go,calls,storage})=>{
  await go(2,10,0);await go(3,12,0);const s=await load206(storage,true);assert.equal(s.lastSeq,3);assert.equal(s.pending,null);assert.equal(calls.length,0);
 },{blocked:true});
});
test('V249: validates only fresh exact head and shared field, rejects old unvalidated models',()=>{
 const h=row(2,4),snap=snapshot(h,0),f=forecastPanel245(snap,h,true);assert.ok(f);assert.equal(f.nextNumber.number,4);assert.equal(f.nextNumber.estimate,.13);
 assert.equal(forecastPanel245(snap,row(3,4),true),null);snap.result.cores249.ready=false;assert.equal(forecastPanel245(snap,h,true),null);
});
const days=generator=>Array.from({length:24},(_,d)=>({day:new Date(Date.UTC(2026,10,d+1)).toISOString().slice(0,10),parts:[{seq:d*700+1,a:Array.from({length:700},(_,i)=>generator(d,i))}]}));
test('V249: synthetic periodic history is evaluated on later untouched days; exact and color metrics separate',()=>{
 const all=days((d,i)=>(i+d)%15),model=trainCores249(all);assert.ok(model);
 const m=model.predict({p:{a:[3,4,5,6,7,8]}});assert.ok(m.historicalEligible);assert.equal(m.number.target,9);assert.ok(m.number.validated);assert.ok(Math.abs(m.distribution.numbers.reduce((a,b)=>a+b,0)-1)<1e-8);assert.equal(m.ready,undefined);
 assert.equal(applyAudit249(m,null).ready,false);
 const a={eligibleColor:{n:200,hit:180,baseHit:90,brier:2,baseBrier:100,fairBrier:100},eligibleNumber:{n:200,hit:180,baseHit:12,brier:2,baseBrier:100,fairBrier:100}};
 assert.equal(applyAudit249(m,a).ready,true);assert.equal(applyAudit249(m,a).numberReady,true);
});
test('V249: deterministic pseudo-random independent history does not pass historical gate',()=>{
 let state=132419;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*15);};
 const m=trainCores249(days(random)).predict({p:{a:[1,4,5,8,9,12]}});assert.equal(m.historicalEligible,false);assert.equal(applyAudit249(m,null).ready,false);
});
test('V249: prospective audit uses previous prediction once, rejects gap',()=>{
 const h=row(7,9),before=snapshot(h,1);before.result.cores249.base=Array(15).fill(1/15);
 const next={head:row(8,11),tracking:{parts:[{seq:7,a:[9,11]}]}};
 const a=auditCores249(before,next);assert.equal(a.allNumber.hit,1);assert.equal(a.allColor.hit,1);assert.equal(a.eligibleColor.n,1);
 const gap={...next,head:row(9,11)};assert.equal(auditCores249(before,gap).allColor.n,0);
});
