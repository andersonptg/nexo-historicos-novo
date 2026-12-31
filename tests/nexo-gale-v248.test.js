import test from 'node:test';
import assert from 'node:assert/strict';
import {stat206Job} from '../worker/src/adm.js';
import {newIndex206,observe206,save206,load206,options207} from '../worker/src/nexo-stat206.js';
import {galeText248,finishGale248,finishMain248,confirmedGale248} from '../worker/src/nexo-gale-v248.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json',settings='nexo-v3/admin/settings.json';
const row=(seq,number)=>({seq,number,minute_epoch:now-5,color:number===0?'white':number<=7?'red':'black',id:'test'+seq});
function snapshot(h,target){
 const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const t=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=t;}
 return {version:241,modelVersion:243,result:{head:{...h,game:'blitz-double'},learner243:{color:{target,sequence:[h.number],estimate:target===0?.55:.55,method:'Teste',validated:false},distribution:{numbers,colors:[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]],support:1000}}}};
}
async function simulation(fn,{failSend=false,failDelete=false,maxGale=2,groups=['-100777','-100778']}={}){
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
  docs.set('nexo-v241-monitor/latest.json',snapshot(r,target));
  await stat206Job(env,storage,{id:'blitz-double'},[r],Date.now()+10000,null,false,248);
 }
 try{await fn({go,calls,docs,storage,groups});}finally{globalThis.fetch=old;}
}
test('V248 actual dispatch: each group has independent Gale ID; G2 replaces G1 only after new send; final edits Gale plus original entry and sends sticker',async()=>{
 await simulation(async({go,calls,docs,storage,groups})=>{
  await go(2,10,0); await go(3,12,0); await go(4,9,1);
  for(const chat of groups){
   const callsFor=calls.filter(c=>c.args.chat_id===chat),entry=callsFor.find(c=>c.args.text?.startsWith('ENTRAR:')),g1=callsFor.find(c=>c.args.text?.startsWith('GALE 1')),g2=callsFor.find(c=>c.args.text?.startsWith('GALE 2')),del=callsFor.find(c=>c.method==='deleteMessage');
   assert.ok(entry&&g1&&g2&&del);assert.match(entry.args.text,/Possível pedra: 🟠 4/);assert.doesNotMatch(entry.args.text,/Referência histórica do painel/);
   assert.match(g1.args.text,/LARANJA/);assert.match(g1.args.text,/⚫ \| ⏳/);
   assert.match(g2.args.text,/PRETO/);assert.match(g2.args.text,/⚫ \| ⚫ \| ⏳/);
   assert.equal(del.args.message_id,g1.id);assert.ok(callsFor.indexOf(del)>callsFor.indexOf(g2));assert.ok(!callsFor.some(c=>c.method==='editMessageText'));
  }
  await go(5,11,0);
  for(const chat of groups){
   const a=calls.filter(c=>c.args.chat_id===chat),entry=a.find(c=>c.args.text?.startsWith('ENTRAR:')),g2=a.find(c=>c.method==='sendMessage'&&c.args.text?.startsWith('GALE 2')),edits=a.filter(c=>c.method==='editMessageText');
   assert.equal(edits.length,2);assert.equal(edits[0].args.message_id,g2.id);assert.match(edits[0].args.text,/⚫ \| ⚫ \| ⚫✅/);
   assert.equal(edits[1].args.message_id,entry.id);assert.match(edits[1].args.text,/ENTRAR: LARANJA/);assert.match(edits[1].args.text,/GREEN · Gale 2/);assert.match(edits[1].args.text,/Conferidas/);
   assert.ok(a.some(c=>c.method==='sendSticker'));
  }
  const s=await load206(storage,true);assert.equal(s.cycles.win,1);assert.equal(s.audit247.color.n,3);assert.equal(s.audit247.color.hit,1);assert.equal(s.audit247.number.hit,1);
  assert.ok(![...docs.keys()].some(k=>k.startsWith('nexo-v245/group-cycle/')));
  await go(6,4,1);assert.equal(calls.filter(c=>c.method==='sendMessage'&&c.args.text?.startsWith('ENTRAR:')).length,4);
 });
});
test('V248 G2 send failure keeps the previous Gale; no final claim or new cycle to that group; another group completes',async()=>{
 await simulation(async({go,calls,groups,docs})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,1);await go(5,11,0);
  const a=calls.filter(c=>c.args.chat_id===groups[0]),b=calls.filter(c=>c.args.chat_id===groups[1]);
  assert.ok(a.some(c=>c.args.text?.startsWith('GALE 2')));assert.ok(!a.some(c=>c.method==='deleteMessage'||c.method==='editMessageText'||c.method==='sendSticker'));
  assert.ok(b.some(c=>c.method==='deleteMessage'));assert.ok(b.some(c=>c.method==='sendSticker'));
  assert.ok(docs.has('nexo-v245/group-cycle/'+encodeURIComponent(groups[0])+'.json'));
  await go(6,4,1);assert.equal(calls.filter(c=>c.args.chat_id===groups[0]&&c.args.text?.startsWith('ENTRAR:')).length,1);
 },{failSend:true});
});
test('V248 cleanup denial keeps old Gale without blocking new one or final',async()=>{
 await simulation(async({go,calls,groups})=>{
  await go(2,8,0);await go(3,12,0);await go(4,9,1);await go(5,11,0);
  assert.ok(calls.some(c=>c.method==='deleteMessage'));assert.ok(calls.some(c=>c.method==='sendSticker'));assert.equal(calls.filter(c=>c.method==='editMessageText').length,2);
 },{failDelete:true,groups:['-100779']});
});
test('V248 direct WHITE closes main only, and never credits color accuracy for white',async()=>{
 await simulation(async({go,calls,storage})=>{
  await go(2,8,0);await go(3,0,1);
  const edit=calls.filter(c=>c.method==='editMessageText');assert.equal(edit.length,1);assert.match(edit[0].args.text,/BRANCO · Entrada direta/);assert.match(edit[0].args.text,/⚪✅/);
  const s=await load206(storage,true);assert.equal(s.cycles.white,1);assert.equal(s.audit247.color.hit,0);
 },{groups:['-100780']});
});
test('V248 messages never mark a miss or unresolved round as success; foreign bot/group cannot be edited/deleted',()=>{
 const f={step:1,target:'red',records247:[{expectedColor:'black',expectedNumber:11,actual:3,color:false},{expectedColor:'red',expectedNumber:4,actual:9,color:false}]};
 assert.doesNotMatch(finishGale248(f,'red'),/✅/);
 assert.doesNotMatch(finishMain248('ENTRAR PRETO',f,'red'),/✅/);
 assert.match(galeText248(f,{showNextNumber:false}),/⏳/);
 const data={event:{id:'g',panel248:true,stat207EntryId:'e',type:'gale1',runSession:'s'},progress:{eventId:'g',chatId:'-1',galeBot248:'1',completed:true,confirmed:{'gale-text248':{messageId:9}}},entryId:'e',chatId:'-1',botId:'1',session:'s',step:1};
 assert.equal(confirmedGale248(data),9);assert.equal(confirmedGale248({...data,chatId:'-2'}),null);assert.equal(confirmedGale248({...data,botId:'2'}),null);assert.equal(confirmedGale248({...data,session:'x'}),null);
});
