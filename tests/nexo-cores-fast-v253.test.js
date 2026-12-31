import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareContext253,publicContext253,requestContext253,readContext253,warmContext253} from '../worker/src/nexo-cores-fast-v253.js';
import {keys251,labels251,createContext250} from '../worker/public/nexo-context-v250.js';
import {makeIndexDays241,local240} from '../worker/public/nexo-monitor-core-v241.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
import {readFileSync} from 'node:fs';
const KEY='nexo-v253-context/latest.json',L='nexo-v1/games/blitz-double/latest.json';
const st={},time=Date.parse('2026-12-31T15:00:00Z'),clock=()=>time+1000;
const pattern=[4,7,11,12,3,8,2,0,5,14,6,10];
const row=(seq,number,epoch)=>({seq,number,minute_epoch:epoch,color:number===0?'white':number<=7?'red':'black',game:'blitz-double'});
function fixture(){
 const a=[],t=[],daySpans=[],start=time/1000-4*86400;
 for(let d=0;d<5;d++){
  daySpans.push({day:local240(start+d*86400).day,start:a.length});
  const n=d===4?8:600;
  for(let i=0;i<n;i++){a.push(pattern[i%pattern.length]);t.push(start+d*86400+(d===4?0:Math.floor(i/2))*60);}
  if(d<4){a.push(255);t.push(0);}
 }
 const h=row(50000,a.at(-1),t.at(-1)),index={generation:'gen',ready:true,lastSeq:h.seq,lastAt:h.minute_epoch,corpusLength:a.length,rows:a.length,corpus:Uint8Array.from(a),ticks:Uint32Array.from(t),daySpans};
 return {h,index};
}
function memory(h){const docs=new Map([[L,{items:[h]}]]),puts=[];return {docs,puts,env:{R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{puts.push(k);docs.set(k,JSON.parse(v));}}}};}
const req=(b={})=>new Request('https://nexo.internal/v253/context-prepare',{method:'POST',body:JSON.stringify(b)});
test('V253 independent writer publishes exactly the V251 contextual distribution, not validated or White; deduplicates same head',async()=>{
 const {h,index}=fixture(),{docs,puts,env}=memory(h);
 let reads=0;const deps={maintain:async()=>{reads++;return index;},latest:async()=>h,now:clock};
 const x=await prepareContext253(req(),env,st,deps);assert.equal(x.status,200);const s=await x.json();
 assert.equal(s.transportVersion,253);assert.equal(s.contextVersion,251);assert.equal(s.result.cores249,null);assert.equal(s.result.white,undefined);
 const expected=createContext250({keys:keys251,labels:labels251,version:251})(makeIndexDays241()(index),h);
 assert.deepEqual(s.result.context250,expected);
 assert.deepEqual(puts,[KEY]);assert.equal((await readContext253(env,h,clock())).result.head.seq,h.seq);
 assert.equal((await prepareContext253(req({head:h}),env,st,deps)).status,200);assert.equal(reads,1);
 assert.equal(forecastPanel245(s,h,true,false),null);const f=forecastPanel245(s,h,true,true);assert.ok(f);assert.equal(f.descriptive250,true);
 assert.equal(forecastPanel245(s,{...h,seq:h.seq+1},true,true),null);
});
test('V253 no snapshot from stale head, changed head, partial archive, missing context or wrong method',async()=>{
 const {h,index}=fixture(),{env,puts}=memory(h),deps={maintain:async()=>index,latest:async()=>h,now:clock};
 assert.equal((await prepareContext253(req({head:{...h,seq:h.seq-1}}),env,{},deps)).status,409);
 assert.equal((await prepareContext253(req(),env,{}, {...deps,now:()=>time+96000})).status,409);
 assert.equal((await prepareContext253(req(),env,{}, {...deps,maintain:async()=>({...index,ready:false})})).status,503);
 let n=0;assert.equal((await prepareContext253(req(),env,{}, {...deps,latest:async()=>++n===1?h:{...h,seq:h.seq+1}})).status,409);
 assert.equal((await prepareContext253(new Request('https://nexo.internal/v253/context-prepare'),env,{},deps)).status,405);
 assert.equal(puts.length,0);
});
test('V253 public read never prepares or writes; read rejects stale and mismatched head',async()=>{
 const {h,index}=fixture(),{docs,puts,env}=memory(h);
 assert.equal((await publicContext253(new Request('https://nexo/api/cores-context-v253',{method:'POST'}),env)).status,405);
 assert.equal((await publicContext253(new Request('https://nexo/api/cores-context-v253'),env)).status,503);
 await prepareContext253(req(),env,{}, {maintain:async()=>index,latest:async()=>h,now:clock});
 assert.equal(await readContext253(env,{...h,seq:h.seq+1},clock()),null);
 assert.equal(await readContext253(env,h,time+96000),null);
 assert.equal(puts.length,1);
});
test('V253 coordinator uses an independent name; request deadline never asks for stale head',async()=>{
 const ids=[],calls=[],env={R2:{get:async()=>null},NEXO_COORDINATOR:{idFromName:n=>{ids.push(n);return n;},get:id=>({fetch:async(u,o)=>{calls.push({id,u,o});return new Response('{}',{status:503});}})}};
 await warmContext253(env);assert.deepEqual(ids,['nexo-cores-context-v253']);
 const h=row(1,4,Math.floor(Date.now()/60000)*60);assert.equal(await requestContext253(env,h,Date.now()+1000),null);
 assert.equal(calls.length,1);assert.equal(await requestContext253(env,h,Date.now()+10000),null);assert.equal(calls.length,2);
 assert.equal(JSON.parse(calls[1].o.body).head.seq,1);
});
test('V253 worker isolates public read, independent warm and explicit accompaniment request; full model route preserved',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),idx=read('worker/src/index.js'),adm=read('worker/src/adm.js'),mon=read('worker/src/nexo-monitor-shared-v241.js'),ui=read('worker/public/nexo-monitor-v246.js');
 assert.match(idx,/path==='\/v253\/context-prepare'/);assert.match(idx,/path==='\/api\/cores-context-v253'/);
 assert.match(mon,/Promise.allSettled\(\[warmContext253\(env\)/);assert.match(adm,/if\(st.stat250Mode==='acompanhamento'\)\{const fast=await requestContext253/);
 assert.match(adm,/preparedState\?\.pending\?\.descriptive250===true/);assert.match(ui,/fetch\('\/api\/cores-context-v253'/);assert.match(ui,/headKey240\(x.head\)===key/);
});

import {stat206Job} from '../worker/src/adm.js';
import {newIndex206,observe206,save206,load206,options207} from '../worker/src/nexo-stat206.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json',settings='nexo-v3/admin/settings.json';
const resultRow=(seq,number)=>({seq,number,minute_epoch:now-5,color:number===0?'white':number<=7?'red':'black',id:'test'+seq});
function snapshot(h,target,validated=false,version=251){
 const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const t=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=t;}
 const colors=[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]];
 const model={version:249,ready:true,historicalEligible:true,numberReady:true,color:{target,sequence:[h.number],estimate:colors[target],method:'Fixture V249',validated:true,test:{n:1000,hit:800,days:10}},number:{target:target===0?4:11,validated:true},distribution:{numbers,colors,support:1000}};
 const context={...model,version:250,ready:false,color:{...model.color,validated:false},number:{...model.number,validated:false},distribution:{...model.distribution,validated:false}};
 return {version:241,modelVersion:243,coresVersion:249,contextVersion:version,transportVersion:253,partial:true,result:{head:{...h,game:'blitz-double'},cores249:null,context250:{...context,engineVersion:251}}};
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
 const s=newIndex206();s.ready=true;observe206(s,resultRow(1,0));await save206(storage,s);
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
  const r=resultRow(seq,n);docs.set(key,{items:[r,...(docs.get(key)?.items||[])]});
  const snap=snapshot(r,target,validated,version);if(blocked)snap.result.context250.color=null;docs.set('nexo-v253-context/latest.json',snap);
  await stat206Job(env,storage,{id:'blitz-double'},[r],Date.now()+10000,null);
 }
 try{await fn({go,calls,docs,storage,groups});}finally{globalThis.fetch=old;}
}


