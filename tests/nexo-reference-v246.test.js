import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectCores249} from '../worker/public/nexo-cores-v249.js';
import * as ref from '../worker/public/nexo-reference-v246.js';
import * as core from '../worker/public/nexo-monitor-core-v241.js';
import {createSlot246} from '../worker/public/nexo-next-slot-v246.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
const h={game:'blitz-double',seq:106441,number:12,color:'black',minute_epoch:Math.floor(Date.now()/1000)-5};
const sum=x=>x.reduce((a,b)=>a+b,0);
function fixture(head=h,target=0){
 // Regression: the most likely INDIVIDUAL number is black 14, but orange
 // as a group is more likely. Exactly one selected number from orange (4).
 const p=[.066,.069,.066,.070,.0709,.067,.065,.063,.065,.067,.063,.068,.067,.0629,.0712];
 // Normalize fixture only. Output probabilities remain as supplied.
 const t=sum(p);for(let i=0;i<p.length;i++)p[i]/=t;
 if(target===1)for(let i=1;i<=7;i++){const a=p[i];p[i]=p[i+7];p[i+7]=a;}
 const colors=[sum(p.slice(1,8)),sum(p.slice(8)),p[0]],global=p.indexOf(Math.max(...p));
 return {head,tail:[9,head.number],white:{weekly:{sameDay:null,current:[],exactDays:0,comparableDays:0,repeatPairs:0}},tracking:{parts:[{seq:head.seq,a:[head.number]}]},boundary244:{window:null},learner243:{color:{target,sequence:[9,head.number],method:'Cores · 2',estimate:colors[target],validated:false,test:{n:100,hit:47,days:8}},number:{target:global,estimate:p[global],validated:false},white:{target:0,estimate:p[0],sequence:[head.number],eligible:false,validated:false,test:{n:0,hit:0}},distribution:{numbers:p,colors,method:'Cores · 2',support:500},methods:36,trainingDays:24,testDays:9}};
}
test('V246 conflicting global leader 14 black and orange group: one reference orange 4, unchanged percentage, Telegram parity',()=>{
 const r=fixture();const d=r.learner243.distribution,number=r.learner243.number;assert.equal(number.target,14);assert.ok(d.colors[0]>d.colors[1]);
 const before=JSON.stringify(d),a=ref.reference246(r),b=ref.reference246(r,'color'),tg=forecastPanel245({version:241,modelVersion:243,result:r},h);
 assert.deepEqual(a,b);assert.equal(a.target,0);assert.equal(a.number,4);assert.equal(a.estimate,d.colors[0]);assert.equal(a.numberEstimate,d.numbers[4]);assert.equal(a.numberValidated,false);
 assert.equal(tg.target,'red');assert.deepEqual(tg.nextNumber,{number:4,estimate:a.numberEstimate});assert.equal(tg.estimate,a.estimate);assert.equal(JSON.stringify(d),before);
});
test('V246 exact ties do not invent a number; tie of colors and invalid distribution hide reference',()=>{
 const r=fixture(),p=r.learner243.distribution.numbers,d=r.learner243.distribution;
 const avg=(p[3]+p[4])/2;p[3]=avg;p[4]=avg;
 assert.equal(ref.reference246(r).target,0);assert.equal(ref.reference246(r).number,null);
 assert.equal(forecastPanel245({version:241,modelVersion:243,result:r},h).nextNumber,null);
 d.colors[0]=d.colors[1];assert.equal(ref.reference246(r),null);
 const invalid=fixture();invalid.learner243.distribution.numbers[0]=0.99;assert.equal(ref.reference246(invalid),null);
 const tied=fixture();tied.learner243.distribution.numbers=Array(15).fill(1/15);tied.learner243.distribution.colors=[7/15,7/15,1/15];tied.learner243.color.estimate=7/15;assert.equal(ref.reference246(tied),null);
});
test('V246 white window switches BOTH positions in Auto only; color-only bot unaffected; no higher horizon probability substituted',()=>{
 const r=fixture();r.boundary244.window={elapsed:1,remaining:{rate:.183,n:900,hit:165}};
 const a=ref.reference246(r),b=ref.reference246(r,'color'),c=ref.reference246(r,'white');
 assert.deepEqual(a,c);assert.equal(a.target,2);assert.equal(a.number,0);assert.equal(a.house,2);assert.equal(a.estimate,r.learner243.distribution.numbers[0]);assert.notEqual(a.estimate,.183);
 assert.equal(b.target,0);assert.equal(b.number,4);assert.equal(forecastPanel245({version:241,modelVersion:243,result:r},h).nextNumber.number,4);
});
test('V246 audit counts only prior V246 references and consecutive history; never counts old global leader',()=>{
 const r=fixture(),head={...h,seq:h.seq+1,number:4,color:'red'},next={head,tracking:{parts:[{seq:h.seq,a:[12,4]}]}};
 const snapshot={referenceVersion:246,result:r};const a=ref.auditReference246(snapshot,next);assert.deepEqual(a.number,{n:1,hit:1});assert.deepEqual(a.color,{n:1,hit:1});assert.equal(a.last.expectedNumber,4);
 assert.equal(ref.auditReference246({result:r},next).number.n,0);assert.equal(ref.auditReference246(snapshot,{...next,tracking:{parts:[{seq:head.seq,a:[4]}]}}).number.n,0);
 const dup=ref.auditReference246({referenceVersion:246,result:{...next,audit246:a}},next);assert.equal(dup.number.n,1);
});
function node(){return {dataset:{},attrs:{},style:{},children:[],hidden:false,textContent:'',value:'',handlers:{},className:'',parentNode:null,get firstElementChild(){return this.children[0]||null;},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(...xs){for(const x of xs)this.insertBefore(x,null);},replaceChildren(...x){for(const c of [...this.children])c.remove();this.append(...x);},insertBefore(x,anchor){if(x===anchor)return;if(x.parentNode)x.remove();const i=anchor?this.children.indexOf(anchor):-1;if(i<0)this.children.push(x);else this.children.splice(i,0,x);x.parentNode=this;},remove(){if(this.parentNode){const host=this.parentNode;host.children.splice(host.children.indexOf(this),1);this.parentNode=null;}},addEventListener(k,f){this.handlers[k]=f;}};}
test('V246 renderer simulado com DOM: headline, number, bars, expanded details and next tile agree; all fifteen bars preserved and stale states clear',async()=>{
 const vm=await import('node:vm'),nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:h,addEventListener:(k,f)=>events[k]=f},document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 const v249=r=>({...r,cores249:{...r.learner243,version:249,ready:true,numberReady:false}});
 let next=v249(fixture());
 const fetcher=async()=>{const data=next;return {ok:true,json:async()=>({version:241,modelVersion:243,boundaryVersion:244,coresVersion:249,result:data})};};
 const js=readFileSync(new URL('../worker/public/nexo-monitor-v246.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'');
 vm.runInNewContext(js,{...core,...ref,projectCores249,createSlot246,document,window,fetch:fetcher,AbortController,MutationObserver:class{observe(){}},Date,setInterval(){},setTimeout,clearTimeout});
 const grid=get('nx6-grid'),real=node();real.className='n67-stone';grid.append(real);window.NexoNext243.place(grid,h,true);await new Promise(setImmediate);
 const cell=grid.children[0],color=()=>get('nx244-leader').dataset.color;
 assert.equal(color(),'0');assert.equal(get('nx244-leader-name').textContent,'4 · Laranja');assert.equal(cell.dataset.color,color());assert.equal(cell.dataset.number,'4');assert.equal(get('nx240-target').dataset.color,color());assert.match(get('nx240-number').textContent,/^4 · /);
 assert.equal(get('nx243-colors').children[0].dataset.selected,'1');assert.equal(get('nx243-numbers').children[4].dataset.selected,'1');assert.equal(get('nx243-numbers').children[14].dataset.selected,'0');assert.equal(get('nx243-numbers').children.length,15);
 modes[2].handlers.click();assert.equal(cell.dataset.color,'2');assert.equal(color(),'2');assert.equal(get('nx244-leader-name').textContent,'0 · Branco');
 modes[1].handlers.click();assert.equal(color(),'0');assert.equal(cell.dataset.color,'0');
 const h2={...h,seq:h.seq+1,number:8,minute_epoch:h.minute_epoch+1};next=v249(fixture(h2,1));
 window.NexoAnalysisHead223=h2;window.NexoNext243.place(grid,h2,true);events['nexo:history-head-v223']({detail:h2});
 assert.equal(cell.dataset.state,'waiting');assert.equal(get('nx244-leader-name').textContent,'—');assert.equal(get('nx246-leader-color-pct').textContent,'—');assert.equal(get('nx243-numbers').children.length,15);
 await new Promise(setImmediate);assert.equal(color(),'1');assert.equal(cell.dataset.color,'1');assert.equal(cell.dataset.number,'11');assert.equal(get('nx244-leader-name').textContent,'11 · Preto');assert.strictEqual(grid.children[1],real);
});
test('V246 deployment loads versioned assets and shared helper is used server and UI',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(read('worker/public/historicos.html'),/nexo-monitor-v246\.js\?v=246/);assert.match(read('worker/public/historicos.html'),/nexo-monitor-v246\.css\?v=246/);
 assert.match(read('worker/src/nexo-auto-painel-v245.js'),/colorReference246\(r\)/);
 assert.match(read('worker/src/nexo-monitor-shared-v241.js'),/result\.audit246=auditReference246\(previous,result\)/);
});
