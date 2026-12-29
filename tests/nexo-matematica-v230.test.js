import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {RING230,step230,signed230,distance230,move230,ratio230,PAIRS230,SCALARS230,wheelOffsets230} from '../worker/public/nexo-analysis-math-v230.js';
import {makeAnalyzer230,selectLeader230} from '../worker/public/nexo-analysis-core-v230.js';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const seg=(d,ns,minutes=ns.map((_,i)=>240+Math.floor(i/2)),seq=d*100+1)=>({day:date(d),seq,a:Uint8Array.from(ns),minutes:Uint16Array.from(minutes),times:Float64Array.from(minutes,m=>ts(date(d),m))});
test('V230 supplied circle contains all 15 values and wraps in either direction',()=>{
 assert.deepEqual([...RING230].sort((a,b)=>a-b),Array.from({length:15},(_,n)=>n));assert.equal(move230(14,1),2);assert.equal(move230(2,-1),14);assert.equal(move230(4,1),0);assert.equal(move230(11,-1),0);assert.equal(step230(14,2),1);assert.equal(step230(2,14),14);assert.equal(signed230(2,14),-1);assert.equal(distance230(14,2),1);
 for(let a=0;a<15;a++)for(let b=0;b<15;b++){assert.equal(move230(a,step230(a,b)),b);assert.equal(distance230(a,b),distance230(b,a));assert.ok(distance230(a,b)<=7);}
});
test('V230 arithmetic ratio exact without division by zero, products and modulo',()=>{
 assert.equal(ratio230(2,4),ratio230(3,6));assert.notEqual(ratio230(2,4),ratio230(4,2));assert.equal(ratio230(0,3),ratio230(0,14));assert.ok(Number.isNaN(ratio230(12,0)));assert.ok(Number.isNaN(ratio230(0,0)));
 const by=Object.fromEntries(PAIRS230.map(p=>[p.name,p.fn]));assert.equal(by.mxProduct(4,3),12);assert.equal(by.mxQuotient(13,3),4);assert.equal(by.mxRemainder(13,3),1);assert.equal(by.mxSumMod(8,7),0);assert.equal(by.mxGcd(8,12),4);assert.equal(by.mxLcm(4,6),12);assert.ok(Number.isNaN(by.mxRemainder(4,0)));assert.equal(PAIRS230.length+SCALARS230.length,24);
});
test('V230 fixed-wheel direct movement same minute uses actual older outcomes, not repeated stone numbers',()=>{
 const past=Array.from({length:32},(_,i)=>seg(i,[4,0,11,5]));
 const live=seg(32,[14,2,13]),r=wheelOffsets230([...past,live]),q=r.selected;
 assert.deepEqual(r.steps,[1,1]);assert.equal(q.scope,'exact');assert.equal(q.length,3);assert.equal(q.n,32);assert.equal(q.days,32);assert.equal(q.offsets[1],32);assert.equal(q.mapped[3],32);assert.equal(q.example.next,5);assert.ok(q.example.day<live.day);assert.equal(q.limited,false);
});
test('V230 wheel reversed formation reverses displacement and minute rhythm, not the following real outcome',()=>{
 const past=Array.from({length:32},(_,i)=>seg(i,[4,3,13,7],[240,241,241,242]));
 const live=seg(32,[2,13,12],[240,240,241]),r=wheelOffsets230([...past,live]),q=r.selected;
 assert.equal(q.scope,'exact');assert.equal(q.mirrored,true);assert.equal(q.length,3);assert.equal(q.n,32);assert.equal(q.example.next,7);assert.equal(q.offsets[step230(13,7)],32);
});
test('V230 no crossing gaps or same day; exact-clock small reference is separate',()=>{
 const live=seg(2,[14,2], [240,241]);
 assert.equal(wheelOffsets230([seg(0,[4,0]),seg(0,[11], [241],100),seg(2,[4,0,11]),live]).selected,null);
 const r=wheelOffsets230([seg(0,[4,0,11],[240,241,241]),live]);assert.ok(r.exact.limited);assert.equal(r.exact.n,1);
});
const doc=(day,seq,ns)=>compact219({game_id:'blitz-double',day,items:ns.map((number,i)=>({seq:seq+i,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(i/2))}))},day,true);
test('V230 98,400 synthetic stones, expanded methods and real counts with no forced prediction',()=>{
 let seq=1,seed=321;const days=[];for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const r=makeAnalyzer230()(days);assert.equal(r.rows,98400);assert.equal(r.version,230);assert.equal(r.methods,2425);assert.equal(r.configurations,58782);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);assert.ok(r.advancedPatterns.some(x=>x.method.startsWith('wx')));assert.ok(r.advancedPatterns.some(x=>x.method.startsWith('mx')));
 for(const p of r.advancedPatterns){assert.equal(p.history.first.reduce((a,b)=>a+b,0),p.history.n);assert.equal(p.history.hits[0].reduce((a,b)=>a+b,0),p.history.n);assert.ok(p.history.hits.every(h=>h.every(x=>x<=p.history.n)));assert.ok(p.example.day<date(40));assert.equal(p.sequence.at(-1),r.head.number);}
 assert.equal(r.wheel.selected.offsets.reduce((a,b)=>a+b,0),r.wheel.selected.n);assert.equal(r.wheel.selected.mapped.reduce((a,b)=>a+b,0),r.wheel.selected.n);assert.ok(r.clockLeader.selected.history.n>0);
});
test('V230 compact optional math panel and wheel labels; foreground results follow head',()=>{
 const nodes=new Map(),listeners={};let worker;const now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='230';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v230/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v230.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:100,days:10,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5],[50,65,10],[70,80,15],[90,90,20]]},s={history:v,method:'wxStep',group:'Roda',sequence:[4,13],length:2,label:'Deslocamento circular',example:{day:date(1),anchor:ts(date(1),241),sequence:[0,11],next:12}};
 const r={version:230,head,rows:1000,days:21,methods:2425,configurations:58782,color:s,patterns:[s],advancedPatterns:[s],estimates:{color:null,number:null},clockLeader:{selected:s,exact:s},numberCandidates:[null,null,null],activeWhite:null,wheel:{order:RING230,steps:[1,2],selected:{scope:'exact',length:3,mirrored:false,n:30,days:30,offsets:[30,...Array(14).fill(0)],example:s.example}}};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);assert.equal(get('nx223-color-name').textContent,'Preto');assert.equal(get('nx223-cor').dataset.highlight,'observed');assert.match(get('nx230-advanced').children[0].textContent,/Ordem circular informada/);assert.ok(get('nx230-advanced').children.some(x=>x.className==='nx230-method'));
 emit({...head,seq:31});assert.equal(get('nx230-advanced').children.length,0);assert.equal(get('nx223-color-name').textContent,'—');
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');assert.match(html,/data-analytics-version="(?:230|231|232|233|234)"/);assert.match(html,/id="nx230-details"/);
});

test('V230 headline prefers mature clock formation; no mining for the maximum percentage',()=>{
 const base={method:'anyColor229',length:4,limited:false,history:{n:500,days:30,hits:[[200,280,20]]}},exact={method:'a226_exact_wxStep',length:3,limited:false,history:{n:40,days:20,hits:[[18,20,2]]}},tiny={method:'a226_exact_mxRatio',length:5,limited:true,history:{n:1,days:1,hits:[[0,1,0]]}};
 assert.equal(selectLeader230(base,[tiny,exact]),exact);
 assert.equal(selectLeader230(base,[tiny]),base);
 const exactNumeric={...base,method:'clockNumber229'};assert.equal(selectLeader230(exactNumeric,[exact]),exactNumeric);
});