test('V253 actual automated path delivers only the fresh independent contextual snapshot while full monitor is absent',async()=>{
 await simulation(async({go,calls,docs,groups,storage})=>{
  await go(2,10,0);await go(3,12,0);await go(4,9,0);await go(5,4,0);
  assert.ok(!docs.has('nexo-v241-monitor/latest.json'));
  const a=calls.filter(x=>x.args.chat_id===groups[0]);
  assert.ok(a.some(x=>x.args.text?.startsWith('ANÁLISE AO VIVO: LARANJA')));
  assert.ok(a.some(x=>x.method==='editMessageText'&&x.args.text?.startsWith('GREEN · Gale 2')));
  assert.ok(a.some(x=>x.method==='sendSticker'));
  assert.equal((await load206(storage,true)).observation250.stats.predictions,1);
 });
 await simulation(async({go,calls})=>{await go(2,10,0);await go(3,4,0);assert.equal(calls.length,0);},{mode:'validado'});
});

function node(){return {dataset:{},attrs:{},style:{},children:[],hidden:false,textContent:'',value:'',handlers:{},className:'',parentNode:null,get firstElementChild(){return this.children[0]||null;},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(...xs){for(const x of xs)this.insertBefore(x,null);},replaceChildren(...x){for(const c of [...this.children])c.remove();this.append(...x);},insertBefore(x,anchor){if(x===anchor)return;if(x.parentNode)x.remove();const i=anchor?this.children.indexOf(anchor):-1;if(i<0)this.children.push(x);else this.children.splice(i,0,x);x.parentNode=this;},remove(){if(this.parentNode){const host=this.parentNode;host.children.splice(host.children.indexOf(this),1);this.parentNode=null;}},addEventListener(k,f){this.handlers[k]=f;}};}

