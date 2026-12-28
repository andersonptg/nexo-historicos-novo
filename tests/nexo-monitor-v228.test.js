import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {canonicalHead228,transition228,makeAnalyzer228} from '../worker/public/nexo-analysis-core-v228.js';
import {makeWorker228} from '../worker/public/nexo-analysis-worker-v228.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const segment=(day,seq,ns)=>({day,seq,a:Uint8Array.from(ns),times:Float64Array.from(ns,(_,i)=>ts(day,240)+i*30)});
const doc=(day,seq,ns,minute=0)=>compact219({game_id:'blitz-double',day,items:ns.map((number,i)=>({seq:seq+i,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,minute+Math.floor(i/2))}))},day,true);
test('V228 true run break and continuation use previous-day outcomes; never force opposite color',()=>{
 const segs=[];let seq=1;
 for(let d=0;d<12;d++){const ns=Array.from({length:4},()=>[0,1,1,1,8,8,0,2,2,2,9,10]).flat();segs.push(segment(date(d),seq,ns));seq+=ns.length;}
 segs.push(segment(date(12),seq,[0,5,5,5,11]));let r=transition228(segs);
 assert.equal(r.kind,'change');assert.match(r.label,/Laranja → Preto após 3/);assert.ok(r.n>=30);assert.equal(r.counts[1],r.n);assert.equal(r.counts[0],0);assert.equal(r.limited,false);assert.ok(r.example.day<date(12));assert.ok(r.example.next>=8);
 segs[segs.length-1]=segment(date(12),seq,[0,5,5,5,11,12]);r=transition228(segs);assert.equal(r.kind,'continue');assert.match(r.label,/Continuação de Preto/);assert.equal(r.counts.reduce((a,b)=>a+b,0),r.n);
 assert.equal(transition228([segment(date(1),1,[0,1]),segment(date(2),3,[0,1])]).n,0); // no next stone across boundary
 assert.equal(transition228([segment(date(1),1,[0])]).kind,'insufficient');
});
test('V228 read-only canonical head rejects anonymous, wrong game, stale, older snapshots',()=>{
 const now=Date.now(),mk=(seq,number,id='x'+seq)=>({id,seq,number,minute_epoch:Math.floor(now/1000)});
 const data={game_id:'blitz-double',items:[mk(9,0),mk(10,14)]};
 assert.equal(canonicalHead228(data,now).number,14);assert.equal(canonicalHead228(data,now,{seq:11}),null);
 assert.equal(canonicalHead228({...data,game_id:'brabet-double'},now),null);assert.equal(canonicalHead228({...data,items:[mk(10,14,'' )]},now),null);
 assert.equal(canonicalHead228({...data,items:[{...mk(10,14),minute_epoch:Math.floor(now/1000)-91}]},now),null);
});
test('V228 background opt-in uses canonical read and no repeated poll on duplicate enable; stops on pause',async()=>{
 const day=date(40),d=doc(day,1,[2,3,4,5],240);d.revision='r1';const now=d.runs[0].last*1000+1000,h={seq:4,number:5,minute_epoch:d.runs[0].last,id:'r4'};
 const calls=[],messages=[],runner=makeWorker228({now:()=>now,send:m=>messages.push(m),fetcher:async url=>{calls.push(url);return Response.json(url.startsWith('/api/history?')?{game_id:'blitz-double',items:[h]}:url.includes('/archive?')?{days:[{day,revision:d.revision}],gaps:[],cursor:null,gapsCursor:null}:d);},analyze:()=>({version:228,head:{seq:4,number:5,minute:h.minute_epoch},jointWhite:null})});
 const wait=async fn=>{for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,5));}assert.fail('timeout');};
 try{runner.message({type:'start'});runner.message({type:'background',enabled:true});runner.message({type:'background',enabled:true});await wait(()=>messages.some(m=>m.type==='analysis'));
 assert.equal(calls.filter(x=>x.startsWith('/api/history?')).length,1);assert.equal(messages.filter(x=>x.type==='head-discovered').length,1);runner.message({type:'stop'});const count=calls.length;runner.message({type:'background',enabled:true});await new Promise(r=>setTimeout(r,30));assert.equal(calls.length,count);}finally{runner.message({type:'stop'});}
});
test('V228 same archive analyzer retains V227 criteria + real transition counts, no forced estimates',()=>{
 let seq=1,seed=321;const days=[];for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const r=makeAnalyzer228()(days);assert.equal(r.rows,98400);assert.equal(r.methods,1033);assert.equal(r.configurations,37902);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);assert.equal(r.transition.counts.reduce((a,b)=>a+b,0),r.transition.n);assert.equal(r.transition.first.reduce((a,b)=>a+b,0),r.transition.n);
});
test('V228 DOM: round count + changed/continued flow, no false signal, opt-in one alert per changed head and pause',async()=>{
 const nodes=new Map(),listeners={},docListeners={},posts=[],notifications=[];let worker,now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='228';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v228/);worker=this;}postMessage(x){posts.push(x);}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 class Notification{static permission='granted';constructor(title,opts){notifications.push({title,opts});}}
 const document={hidden:false,getElementById:get,createElement:element,addEventListener(n,f){docListeners[n]=f;}};
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v228.js',import.meta.url),'utf8'),{document,window:{Notification,addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:100,days:10,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5]]},s={history:v,method:'color',sequence:[4,13],length:2,label:'Cores idênticas',example:{day:date(1),anchor:ts(date(1),240),sequence:[2,11],next:12}};
 const t={kind:'change',key:'b:0:1',label:'Laranja → Preto',n:100,days:10,counts:[40,55,5],limited:false};
 const r={version:228,head,rows:1000,days:21,methods:1033,configurations:37902,color:s,patterns:[s],estimates:{color:null,number:null},numberCandidates:[null,null,null],transition:t,activeWhite:null};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 await get('nx228-alert').onclick();emit(head);result(r);assert.equal(get('nx223-color-name').textContent,'Sem estimativa');assert.match(get('nx228-count').textContent,/1 rodada analisada/);assert.equal(notifications.length,0);
 const next={seq:31,number:12,minute:head.minute+1};emit(next);const second={...r,head:next,transition:{...t,kind:'continue',key:'r:1:1',label:'Continuação de Preto'}};result(second);await new Promise(r=>setTimeout(r,0));assert.equal(notifications.length,1);assert.match(get('nx228-count').textContent,/2 rodadas analisadas/);assert.equal(get('nx228-f1').textContent,'55,0%');
 result(second);await new Promise(r=>setTimeout(r,0));assert.equal(notifications.length,1);assert.match(get('nx228-count').textContent,/2 rodadas analisadas/);
 const w={validated:true,seq:31,verifiedSeq:31,start:head.minute,end:head.minute+60,showFrom:head.minute-30,all:{k:8,n:10},test:{k:4,n:5},sequence:[13,12],timeLabel:'Formação validada'};
 result({...second,activeWhite:w});await new Promise(r=>setTimeout(r,0));assert.equal(notifications.length,2);assert.match(notifications[1].title,/Branco/);
 result({...second,activeWhite:w});await new Promise(r=>setTimeout(r,0));assert.equal(notifications.length,2);
 document.hidden=true;docListeners.visibilitychange();assert.equal(posts.at(-1).type,'background');assert.equal(posts.at(-1).enabled,true);
 listeners['nexo:history-pause-v223']({detail:{paused:true}});assert.equal(posts.at(-1).type,'stop');assert.equal(notifications.length,2);
});
