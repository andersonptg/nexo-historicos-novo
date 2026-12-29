import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {makeColorReview234,COLOR_CONTEXTS234} from '../worker/public/nexo-analysis-color-review-v234.js';
import {makeAnalyzer233} from '../worker/public/nexo-analysis-core-v233.js';
import {makeAnalyzer234} from '../worker/public/nexo-analysis-core-v234.js';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const seg=(d,ns,seq=d*1000+1)=>({day:date(d),seq,a:Uint8Array.from(ns),minutes:Uint16Array.from(ns,(_,i)=>240+Math.floor(i/2)),times:Float64Array.from(ns,(_,i)=>ts(date(d),240+Math.floor(i/2)))});
test('V234 fixed contexts evaluated strictly on earlier dates; final reservation cannot choose a new winner',()=>{
 const past=Array.from({length:30},(_,d)=>seg(d,Array.from({length:220},(_,i)=>i%2?8:1)));
 const live=seg(30,[1,8,1,8]);const model=makeColorReview234(),r=model([...past,live]);
 assert.equal(r.methods,COLOR_CONTEXTS234);assert.equal(r.trainDays,18);assert.equal(r.selectDays,6);assert.equal(r.testDays,6);assert.ok(r.candidate);assert.equal(r.accepted,true);assert.ok(r.holdout.delta>.1);assert.ok(r.current);
 assert.ok(Math.abs(r.current.probabilities.reduce((s,k)=>s+k,0)-1)<1e-10);assert.ok(Math.abs(r.current.numberProbabilities.reduce((s,k)=>s+k,0)-1)<1e-10);
 assert.equal(r.current.n,r.current.counts.reduce((s,k)=>s+k,0));
 const fresh=model([...past,seg(30,[8,8,8,8,8])]);assert.deepEqual(fresh.checks,r.checks);
 const changed=past.map((s,i)=>i<24?s:seg(i,Array(220).fill(8))),bad=model([...changed,live]);
 assert.equal(bad.candidate,r.candidate);assert.deepEqual(bad.checks,r.checks);assert.equal(bad.accepted,false);assert.equal(bad.current,null);
});
test('V234 insufficient history no model; gaps and current day are not trained',()=>{
 const m=makeColorReview234(),r=m([seg(0,[1]),seg(0,[8],20),seg(1,[1,8,1,8])]);
 assert.equal(r.accepted,false);assert.equal(r.current,null);assert.ok(r.checks.every(x=>!x.n));
});
test('V234 legacy estimates and White windows preserved, review separate',()=>{
 let seed=2026,seq=1;const docs=Array.from({length:12},(_,j)=>{const day=date(j),items=Array.from({length:120},(_,i)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;const number=seed%15;return {seq:seq++,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(i/2))};});return compact219({game_id:'blitz-double',day,items},day,true);});
 const a=makeAnalyzer233()(docs),b=makeAnalyzer234()(docs);assert.equal(b.version,234);assert.deepEqual(a.estimates,b.estimates);assert.deepEqual(a.jointWhite,b.jointWhite);assert.deepEqual(a.whiteAudit233,b.whiteAudit233);assert.deepEqual(a.head,b.head);
});
test('V234 new head, error, stale result, and next analysis keep chart nodes and prior values intact; side matches',()=>{
 const nodes=new Map(),listeners={};let worker,refresh,observer,now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='234';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v234/);worker=this;}postMessage(){}}
 class MutationObserver{constructor(f){observer=f;}observe(){}}class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v234.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(f){refresh=f;return 1;},clearInterval(){}});
 const head={seq:30,number:8,minute:now/1000},v={n:100,days:20,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5]]},s={history:v,method:'example',sequence:[13,8],length:2,label:'Números idênticos'};
 const a={selected:{label:'Histórico',all:{n:10,days:5,white:[1,2,3,4]}},minutes:[{minute:242,n:10,k:2}],baseline:{all:{n:10,white:[1,2,3,4]}},predecessors:[],comparisons:[],configurations:1};
 const r={version:234,head,days:41,methods:60,configurations:60,color:s,patterns:[s],estimates:{color:null,number:null},leader231:s,activeWhite:null,whiteAudit233:a};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const draw=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);draw(r);assert.equal(get('nx223-color-pct').textContent,'55,00%');assert.equal(get('nx234-side-pct').textContent,'55,00%');assert.equal(get('nx234-side-stone').textContent,'11');assert.equal(get('nx234-side').hidden,false);
 const bar=get('nx223-bar1'),height=bar.style.height,numberRows=get('nx224-topnums').children.slice(),minuteRows=get('nx233-minutes').children.slice(),white=get('nx233-white-four').textContent;
 const h2={...head,seq:31,number:1};emit(h2);
 assert.equal(get('nx223-color-pct').textContent,'55,00%');assert.equal(bar.style.height,height);assert.deepEqual(get('nx224-topnums').children,numberRows);assert.equal(get('nx233-white-four').textContent,white);assert.match(get('nx223-status').textContent,/anterior/);assert.equal(get('nx234-side-state').textContent,'Anterior');
 draw(r);assert.equal(get('nx234-side-state').textContent,'Anterior');
 worker.onmessage({data:{type:'error',headKey:[h2.seq,h2.number,h2.minute].join(':'),message:'Sincronizando…'}});assert.equal(bar.style.height,height);
 const v2={n:100,days:20,first:[5,0,50,0,0,15,0,0,0,0,0,30,0,0,0],hits:[[65,30,5]]},s2={...s,history:v2,sequence:[8,1]};
 draw({...r,head:h2,color:s2,patterns:[s2],leader231:s2,whiteAudit233:{...a,minutes:[{minute:242,n:10,k:3}]}});
 assert.equal(get('nx223-color-pct').textContent,'65,00%');assert.equal(get('nx234-side-pct').textContent,'65,00%');assert.equal(get('nx234-side-state').textContent,'Atualizado');assert.equal(get('nx224-topnums').children[0],numberRows[0]);assert.equal(get('nx224-topnums').children[0].children[0].textContent,'2');assert.equal(get('nx233-minutes').children[0],minuteRows[0]);
 now+=180000;refresh();assert.match(get('nx223-status').textContent,/Histórico atrasado/);assert.equal(get('nx223-color-pct').textContent,'65,00%');assert.equal(get('nx234-side-state').textContent,'Anterior');
 get('n67-history').dataset.nexoGame='brabet-double';observer();assert.equal(get('nx234-side').hidden,true);
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8'),css=readFileSync(new URL('../worker/public/nexo-analysis-v234.css',import.meta.url),'utf8');assert.match(html,/id="nx234-history-layout"/);assert.match(html,/data-analytics-version="234"/);assert.match(css,/prefers-reduced-motion/);
});
