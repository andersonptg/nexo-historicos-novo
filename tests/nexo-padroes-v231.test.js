import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {RING230,step230,signed230,distance230,move230,ratio230,PAIRS230,SCALARS230,wheelOffsets230} from '../worker/public/nexo-analysis-math-v230.js';
import {makeAnalyzer230,selectLeader230} from '../worker/public/nexo-analysis-core-v230.js';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const seg=(d,ns,minutes=ns.map((_,i)=>240+Math.floor(i/2)),seq=d*100+1)=>({day:date(d),seq,a:Uint8Array.from(ns),minutes:Uint16Array.from(minutes),times:Float64Array.from(minutes,m=>ts(date(d),m))});
import {context231,FAMILY_COUNT231} from '../worker/public/nexo-analysis-context-v231.js';
import {makeAnalyzer231} from '../worker/public/nexo-analysis-core-v231.js';
test('V231 window families, arithmetic, actual examples, full color and number distributions and White horizons',()=>{
 const days=Array.from({length:40},(_,i)=>seg(i,[4,6,13,8,0,1,2],[240,240,241,241,242,242,243]));
 const live=seg(40,[4,6,13],[240,240,241]),r=context231([...days,live]);
 assert.equal(FAMILY_COUNT231,39);assert.equal(r.families,39);assert.ok(r.configurations>0&&r.configurations<=1560);
 assert.equal(r.prior.n,120);assert.ok(r.patterns.length>=3);
 for(const p of r.patterns){assert.equal(p.history.first.reduce((a,b)=>a+b,0),p.history.n);assert.equal(p.history.hits[0].reduce((a,b)=>a+b,0),p.history.n);assert.ok(p.example.day<live.day);assert.equal(p.trial.experimental,true);assert.ok(p.history.white4.every((k,i)=>k<=p.history.n&&(!i||k>=p.history.white4[i-1])));}
 const zero=context231([...days,seg(40,[4,6,0],[240,240,241])]);assert.ok(zero.configurations<r.configurations);
});
test('V231 reserved blocks do not change leader selected from training; same-day and gaps excluded',()=>{
 const days=Array.from({length:40},(_,i)=>seg(i,[4,6,13,i<28?8:3,0,1,2],[240,240,241,241,242,242,243]));
 const live=seg(40,[4,6,13],[240,240,241]),r=context231([...days,seg(40,[4,6,13,8,0,1,2],undefined,4001),seg(40,[4,6,13],[240,240,241],4100)]);
 const x=r.patterns.find(p=>p.scope==='exact');assert.ok(x);assert.equal(x.trial.target,1);assert.equal(x.trial.reserved[1].k,0);assert.equal(x.example.day,date(39));
 const no=context231([seg(0,[4,6,13]),seg(0,[8,0,1,2],undefined,100),live]);assert.equal(no.prior.n,0);assert.equal(no.patterns.length,0);
});
test('V231 headline, actual charts, historical label and session check',()=>{
 const nodes=new Map(),listeners={};let worker;const now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='231';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v231/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v231.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:100,days:10,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5],[50,65,10],[70,80,15],[90,90,20]]},s={history:v,method:'wxStep',group:'Roda',sequence:[4,13],length:2,label:'Deslocamento circular',example:{day:date(1),anchor:ts(date(1),241),sequence:[0,11],next:12}};
 const r={version:231,head,rows:1000,days:21,methods:2425,configurations:58782,color:s,patterns:[s],advancedPatterns:[s],estimates:{color:null,number:null},clockLeader:{selected:s,exact:s},numberCandidates:[null,null,null],activeWhite:null,wheel:{order:RING230,steps:[1,2],selected:{scope:'exact',length:3,mirrored:false,n:30,days:30,offsets:[30,...Array(14).fill(0)],example:s.example}}};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);assert.equal(get('nx231-hero-label').textContent,'Mais observada:');assert.equal(get('nx223-color-pct').textContent,'55,00%');assert.equal(get('nx223-number').textContent,'11');assert.equal(get('nx223-number-pct').textContent,'35,00%');assert.equal(get('nx224-topnums').children.length,2);assert.equal(get('nx223-number').dataset.highlight,'none');assert.equal(get('nx223-color-name').textContent,'Preto');assert.equal(get('nx223-cor').dataset.highlight,'observed');assert.match(get('nx230-advanced').children[0].textContent,/Ordem circular informada/);assert.ok(get('nx230-advanced').children.some(x=>x.className==='nx230-method'));
 emit({...head,seq:31,number:11});assert.match(get('nx231-observed-session').textContent,/Cor 1\/1 · Número 1\/1/);assert.equal(get('nx230-advanced').children.length,0);assert.equal(get('nx223-color-name').textContent,'—');
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');assert.match(html,/data-analytics-version="(?:231|232|233|234)"/);assert.match(html,/id="nx230-details"/);
});

test('V231 full analyzer leaves validated estimates unchanged and adds only historical contexts',()=>{
 let seq=1,seed=321;const days=[];for(let i=0;i<15;i++){const ns=[];for(let j=0;j<200;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}
 const day=date(i);days.push(compact219({game_id:'blitz-double',day,items:ns.map((number,j)=>({seq:seq+j,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(j/2))}))},day,true));seq+=ns.length;}
 const base=makeAnalyzer230()(days),r=makeAnalyzer231()(days);
 assert.equal(r.rows,3000);assert.equal(r.version,231);assert.equal(r.methods,base.methods+39);
 assert.equal(r.configurations,base.configurations+r.context231.configurations);
 assert.deepEqual(r.estimates,base.estimates);assert.deepEqual(r.jointWhite,base.jointWhite);
 for(const p of r.context231.patterns){assert.equal(p.sequence.at(-1),r.head.number);assert.ok(p.example.day<date(14));}
});
