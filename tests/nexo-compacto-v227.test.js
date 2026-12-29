import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {makeAnalyzer227,stability227,fitSame227} from '../worker/public/nexo-analysis-core-v227.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
function aggregate(days,fn){const byDay=new Map(days.map((day,i)=>[day,fn(i)]));const n=[...byDay.values()].reduce((a,b)=>a+b.n,0),first=Array.from({length:15},(_,i)=>[...byDay.values()].reduce((a,b)=>a+b.first[i],0)),hits=[[first.slice(1,8).reduce((a,b)=>a+b,0),first.slice(8).reduce((a,b)=>a+b,0),first[0]]];return {byDay,n,first,hits,days:new Set(days)};}
function counts(n,k,other=0){const first=Array(15).fill(0);first[11]=k;first[12]=other;first[1]=n-k-other;return {n,first,hits:[[n-k-other,k+other,0]]};}
test('V227 independently checks two chronological blocks on candidate dates; opposite recent outcomes fail',()=>{
 const days=Array.from({length:8},(_,i)=>date(i+31)),base=aggregate(days,()=>counts(100,5,40)),st=aggregate(days,()=>counts(30,24,4));
 const v={ev:[null,st]},r=[null,base];assert.equal(stability227(v,r,1).validated,true);assert.equal(stability227(v,r,11,'number').validated,true);
 v.ev[1]=aggregate(days,i=>i<4?counts(30,24,4):counts(30,0,3));
 const bad=stability227(v,r,1);assert.equal(bad.blocks[0].validated,true);assert.equal(bad.blocks[1].validated,false);assert.equal(bad.validated,false);
 assert.equal(stability227(v,r,11,'number').validated,false);
});
test('V227 number is never selected from a different formation; missing color proof no number',()=>{
 const tr=Array.from({length:12},(_,i)=>date(i)),te=Array.from({length:8},(_,i)=>date(i+32));
 const base=[aggregate(tr,()=>counts(100,5,40)),aggregate(te,()=>counts(100,5,40))];
 const weak={method:'color',length:4,ev:[aggregate(tr,()=>counts(30,2,12)),aggregate(te,()=>counts(30,2,12))]};
 const strong={method:'number',length:3,ev:[aggregate(tr,()=>counts(30,24,4)),aggregate(te,()=>counts(30,24,4))]};
 const full=x=>({method:x.method,length:x.length,sequence:[1,2,3],history:{first:x.ev[0].first}});
 const chosen={method:'color',length:4,target:1,validated:true,stability:{validated:true}};
 assert.equal(fitSame227([weak,strong],base,full,()=>base,chosen)[1],null);
 const f=fitSame227([weak,strong],base,full,()=>base,{...chosen,method:'number',length:3})[1];assert.equal(f.number,11);assert.equal(f.validated,true);
 assert.deepEqual(fitSame227([strong],base,full,()=>base,{...chosen,validated:false}),[null,null,null]);
});
test('V227 98,400 synthetic rounds keep all comparisons and no spurious estimate',()=>{
 let seq=1,seed=321;const days=[];for(let i=0;i<41;i++){const day=date(i),items=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const number=seed%15;items.push({seq:seq++,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(j/2))});}days.push(compact219({game_id:'blitz-double',day,items},day,true));}
 const r=makeAnalyzer227()(days);assert.equal(r.rows,98400);assert.equal(r.methods,1033);assert.equal(r.configurations,37902);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);
});
test('V227 DOM: one pattern, nonvalidated observations never presented as estimate; pulse only when stable; true next result counted',()=>{
 const nodes=new Map(),listeners={};let worker,now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='227';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v227/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v227.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:100,days:10,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5]]},s={history:v,method:'color',sequence:[4,13],length:2,label:'Cores idênticas',example:{day:date(1),anchor:ts(date(1),240),sequence:[2,11],next:12},stability:{validated:true,blocks:[{n:40,k:32,days:4},{n:50,k:40,days:4}]}};
 const r={version:227,head,rows:1000,days:21,methods:1033,configurations:37902,color:s,patterns:[s,s,s],estimates:{color:null,number:null},numberCandidates:[null,null,null],activeWhite:null};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);assert.equal(get('nx223-color-name').textContent,'Sem estimativa');assert.equal(get('nx223-number').textContent,'—');assert.equal(get('nx223-cor').dataset.highlight,'none');assert.match(get('nx227-history').textContent,/Preto 55,0%.*não é previsão/);assert.equal(get('nx225-example').children.length,1);
 const h={seq:31,number:12,minute:head.minute+1};emit(h);result({...r,head:h,estimates:{color:{target:1,k:72,n:90,method:'color'},number:{number:11,k:45,n:90,method:'color',sequence:[4,13],validated:true}}});
 assert.equal(get('nx223-number').textContent,'11');assert.equal(get('nx223-number').dataset.highlight,'validated');assert.match(get('nx227-proof').textContent,/32\/40.*40\/50/);
 const next={seq:32,number:4,minute:head.minute+2};emit(next);assert.equal(get('nx223-number').dataset.highlight,'none');assert.equal(get('nx223-number').textContent,'—');assert.match(get('nx227-review').textContent,/Preto → 4 Laranja.*cor diferente.*número diferente/);assert.match(get('nx225-session').textContent,/Cor 0\/1 · Número 0\/1/);
 emit(next);assert.match(get('nx225-session').textContent,/Cor 0\/1 · Número 0\/1/);
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');const css=readFileSync(new URL('../worker/public/nexo-analysis-v227.css',import.meta.url),'utf8');
 assert.match(html,/data-analytics-version="(?:227|228|229|230|231|232|233|234)"/);assert.match(css,/a223-chart/);assert.match(css,/display:none!important/);assert.match(css,/prefers-reduced-motion/);
});
