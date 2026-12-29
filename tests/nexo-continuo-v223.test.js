import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {makeSegmentCache223,makeAnalyzer223,numberFit223} from '../worker/public/nexo-analysis-core-v223.js';
import {makeWorker223} from '../worker/public/nexo-analysis-worker-v223.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10);
const ts=(d,m)=>Date.parse(d+'T03:00:00Z')/1000+m*60;
const doc=(day,seq,ns,minute=14*60+31)=>compact219({game_id:'blitz-double',day,items:ns.map((n,i)=>({seq:seq+i,number:n,color:n===0?'white':n<=7?'red':'black',minute_epoch:ts(day,minute+Math.floor(i/2))}))},day,true);
test('V223 reuses decoded completed days, changes current archive, cuts gaps and rejects overlapping sequence',()=>{
 const decode=makeSegmentCache223(),a=doc(date(0),1,[2,3,4,5]),b=doc(date(1),10,[12,0,8,9]),x=decode([a,b]),y=decode([a,doc(date(1),10,[12,0,8,9,10])]);
 assert.equal(x[0],y[0]);assert.notEqual(x[1],y[1]);const z=decode([a,b],[2]);assert.equal(z[0].a.length,2);assert.equal(z[1].seq,3);
 assert.throws(()=>decode([a,doc(date(1),3,[1,2])]),/ordem/);
});
test('V223 independent number ranking uses training then heldout, no replacement after failure',()=>{
 const ev=(n,counts,days=10)=>({n,first:Array.from({length:15},(_,i)=>counts[i]||0),hits:[[0,Object.values(counts).reduce((a,b)=>a+b,0),0]],days:new Set(Array.from({length:days},(_,i)=>i))});
 const base=[ev(1400,{8:100,9:100,10:100,11:100,12:100,13:100,14:100}),ev(700,{8:50,9:50,10:50,11:50,12:50,13:50,14:50})];
 const a={method:'color',length:4,ev:[ev(150,{11:100,12:10}),ev(65,{11:50,12:5})]};
 const b={method:'number',length:2,ev:[ev(150,{11:70,12:20}),ev(65,{12:50,11:5})]};
 const full=v=>({method:v.method,length:v.length,sequence:[3,4],all:{first:v.ev[0].first,hits:v.ev[0].hits,n:v.ev[0].n}});
 const r=numberFit223([a,b],base,full)[1];assert.equal(r.number,11);assert.equal(r.validated,true);assert.equal(r.method,'color');
 a.ev[1]=ev(65,{12:50,11:5});const bad=numberFit223([a,b],base,full)[1];assert.equal(bad.method,'color');assert.equal(bad.number,11);assert.equal(bad.validated,false);
});
test('V223 98,400 synthetic stones: all methods, second analysis reuses archives, no forced white minute',()=>{
 let seed=321,seq=1;const days=[];
 for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns,0));seq+=ns.length;}
 const analyze=makeAnalyzer223(),t=performance.now(),r=analyze(days),first=performance.now()-t;
 assert.equal(r.rows,98400);assert.ok(r.configurations>=8381);assert.ok(r.color);assert.ok(!r.jointWhite.candidate?.validated);
 const t2=performance.now(),again=analyze(days);assert.deepEqual(again,r);console.log('V223 synthetic ms first/cached:',Math.round(first),Math.round(performance.now()-t2));
});
const wait=async predicate=>{for(let i=0;i<400;i++){if(predicate())return;await new Promise(r=>setTimeout(r,5));}assert.fail('timeout');};
test('V223 worker only reads archive; reacts immediately to canonical heads and deduplicates repeated heartbeats',async()=>{
 const day=date(40);let d=doc(day,1,[2,3,4,5]);d.revision='r1';let now=d.runs[0].last*1000+1000;
 const calls=[],messages=[],makeHead=()=>({game:'blitz-double',seq:d.runs[0].seq+d.runs[0].n.length-1,number:parseInt(d.runs[0].n.at(-1),16),minute_epoch:d.runs[0].last});
 const runner=makeWorker223({now:()=>now,send:m=>messages.push(m),fetcher:async url=>{calls.push(url);return Response.json(url.includes('/archive?')?{days:[{day,revision:d.revision}],gaps:[],cursor:null,gapsCursor:null}:d);},analyze:()=>{const h=makeHead();return {version:223,head:{seq:h.seq,number:h.number,minute:h.minute_epoch},jointWhite:null};}});
 const send=()=>runner.message({type:'head',head:makeHead()});
 try{
  runner.message({type:'start'});send();await wait(()=>messages.some(m=>m.type==='analysis'));const count=calls.length;
  send();send();await new Promise(r=>setTimeout(r,30));assert.equal(calls.length,count);
  d=doc(day,1,[2,3,4,5,7]);d.revision='r2';now=d.runs[0].last*1000+1000;send();
  await wait(()=>messages.some(m=>m.type==='analysis'&&m.result.head.seq===5));assert.equal(calls.length,count+1);assert.ok(calls.every(x=>x.startsWith('/api/analytics-v221/')));
 }finally{runner.message({type:'stop'});}
});
test('V223 DOM: cards never replaced/hidden on new round, previous graph remains until correct result, white window expires in place',()=>{
 const read=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8'),nodes=new Map(),listeners={};let worker,tick,now=ts(date(40),14*60+32)*1000;
 const get=id=>{if(!nodes.has(id)){const n={hidden:false,dataset:{},style:{},textContent:''};Object.defineProperty(n,'innerHTML',{set(){assert.fail('DOM replaced');}});nodes.set(id,n);}return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='223';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v223/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(read('nexo-analysis-v223.js'),{document:{hidden:false,getElementById:get,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(fn){tick=fn;return 1;},clearInterval(){}});
 const v={n:100,days:12,first:[8,22,3,3,3,3,3,3,6,6,6,14,7,7,6],hits:[[40,52,8]]};
 const head={seq:4,number:13,minute:now/1000},w={seq:4,verifiedSeq:4,start:head.minute+60,end:head.minute+120,showFrom:head.minute+30,validated:true,test:{k:7,n:30},all:{k:20,n:100}};
 const r={version:223,head,rows:1000,days:21,configurations:8381,color:{all:v,target:1,validated:true},numberCandidates:[null,null,null],activeWhite:w};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);assert.equal(get('nx223-color-name').textContent,'Preto');assert.equal(get('nx223-number').textContent,'11');
 assert.equal(get('nx223-bar1').style.width,'52%');assert.equal(get('nx223-white-minute').textContent,'—:—');
 now=(w.showFrom)*1000;tick();assert.equal(get('nx223-white-minute').textContent,'14:33');
 const next={seq:5,number:8,minute:w.start};now=w.start*1000;emit(next);
 assert.equal(get('nx219').hidden,false);assert.equal(get('nx223-branco').hidden,false);assert.equal(get('nx223-cor').hidden,false);assert.equal(get('nx223-bar1').style.width,'52%');assert.match(get('nx223-white-status').textContent,/anterior/);
 result(r);assert.equal(get('nx223-shell').dataset.state,'pending');
 result({...r,head:next,activeWhite:{...w,verifiedSeq:5},color:{all:{...v,hits:[[55,37,8]]},target:0,validated:false}});assert.equal(get('nx223-color-name').textContent,'Laranja');assert.equal(get('nx223-bar0').style.width,'55.00000000000001%');
 now=w.end*1000;tick();assert.equal(get('nx223-white-minute').textContent,'—:—');assert.equal(get('nx223-branco').hidden,false);
 assert.match(read('../../tests/fixtures/historicos-v234.html'),/data-analytics-version="(?:223|224|225|226|227|228|229|230|231|232|233|234)"/);assert.match(read('../../tests/fixtures/historicos-v234.html'),/nexo-analysis-v223.js\?v=223/);
 assert.match(read('nexo-v67.js'),/renderGrid\(\);if\(g.id==='blitz-double'.*nexo:history-head-v223/);
});
