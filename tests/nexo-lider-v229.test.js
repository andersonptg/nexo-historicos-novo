import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {clockLeader229,makeAnalyzer229} from '../worker/public/nexo-analysis-core-v229.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const seg=(d,ns,m=240,seq=d*100+1)=>({day:date(d),seq,a:Uint8Array.from(ns),minutes:Uint16Array.from(ns,(_,i)=>m+Math.floor(i/2)),times:Float64Array.from(ns,(_,i)=>ts(date(d),m+Math.floor(i/2)))});
test('V229 same time + exact current numbers; source cohort includes every observed outcome, not just winners',()=>{
 const past=Array.from({length:32},(_,i)=>seg(i,[2,4,i<24?8:i<28?3:0]));
 const live=seg(32,[2,4]),r=clockLeader229([...past,live]),s=r.selected;
 assert.equal(s.method,'clockNumber229');assert.deepEqual(s.sequence,[2,4]);assert.equal(s.history.n,32);assert.equal(s.history.days,32);assert.deepEqual(s.history.hits[0],[4,24,4]);assert.equal(s.target,1);assert.equal(s.number,8);assert.equal(s.example.day,date(31));assert.equal(s.example.next,0);assert.deepEqual(s.example.sequence,[2,4]);assert.equal(r.exact.history.n,32);assert.equal(s.descriptiveOnly,true);
});
test('V229 never cherry-picks 100% across a sparse cohort; separate exact-time reference; no current-day leakage',()=>{
 const days=Array.from({length:32},(_,i)=>seg(i,[5,12,i%2?1:10],240));
 // Only one exact same-clock match for 5,12,8. Many same-color matches.
 days.push(seg(33,[5,12,11,0],240));
 const live=seg(34,[5,12,8],240);
 const r=clockLeader229([...days,seg(34,[5,12,8,0],240,3302),live]);
 assert.ok(r.selected.history.n>=30);
 assert.notEqual(r.selected.method,'clockNumber229');
 assert.ok(r.selected.history.days<=33);
 assert.ok(!r.selected.example||r.selected.example.day<live.day);
});
test('V229 one observation, exact number 0, tie, no next result across a gap',()=>{
 const r=clockLeader229([seg(0,[0,14]),seg(1,[0])]);assert.equal(r.selected.method,'clockAnchor229');assert.equal(r.selected.target,1);assert.equal(r.selected.number,14);assert.equal(r.selected.history.n,1);assert.equal(r.selected.limited,true);
 const tie=clockLeader229([seg(0,[0,14]),seg(1,[0,3]),seg(2,[0])]);assert.equal(tie.selected.target,null);assert.equal(tie.selected.number,null);
 const gap=clockLeader229([seg(0,[0]),seg(0,[14],240,100),seg(1,[0])]);assert.equal(gap.selected,null);
});
const doc=(day,seq,ns)=>compact219({game_id:'blitz-double',day,items:ns.map((number,i)=>({seq:seq+i,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(i/2))}))},day,true);
test('V229 98,400 records: descriptive leader always accounted for; validation unchanged',()=>{
 let seq=1,seed=321;const days=[];for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const r=makeAnalyzer229()(days);assert.equal(r.version,229);assert.equal(r.rows,98400);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);const s=r.clockLeader.selected;assert.ok(s.history.n>0);assert.equal(s.history.first.reduce((a,b)=>a+b,0),s.history.n);assert.equal(s.history.hits[0].reduce((a,b)=>a+b,0),s.history.n);assert.ok(s.example.day<date(40));assert.equal(s.sequence.at(-1),r.head.number);
});
test('V229 shows actual leading color/number even with no estimate; no glow, no fake score, and no stale value',()=>{
 const nodes=new Map(),listeners={};let worker;const now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='229';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v229/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}class Clock extends Date{static now(){return now;}}
 const document={hidden:false,getElementById:get,createElement:element,addEventListener(){}};
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v229.js',import.meta.url),'utf8'),{document,window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:100,days:10,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5]]},s={history:v,method:'clockNumber229',sequence:[4,13],length:2,label:'Números idênticos no horário',example:{day:date(1),anchor:ts(date(1),241),sequence:[4,13],next:12}};
 const r={version:229,head,rows:1000,days:21,methods:1033,configurations:37902,color:s,patterns:[s],estimates:{color:null,number:null},clockLeader:{selected:s,exact:s},numberCandidates:[null,null,null],activeWhite:null};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);
 assert.equal(get('nx223-color-name').textContent,'Preto');assert.equal(get('nx223-color-pct').textContent,'55,0%');assert.equal(get('nx223-number').textContent,'11');assert.equal(get('nx223-number-pct').textContent,'35,0%');assert.equal(get('nx223-cor').dataset.highlight,'observed');assert.equal(get('nx223-number').dataset.highlight,'none');assert.match(get('nx229-clock-ref').textContent,/Mesmo nº 13 às 04:01/);assert.match(get('nx227-proof').textContent,/não validada/);
 const next={seq:31,number:11,minute:head.minute};emit(next);assert.equal(get('nx223-color-name').textContent,'—');assert.equal(get('nx229-clock-ref').textContent,'');
 const tiny={...s,sequence:[11],limited:true,history:{n:1,days:1,first:[1,...Array(14).fill(0)],hits:[[0,0,1]]},example:{...s.example,sequence:[11],next:0}};
 result({...r,head:next,clockLeader:{selected:tiny,exact:tiny}});assert.equal(get('nx223-color-name').textContent,'Branco');assert.equal(get('nx223-color-pct').textContent,'100%');assert.equal(get('nx223-color-label').textContent,'Amostra pequena');assert.match(get('nx227-proof').textContent,/não previsão/);assert.equal(get('nx223-number').dataset.white,'1');assert.match(get('nx225-example').children[0].children[0].children[1].children[0].textContent,/11/);assert.equal(get('nx225-session').textContent,'');
 const validated={...s,stability:{validated:true,blocks:[{k:30,n:40,days:5},{k:30,n:40,days:5}]}},e={...s,target:1,n:80,k:60},f={...s,validated:true,number:11,n:80,k:30};
 result({...r,head:next,color:validated,estimates:{color:e,number:f}});assert.equal(get('nx223-cor').dataset.highlight,'validated');assert.equal(get('nx223-number').dataset.highlight,'validated');
});
