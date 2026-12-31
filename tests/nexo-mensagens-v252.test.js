import test from 'node:test';
import assert from 'node:assert/strict';
import {stat206Job} from '../worker/src/adm.js';
import {newIndex206,observe206,save206,load206,options207} from '../worker/src/nexo-stat206.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
import {trainCores249} from '../worker/public/nexo-cores-v249.js';
import {createContext250,keys250,labels250,referenceContext250,auditContext250} from '../worker/public/nexo-context-v250.js';
import {mainText252,estimateText252,galeText252,finalText252} from '../worker/src/nexo-mensagens-v249.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json',settings='nexo-v3/admin/settings.json';
const row=(seq,number)=>({seq,number,minute_epoch:now-5,color:number===0?'white':number<=7?'red':'black',id:'test'+seq});
function snapshot(h,target,validated=false,version=251){
 const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const t=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=t;}
 const colors=[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]];
 const model={version:249,ready:true,historicalEligible:true,numberReady:true,color:{target,sequence:[h.number],estimate:colors[target],method:'Fixture V249',validated:true,test:{n:1000,hit:800,days:10}},number:{target:target===0?4:11,validated:true},distribution:{numbers,colors,support:1000}};
 const context={...model,version:250,ready:false,color:{...model.color,validated:false},number:{...model.number,validated:false},distribution:{...model.distribution,validated:false}};
 return {version:241,modelVersion:243,coresVersion:249,contextVersion:version,result:{head:{...h,game:'blitz-double'},cores249:{...model,ready:validated},context250:context}};
}
async function simulation(fn,{failSend=false,failDelete=false,maxGale=2,groups=['-100777','-100778'],blocked=false,mode='acompanhamento',validated=false,version=251}={}){
 const map=new Map(),docs=new Map(),calls=[],ids=new Map();
 const storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};
 const R2={get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k)};
 const env={R2,NEXO_ACTIVE_GAME:'blitz-double',NEXO_HISTORY_INDEPENDENT_V176:'1',NEXO_TELEGRAM_BOT_TOKEN:'123456:fake_only_no_actual_calls'};
 docs.set(settings,{stat250Mode:mode,runSession:'s',runStartedAt:now-20,stat206Enabled:true,botEnabled:false,stat207Options:{...options207({}),maxGale,showAfterPattern:false,showProbability:false,showDetails:false,showStoneAfter:false,showRegistration:false,showHistoryLink:false,showCapture:false}});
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
  if(method==='editMessageText'){
   if(failSend&&chat===groups[0]&&args.text?.startsWith('GALE 2'))return Response.json({ok:false,description:'edit rejected'});
   assert.ok(Number.isSafeInteger(args.message_id));
   return Response.json({ok:true,result:{message_id:args.message_id}});
  }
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
  const snap=snapshot(r,target,validated,version);if(blocked)snap.result.context250.color=null;docs.set('nexo-v241-monitor/latest.json',snap);
  await stat206Job(env,storage,{id:'blitz-double'},[r],Date.now()+10000,null);
 }
 try{await fn({go,calls,docs,storage,groups});}finally{globalThis.fetch=old;}
}

