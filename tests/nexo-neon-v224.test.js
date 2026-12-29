import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {makeAnalyzer224,numberFit224} from '../worker/public/nexo-analysis-core-v224.js';
import {TIME_SCOPES224} from '../worker/public/nexo-analysis-core-v221.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10);
const ts=(d,m)=>Date.parse(d+'T03:00:00Z')/1000+m*60;
const doc=(day,seq,ns,minute=0)=>compact219({game_id:'blitz-double',day,items:ns.map((n,i)=>({seq:seq+i,number:n,color:n===0?'white':n<=7?'red':'black',minute_epoch:ts(day,minute+Math.floor(i/2))}))},day,true);
const read=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8');
test('V224 five real clock relations never shift midnight or invent mirrored minutes',()=>{
 const m=4*60+12,by=Object.fromEntries(TIME_SCOPES224.map(x=>[x.id,x.match]));
 assert.equal(by.exact(m,m),true);assert.equal(by.exact(m-1,m),false);
 assert.equal(by.recent(m-3,m),true);assert.equal(by.recent(m+1,m),false);assert.equal(by.recent(1439,0),false);
 assert.equal(by.hour(m+25,m),true);assert.equal(by.hour(m+60,m),false);
 assert.equal(by.minute(m-60,m),true);assert.equal(by.minute(m+60,m),false);
 assert.equal(by.mirror(4*60+21,m),true);assert.equal(by.mirror(4*60+65,4*60+56),false);
});
test('V224 actual minute graph excludes today; distribution counts sum exactly, full sequence ends at confirmed stone',()=>{
 const days=[];let seq=1;
 // Each archived day contains 12 consecutive observations across the reference minute.
 // At 04:01, stones 3 and 4 are anchors and their subsequent numbers are known (8 and 9).
 for(let i=0;i<12;i++){const ns=[2,4,3,4,8,9,0,1,12,9,3,7];days.push(doc(date(i),seq,ns,240));seq+=ns.length+10;}
 days.push(doc(date(12),seq,[3,4,3,4],240));
 const r=makeAnalyzer224()(days),q=r.clockContext.scopes.find(x=>x.id==='exact').all;
 assert.equal(r.head.number,4);assert.equal(r.clockContext.minute,241);assert.equal(q.days,12);assert.equal(q.n,24);assert.deepEqual(q.hits[0],[12,12,0]);assert.equal(q.first[4],12);assert.equal(q.first[8],12);
 if(r.color){assert.equal(r.color.sequence.at(-1),4);assert.equal(r.color.sequence.length,r.color.length);assert.equal(r.color.all.hits[0].reduce((a,b)=>a+b,0),r.color.all.n);}
});
test('V224 98.4k stones: temporal configurations added, no forced white, valid frequencies, cached update',()=>{
 let seed=321,seq=1;const days=[];
 for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const a=makeAnalyzer224(),t=performance.now(),r=a(days);console.log('V224 synthetic analysis ms:',Math.round(performance.now()-t));
 assert.equal(r.rows,98400);assert.ok(r.configurations>8381);assert.equal(r.clockContext.scopes.length,5);
 assert.ok(!r.jointWhite.candidate?.validated);assert.ok(r.color);assert.equal(r.color.sequence.at(-1),r.head.number);
 for(const q of r.clockContext.scopes)assert.equal(q.all.hits[0].reduce((x,y)=>x+y,0),q.all.n);
 assert.deepEqual(a(days),r);
});
test('V224 number candidate requires concordant reserved days and same-time baseline; no replacement on failure',()=>{
 const make=(n,k,other,days=10)=>{const first=Array(15).fill(0);first[11]=k;first[12]=other;const c=k+other;return {n,first,hits:[[0,c,0]],days:new Set(Array.from({length:days},(_,i)=>i)),byDay:new Map(Array.from({length:days},(_,i)=>[i,{n:n/days,first:first.map(x=>x/days),hits:[[0,c/days,0]]}]))};};
 const base=[make(1000,200,500),make(500,100,250)],v={method:'t224_hour_color',scope:'hour',length:3,ev:[make(200,150,30),make(100,80,10)]};
 const full=x=>({method:x.method,length:x.length,scope:x.scope,sequence:[1,2,3],all:{n:x.ev[0].n,first:x.ev[0].first,hits:x.ev[0].hits}});
 const a=numberFit224([v],base,full,()=>base)[1];assert.equal(a.validated,true);assert.equal(a.number,11);assert.equal(a.scope,'hour');
 const strongRef=[make(1000,650,50),make(500,325,25)];assert.equal(numberFit224([v],base,full,()=>strongRef)[1],null);
 v.ev[1]=make(100,10,80);const b=numberFit224([v],base,full,()=>base)[1];assert.equal(b.number,11);assert.equal(b.validated,false);
});
test('V224 DOM: live formation from first to last, exact rounded percentages, actual counts, pulse only on validated and stable through pending',()=>{
 const nodes=new Map(),listeners={};let worker,tick,now=ts(date(40),241)*1000;
 function element(){const n={hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};Object.defineProperty(n,'innerHTML',{set(){assert.fail('innerHTML replacement');}});return n;}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='224';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v224/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(read('nexo-analysis-v224.js'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(fn){tick=fn;return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:7,days:5,first:[1,1,1,0,0,0,0,0,0,0,0,2,0,2,0],hits:[[2,4,1]]},seq=[4,0,8,13],s={all:v,target:1,validated:false,sequence:seq,length:4,label:'Cores + horário',evidence:{test:v}};
 const r={version:224,head,rows:1000,days:21,configurations:13000,color:s,numberCandidates:[null,null,null],activeWhite:null,clockContext:{scopes:[{id:'exact',all:v}]}};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);
 assert.equal(get('nx223-cor').dataset.highlight,'observed');assert.equal(get('nx224-color-tape').children.length,4);assert.equal(get('nx224-color-tape').children[0].textContent,'4');assert.equal(get('nx224-color-tape').children[3].textContent,'13');assert.equal(get('nx224-color-tape').children[1].children[0].alt,'0');
 const sum=[0,1,2].reduce((a,i)=>a+Number(get('nx223-pct'+i).textContent.split('%')[0].replace(',','.')),0);assert.ok(Math.abs(sum-100)<1e-8);
 assert.match(get('nx224-clock-title').textContent,/04:01/);assert.equal(get('nx223-number').textContent,'—');
 const nodesBefore=get('nx224-color-tape').children;
 const next={seq:31,number:14,minute:head.minute+1};emit(next);assert.equal(get('nx219').hidden,false);assert.equal(get('nx223-shell').dataset.state,'pending');assert.equal(get('nx224-color-tape').children,nodesBefore);result(r);assert.equal(get('nx223-shell').dataset.state,'pending');
 const w={validated:true,seq:31,verifiedSeq:31,start:head.minute+30,end:head.minute+90,showFrom:head.minute,all:{k:4,n:10},test:{k:2,n:5},sequence:[8,14],timeLabel:'Minuto espelhado'};
 result({...r,head:next,color:{...s,validated:true,sequence:[8,14]},activeWhite:w});
 assert.equal(get('nx223-cor').dataset.highlight,'validated');assert.equal(get('nx224-color-tape').children.length,2);assert.equal(get('nx224-white-count').textContent,'4/10');assert.equal(get('nx224-white-bar').style.width,'40%');
 now=w.end*1000;tick();assert.equal(get('nx223-white-minute').textContent,'—:—');assert.equal(get('nx223-branco').hidden,false);
 assert.match(read('../../tests/fixtures/historicos-v234.html'),/data-analytics-version="(?:224|225|226|227|228|229|230|231|232|233|234)"/);assert.match(read('../../tests/fixtures/historicos-v234.html'),/nexo-analysis-v224.css\?v=224/);assert.match(read('nexo-analysis-v224.css'),/prefers-reduced-motion/);
});
test('V224 uses the canonical event worker, with one current-day read per changed head and no history polling',async()=>{
 const {makeWorker224}=await import('../worker/public/nexo-analysis-worker-v224.js');
 const day=date(40);let d=doc(day,1,[2,3,4,5],240);d.revision='r1';let now=d.runs[0].last*1000+1000;
 const calls=[],messages=[],makeHead=()=>({game:'blitz-double',seq:d.runs[0].seq+d.runs[0].n.length-1,number:parseInt(d.runs[0].n.at(-1),16),minute_epoch:d.runs[0].last});
 const runner=makeWorker224({now:()=>now,send:m=>messages.push(m),fetcher:async url=>{calls.push(url);return Response.json(url.includes('/archive?')?{days:[{day,revision:d.revision}],gaps:[],cursor:null,gapsCursor:null}:d);},analyze:()=>{const h=makeHead();return {version:224,head:{seq:h.seq,number:h.number,minute:h.minute_epoch},jointWhite:null};}});
 const until=async f=>{for(let i=0;i<400;i++){if(f())return;await new Promise(r=>setTimeout(r,5));}assert.fail('timeout');};
 const send=()=>runner.message({type:'head',head:makeHead()});
 try{runner.message({type:'start'});send();await until(()=>messages.some(m=>m.type==='analysis'));const count=calls.length;send();send();await new Promise(r=>setTimeout(r,25));assert.equal(calls.length,count);
  d=doc(day,1,[2,3,4,5,7],240);d.revision='r2';now=d.runs[0].last*1000+1000;send();await until(()=>messages.some(m=>m.type==='analysis'&&m.result.head.seq===5));assert.equal(calls.length,count+1);assert.ok(calls.every(x=>x.startsWith('/api/analytics-v221/')));
 }finally{runner.message({type:'stop'});}
});
