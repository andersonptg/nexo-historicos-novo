import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {whiteAudit233,METHODS233} from '../worker/public/nexo-analysis-white-audit-v233.js';
import {makeAnalyzer232} from '../worker/public/nexo-analysis-core-v232.js';
import {makeAnalyzer233} from '../worker/public/nexo-analysis-core-v233.js';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const seg=(d,ns,mins=ns.map((_,i)=>240+i),seq=d*100+1)=>({day:date(d),seq,a:Uint8Array.from(ns),minutes:Uint16Array.from(mins),times:Float64Array.from(mins,m=>ts(date(d),m))});
test('V233 counts all four actual successors, direct and cumulative, previous days only',()=>{
 const a=whiteAudit233([seg(0,[4,3,0,2,0,9,8]),seg(1,[4,3,8,9,10,11]),seg(2,[4,3,0,9,10,11]),seg(2,[4,3],[240,241],300)]);
 const x=a.comparisons.find(x=>x.id==='num-2');
 assert.equal(x.all.n,2);assert.deepEqual(x.all.white,[1,1,1,1]);assert.equal(x.all.colors.reduce((a,b)=>a+b),x.all.n);
 assert.deepEqual(x.whiteExample.sequence,[4,3]);assert.deepEqual(x.whiteExample.after,[0]);assert.equal(x.whiteExample.day,date(0));
 const lag=a.predecessors[0].counts.find(x=>x.number===3);assert.deepEqual(lag,{number:3,n:2,k:1});
 assert.ok(METHODS233>50);
});
test('V233 no crossing a gap, no invented minutes or division by zero',()=>{
 const r=whiteAudit233([seg(0,[4,3]),seg(0,[0,9,10,11],undefined,10),seg(1,[0,5])]);
 assert.equal(r.baseline.all.n,0);assert.ok(!r.comparisons.find(x=>x.id==='ratio'));assert.equal(r.selected.all.n,0);
 const m=whiteAudit233([seg(0,[8,0,4,0,8,3],[240,241,242,243,244,245]),seg(1,[8,0,2],[240,242,243]),seg(2,[4],[241])]);
 assert.deepEqual(m.minutes[0],{minute:242,n:2,k:1});assert.deepEqual(m.minutes[1],{minute:243,n:1,k:1});
});
test('V233 training coverage selects formation, later results cannot tune it',()=>{
 const prior=Array.from({length:50},(_,d)=>seg(d,[4,3,8,d<35?9:0,1,2,4,3,8,d<35?9:0,1,2,3,4],[240,241,242,243,244,245,246,247,248,249,250,251,252,253]));
 const r=whiteAudit233([...prior,seg(50,[4,3,8],[240,241,242])]);
 assert.equal(r.selected.id,'clock-num-3');
 assert.equal(r.selected.trainColor,1);
 assert.equal(r.selected.blocks[0].white[0],0);
 assert.ok(r.selected.blocks[2].white[0]>0);
 const flipped=prior.map(s=>s.day<date(35)?s:{...s,a:Uint8Array.from(s.a,n=>n===0?9:n)});
 assert.equal(whiteAudit233([...flipped,seg(50,[4,3,8],[240,241,242])]).selected.id,r.selected.id);
});
test('V233 core preserves validated estimates and original archive head',()=>{
 let seed=2026,seq=1;const docs=Array.from({length:12},(_,j)=>{const day=date(j),items=Array.from({length:120},(_,i)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;const number=seed%15;return {seq:seq++,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(i/2))};});return compact219({game_id:'blitz-double',day,items},day,true);});
 const old=makeAnalyzer232()(docs),r=makeAnalyzer233()(docs);
 assert.equal(r.version,233);assert.deepEqual(r.estimates,old.estimates);assert.deepEqual(r.jointWhite,old.jointWhite);assert.deepEqual(r.head,old.head);assert.equal(r.whiteAudit233.seq,r.head.seq);
});
test('V233 visual: same-sample color, conditional number ranking, true tie, white history even without window',()=>{
 const nodes=new Map(),listeners={};let worker;const now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='233';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v233/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v233.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:8,minute:now/1000},v={n:404,days:41,first:[35,27,26,26,26,26,26,26,26,29,29,25,25,27,25],hits:[[183,186,35]]}; // correct exact distribution
 v.first[1]=27;v.first[8]=26;assert.equal(v.first.slice(1,8).reduce((a,b)=>a+b),183);assert.equal(v.first.slice(8).reduce((a,b)=>a+b),186);
 const s={history:v,method:'example',sequence:[13,8],length:2,label:'Números idênticos'},a=whiteAudit233([seg(0,[13,8,0,4,4,4]),seg(1,[13,8])]);
 const r={version:233,head,days:41,methods:60,configurations:60,color:s,patterns:[s],estimates:{color:null,number:null},leader231:s,activeWhite:null,whiteAudit233:a};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 emit(head);worker.onmessage({data:{type:'analysis',headKey:[head.seq,head.number,head.minute].join(':'),result:r}});
 assert.equal(get('nx223-color-pct').textContent,'46,04%');assert.equal(get('nx223-number-label').textContent,'Empate numérico');
 assert.equal(get('nx224-topnums').children[0].children[1].textContent,'15,59%');assert.equal(get('nx223-bar1').style.height,'46.03960396039604%');
 assert.equal(get('nx233-white-next').textContent,'50,00%');assert.equal(get('nx223-white-minute').textContent,'—:—');
 emit({...head,seq:31,number:11});assert.equal(get('nx233-white-next').textContent,'—');assert.equal(get('nx223-color-name').textContent,'—');
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');assert.match(html,/data-analytics-version="(?:233|234)"/);assert.match(html,/id="nx233-white-details"/);
});
