import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {makeAnalyzer231} from '../worker/public/nexo-analysis-core-v231.js';
import {makeAnalyzer232} from '../worker/public/nexo-analysis-core-v232.js';
import {makePublicCache232,validDay232} from '../worker/public/nexo-analysis-cache-v232.js';
import {makeWorker232} from '../worker/public/nexo-analysis-worker-v232.js';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10),ts=(d,m)=>Date.parse(d+'T03:00Z')/1000+m*60;
const doc=(day,seq,ns)=>({...compact219({game_id:'blitz-double',day,items:ns.map((number,i)=>({seq:seq+i,number,color:number===0?'white':number<=7?'red':'black',minute_epoch:ts(day,Math.floor(i/2))}))},day,true),revision:'rev-'+day+'-'+ns.length});
test('V232 exact equality on multiple successive heads, calendar/time scopes, whites, gaps, mirrored arithmetic and correction',()=>{
 const old=makeAnalyzer231(),fast=makeAnalyzer232();let seq=1,seed=239;const days=[];
 for(let i=0;i<15;i++){const ns=Array.from({length:150},(_,j)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return j%21===0?0:seed%15;});days.push(doc(date(i),seq,ns));seq+=ns.length;}
 const current=[2,13,3,12,4,0,11,5,10,6,9,7,8,1,14,4,4,8,0,12,11];
 for(let k=12;k<=current.length;k+=2){const ds=[...days,doc(date(15),seq,current.slice(0,k))],gaps=k===16?[99,seq+4]:[99];const a=old(ds,gaps),b=fast(ds,gaps);assert.deepEqual({...b,version:231},a);}
 const correction=doc(date(2),301,Array.from({length:150},(_,i)=>i%15));const ds=[...days];ds[2]=correction;ds.push(doc(date(15),seq,current));assert.deepEqual({...fast(ds),version:231},old(ds));
});
test('V232 persistent cache validates exact revision, supports no storage and rejects damaged records',async()=>{
 const docs=new Map(),store={open:async()=>({match:async k=>docs.get(k)?.clone(),put:async(k,v)=>docs.set(k,v)}),delete:async()=>docs.clear()};
 const cache=makePublicCache232(store),d=doc(date(0),1,[4,0,11,8]);
 await cache.write(d);assert.deepEqual(await cache.read(d.day,d.revision),d);assert.equal(await cache.read(d.day,'new-rev'),null);
 assert.equal(validDay232({...d,total:88},d.day,d.revision),false);await cache.clear();assert.equal(await cache.read(d.day,d.revision),null);
 assert.equal(await makePublicCache232(null).read(d.day,d.revision),null);
});
test('V232 worker uses exact closed-day cache and always fetches newest current day; cache errors fall back',async()=>{
 const d1=doc(date(0),1,[1,0,4,7]),d2=doc(date(1),5,[1,2,3,4,5]),head={game:'blitz-double',seq:9,number:5,minute_epoch:d2.runs.at(-1).last},now=()=>head.minute_epoch*1000;
 const timers=[],calls=[],posts=[],persistentReads=[];const delay=(fn,ms)=>{timers.push(fn);return timers.length;},cache={read:async(day,rev)=>{persistentReads.push(day);return d1;},write:async()=>{},clear:async()=>{}};
 const fetcher=async path=>{calls.push(path);return {ok:true,json:async()=>path.includes('/archive')?{days:[d1,d2].map(x=>({day:x.day,revision:x.revision})),gaps:[],cursor:null,gapsCursor:null}:path.includes(d2.day)?d2:d1};};
 const w=makeWorker232({fetcher,persistent:cache,now,delay,cancel(){},send:x=>posts.push(x),analyze:(days)=>{assert.deepEqual(days,[d1,d2]);return {version:232,head:{seq:9,number:5,minute:head.minute_epoch},jointWhite:{candidate:null}};}});
 w.message({type:'start'});w.message({type:'head',head});timers.shift()();for(let i=0;i<100&&!posts.some(p=>p.type==='analysis');i++)await new Promise(r=>setTimeout(r,2));
 assert.deepEqual(persistentReads,[d1.day]);assert.ok(!calls.some(p=>p.includes('/day?day='+d1.day)));assert.ok(calls.includes('/api/analytics-v221/day?day='+d2.day));assert.equal(posts.find(p=>p.type==='analysis')?.result.version,232);w.message({type:'stop'});
});
test('V232 page uses versioned worker and keeps panel footprint while recalculating',()=>{
 const read=n=>readFileSync(new URL('../worker/public/'+n,import.meta.url),'utf8');
 assert.match(read('../../tests/fixtures/historicos-v234.html'),/data-analytics-version="(?:232|233|234)"/);assert.match(read('nexo-analysis-v232.js'),/nexo-analysis-worker-v232\.js\?v=232/);assert.match(read('nexo-analysis-v232.js'),/grid\.style\.minHeight/);assert.match(read('nexo-analysis-v232.js'),/if\(d\.headKey!==expected\)return/);
});
test('V232 cache failure or wrong revision cannot suppress network fetch',async()=>{
 const d1=doc(date(0),1,[1,0,4,7]),d2=doc(date(1),5,[1,2,3,4,5]),head={game:'blitz-double',seq:9,number:5,minute_epoch:d2.runs.at(-1).last};
 for(const mode of ['stale','error']){
  const calls=[],posts=[],timers=[];
  const w=makeWorker232({now:()=>head.minute_epoch*1000,delay:fn=>{timers.push(fn);return timers.length;},cancel(){},send:x=>posts.push(x),persistent:{read:async()=>{if(mode==='error')throw Error('cache unavailable');return {...d1,revision:'old'};},write:async()=>{},clear:async()=>{}},fetcher:async path=>{calls.push(path);return {ok:true,json:async()=>path.includes('/archive')?{days:[d1,d2].map(x=>({day:x.day,revision:x.revision})),gaps:[],cursor:null,gapsCursor:null}:path.includes(d2.day)?d2:d1};},analyze:days=>{assert.deepEqual(days,[d1,d2]);return {version:232,head:{seq:9,number:5,minute:head.minute_epoch},jointWhite:{candidate:null}};}});
  w.message({type:'start'});w.message({type:'head',head});timers.shift()();for(let i=0;i<100&&!posts.some(p=>p.type==='analysis');i++)await new Promise(r=>setTimeout(r,2));
  assert.ok(calls.some(p=>p.includes('/day?day='+d1.day)));assert.equal(posts.find(p=>p.type==='analysis')?.result.version,232);w.message({type:'stop'});
 }
});
