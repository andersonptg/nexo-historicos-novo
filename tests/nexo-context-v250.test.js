import test from 'node:test';
import assert from 'node:assert/strict';
import {stat206Job} from '../worker/src/adm.js';
import {newIndex206,observe206,save206,load206,options207} from '../worker/src/nexo-stat206.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
import {trainCores249} from '../worker/public/nexo-cores-v249.js';
import {createContext250,keys250,labels250,referenceContext250,auditContext250} from '../worker/public/nexo-context-v250.js';
import {finalText249,validStage249} from '../worker/src/nexo-mensagens-v249.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json',settings='nexo-v3/admin/settings.json';
const row=(seq,number)=>({seq,number,minute_epoch:now-5,color:number===0?'white':number<=7?'red':'black',id:'test'+seq});
function snapshot(h,target){
 const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const t=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=t;}
 const colors=[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]];
 const model={version:249,ready:true,historicalEligible:true,numberReady:true,color:{target,sequence:[h.number],estimate:colors[target],method:'Fixture V249',validated:true,test:{n:1000,hit:800,days:10}},number:{target:target===0?4:11,validated:true},distribution:{numbers,colors,support:1000}};
 const context={...model,version:250,ready:false,color:{...model.color,validated:false},number:{...model.number,validated:false},distribution:{...model.distribution,validated:false}};
 return {version:241,modelVersion:243,coresVersion:249,contextVersion:250,result:{head:{...h,game:'blitz-double'},cores249:{...model,ready:false},context250:context}};
}
async function simulation(fn,{failSend=false,failDelete=false,maxGale=2,groups=['-100777','-100778'],blocked=false,mode='acompanhamento'}={}){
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
  const snap=snapshot(r,target);if(blocked)snap.result.context250.color=null;docs.set('nexo-v241-monitor/latest.json',snap);
  await stat206Job(env,storage,{id:'blitz-double'},[r],Date.now()+10000,null);
 }
 try{await fn({go,calls,docs,storage,groups});}finally{globalThis.fetch=old;}
}
test('V250: 4…11 only closes from a confirmed 4 in same segment, most recent 11 prevents reusing opener',()=>{
 assert.equal(keys250([4,7,8,11],3)[14],3);
 assert.ok(keys250([4,7,8,11],3)[15]>=0);
 assert.equal(keys250([4,7,11,5,11],4)[14],-1);
 assert.equal(keys250([7,8,11],2)[14],-1);
 assert.equal(keys250([4,7,8],2)[14],-1);
});
test('V250: advanced families enter chronological training; contextual model changes with causal history',()=>{
 const days=Array.from({length:24},(_,d)=>{
  const a=Array.from({length:600},(_,i)=>[4,7,11,12,3,8,2,0,5,14,6,10][i%12]);
  return {day:new Date(Date.UTC(2026,10,d+1)).toISOString().slice(0,10),parts:[{seq:d*600+1,a,m:Array.from({length:600},(_,i)=>i)}]};
 });
 const model=trainCores249(days.slice(0,23),{keys:keys250,labels:labels250,version:250});assert.ok(model);
 const a=model.predict({p:{a:[4,7,11]}}),b=model.predict({p:{a:[3,8,2]}});
 assert.equal(a.methods,labels250.length);assert.notDeepEqual(a.distribution.numbers,b.distribution.numbers);
 const last=days.at(-1),part=last.parts[0],make=i=>({...last,parts:[{...part,a:part.a.slice(0,i+1),m:part.m.slice(0,i+1)}]});
 const epoch=(i)=>Date.parse(last.day+'T03:00:00Z')/1000+i*60;
 const context=createContext250(),run=i=>context([...days.slice(0,23),make(i)],{game:'blitz-double',seq:part.seq+i,number:part.a[i],minute_epoch:epoch(i)});
 const x=run(494),y=run(497);assert.ok(x&&y);assert.notDeepEqual(x.distribution.numbers,y.distribution.numbers);assert.ok(x.rows>=23*599);assert.ok(x.evidence.some(e=>e.method.startsWith('4…11')));
 assert.ok(Math.abs(x.distribution.numbers.reduce((a,b)=>a+b,0)-1)<1e-8);
});
test('V250: context view abstains from forced number; its audit never counts future/cross-gap results',()=>{
 const h=row(2,4),snap=snapshot(h,0);snap.result.context250.number=null;
 const ref=referenceContext250(snap.result);assert.ok(ref);assert.equal(ref.number,null);
 const a=auditContext250(snap,{head:row(3,4),tracking:{parts:[{seq:2,a:[4,4]}]}});
 assert.equal(a.color.hit,1);assert.equal(a.number.n,0);
 assert.equal(auditContext250(snap,{head:row(4,4),tracking:{parts:[{seq:2,a:[4,4,4]}]}}).color.n,0);
});
test('V250: explicit mode gate; validated mode cannot send unvalidated context and no stale head',()=>{
 const h=row(2,4),snap=snapshot(h,0);
 assert.equal(forecastPanel245(snap,h,true,false),null);
 const f=forecastPanel245(snap,h,true,true);assert.equal(f.descriptive250,true);assert.equal(f.nextNumber.number,4);
 assert.equal(forecastPanel245(snap,row(3,4),true,true),null);
 snap.result.context250.color=null;assert.equal(forecastPanel245(snap,h,true,true),null);
});
test('V250: real group accompaniment, estimate and Gale separate; final and sticker, no edit, separate audit',async()=>{
 await simulation(async({go,calls,storage,groups})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,1);await go(5,11,0);
  for(const g of groups){
   const a=calls.filter(x=>x.args.chat_id===g),main=a.find(x=>x.args.text?.includes('ANÁLISE AO VIVO'));
   assert.ok(main);assert.match(main.args.text,/Estimativa sem vantagem validada/);assert.doesNotMatch(main.args.text,/ENTRAR/);
   assert.equal(a.filter(x=>x.args.text?.startsWith('📊')).length,3);
   assert.ok(a.some(x=>x.args.text?.startsWith('GREEN · Gale 2 · conferência estatística')));
   assert.ok(a.some(x=>x.method==='sendSticker'));assert.ok(!a.some(x=>x.method==='editMessageText'));
   const deleted=new Set(a.filter(x=>x.method==='deleteMessage').map(x=>x.args.message_id));assert.ok(!deleted.has(main.id));assert.equal(deleted.size,5);
  }
  const s=await load206(storage,true);assert.equal(s.stats.predictions,0);assert.equal(s.cycles.win,0);assert.equal(s.observation250.stats.predictions,1);assert.equal(s.observation250.cycles.win,1);assert.equal(s.observation250.audit247.color.n,3);
 });
});
test('V250: validated mode and no contextual leader emit nothing; history continues',async()=>{
 for(const cfg of [{mode:'validado'},{blocked:true}]){
  await simulation(async({go,calls,storage})=>{await go(2,10,0);await go(3,12,0);assert.equal(calls.length,0);assert.equal((await load206(storage,true)).lastSeq,3);},cfg);
 }
});
test('V250: admin mode requires existing authentication and explicit confirmation, does not change bot enablement',async()=>{
 const {default:worker,NexoCoordinator}=await import('../worker/src/index.js');
 const map=new Map(),docs=new Map(),store={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};
 const env={NEXO_ACTIVE_GAME:'blitz-double',NEXO_ADM_PASSWORD:'test-x-'.repeat(8),R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k),list:async()=>({objects:[],truncated:false})}};
 docs.set(settings,{botEnabled:false,stat206Enabled:true,runSession:'a'});
 const coordinator=new NexoCoordinator({storage:store},env);env.NEXO_COORDINATOR={idFromName:n=>n,get:()=>({fetch:r=>coordinator.fetch(r)})};
 const req=(path,body,cookie='')=>new Request('https://nexo.test'+path,{method:'POST',headers:{Origin:'https://nexo.test',Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const login=await worker.fetch(req('/api/adm/login',{password:env.NEXO_ADM_PASSWORD}),env);assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const b={action:'configure',confirm:true,options:options207({}),stat250Mode:'acompanhamento'};
 assert.equal((await worker.fetch(req('/api/adm/stat206',b),env)).status,401);
 assert.equal((await worker.fetch(req('/api/adm/stat206',b,cookie),env)).status,400);
 const r=await worker.fetch(req('/api/adm/stat206',{...b,confirmObservation:true},cookie),env);assert.equal(r.status,200);
 assert.equal((await r.json()).stat250Mode,'acompanhamento');assert.equal(docs.get(settings).stat206Enabled,true);assert.equal(docs.get(settings).runSession,'a');
});
