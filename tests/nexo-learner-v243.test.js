import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {train243,audit243,applyProspective243} from '../worker/public/nexo-learner-v243.js';
import {createSlot243} from '../worker/public/nexo-next-slot-v243.js';
import {agreeMonitor241} from '../worker/src/nexo-monitor-shared-v241.js';
import {analyze240} from '../worker/public/nexo-monitor-core-v241.js';
const pattern=[0,3,12,4,8,2,11,6,13,1,14,5,10,7,9],date=i=>new Date(Date.UTC(2026,10,20+i)).toISOString().slice(0,10);
function day(d,rows,seq){return {day:d,parts:[{seq,a:Uint8Array.from(rows),m:Uint16Array.from(rows,(_,i)=>Math.floor(i/2)+600)}]};}
const history=Array.from({length:30},(_,i)=>day(date(i),Array.from({length:600},(_,j)=>pattern[j%15]),i*800+1));
const live=day(date(30),pattern.slice(0,6),30001),p=live.parts[0];
const h={game:'blitz-double',seq:p.seq+p.a.length-1,number:p.a.at(-1),minute_epoch:Date.parse(live.day+'T13:02:00Z')/1000};
test('V243 unified distribution sums to one and color probabilities exactly equal the corresponding number probabilities',()=>{
 const r=train243(history).predict({d:live,p}),d=r.distribution;assert.equal(r.methods,36);assert.equal(d.numbers.length,15);
 assert.ok(Math.abs(d.numbers.reduce((a,b)=>a+b,0)-1)<1e-10);assert.ok(Math.abs(d.colors.reduce((a,b)=>a+b,0)-1)<1e-10);
 assert.equal(d.colors[0],d.numbers.slice(1,8).reduce((a,b)=>a+b,0));assert.equal(d.colors[1],d.numbers.slice(8).reduce((a,b)=>a+b,0));assert.equal(d.colors[2],d.numbers[0]);
 assert.equal(r.number.target,11);assert.equal(r.color.target,1);assert.equal(r.number.validated,true);assert.equal(r.color.validated,true);assert.ok(!r.white.validated);
 assert.equal(r.number.estimate,d.numbers[11]);assert.equal(r.color.estimate,d.colors[1]);
});
test('V243 white is learned on the same distribution and is tested on untouched days',()=>{
 const d=day(live.day,pattern,30001),r=train243(history).predict({d,p:d.parts[0]});
 assert.equal(r.white.target,0);assert.equal(r.number.target,0);assert.equal(r.white.validated,true);assert.ok(r.white.estimate>.9);
 const altered=history.map(v=>v.day<r.testStart?v:day(v.day,Array.from(v.parts[0].a,n=>n===0?5:n),v.parts[0].seq));
 const rr=train243(altered).predict({d,p:d.parts[0]});assert.equal(rr.distribution.method,r.distribution.method);assert.deepEqual(rr.distribution.numbers,r.distribution.numbers);assert.equal(rr.white.validated,false);
});
test('V243 fair deterministic PRNG does not manufacture a validated edge in color, number, or white',()=>{
 let seed=8531;const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*15);};
 const hist=Array.from({length:30},(_,i)=>day(date(i),Array.from({length:900},next),i*1000+1));
 const r=train243(hist).predict({d:live,p});assert.notEqual(r.color?.validated,true);assert.notEqual(r.number?.validated,true);assert.notEqual(r.white?.validated,true);
});
test('V243 temporal features distinguish equal last numbers in different clock contexts',()=>{
 const data=Array.from({length:30},(_,i)=>{const d=day(date(i),[],i*1000);d.parts=Array.from({length:120},(_,j)=>({seq:i*1000+j*2,a:Uint8Array.from([8,j%2?0:2]),m:Uint16Array.from([j%2?800:600,j%2?800:600])}));return d;});
 const model=train243(data),a={day:date(30),parts:[{seq:99999,a:Uint8Array.from([8]),m:Uint16Array.from([600])}]},b={day:date(30),parts:[{seq:100000,a:Uint8Array.from([8]),m:Uint16Array.from([800])}]};
 const x=model.predict({d:a,p:a.parts[0]}),y=model.predict({d:b,p:b.parts[0]});assert.equal(x.number.target,2);assert.equal(y.number.target,0);assert.equal(x.distribution.method,y.distribution.method);
});
test('V243 audit preserves old version separately, confirms only immediate successor and audits elevated white independently',()=>{
 const prev={result:{head:h,learner243:{color:{target:1,validated:true},number:{target:11,validated:true},white:{target:0,eligible:true,validated:true,methodId:1}},audit242:{color:{n:50,hit:30}}}};
 const h2={...h,seq:h.seq+1,number:11},result={head:h2,tracking:{day:live.day,parts:[{seq:30001,a:[0,3,12,4,8,2,11]}]}};
 const a=audit243(prev,result);assert.equal(a.color.hit,1);assert.equal(a.number.hit,1);assert.equal(a.white.n,1);assert.equal(a.white.hit,0);assert.equal(a.methods.white[1].n,1);
 const p2={result:{...result,audit243:a}};assert.equal(audit243(p2,result).color.n,1);
 assert.equal(audit243(prev,{...result,head:{...h2,seq:h2.seq+1}}).color.n,0);
 const blocked=applyProspective243({white:{validated:true,methodId:1}},{methods:{white:{1:{n:1000,hit:0}}}});assert.equal(blocked.white.validated,false);
});
function node(){
 return {dataset:{},attrs:{},style:{},children:[],hidden:false,textContent:'',value:'',handlers:{},className:'',parentNode:null,
 get firstElementChild(){return this.children[0]||null;},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},
 append(...xs){for(const x of xs)this.insertBefore(x,null);},replaceChildren(...x){for(const c of [...this.children])c.remove();this.append(...x);},
 insertBefore(x,anchor){if(x===anchor)return;if(x.parentNode)x.remove();const i=anchor?this.children.indexOf(anchor):-1;if(i<0)this.children.push(x);else this.children.splice(i,0,x);x.parentNode=this;},
 remove(){if(this.parentNode){const host=this.parentNode;host.children.splice(host.children.indexOf(this),1);this.parentNode=null;}},addEventListener(k,f){this.handlers[k]=f;}};
}
test('V243 reserved future slot is first in reverse grid, never a result, neutral on stale head and hidden with filters',()=>{
 const doc={createElement:()=>node()},grid=node(),actual1=node(),actual2=node();actual1.className=actual2.className='n67-stone';grid.append(actual1,actual2);
 const slot=createSlot243(doc);slot.place(grid,h,true);const cell=grid.children[0];assert.equal(cell.className,'nx243-future-cell');assert.equal(cell.dataset.state,'waiting');assert.equal(grid.children.filter(x=>x.className==='n67-stone').length,2);
 slot.update(h,{target:1,validated:false});assert.equal(cell.dataset.state,'descriptive');assert.equal(cell.dataset.color,'1');
 const h2={...h,seq:h.seq+1,number:11};grid.insertBefore(actual2,cell);slot.place(grid,h2,true);assert.strictEqual(grid.children[0],cell);assert.equal(cell.dataset.state,'waiting');assert.equal(cell.dataset.color,'');
 slot.update(h2,{target:2,validated:true});assert.equal(cell.dataset.state,'validated');assert.equal(cell.dataset.color,'2');slot.place(grid,h2,false);assert.ok(!grid.children.includes(cell));assert.equal(grid.children.length,2);
});
test('V243 server requires same-head V243 validated color and does not attach conflicting number',()=>{
 const orig={head:h,forecast:{seq:h.seq,target:'black',validated:true}},v={target:1,sequence:[2],method:'x',test:{n:200,hit:170},validated:true};
 const snap={version:241,modelVersion:243,result:{head:h,learner243:{color:v,number:{target:2,validated:true,test:{n:200,hit:180}}}}};
 assert.equal(agreeMonitor241(orig,snap,h).forecast.target,'black');assert.equal(agreeMonitor241(orig,snap,h).forecast.monitor241.number,null);v.validated=false;assert.equal(agreeMonitor241(orig,snap,h).forecast.target,null);
});
test('V243 chart and slot update without rewriting history or holding previous estimate',async()=>{
 const vm=await import('node:vm'),core=await import('../worker/public/nexo-monitor-core-v241.js');
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);},modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));
 get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:h,addEventListener:(k,f)=>events[k]=f},document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 const js=readFileSync(new URL('../worker/public/nexo-monitor-v243.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'');
 const r=analyze240([...history,live],h);r.learner243=train243(history).predict({d:live,p});r.tracking=live;r.audit243={};
 let next=r,now=h.minute_epoch*1000,requests=0;
 const fetcher=async()=>{requests++;const data=next;return {ok:true,json:async()=>({version:241,modelVersion:243,result:data})};};
 vm.runInNewContext(js,{...core,createSlot243,document,window,fetch:fetcher,AbortController,MutationObserver:class{observe(){}},Date:class extends Date{static now(){return now;}},setInterval(){},setTimeout,clearTimeout});
 const grid=get('nx6-grid'),real=node();real.className='n67-stone';grid.append(real);window.NexoNext243.place(grid,h,true);await new Promise(setImmediate);
 assert.equal(get('nx243-colors').children.length,3);assert.equal(get('nx243-numbers').children.length,15);assert.equal(grid.children[0].dataset.state,'validated');assert.strictEqual(grid.children[1],real);
 const h2={...h,seq:h.seq+1,number:11};window.NexoAnalysisHead223=h2;window.NexoNext243.place(grid,h2,true);next={...r,head:h2,learner243:{...r.learner243,color:{...r.learner243.color,target:0,validated:false}}};events['nexo:history-head-v223']({detail:h2});
 assert.equal(grid.children[0].dataset.state,'waiting');assert.equal(get('nx243-colors').dataset.stale,'1');
 await new Promise(setImmediate);assert.equal(grid.children[0].dataset.state,'descriptive');assert.equal(get('nx243-colors').dataset.stale,'0');assert.equal(requests,2);
 assert.equal(grid.children.filter(x=>x.className==='n67-stone').length,1);
});
test('V243 monitor inside board, chart before real grid, renderer places distinct future cell after reconciliation',()=>{
 const read=f=>readFileSync(new URL('../worker/public/'+f,import.meta.url),'utf8'),html=read('historicos.html'),js=read('nexo-v67.js'),css=read('nexo-monitor-v243.css');
 assert.ok(html.indexOf('<section class="n67-board"')<html.indexOf('id="nx240"'));assert.ok(html.indexOf('id="nx243-numbers"')<html.indexOf('id="nx6-grid"'));
 assert.match(js,/window\.NexoNext243\?\.place/);assert.match(js,/mark\(out,host\);placeNext\(\)/);assert.match(css,/\.npro-reverse \.nx243-future-arrow/);assert.match(html,/nx243=1/);
});
