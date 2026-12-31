import test from 'node:test';
import assert from 'node:assert/strict';
import {stat206Job} from '../worker/src/adm.js';
import {newIndex206,observe206,save206,load206,options207} from '../worker/src/nexo-stat206.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
import {trainCores249} from '../worker/public/nexo-cores-v249.js';
import {createContext250,keys250,labels250,referenceContext250,auditContext250} from '../worker/public/nexo-context-v250.js';
import {mainText252,estimateText252,galeText252,finalText252,finalText254,validStage249} from '../worker/src/nexo-mensagens-v249.js';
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
 async function go(seq,n,target=0,protocol=254){
  const r=row(seq,n);docs.set(key,{items:[r,...(docs.get(key)?.items||[])]});
  const snap=snapshot(r,target,validated,version);if(blocked)snap.result.context250.color=null;if(validated)docs.set('nexo-v241-monitor/latest.json',snap);else docs.set('nexo-v253-context/latest.json',{...snap,transportVersion:253,partial:true,result:{...snap.result,cores249:null,context250:{...snap.result.context250,engineVersion:251}}});
  await stat206Job(env,storage,{id:'blitz-double'},[r],Date.now()+10000,null,false,protocol);
 }
 try{await fn({go,calls,docs,storage,groups});}finally{globalThis.fetch=old;}
}


test('V254 compact cycle has fixed main, one editable Gale, actual stone only, standalone sticker, no temporary estimates',async()=>{
 await simulation(async({go,calls,docs,groups,storage})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,5,0);
  for(const g of groups){
   const a=calls.filter(c=>c.args.chat_id===g),entry=a.find(c=>c.args.text?.startsWith('ENTRAR:')),g1=a.find(c=>c.args.text?.startsWith('GALE 1')),g2=a.find(c=>c.args.text?.startsWith('GALE 2')),fin=a.find(c=>c.args.text?.startsWith('GREEN · Gale 2')),sticker=a.find(c=>c.method==='sendSticker');
   assert.ok(entry&&g1&&g2&&fin&&sticker);
   assert.equal(g1.args.reply_parameters.message_id,entry.id);assert.equal(g2.args.message_id,g1.id);assert.equal(fin.args.message_id,g1.id);
   assert.match(fin.args.text,/⚫\|⚫\|🟠✅/);assert.match(fin.args.text,/Pedra sorteada: 🟠 5/);
   assert.doesNotMatch(fin.args.text,/Número exato|Número estimado|Cor estimada/);
   assert.equal(sticker.args.reply_parameters,undefined);assert.equal(sticker.args.reply_to_message_id,undefined);assert.ok(a.indexOf(fin)<a.indexOf(sticker));
   assert.equal(a.filter(c=>c.method==='sendMessage').length,2);assert.equal(a.filter(c=>c.method==='editMessageText').length,2);
   assert.ok(!a.some(c=>c.method==='deleteMessage'||c.args.text?.includes('Possível pedra')));
   assert.ok(!docs.has('nexo-v245/group-cycle/'+encodeURIComponent(g)+'.json'));
  }
  const s=await load206(storage,true);assert.equal(s.audit247.color.n,3);assert.equal(s.audit247.number.n,3);assert.equal(s.audit247.number.hit,0);
 },{validated:true});
});
test('V254 same compact text whether number hit or miss; observations still distinguished and recorded',async()=>{
 await simulation(async({go,calls,storage,groups})=>{
  await go(2,10,0);await go(3,4,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]),main=a.find(c=>c.args.text?.startsWith('ANÁLISE AO VIVO:')),result=a.find(c=>c.args.text?.startsWith('GREEN · Entrada direta')),sticker=a.find(c=>c.method==='sendSticker');
  assert.match(main.args.text,/Estimativa sem vantagem validada/);assert.doesNotMatch(main.args.text,/ENTRAR/);
  assert.equal(result.args.reply_parameters.message_id,main.id);assert.match(result.args.text,/conferência estatística/);assert.match(result.args.text,/Pedra sorteada: 🟠 4/);
  assert.doesNotMatch(result.args.text,/Número exato|Número estimado/);assert.equal(sticker.args.reply_parameters,undefined);
  const s=await load206(storage,true);assert.equal(s.observation250.audit247.number.n,1);assert.equal(s.observation250.audit247.number.hit,1);assert.equal(s.stats.predictions,0);
 });
});
test('V254 closes a RED honestly without number reporting; number statistics stay available',async()=>{
 await simulation(async({go,calls,groups,storage})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,11,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]),fin=a.find(c=>c.args.text?.startsWith('RED · Gale 2'));assert.ok(fin);
  assert.match(fin.args.text,/⚫\|⚫\|⚫❌/);assert.match(fin.args.text,/Pedra sorteada: ⚫ 11/);assert.doesNotMatch(fin.args.text,/Número exato|Número estimado/);
  assert.equal((await load206(storage,true)).cycles.red,1);
 },{validated:true});
});
test('V254 upgrade does not modify or misclassify a V252 cycle in flight',async()=>{
 await simulation(async({go,calls,groups})=>{
  await go(2,10,0,249);await go(3,12,0);await go(4,9,0);await go(5,4,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]);assert.equal(a.filter(c=>c.args.text?.startsWith('🎯 Possível pedra')).length,3);
  assert.ok(a.some(c=>c.method==='sendSticker'&&c.args.reply_parameters));
  await go(6,10,0);await go(7,4,0);
  const b=calls.filter(c=>c.args.chat_id===groups[0]);assert.equal(b.filter(c=>c.args.text?.startsWith('🎯 Possível pedra')).length,3);
  assert.equal(b.filter(c=>c.method==='sendSticker').at(-1).args.reply_parameters,undefined);
 },{validated:true});
});
test('V254 missing estimate accepted only for explicitly compact, confirmed stage, never changes previous format fence',()=>{
 const event={panel249:true,panel252:true,panel254:true,id:'entry',runSession:'session',type:'entry_red'},progress={eventId:'entry',chatId:'-100',completed:true,tempBot249:'bot',confirmed:{text:{messageId:10}}},args={event,progress,entryId:'entry',eventId:'entry',chatId:'-100',botId:'bot',session:'session',step:0};
 assert.deepEqual(validStage249(args),{main:10,temps:[],carry:[]});
 assert.equal(validStage249({...args,event:{...event,panel254:false}}),null);
 assert.equal(validStage249({...args,progress:{...progress,tempBot249:'foreign'}}),null);
});
