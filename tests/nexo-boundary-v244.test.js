import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {trainBoundary244,createBoundary244,remainingWhite244,advanceBoundary244} from '../worker/public/nexo-boundary-v244.js';
import {createSlot244} from '../worker/public/nexo-next-slot-v244.js';
import {train243} from '../worker/public/nexo-learner-v243.js';
import {analyze240} from '../worker/public/nexo-monitor-core-v241.js';
const date=i=>new Date(Date.UTC(2026,10,20+i)).toISOString().slice(0,10);
const day=(d,rows,seq)=>({day:d,parts:[{seq,a:Uint8Array.from(rows),m:Uint16Array.from(rows,()=>600)}]});
const pattern=[4,5,11,12,0,3,11,7,4,8,1,2,10,13,14,6,9,2,5,3,6,8,1,14,7];
const hist=Array.from({length:30},(_,i)=>day(date(i),Array.from({length:1000},(_,j)=>pattern[j%pattern.length]),i*1100+1));
const today=date(30),live=day(today,[8,4,5,11],50001),h={game:'blitz-double',seq:50004,number:11,minute_epoch:Date.parse(today+'T13:00:00Z')/1000};
const model=trainBoundary244(hist),analysis=model.predict({d:live,p:live.parts[0]});
const row=(nums,seq=50001,day=today)=>({head:{...h,seq:seq+nums.length-1,number:nums.at(-1)},tracking:{day,parts:[{seq,a:nums}]}});
const snapshot=r=>({result:r});
const withB=(r,b)=>({...r,boundary244:b});
test('V244 4…11 is a causal endpoint cohort, observes all three future rounds without crossing breaks',()=>{
 assert.match(analysis.windowRule.label,/4 … 11/);assert.equal(analysis.opener.observed.n,1200);assert.deepEqual(analysis.opener.observed.hits,[0,1200,1200]);
 assert.equal(analysis.eleven.observed.n,2400);assert.deepEqual(analysis.eleven.observed.hits,[0,1200,1200]);
 assert.equal(analysis.eleven.observed.days,30);assert.equal(analysis.opener.train.days+analysis.opener.selection.days+analysis.opener.test.days,30);
 const x=day(today,[4,11,6,11],60001);
 assert.equal(model.predict({d:x,p:x.parts[0]}).windowRule.label,'Após a pedra 11'); // no reopening using old 4
 const y=day(today,[4,0,8,6],60001);assert.equal(model.predict({d:y,p:y.parts[0]}).windowRule,null);
 const broken=hist.map(d=>({...d,parts:[{seq:1,a:Uint8Array.from([4,11,0]),m:Uint16Array.from([600,600,600])},{seq:10,a:Uint8Array.from([0,1,2,3]),m:Uint16Array.from([600,600,600,600])}]}));
 const z=trainBoundary244(broken).predict({d:live,p:live.parts[0]});assert.equal(z.eleven.observed.n,0);assert.equal(z.opener.observed.n,0);
});
test('V244 all stone endpoint, mirror, time and white contexts are tested; held-out data do not select the cohort',()=>{
 assert.ok(analysis.contexts>4000);assert.ok(analysis.profile);
 const last=hist.map((d,i)=>i>=24?day(d.day,Array.from(d.parts[0].a,n=>n===0?2:n),d.parts[0].seq):d);
 const b=trainBoundary244(last).predict({d:live,p:live.parts[0]});
 assert.equal(b.profile.key,analysis.profile.key);assert.equal(b.windowRule.key,analysis.windowRule.key);assert.deepEqual(b.opener.train,analysis.opener.train);assert.deepEqual(b.opener.selection,analysis.opener.selection);
 assert.equal(b.opener.test.hits[2],0);assert.equal(b.opener.validated,false);
});
test('V244 uniform PRNG does not create a validated white window from a descriptive observation',()=>{
 let seed=9812;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*15);};
 const ds=Array.from({length:30},(_,i)=>day(date(i),Array.from({length:1500},random),i*2000+1));
 const x=trainBoundary244(ds).predict({d:live,p:live.parts[0]});assert.equal(x.eleven.validated,false);assert.equal(x.opener.validated,false);assert.ok(x.eleven.observed.n>2000);
});
test('V244 remaining white frequency is conditional on confirmed misses, not added to next-round distribution',()=>{
 const rule={observed:{n:1000,hits:[60,125,185]}};
 assert.deepEqual(remainingWhite244(rule,0),{n:1000,hit:185,rate:.185});assert.deepEqual(remainingWhite244(rule,1),{n:940,hit:125,rate:125/940});assert.deepEqual(remainingWhite244(rule,2),{n:875,hit:60,rate:60/875});assert.equal(remainingWhite244(rule,3),null);
 const current=train243(hist).predict({d:live,p:live.parts[0]});const old=JSON.stringify(current.distribution);
 createBoundary244()([...hist,live],h);assert.equal(JSON.stringify(current.distribution),old);assert.equal(current.distribution.colors[2],current.distribution.numbers[0]);
});
test('V244 one window per 11, no resetting on intermediate 11, settlement and cancellation, no duplicate counts',()=>{
 const r=row([8,4,5,11]),a=advanceBoundary244(null,r,analysis);assert.equal(a.window.anchor,50004);assert.equal(a.window.elapsed,0);assert.equal(a.audit.n,0);
 const r2=row([8,4,5,11,11]),b=advanceBoundary244(snapshot(withB(r,a)),r2,analysis);assert.equal(b.window.anchor,50004);assert.equal(b.window.elapsed,1);assert.equal(b.audit.n,0);
 const r3=row([8,4,5,11,11,0]),c=advanceBoundary244(snapshot(withB(r2,b)),r3,{...analysis,windowRule:null});assert.equal(c.window,null);assert.equal(c.audit.n,1);assert.equal(c.audit.hit,1);assert.equal(c.last.house,2);
 const same=advanceBoundary244(snapshot(withB(r3,c)),r3,analysis);assert.equal(same.audit.n,1);assert.equal(same.window,null);
 const expiry=row([8,4,5,11,4,8,9]),e=advanceBoundary244(snapshot(withB(r,a)),expiry,{...analysis,windowRule:null});assert.equal(e.window,null);assert.equal(e.audit.miss,1);assert.equal(e.last.house,3);
 const gap=row([0,8],50008),g=advanceBoundary244(snapshot(withB(r,a)),gap,{...analysis,windowRule:null});assert.equal(g.audit.canceled,1);assert.equal(g.audit.n,0);
 const nextDay=row([0,8],50005,date(31)),q=advanceBoundary244(snapshot(withB(r,a)),nextDay,{...analysis,windowRule:null});assert.equal(q.audit.canceled,1);
});
function node(){return {dataset:{},attrs:{},style:{},children:[],hidden:false,textContent:'',value:'',handlers:{},className:'',parentNode:null,get firstElementChild(){return this.children[0]||null;},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(...xs){for(const x of xs)this.insertBefore(x,null);},replaceChildren(...x){for(const c of [...this.children])c.remove();this.append(...x);},insertBefore(x,anchor){if(x===anchor)return;if(x.parentNode)x.remove();const i=anchor?this.children.indexOf(anchor):-1;if(i<0)this.children.push(x);else this.children.splice(i,0,x);x.parentNode=this;},remove(){if(this.parentNode){const host=this.parentNode;host.children.splice(host.children.indexOf(this),1);this.parentNode=null;}},addEventListener(k,f){this.handlers[k]=f;}};}
test('V244 reserved tile labels the white observation as a window, never a confirmed stone',()=>{
 const doc={createElement:()=>node()},grid=node(),real=node();real.className='n67-stone';grid.append(real);const slot=createSlot244(doc);slot.place(grid,h,true);
 slot.update(h,{target:2,window:true,house:1,validated:false});const cell=grid.children[0];assert.equal(cell.dataset.state,'window');assert.equal(cell.dataset.color,'2');assert.equal(cell.children[1].textContent,'Branco 1/3');assert.match(cell.title,/não indica resultado certo/);assert.strictEqual(grid.children[1],real);assert.equal(grid.children.filter(x=>x.className==='n67-stone').length,1);
 slot.place(grid,{...h,seq:h.seq+1,number:8},true);assert.equal(cell.dataset.state,'waiting');slot.place(grid,h,false);assert.equal(grid.children.length,1);
});
test('V244 UI keeps every number bar and adds individual leader, white window and immediate stale handling',async()=>{
 const vm=await import('node:vm'),core=await import('../worker/public/nexo-monitor-core-v241.js'),nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:h,addEventListener:(k,f)=>events[k]=f},document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 const r=analyze240([...hist,live],h);r.learner243=train243(hist).predict({d:live,p:live.parts[0]});r.tracking=row([8,4,5,11]).tracking;r.audit243={};r.boundary244=advanceBoundary244(null,r,analysis);
 let next=r;const fetcher=async()=>{const data=next;return {ok:true,json:async()=>({version:241,modelVersion:243,boundaryVersion:244,result:data})};};
 const js=readFileSync(new URL('../worker/public/nexo-monitor-v244.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'');
 vm.runInNewContext(js,{...core,createSlot244,document,window,fetch:fetcher,AbortController,MutationObserver:class{observe(){}},Date:class extends Date{static now(){return h.minute_epoch*1000;}},setInterval(){},setTimeout,clearTimeout});
 const grid=get('nx6-grid'),real=node();real.className='n67-stone';grid.append(real);window.NexoNext243.place(grid,h,true);await new Promise(setImmediate);
 assert.equal(get('nx243-numbers').children.length,15);assert.equal(get('nx243-colors').children.length,3);assert.equal(get('nx244-white-pct').textContent,'100,0%');assert.equal(grid.children[0].dataset.state,'window');assert.equal(get('nx244-spotlight').dataset.stale,'0');assert.match(get('nx244-leader-pct').textContent,/%/);
 modes[1].handlers.click();assert.notEqual(grid.children[0].dataset.state,'window');modes[0].handlers.click();assert.equal(grid.children[0].dataset.state,'window');
 const r2=row([8,4,5,11,8]);const h2=r2.head;next={...r,...r2,boundary244:advanceBoundary244(snapshot(r),r2,{...analysis,windowRule:null})};
 window.NexoAnalysisHead223=h2;window.NexoNext243.place(grid,h2,true);events['nexo:history-head-v223']({detail:h2});assert.equal(get('nx244-spotlight').dataset.stale,'1');assert.equal(grid.children[0].dataset.state,'waiting');await new Promise(setImmediate);
 assert.equal(grid.children[0].children[1].textContent,'Branco 2/3');assert.equal(get('nx243-numbers').children.length,15);assert.strictEqual(grid.children[1],real);
});
test('V244 new script and compact panel; audit and Telegram policy remain separate',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),html=read('worker/public/historicos.html'),server=read('worker/src/nexo-monitor-shared-v241.js');
 assert.match(html,/nexo-monitor-v246\.js\?v=246/);assert.ok(html.indexOf('id="nx244-spotlight"')<html.indexOf('id="nx243-numbers"'));assert.match(server,/boundaryVersion:244/);assert.match(server,/advanceBoundary244\(previous,result,analysis\)/);
 const agreement=server.slice(server.indexOf('export function agreeMonitor241'));assert.doesNotMatch(agreement,/boundary244|windowRule|remainingWhite/);
});