test('V253 UI draws all 15 bars from fresh fast context before full monitor, no invented White; complete result can replace it',async()=>{
 const vm=await import('node:vm'),core=await import('../worker/public/nexo-monitor-core-v241.js'),ref=await import('../worker/public/nexo-reference-v246.js'),ctx=await import('../worker/public/nexo-context-v250.js'),{projectCores249}=await import('../worker/public/nexo-cores-v249.js'),{createSlot246}=await import('../worker/public/nexo-next-slot-v246.js');
 const {h,index}=fixture(),{env}=memory(h),res=await prepareContext253(req(),env,{}, {maintain:async()=>index,latest:async()=>h,now:clock}),fast=await res.json();
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:h,addEventListener:(k,f)=>events[k]=f},document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 let full=null;const calls=[],fetcher=async url=>{calls.push(url);const x=url.includes('cores-context')?fast:full;return {ok:!!x,json:async()=>x};};
 const timers=[],more=()=>new Promise(setImmediate);
 const js=readFileSync(new URL('../worker/public/nexo-monitor-v246.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'');
 vm.runInNewContext(js,{...core,...ref,...ctx,projectCores249,createSlot246,document,window,fetch:fetcher,AbortController,MutationObserver:class{observe(){}},Date:class extends Date{static now(){return clock();}},setInterval(){},setTimeout(fn,ms){if(ms!==4000)timers.push(fn);return timers.length;},clearTimeout(){}});
 await more();assert.deepEqual(calls,['/api/monitor-v241','/api/cores-context-v253']);
 assert.equal(get('nx243-numbers').children.length,15);
 assert.equal(get('nx244-leader').dataset.color,String(fast.result.context250.color.target));
 assert.match(get('nx244-white-name').textContent,/pendente/);
 assert.match(get('nx240-weekly').textContent,/aguardando análise independente/);
 full={...fast,boundaryVersion:244,result:{...fast.result,boundary244:{window:null},white:{weekly:{sameDay:null,current:[],exactDays:0,comparableDays:0,repeatPairs:0}}}};
 assert.ok(timers.length);timers.at(-1)();await more();assert.equal(get('nx244-white-name').textContent,'Aguardando 11');
 assert.equal(get('nx243-numbers').children.length,15);
});
