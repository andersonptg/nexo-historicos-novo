import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
const fixed=Date.parse('2026-12-23T01:00:00Z');class FrozenDate extends Date{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}}
function lib(n){const module={exports:{}};runInNewContext(read(n),{module,URL,AbortController,Date:FrozenDate});return module.exports;}
const H=lib('nexo-v174-history.js');
const ids=rs=>Array.from(rs,r=>r.id);
const now=Math.floor(fixed/1000),today=H.dayOf(now),yesterday=H.beforeDay(today);
const midnight=Date.parse(today+'T00:00:00-03:00')/1000;
const row=(id,t,seq,n=4)=>({id,minute_epoch:t,seq,number:n,color:n===0?'white':n<8?'red':'black'});
const liveHead=Math.max(midnight,Math.floor(now/60)*60);
function extractFetcher(data,requests){const s=read('nexo-v67.js'),a=s.indexOf('function valid(row,kind)'),b=s.indexOf('function rowsOf',a),c=s.indexOf('function canonicalBlitz181('),d=s.indexOf('async function catalog(',c);
const ctx={API_LIMIT:200,getJSON:async url=>{requests.push(url);return data;},Date:FrozenDate};runInNewContext(s.slice(a,b)+s.slice(c,d)+';globalThis.fetcher=fetchHistory;',ctx);return ctx.fetcher;}
test('V181 Blitz reads only canonical main endpoint, does not swap research source on same-minute refresh',async()=>{
 const a=row('nexo-2',liveHead,2,9),b=row('nexo-1',liveHead,1,9);const requests=[];
 const fetcher=extractFetcher({game_id:'blitz-double',items:[a,b]},requests);
 const data=await fetcher({id:'blitz-double',kind:'double'},{});assert.deepEqual(requests,['/api/history?game_id=blitz-double&limit=200']);assert.deepEqual(ids(data.items),['nexo-2','nexo-1']);assert.match(data.source_label,/confirmado/);
});
test('V181 rejects anonymous Cloud research rounds or duplicate canonical IDs, never fabricates IDs',async()=>{
 const anonymous={minute_epoch:liveHead,seq:86443,number:9,color:'black'};
 for(const items of [[anonymous],[row('same',liveHead,2),row('same',liveHead,1)]])await assert.rejects(extractFetcher({game_id:'blitz-double',items},[])({id:'blitz-double',kind:'double'},{}),/identidade/);
 const noSeq=row('verified-id',liveHead,undefined);const result=await extractFetcher({game_id:'blitz-double',items:[noSeq]},[])({id:'blitz-double',kind:'double'},{});assert.equal(result.items[0].id,'verified-id');
});
test('V181 last 24h wrapper retains today archive even if legacy merge selects anonymous cloud snapshot',async()=>{
 // Choose a clock later than midnight: the real bug appeared around 22:00.
 const time=now;
 const t=Math.floor(time/60)*60;
 const old=row('yesterday',midnight-60,3,7),a=row('today-a',t-60,4,2),b=row('today-b',t-60,5,2),c=row('today-c',t,6,0);
 const research={minute_epoch:t,seq:86443,number:0,color:'white'};let paused=false,archive=[b,a],original=[research];let updates=0;
 const doc={hidden:false,getElementById:()=>null,querySelector:()=>null};
 const game={id:'blitz-double'};
 const win={document:doc,sessionStorage:{getItem:()=>null},NexoPause137:{paused:()=>paused},requestAnimationFrame:fn=>{setTimeout(fn,0);return 1;},setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({game_id:game.id,day:yesterday,items:[old],total:1,archived:true})}),NexoDay129:{init(){},getRows(){return original;},archiveSnapshot181(){return archive;}}};
 assert.equal(H.install(win),true);win.NexoDay129.init(()=>updates++,()=>({game,day:''}));
 let got=win.NexoDay129.getRows([c,b,a],game,'');assert.deepEqual(ids(got),['today-c','today-b','today-a']);
 await new Promise(r=>setTimeout(r,35));got=win.NexoDay129.getRows([c,b,a],game,'');assert.deepEqual(ids(got),['today-c','today-b','today-a','yesterday']);
 // Delayed responses no longer hide today, even if the old merge gives no usable IDs.
 original=[research];got=win.NexoDay129.getRows([c,b],game,'');assert.deepEqual(ids(got),['today-c','today-b','today-a','yesterday']);
 archive=[c,b,a];got=win.NexoDay129.getRows([],game,'');assert.deepEqual(ids(got),['today-c','today-b','today-a','yesterday']);
 paused=true;archive=[];original=[];assert.deepEqual(ids(win.NexoDay129.getRows([],game,'')),['today-c','today-b','today-a','yesterday']);assert.ok(updates>=1);
});
test('V181 archive accessor returns only validated day and defensive copy; script versions refresh; White Show retained',()=>{
 const s=read('nexo-day-v129.js'),a=s.indexOf('function archiveSnapshot181('),b=s.indexOf('window.NexoDay129={',a);
 const sample=[row('today',liveHead,1)];const ctx={loaded:true,key:'blitz-double|'+today,rows:sample,isBlitz:g=>g.id==='blitz-double',dateToday:()=>today};runInNewContext(s.slice(a,b)+';globalThis.archive=archiveSnapshot181;',ctx);const game={id:'blitz-double'};
 assert.equal(ctx.archive(game,'').length,1);const clone=ctx.archive(game,today);clone.pop();assert.equal(sample.length,1);assert.equal(ctx.archive(game,yesterday).length,0);ctx.loaded=false;assert.equal(ctx.archive(game,today).length,0);
 const html=read('historicos.html');for(const n of ['nexo-v67.js','nexo-day-v129.js','nexo-v174-history.js'])assert.ok(new RegExp('src="/'+n.replace('.','\\.')+'\\?[^"]*nx181=1').test(html));
 assert.equal((html.match(/src="\/nexo-pro-v180\.js/g)||[]).length,1);assert.equal((html.match(/src="\/nexo-white-show-v180\.js/g)||[]).length,1);assert.doesNotMatch(html,/src="\/nexo-(?:firework-v169|pro)\.js/);
});

test('V181 regression: 238 previous-day stones never replace 2390 current-day stones at 22:00',()=>{const old=Array.from({length:238},(_,i)=>row('prior-'+i,midnight-60-Math.floor(i/2)*60,1000-i));const current=Array.from({length:2390},(_,i)=>row('day-'+i,liveHead-Math.floor(i/2)*60,3000-i));const incoming=[row('new',liveHead,3001,0),...current.slice(0,199)];const before=H.rolling([current,old],now),after=H.rolling([incoming,current,old],now);assert.equal(before.length,2628);assert.equal(after.length,2629);assert.equal(after[0].id,'new');assert.equal(after[1].id,'day-0');assert.equal(after.at(-1).id,'prior-237');assert.equal(new Set(ids(after)).size,2629);});
