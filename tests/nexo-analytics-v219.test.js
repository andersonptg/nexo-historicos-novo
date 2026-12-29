import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {compact219,publicAnalytics219} from '../worker/src/nexo-public-analytics-v219.js';
import {analyze219,segments219,lower219} from '../worker/public/nexo-analysis-core-v219.js';
const run=(day,seq,a)=>({day,total:a.length,runs:[{seq,n:a.map(x=>x.toString(16)).join(''),first:1798000000,last:1798000060}]});
const day='2026-12-27',p='nexo-v1/games/blitz-double/';
const row=(seq,n,t=1798000000)=>({seq,number:n,color:n===0?'white':n<=7?'red':'black',minute_epoch:t});
test('V219 archive preserves white, rejects invalids/duplicates and cuts gaps',()=>{
 const r=compact219({game_id:'blitz-double',day,items:[row(7,14,1798000180),row(1,0),row(2,12),row(4,2),{...row(5,1),color:'white'},row(9,1),row(9,5)]},day);
 assert.deepEqual(r.runs.map(x=>x.n),['0c','2','e']);assert.equal(r.total,4);assert.equal(r.excluded,3);
 assert.deepEqual(segments219([{day,runs:[{seq:1,n:'0c234',last:1798000060}]}],[2]).map(x=>Array.from(x.a)),[[0,12],[2,3,4]]);
});
test('V219 read-only compact routes and explicit gap list',async()=>{
 const env={R2:{list:async({prefix})=>({objects:prefix.endsWith('days/')?[{key:p+'days/'+day+'.json',etag:'rev1'}]:[{key:p+'recovery-gaps/22.json'}]}),get:async()=>({etag:'rev1',json:async()=>({game_id:'blitz-double',day,items:[row(1,12)]})})}};
 const a=await (await publicAnalytics219(new Request('https://x/api/analytics-v219/archive'),env)).json();assert.deepEqual(a.days,[{day,revision:'rev1'}]);assert.deepEqual(a.gaps,[22]);
 const b=await publicAnalytics219(new Request('https://x/api/analytics-v219/day?day='+day+'&rev=rev1'),env);assert.match(b.headers.get('Cache-Control'),/immutable/);assert.equal((await b.json()).runs[0].n,'c');
 assert.equal((await publicAnalytics219(new Request('https://x/api/analytics-v219/day?day=2026-02-31'),env)).status,400);
 assert.equal((await publicAnalytics219(new Request('https://x/api/analytics-v219/archive',{method:'POST'}),env)).status,405);
});
test('V219 exact, anchored and mirrored, color, number and white cumulative; no current-round leakage',()=>{
 const docs=[run('2026-12-01',1,[2,3,3,12,8,0,0,1,12,3,3,2,4,6,7,8]),run('2026-12-02',100,[2,7,5,10,11,1,0,4]),run('2026-12-27',1000,[2,3,3,12])];
 const a=analyze219(docs);assert.equal(a.head.seq,1003);assert.equal(a.head.number,12);assert.deepEqual(a.exact.sequence,[2,3,3,12]);assert.equal(a.exact.all.n,1);assert.equal(a.exact.all.first[8],1);assert.deepEqual(a.exact.all.hits.map(x=>x[2]),[0,1,1,1]);assert.equal(a.modes.find(x=>x?.method==='numberMirror').all.first[4],1);assert.ok(a.modes.find(x=>x?.method==='color').all.n>=2);assert.ok(a.modes.find(x=>x?.method==='anchor').all.n>=2);assert.equal(a.color,null);assert.equal(a.white,null);
});
test('V219 no matching across recovery gap or calendar days; small-sample 100% not eligible',()=>{
 const docs=[run('2026-12-01',1,[2,3,3,12,8,0,0,1]),run('2026-12-27',1000,[2,3,3,12])];const a=analyze219(docs,[2]);assert.ok(!a.exact||a.exact.length<4);assert.ok(lower219(1,1)<.25);
});
test('V219 selects on earlier dates, white shows only after test-date evidence',()=>{
 const docs=[];let seq=1;for(let i=1;i<=20;i++){const a=Array.from({length:24},()=>[14,2,3,0,1,1,1,1]).flat();docs.push(run('2026-12-'+String(i).padStart(2,'0'),seq,a));seq+=a.length+10;}
 docs.push(run('2026-12-27',seq,[14,2,3]));const a=analyze219(docs);assert.ok(a.white);assert.equal(a.white.target,2);assert.ok(a.white.test.n>=30);assert.equal(a.white.validated,true);assert.equal(a.white.all.hits[3][2],a.white.all.n);
});
test('V219 public panel separate, existing filters intact, latest visible',()=>{
 const read=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8'),h=read('../../tests/fixtures/historicos-v234.html'),css=read('nexo-analysis-v219.css'),ui=read('nexo-analysis-v219.js');
 assert.match(h,/id="nx219"/);assert.match(h,/id="nx219-white"/);assert.match(h,/id="nx187-options"/);assert.match(css,/data-nexo-game="blitz-double"[^{}]*\.n67-preview[^{}]*\{display:flex!important\}/);assert.match(ui,/count|k===n\?'100%'/);assert.match(ui,/!w\?\.validated/);
});