test('V252 exact principal validated, observation distinguished; respects actual Gale limit and exact percentage',()=>{
 const f={target:'black',nextNumber:{number:14,estimate:.07126},numberReady249:true};
 assert.equal(mainText252(f,2),'ENTRAR: PRETO ⚫ E BRANCO ⚪️\n\n- - - ATÉ 2 MARTINGALE - - -\n\n🧮 BLAZE PRO VIP 🧮');
 assert.match(mainText252({...f,target:'red'},2),/^ENTRAR: LARANJA 🟠 E BRANCO ⚪️/);
 assert.match(mainText252(f,0),/SEM GALE/);
 const obs=mainText252({...f,descriptive250:true},2);assert.doesNotMatch(obs,/ENTRAR|MARTINGALE/);assert.match(obs,/Estimativa sem vantagem validada/);
 assert.match(estimateText252(f),/⚫ 14 · 7,13%/);
 assert.match(estimateText252({...f,nextNumber:{number:4,estimate:.12}}),/sem líder único/);
});
test('V252 reply to main and edit just one Gale; final before sticker; no deletion of either',async()=>{
 await simulation(async({go,calls,docs,groups})=>{
  // Orange throughout, two black misses then orange hit.
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,4,0);
  for(const g of groups){
   const a=calls.filter(c=>c.args.chat_id===g),entry=a.find(c=>c.args.text?.startsWith('ENTRAR:')),g1=a.find(c=>c.args.text?.startsWith('GALE 1')),g2=a.find(c=>c.args.text?.startsWith('GALE 2')),fin=a.find(c=>c.args.text?.startsWith('GREEN · Gale 2')),sticker=a.find(c=>c.method==='sendSticker');
   assert.ok(entry&&g1&&g2&&fin&&sticker);assert.match(entry.args.text,/BLAZE PRO VIP/);
   assert.equal(g1.method,'sendMessage');assert.match(g1.args.text,/⚫\|⌛\|⌛/);
   assert.equal(g2.method,'editMessageText');assert.match(g2.args.text,/⚫\|⚫\|⌛/);
   assert.equal(fin.method,'editMessageText');assert.match(fin.args.text,/⚫\|⚫\|🟠✅/);assert.match(fin.args.text,/Número exato: ✅/);
   assert.equal(g2.args.message_id,g1.id);assert.equal(fin.args.message_id,g1.id);
   assert.equal(a.filter(c=>c.args.text?.startsWith('GALE')&&c.method==='sendMessage').length,1);
   const est=a.filter(c=>c.args.text?.startsWith('🎯 Possível pedra:'));assert.equal(est.length,3);
   for(const x of [g1,...est,sticker])assert.equal(x.args.reply_parameters.message_id,entry.id);
   assert.ok(a.indexOf(fin)<a.indexOf(sticker));
   const del=a.filter(c=>c.method==='deleteMessage').map(c=>c.args.message_id).sort((a,b)=>a-b);
   assert.deepEqual(del,est.map(x=>x.id).sort((a,b)=>a-b));
   assert.ok(!a.some(c=>c.method==='editMessageText'&&c.args.message_id===entry.id));
   assert.ok(!docs.has('nexo-v245/group-cycle/'+encodeURIComponent(g)+'.json'));
  }
 },{validated:true});
});
test('V252 direct closure sends reply with final, sticker, then next distinct round can open another cycle',async()=>{
 await simulation(async({go,calls,groups})=>{
  await go(2,10,0);await go(3,4,0);await go(4,12,1);await go(5,11,1);
  const a=calls.filter(c=>c.args.chat_id===groups[0]);
  const mains=a.filter(c=>c.args.text?.startsWith('ENTRAR:'));assert.equal(mains.length,2);
  const finals=a.filter(c=>c.args.text?.startsWith('GREEN · Entrada direta'));assert.equal(finals.length,2);
  assert.equal(finals[0].args.reply_parameters.message_id,mains[0].id);assert.equal(finals[1].args.reply_parameters.message_id,mains[1].id);
  assert.ok(!a.some(c=>c.method==='editMessageText'));
 },{validated:true,maxGale:2});
});
test('V252 observations remain labelled; no mandatory prediction without fresh reference, and strict mode unchanged',async()=>{
 await simulation(async({go,calls,groups,storage})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,4,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]),main=a.find(c=>c.args.text?.startsWith('ANÁLISE AO VIVO:'));
  assert.ok(main);assert.match(main.args.text,/Estimativa sem vantagem validada/);assert.doesNotMatch(main.args.text,/ENTRAR/);
  assert.ok(a.some(c=>c.method==='editMessageText'&&c.args.text.startsWith('GREEN · Gale 2 · conferência estatística')));
  const s=await load206(storage,true);assert.equal(s.stats.predictions,0);assert.equal(s.observation250.stats.predictions,1);
 });
 await simulation(async({go,calls})=>{await go(2,10,0);await go(3,12,0);assert.equal(calls.length,0);},{mode:'validado'});
 await simulation(async({go,calls})=>{await go(2,10,0);await go(3,12,0);assert.equal(calls.length,0);},{blocked:true});
});
test('V252 failed Gale edit fences affected group only',async()=>{
 await simulation(async({go,calls,groups,docs})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,4,0);
  assert.ok(!calls.some(c=>c.args.chat_id===groups[0]&&c.method==='sendSticker'));
  assert.ok(calls.some(c=>c.args.chat_id===groups[1]&&c.method==='sendSticker'));
  assert.ok(docs.has('nexo-v245/group-cycle/'+encodeURIComponent(groups[0])+'.json'));
 },{validated:true,failSend:true});
});
test('V252 permission denied deleting estimates never triggers deletion or edit of main or duplicates Gale',async()=>{
 await simulation(async({go,calls,groups})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,4,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]),main=a.find(c=>c.args.text?.startsWith('ENTRAR:')),g1=a.find(c=>c.args.text?.startsWith('GALE 1'));
  assert.ok(a.some(c=>c.method==='sendSticker'));assert.ok(!a.some(c=>c.method==='deleteMessage'&&[main.id,g1.id].includes(c.args.message_id)));
 },{validated:true,failDelete:true,groups:['-100779']});
});
