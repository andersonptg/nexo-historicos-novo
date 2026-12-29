import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {compact219,publicAnalytics219} from '../worker/src/nexo-public-analytics-v219.js';
import {analyze221,segments221,LABELS,clock} from '../worker/public/nexo-analysis-core-v221.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10);
const start=(day,minute=0)=>Date.parse(day+'T03:00:00Z')/1000+minute*60;
const row=(seq,number,minute_epoch)=>({seq,number,color:number===0?'white':number<=7?'red':'black',minute_epoch});
const doc=(day,seq,a,minute=0)=>compact219({game_id:'blitz-double',day,items:a.map((n,i)=>row(seq+i,n,start(day,minute)+Math.floor(i/2)*60))},day,true);
const mode=(r,m)=>r.modes.find(x=>x?.method===m);
test('V221 preserves real per-round seconds, zeros, duplicate rejection and the old API contract',async()=>{
 const day=date(0),t=start(day,600),items=[row(1,0,t),row(2,14,t+15),row(3,5,t+75),row(5,3,t+120),row(6,1,t+120),row(6,2,t+120)];
 const source={game_id:'blitz-double',day,items};
 const d=compact219(source,day,true);assert.equal(d.excluded,2);assert.equal(d.total,4);
 const s=segments221([d],[]);assert.deepEqual(Array.from(s[0].times),[t,t+15,t+75]);assert.equal(s[1].seq,5);
 assert.equal(compact219(source,day).runs[0].t,undefined);
 const env={R2:{get:async()=>({etag:'abc',json:async()=>source}),list:async()=>({objects:[]})}};
 let r=await publicAnalytics219(new Request('https://nexo/api/analytics-v221/day?day='+day+'&rev=abc'),env);
 assert.match(r.headers.get('Cache-Control'),/immutable/);assert.equal((await r.json()).runs[0].t,d.runs[0].t);
 r=await publicAnalytics219(new Request('https://nexo/api/analytics-v219/day?day='+day),env);assert.equal((await r.json()).runs[0].t,undefined);
 assert.equal((await publicAnalytics219(new Request('https://nexo/api/analytics-v221/day?day='+day,{method:'POST'}),env)).status,405);
 assert.equal((await publicAnalytics219(new Request('https://nexo/api/analytics-v221/day?day=2026-02-31'),env)).status,400);
});
test('V221 rejects invalid temporal metadata and cuts explicit recovery gaps with exact timestamps',()=>{
 const d=doc(date(0),1,[1,2,3,4,5,6]);const s=segments221([d],[3]);
 assert.deepEqual(s.map(x=>Array.from(x.a)),[[1,2,3],[4,5,6]]);assert.equal(s[1].times[0],start(date(0),1));
 const bad=structuredClone(d);bad.runs[0].t='000000';assert.throws(()=>segments221([bad]),/horário/);
 const wrong=structuredClone(d);wrong.day=date(1);assert.throws(()=>segments221([wrong]),/Data/);
});
test('V221 exact and reversed formations count chronological outcomes, white horizons, no live leakage',()=>{
 const a=analyze221([doc(date(0),1,[2,3,3,12,8,0,0,1,12,3,3,2,4,6,7,8]),doc(date(1),100,[2,7,5,10,11,1,0,4]),doc(date(2),1000,[2,3,3,12])]);
 assert.equal(a.head.seq,1003);assert.deepEqual(a.exact.sequence,[2,3,3,12]);assert.equal(a.exact.all.n,1);assert.equal(a.exact.all.first[8],1);assert.deepEqual(a.exact.all.hits.map(x=>x[2]),[0,1,1,1]);
 assert.equal(mode(a,'numberMirror').all.first[4],1);assert.ok(mode(a,'anchorLast'));assert.ok(mode(a,'anchorBoth'));assert.ok(mode(a,'difference'));assert.ok(mode(a,'shapeMirror'));assert.ok(mode(a,'windowSum'));
 assert.equal(a.exact.evidence.test.n,0);assert.equal(a.color,null);assert.equal(a.white,null);
});
test('V221 does not cross days, explicit gaps or a current formation; 100% of a tiny sample is not validation',()=>{
 const a=analyze221([doc(date(0),1,[2,3,3,12,8,0,0,1]),doc(date(1),50,[2,3,3,12])],[2]);assert.ok(!a.exact||a.exact.length<4);assert.equal(a.white,null);
 const b=analyze221([doc(date(0),1,[2,3,3,12]),doc(date(1),5,[8,0,0,1]),doc(date(2),9,[2,3,3,12])]);assert.equal(b.exact,null);
});
test('V221 scores only with older days, never changes selected method based on held-out results and excludes current day from validation',()=>{
 const make=change=>{
  const docs=[];let seq=1;
  for(let i=0;i<25;i++){const a=Array.from({length:40},()=>[14,2,3,change&&i>=20?9:0,1,1,1,1]).flat();docs.push(doc(date(i),seq,a));seq+=a.length;}
  docs.push(doc(date(25),seq,[14,2,3]));return analyze221(docs);
 };
 const good=make(false),bad=make(true);
 assert.ok(good.white);assert.equal(good.white.method,bad.white.method);assert.equal(good.white.length,bad.white.length);
 assert.equal(good.white.evidence.train.n,bad.white.evidence.train.n);assert.ok(good.white.evidence.test.days<=5);assert.ok(good.white.evidence.test.n<=good.white.test.n);
 assert.equal(good.white.validated,true);assert.equal(bad.white.validated,false);
});
test('V221 clock comparisons use confirmed minute windows, one result per day, gaps and no live/future-day contamination',()=>{
 let seq=1;const days=[],gaps=[];
 for(let d=0;d<40;d++){const nums=Array.from({length:60},(_,i)=>i===22||i===23?0:8);days.push(doc(date(d),seq,nums,590));if(d===3)gaps.push(seq+22);seq+=nums.length;}
 days.push(doc(date(40),seq,[4,6],600));const a=analyze221(days,gaps);
 assert.equal(clock(a.head.minute).minute,600);const w=a.clock.windows[0];assert.equal(w.start,601);assert.equal(w.end,602);
 assert.equal(w.all.n,39);assert.equal(w.all.k,39);assert.equal(w.test.n,8);assert.equal(a.clock.selected.start,601);
 assert.equal(a.clock.windows[1].all.k,0);assert.ok(a.clock.base.test.n>0);assert.ok(a.clock.selected.validated);
});
test('V221 evaluates thousands of configurations and processes ~98k synthetic stones, with honest normalized distributions',()=>{
 let seed=321;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%15;};
 let seq=1;const d=[];
 for(let i=0;i<41;i++){const a=Array.from({length:2400},rand);d.push(doc(date(i),seq,a));seq+=a.length;}
 const a=analyze221(d);assert.equal(a.rows,98400);assert.equal(a.days,41);assert.equal(a.maxFormation,256);assert.ok(Object.keys(LABELS).length>=50);assert.ok(a.configurations>=8000);assert.ok(a.matched>100);assert.ok(a.configurations>=a.matched);
 assert.ok(a.color);assert.equal(a.color.all.first.reduce((s,x)=>s+x,0),a.color.all.n);assert.equal(a.color.all.hits[0].reduce((s,x)=>s+x,0),a.color.all.n);
 for(const m of a.modes.filter(Boolean))for(let h=1;h<4;h++)for(let c=0;c<3;c++)assert.ok(m.all.hits[h][c]>=m.all.hits[h-1][c]);
});
test('V221 actual panel renders two tiles and independent clock chart, keeps data hidden when stale',()=>{
 const read=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8');
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,innerHTML:'',textContent:'',classList:{toggle(){}},firstElementChild:{style:{}}});return nodes.get(id);};
 const list={},panel=get('nx219'),board={querySelector:()=>list};panel.nextElementSibling=list;
 Object.assign(get('n67-history'),{dataset:{nexoGame:'blitz-double'},querySelector:()=>board});
 let worker;
 class Worker{constructor(src){assert.match(src,/worker-v221/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 vm.runInNewContext(read('nexo-analysis-v219.js'),{document:{hidden:false,getElementById:get,addEventListener(){}},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object});
 const v={n:100,days:12,first:[8,5,6,6,6,6,6,6,6,6,6,14,7,6,6],hits:[[41,51,8],[63,72,11],[78,87,20],[85,94,27]]};
 const s={method:'colorHour',length:4,sequence:[12,4,6,13],all:v,train:v,test:v,evidence:{train:v,test:v},target:1,validated:false,benchmark:.5};
 const r={version:221,head:{number:13,minute:start(date(3),600)},rows:1000,days:21,tail:[12,4,6,13],color:s,white:{...s,target:2},exact:null,modes:[s],labels:LABELS,from:date(0),to:date(3),split:date(2),limit:256,configurations:8231,matched:499,clock:{windows:[{start:601,end:602,all:{n:30,k:6}}],base:{test:{k:20,n:100}},selected:null}};
 worker.onmessage({data:{type:'analysis',result:r}});
 assert.match(get('nx219-color').innerHTML,/Branco · próxima pedra/);assert.match(get('nx219-color').innerHTML,/a-feature-ring">11</);assert.match(get('nx219-white-content').innerHTML,/10:01–10:02/);assert.match(get('nx219-white-content').innerHTML,/Nenhum horário é garantia/);assert.equal(get('nx219-white').hidden,false);
 worker.onmessage({data:{type:'error',message:'Aguardando'}});assert.equal(get('nx219-white').hidden,true);assert.equal(get('nx219-body').hidden,true);
 assert.match(read('../../tests/fixtures/historicos-v234.html'),/nx221=1/);assert.match(read('nexo-analysis-v219.css'),/a-white-hero/);
});
