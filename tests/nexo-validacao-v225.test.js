import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {makeAnalyzer225,numberFit225,estimates225} from '../worker/public/nexo-analysis-core-v225.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10);
const ts=(d,m)=>Date.parse(d+'T03:00:00Z')/1000+m*60;
const doc=(day,seq,ns,minute=0)=>compact219({game_id:'blitz-double',day,items:ns.map((n,i)=>({seq:seq+i,number:n,color:n===0?'white':n<=7?'red':'black',minute_epoch:ts(day,minute+Math.floor(i/2))}))},day,true);
test('V225 exact and reversed patterns link true earlier-day stone, no future or live-day examples',()=>{
 const entries=new Map(),days=[];let seq=1;const enc=n=>n===0?2:n<=7?0:1;
 for(let i=0;i<12;i++){const ns=[2,3,3,12,0,5,7,12,3,3,2,8,9,4,1,0,5,6,3,2,11,13,1,2,4,5];days.push(doc(date(i),seq,ns,240));ns.forEach((n,j)=>entries.set(seq+j,{n,day:date(i)}));seq+=ns.length+10;}
 days.push(doc(date(12),seq,[2,3,3,12],240));
 const r=makeAnalyzer225()(days);assert.equal(r.head.number,12);assert.equal(r.patterns.length,4);
 for(const p of r.patterns){let expect=p.sequence;if(p.method.endsWith('Mirror'))expect=expect.slice().reverse();const actual=p.example.sequence;if(p.method.startsWith('color'))assert.deepEqual(actual.map(enc),expect.map(enc));else assert.deepEqual(actual,expect);assert.equal(entries.get(p.example.nextSeq).n,p.example.next);assert.equal(entries.get(p.example.nextSeq).day,p.example.day);assert.ok(p.example.day<date(12));assert.equal(p.history.hits[0].reduce((a,b)=>a+b,0),p.history.n);}
 assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);console.log('V225 labels:',r.methods,'configs in short sequence:',r.configurations);
});
test('V225 98.4k synthetic stones: no forced prediction, true distributions and count',()=>{
 let seed=321,seq=1;const days=[];for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const r=makeAnalyzer225()(days);assert.equal(r.rows,98400);assert.equal(r.methods,251);assert.ok(r.configurations>13000);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);assert.ok(!r.jointWhite.candidate?.validated);
 console.log('V225 methods/configurations:',r.methods,r.configurations);
});
test('V225 number probability uses all next stones, independent earlier/reserved days, no substitution after failure',()=>{
 const make=(n,k,other,days=10)=>{const first=Array(15).fill(0);first[11]=k;first[12]=other;first[1]=n-k-other;return {n,first,days:new Set(Array.from({length:days},(_,i)=>i)),byDay:new Map(Array.from({length:days},(_,i)=>[i,{n:n/days,first:first.map(x=>x/days)}]))};};
 const base=[make(1000,50,200),make(500,25,100)],v={method:'number',length:3,ev:[make(200,100,20),make(100,50,10)]};
 const full=x=>({method:x.method,length:x.length,sequence:[3,4,5],history:{first:x.ev[0].first}});
 const a=numberFit225([v],base,full)[1];assert.equal(a.validated,true);assert.equal(a.number,11);assert.equal(a.test.k/a.test.n,.5);
 v.ev=[make(200,10,0),make(100,5,0)];assert.equal(numberFit225([v],base,full)[1],null);
 v.ev=[make(200,100,20),make(100,10,80)];assert.equal(numberFit225([v],base,full)[1].validated,false);
});
test('V225 color and number not forced; validated independent number only',()=>{
 const h={n:100,hits:[[20,80,0]]},t={n:100,days:8,hits:[[10,90,0]]},ref={n:100,hits:[[50,47,3]]};
 const s={target:1,validated:false,history:h,evidence:{test:t},referenceTest:ref,concordant:5};
 const f={validated:true,number:11,test:{k:30,n:100,days:8}};
 assert.deepEqual(estimates225({color:s,numberCandidates:[null,f]}),{color:null,number:null});
 s.validated=true;assert.equal(estimates225({color:s,numberCandidates:[]}).number,null);
 const a=estimates225({color:s,numberCandidates:[null,f]});assert.equal(a.color.k,90);assert.equal(a.number.number,11);assert.equal(a.number.k,30);
});
test('V225 DOM keeps descriptive frequency distinct, real formation, no forced number, counts next confirmed round only',()=>{
 const nodes=new Map(),listeners={};let worker,now=ts(date(40),241)*1000;
 function element(){const n={hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};Object.defineProperty(n,'innerHTML',{set(){assert.fail('innerHTML replacement');}});return n;}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='225';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v225/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v225.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:7,days:5,first:[1,1,1,0,0,0,0,0,0,0,0,2,0,2,0],hits:[[2,4,1]]},seq=[4,0,8,13],s={history:v,method:'color',sequence:seq,length:4,label:'Cores',example:{day:date(1),anchor:ts(date(1),240),sequence:[2,0,9,11],next:12}};
 const r={version:225,head,rows:1000,days:21,methods:251,configurations:13679,color:s,patterns:[s],estimates:{color:null,number:null},numberCandidates:[null,null,null],activeWhite:null,clockContext:{scopes:[{id:'exact',all:v}]}};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);assert.equal(get('nx223-color-name').textContent,'Sem estimativa');assert.equal(get('nx223-number').textContent,'—');assert.equal(get('nx223-cor').dataset.highlight,'none');assert.match(get('nx225-observed').textContent,/Preto/);assert.equal(get('nx225-example').children.length,1);
 const next={seq:31,number:14,minute:head.minute+1},e={target:1,k:80,n:100},f={number:11,k:30,n:100,validated:true};
 emit(next);result(r);assert.equal(get('nx223-shell').dataset.state,'pending');result({...r,head:next,estimates:{color:e,number:f}});
 assert.equal(get('nx223-number').textContent,'11');assert.equal(get('nx223-cor').dataset.highlight,'validated');
 const last={seq:32,number:11,minute:head.minute+2};emit(last);emit(last);assert.match(get('nx225-session').textContent,/Cor 1\/1 · Número 1\/1/);
 result({...r,head:last,estimates:{color:e,number:f}});emit({...last,seq:34,minute:last.minute+60});assert.match(get('nx225-session').textContent,/Cor 1\/1 · Número 1\/1/);
});
