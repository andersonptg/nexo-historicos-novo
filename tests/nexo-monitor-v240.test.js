import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyze240,advance240,begin240,decode240,local240,fresh240,locate240} from '../worker/public/nexo-monitor-core-v240.js';
import {makeWorker240} from '../worker/public/nexo-monitor-worker-v240.js';
const day=(d,n=0,seq=1)=>({day:d,parts:[{seq,a:Uint8Array.from(n),m:Uint16Array.from(n,()=>1032)}]});
const stamp=d=>Date.parse(d+'T20:12:00Z')/1000;
const h=(d,seq,number)=>({game:'blitz-double',seq,number,minute_epoch:stamp(d)});
const dates=Array.from({length:28},(_,i)=>new Date(Date.UTC(2026,11,i+1)).toISOString().slice(0,10));
const arr=Array.from({length:25},()=>[2,12,3,0,2,8,0,5,9,1]).flat();
const historical=dates.map((d,i)=>day(d,arr,i*300+1));
const today='2026-12-29',start=10001,live=day(today,[2,12,3,0],start);
const head=h(today,start+3,0);
test('V240 historical selection uses only training for rule and number; excludes today, preserves exact sequence and separate denominators',()=>{
 const r=analyze240([...historical,live],head);
 assert.equal(r.days,28);assert.equal(r.head.seq,head.seq);assert.ok(r.colors);assert.deepEqual(r.colors.sequence.slice(-2),[3,0]);
 assert.ok(r.colors.train.n>=45);assert.ok(r.colors.test.n>=30);
 const c=r.colors.target;assert.ok(c===0||c===1);assert.equal(r.colors.test.first.reduce((a,b)=>a+b,0),r.colors.test.n);
 assert.ok(r.colors.test.colors[2][c]>=r.colors.test.colors[0][c]);if(r.colors.number!==null)assert.ok(r.colors.test.numbers[0][r.colors.number]<=r.colors.test.colors[0][c]);
 // Alter only held-out outcomes: selected training method must not change.
 const hold=historical.map(d=>d.day<r.split?d:day(d.day,Array.from(d.parts[0].a,n=>n===2?13:n),d.parts[0].seq));
 const b=analyze240([...hold,live],head);
 assert.equal(b.colors.label,r.colors.label);assert.equal(b.colors.number,r.colors.number);assert.equal(b.colors.target,r.colors.target);assert.deepEqual(b.colors.train,r.colors.train);
});
test('V240 white groups dates, same minute, previous week and current week without counting future days; small data not validated',()=>{
 const r=analyze240([...historical,live,day('2026-12-30',[0,0,0,0],20000)],head),w=r.white;
 assert.equal(w.weekly.sameDay.day,'2026-12-22');assert.ok(w.weekly.sameDay.exact>0);assert.ok(w.weekly.current.some(v=>v.day===today));assert.ok(w.weekly.current.every(v=>v.day<=today));assert.equal(w.weekly.margin,1);
 assert.ok(w.weekly.repeatPairs>=1);assert.equal(w.validated,false);assert.ok(w.test.colors[5][2]>=w.test.colors[0][2]);
});
test('V240 cycle advances on confirmed rows only, resolves color vs exact number; white six distinct rounds and no replay',()=>{
 const r=analyze240([...historical,live],head);
 const c=begin240('color',r);assert.equal(c.limit,3);
 // Explicit example from preview; color match on second, different number.
 const ex={...c,target:0,number:2};let x=advance240(ex,[day(today,[2,12,3,0,8],start)],h(today,start+4,8));assert.equal(x.count,1);assert.equal(x.done,false);
 x=advance240(x,[day(today,[2,12,3,0,8,3],start)],h(today,start+5,3));assert.equal(x.count,2);assert.equal(x.hit,true);assert.equal(x.exact,false);assert.equal(x.done,true);
 assert.strictEqual(advance240(x,[],head),x);
 const w=begin240('white',r);assert.equal(w.limit,6);
 const v=advance240(w,[day(today,[2,12,3,0,8,3,12,7,4,0],start)],h(today,start+9,0));assert.equal(v.count,6);assert.equal(v.hit,true);assert.equal(v.exact,true);
 const miss=advance240(w,[day(today,[2,12,3,0,8,3,12,7,4,14],start)],h(today,start+9,14));assert.equal(miss.done,true);assert.equal(miss.hit,false);assert.equal(miss.count,6);
 assert.equal(advance240(w,[day(today,[8,3],start+4)],h(today,start+5,3)).reason,'lacuna');
 assert.equal(advance240(w,[day('2026-12-30',[0],start+4)],h('2026-12-30',start+4,0)).reason,'lacuna');
});
test('V240 decode splits confirmed archive gaps and rejects mismatch/stale head',()=>{
 const d={day:today,revision:'x',runs:[{seq:start,first:stamp(today),last:stamp(today),n:'2c30',t:'0000'}],total:4};
 const a=decode240(d,[start+1]);assert.equal(a.parts.length,2);assert.deepEqual([...a.parts[1].a],[3,0]);
 assert.equal(locate240([a],head).p.seq,start+2);assert.equal(locate240([a],h(today,start+3,1)),null);assert.equal(fresh240(head,(stamp(today)+151)*1000),false);
});
test('V240 worker reads same public R2 endpoints via confirmed head, retries archive mismatch and sends no signals',async()=>{
 const d={day:today,revision:'x',runs:[{seq:start,first:stamp(today),last:stamp(today),n:'2c30',t:'0000'}],total:4};
 const calls=[],sent=[];const runner=makeWorker240({now:()=>stamp(today)*1000,cache:{read:async()=>null,write:async()=>{}},send:x=>sent.push(x),fetcher:async path=>{calls.push(path);return {ok:true,json:async()=>path.includes('/archive?')?{days:[{day:today,revision:'x'}],gaps:[],cursor:null,gapsCursor:null}:d};}});
 runner.message({type:'head',id:1,head,cycle:null});
 for(let i=0;i<100&&!sent.some(x=>x.type==='result');i++)await new Promise(r=>setTimeout(r,5));
 assert.ok(sent.some(x=>x.type==='result'&&x.id===1));assert.ok(calls.every(x=>x.startsWith('/api/analytics-v221/')));
 runner.message({type:'head',id:2,head:h(today,start+4,3),cycle:null});
 for(let i=0;i<100&&!sent.some(x=>x.type==='error');i++)await new Promise(r=>setTimeout(r,5));
 assert.ok(sent.some(x=>x.type==='error'&&x.id===2));
});
test('V240 monitor is before historical board, marker outside grid, preserves V239 validator, filters and old graphs disabled',()=>{
 const html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8'),js=readFileSync(new URL('../worker/public/nexo-monitor-v240.js',import.meta.url),'utf8');
 assert(html.indexOf('<section class="n67-board"')<html.indexOf('id="nx240"'));assert(html.indexOf('id="nx240"')<html.indexOf('id="nx6-grid"'));
 assert(html.indexOf('id="nx240-track"')<html.indexOf('id="nx6-grid"'));
 assert.match(html,/nexo-monitor-v243\.js\?v=243/);assert.doesNotMatch(html,/id="nx219"|id="nx234-side"|src="\/nexo-analysis-/);
 for(const id of ['nx6-grid','nx187-options','n67-date','nx137-pause','n67-latest-tile'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(js,/nexo:history-head-v223/);assert.match(js,/replaceChildren\(\.\.\.nums.map\(stone\)\)/);assert.doesNotMatch(js,/nx6-grid/);
});
test('V240 UI: same panel, auto weekly white, transitions without replacing the history, pause and stale updates',async()=>{
 const vm=await import('node:vm'),core=await import('../worker/public/nexo-monitor-core-v240.js');
 function node(){return {dataset:{},attrs:{},hidden:false,textContent:'',value:'',handlers:{},children:[],setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(x){this.children.push(x);},replaceChildren(...x){this.children=x;},addEventListener(k,f){this.handlers[k]=f;}};}
 const map=new Map();const get=id=>{if(!map.has(id))map.set(id,node());return map.get(id);};
 const modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));
 get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:head,addEventListener:(k,f)=>events[k]=f};let worker,requests=[];
 class Worker{constructor(){worker=this;}postMessage(m){requests.push(m);}terminate(){}}
 const document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 const source=readFileSync(new URL('../worker/public/nexo-monitor-v240.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,'');
 let now=stamp(today)*1000;
 vm.runInNewContext(source,{...core,document,window,Worker,MutationObserver:class{observe(){}},Date:class extends Date{static now(){return now;}},setInterval(){},setTimeout:f=>f()});
 const r=analyze240([...historical,live],head);
 const reply=(result,cycle=null)=>{const req=requests.at(-1);worker.onmessage({data:{type:'result',id:req.id,key:core.headKey240(req.head),result,cycle}});};
 reply(r);assert.equal(get('nx240-title').textContent,'Branco · 0');assert.equal(get('nx240-marker').textContent,'1ª casa');
 const originalPanel=get('nx240'),originalGrid=get('nx6-grid');
 const h2=h(today,start+4,8);window.NexoAnalysisHead223=h2;events['nexo:history-head-v223']({detail:h2});
 const active=requests.at(-1).cycle;assert.equal(active.mode,'white');
 const next=advance240(active,[day(today,[2,12,3,0,8],start)],h2);
 reply({...r,head:h2},next);assert.equal(get('nx240-marker').textContent,'2ª casa');assert.strictEqual(get('nx240'),originalPanel);assert.deepEqual(originalGrid.children,[]);
 modes[1].handlers.click();reply({...r,head:h2});assert.match(get('nx240-kind').textContent,/Cores/);
 events['nexo:history-pause-v223']({detail:{paused:true}});assert.equal(get('nx240-marker').dataset.state,'idle');assert.match(get('nx240-status').textContent,/pausado/);
});
