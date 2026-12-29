import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {segments221} from '../worker/public/nexo-analysis-core-v221.js';
import {makeAnalyzer226,anchor226,eligible226,SCOPES226} from '../worker/public/nexo-analysis-core-v226.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10);
const ts=(d,m)=>Date.parse(d+'T03:00:00Z')/1000+m*60;
const doc=(day,seq,ns,minute=0)=>compact219({game_id:'blitz-double',day,items:ns.map((n,i)=>({seq:seq+i,number:n,color:n===0?'white':n<=7?'red':'black',minute_epoch:ts(day,minute+Math.floor(i/2))}))},day,true);
test('V226 all 15 anchors / all colors, exact previous day same minute, no replay or gap',()=>{
 for(let n=0;n<=14;n++){
  const outcome=(n+4)%15,a=doc(date(0),1,[n,outcome,1,2],241),b=doc(date(1),11,[n],241);
  const x=anchor226(segments221([a,b]));assert.equal(x.number,n);assert.equal(x.comparisons[0].n,1);assert.equal(x.comparisons[0].first[outcome],1);assert.equal(x.comparisons[0].previous[0].next,outcome);assert.equal(x.comparisons[0].days,1);
  const gap=anchor226(segments221([a,b],[1]));assert.equal(gap.comparisons[0].n,0);
 }
});
test('V226 time strategy requires two numeric stones, including reversed; other coincidences descriptive',()=>{
 for(const method of ['numberClock','t224_exact_number','a226_weekday_numberMirror','number','color','shape'])assert.ok(eligible226({method,length:2}));
 for(const method of ['clockNumber','clock','t224_exact_color','a226_previous_colorMirror','ctx2d'])assert.ok(!eligible226({method,length:2,scope:'exact'}));
 assert.ok(!eligible226({method:'numberClock',length:1,scope:'exact'}));
 const p=SCOPES226.find(s=>s.id==='previous'),w=SCOPES226.find(s=>s.id==='weekday');
 assert.ok(p.match(241,241,date(0),date(1)));assert.ok(!p.match(241,241,date(0),date(2)));assert.ok(w.match(241,241,date(0),date(7)));assert.ok(!w.match(240,241,date(0),date(7)));
});
test('V226 chronological same-clock exact and reverse proof, genuine follow-up number',()=>{
 let seq=1;const days=[],truth=new Map();
 for(let i=0;i<16;i++){const ns=[2,3,3,12,0,5,7,12,3,3,2,8,9,4,1,0,5,6,3,2,11,13,1,2,4,5];days.push(doc(date(i),seq,ns,240));ns.forEach((n,j)=>truth.set(seq+j,n));seq+=ns.length+10;}
 days.push(doc(date(16),seq,[2,3,3,12],240));const r=makeAnalyzer226()(days);
 assert.equal(r.head.number,12);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);assert.ok(r.patterns.some(x=>x.method.includes('numberClock')||x.method.includes('exact_number')));
 for(const p of r.patterns){assert.ok(p.example.day<date(16));assert.equal(truth.get(p.example.nextSeq),p.example.next);assert.equal(p.sequence.at(-1),12);assert.equal(p.history.hits[0].reduce((a,b)=>a+b,0),p.history.n);for(let i=1;i<4;i++)assert.ok(p.history.hits[i][2]>=p.history.hits[i-1][2]);}
});
test('V226 98,400 synthetic stones, more real configurations, no forced estimate',()=>{
 let seed=321,seq=1;const days=[];for(let i=0;i<41;i++){const ns=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ns.push(seed%15);}days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const t=performance.now(),r=makeAnalyzer226()(days);console.log('V226 methods/configurations/time:',r.methods,r.configurations,Math.round(performance.now()-t));
 assert.equal(r.rows,98400);assert.ok(r.methods>1000);assert.ok(r.configurations>37000);assert.equal(r.estimates.color,null);assert.equal(r.estimates.number,null);assert.ok(!r.jointWhite.candidate?.validated);
 for(const x of r.anchor.comparisons)assert.equal(x.first.reduce((a,b)=>a+b,0),x.n);
});
test('V226 DOM static and live: observed frequency explicitly not a prediction; no pending pulse; white horizon',()=>{
 const nodes=new Map(),listeners={};let worker,now=ts(date(40),241)*1000;
 function element(){return {hidden:false,dataset:{},style:{},textContent:'',children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},setAttribute(){}};}
 const get=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 get('nx219').dataset.analyticsVersion='226';get('n67-history').dataset.nexoGame='blitz-double';
 class Worker{constructor(src){assert.match(src,/worker-v226/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(readFileSync(new URL('../worker/public/nexo-analysis-v226.js',import.meta.url),'utf8'),{document:{hidden:false,getElementById:get,createElement:element,addEventListener(){}},window:{addEventListener:(n,f)=>listeners[n]=f},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(){return 1;},clearInterval(){}});
 const head={seq:30,number:13,minute:now/1000},v={n:100,days:10,first:[5,40,0,0,0,0,0,0,0,0,0,35,0,20,0],hits:[[40,55,5],[67,75,11],[80,90,18],[90,96,26]]},s={history:v,method:'color',sequence:[4,13],length:2,label:'Cores',example:{day:date(1),anchor:ts(date(1),240),sequence:[2,11],next:12}};
 const r={version:226,head,rows:1000,days:21,methods:1033,configurations:37902,color:s,patterns:[s],estimates:{color:null,number:null},numberCandidates:[null,null,null],activeWhite:null,clockContext:{scopes:[{id:'exact',all:v}]},anchor:{number:13,minute:head.minute,comparisons:[{label:'Mesmo número e minuto',n:2,days:2,hits:[0,2,0],previous:[{day:date(39),time:head.minute-86400,number:13,next:11}]}]}};
 const emit=h=>listeners['nexo:history-head-v223']({detail:{game:'blitz-double',seq:h.seq,number:h.number,minute_epoch:h.minute}});
 const result=x=>worker.onmessage({data:{type:'analysis',headKey:[x.head.seq,x.head.number,x.head.minute].join(':'),result:x}});
 emit(head);result(r);assert.equal(get('nx223-color-name').textContent,'Preto');assert.equal(get('nx223-cor').dataset.highlight,'observed');assert.match(get('nx223-color-label').textContent,/sem previsão/);assert.match(get('nx223-number-label').textContent,/não é previsão/);assert.equal(get('nx223-number').textContent,'11');assert.equal(get('nx226-white-horizon').children.length,4);assert.equal(get('nx226-clock-anchor').children.length,1);
 emit({...head,seq:31,minute:head.minute+1});assert.equal(get('nx223-cor').dataset.highlight,'none');assert.equal(get('nx223-shell').dataset.state,'pending');
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');assert.match(html,/data-analytics-version="(?:226|227|228|229|230|231|232|233|234)"/);assert.match(html,/nexo-analysis-v226.js\?v=226/);
});
