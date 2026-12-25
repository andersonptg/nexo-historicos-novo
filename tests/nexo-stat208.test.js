import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {newIndex206,observe206,load206,save206,STAT_KEY,options207,status206} from '../worker/src/nexo-stat206.js';
import {forecast208,method208,evidence208,localDay208} from '../worker/src/nexo-stat208-patterns.js';
import {GAP207} from '../worker/src/nexo-stat207-patterns.js';
const base=Date.parse('2026-12-20T15:00:00Z')/1000;
function sample(blocks,suffix=[1,8,0]){
 const s=newIndex206();let seq=0;
 const add=(num,day)=>observe206(s,{seq:++seq,number:num,color:num===0?'white':num<=7?'red':'black',minute_epoch:base+day*86400},false);
 for(let d=0;d<blocks.length;d++)for(const n of blocks[d])add(n,d);
 suffix.forEach(n=>add(n,blocks.length));return s;
}
const repeats=(n,arr)=>Array.from({length:n},()=>arr).flat();
test('automatically chooses the shortest eligible length, even when a longer exact pattern exists',()=>{
 const s=sample(Array.from({length:3},()=>repeats(8,[1,8,0,4])));
 const f=forecast208(s);
 assert.equal(f.target,'red');assert.equal(f.length,2);assert.deepEqual(f.sequence,f.method.startsWith('color')?['black','white']:[8,0]);assert.equal(f.total,24);assert.equal(f.agreeingDays,3);
 const number=f.methods.find(m=>m.method==='number');assert.equal(number.eligibleLength,2);assert.equal(number.observedLength,3);
 assert.equal(f.colors[0].percentage,100);
 assert.equal(forecast208(s,1).target,null);
});
test('when the two-stone exact sample ties, the engine checks longer formations; conflicting eligible methods block the signal',()=>{
 const s=sample(Array.from({length:3},()=>repeats(10,[1,8,0,4,7,8,0,12])));
 const f=forecast208(s),n=f.methods.find(m=>m.method==='number');
 assert.equal(n.eligibleLength,3);assert.equal(n.target,'red');
 assert.equal(f.methods.find(m=>m.method==='colorMirror').target,'black');
 assert.equal(f.conflict,true);assert.equal(f.target,null);
});
test('many occurrences on one date are not enough; conflicting dates are not enough',()=>{
 const one=sample([repeats(80,[1,8,0,4])]);assert.equal(forecast208(one).target,null);
 const conflict=sample([repeats(12,[1,8,0,4]),repeats(12,[1,8,0,11]),repeats(12,[1,8,0,4])]);
 const number=forecast208(conflict).methods.find(m=>m.method==='number');
 assert.equal(number.eligibleLength,0);assert.equal(number.observedDays,3);
});
test('reverse historical matching uses preceding stone and full length, including length over 100',()=>{
 const p=[0,...Array.from({length:119},(_,i)=>i%14+1)],a=[],days=[];
 for(let d=1;d<=3;d++)for(let k=0;k<5;k++){a.push(0,...p,GAP207);days.push(...Array(p.length+2).fill(d));}
 a.push(...p.slice().reverse());days.push(...Array(p.length).fill(4));
 const f=method208(Uint8Array.from(a),a.length,p.length,'number',true,Uint32Array.from(days),4,{minMatches:10,minDays:3,minDayAgreement:2/3},[7/15,7/15,1/15]);
 assert.equal(f.observed.length,120);assert.equal(f.observed.total,15);assert.equal(f.eligible.target,'white');assert.equal(f.eligible.agreeingDays,3);
});
test('automatic sample guardrails scale with archive history; time zone changes at local midnight',()=>{
 assert.equal(evidence208({rows:1000000,daySpans:Array.from({length:20},(_,i)=>({day:String(i)}))}).minMatches,100);
 assert.equal(evidence208({rows:1000000,daySpans:Array.from({length:20},(_,i)=>({day:String(i)}))}).minDays,4);
 assert.equal(localDay208(Date.parse('2026-12-25T02:59:00Z')/1000),'2026-12-24');
 assert.equal(localDay208(Date.parse('2026-12-25T03:00:00Z')/1000),'2026-12-25');
});
test('V207 migration retains previous evaluation options and index is rebuilt with dates',async()=>{
 const m=new Map(),store={get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v))};
 await store.put(STAT_KEY,{version:207,ready:true,stats:{predictions:8,exact:4,miss:3,unresolved:0},priorStats:{predictions:3},pending:{firstEvaluated:false},cycles:{win:2,cancelled:1}});
 const s=await load206(store);assert.equal(s.version,208);assert.equal(s.ready,false);assert.equal(s.priorStats207.predictions,8);assert.equal(s.priorStats207.unresolved,1);assert.equal(s.priorStats.predictions,3);assert.equal(s.pending,null);assert.equal(s.cycles.cancelled,2);
 const options=options207({stat207Options:{minLength:50,minMatches:99,maxGale:2}});
 assert.equal(options.maxGale,2);assert.equal(Object.hasOwn(options,'minLength'),false);assert.equal(Object.hasOwn(options,'minMatches'),false);
 await save206(store,s);assert.equal((await load206(store)).version,208);
 assert.equal(status206(s,{stat206Enabled:true}).mode,'stat');
});
test('single button shows immediate pending state before request finishes; no quantity fields',async()=>{
 const source=fs.readFileSync(new URL('../worker/public/nexo-stat206-ui.js',import.meta.url),'utf8');
 assert.equal((source.match(/id="nx206-toggle"/g)||[]).length,1);assert.doesNotMatch(source,/id="nx206-(?:on|off|minMatches|minLength)"/);
 const elements=new Map();const elem=id=>{if(!elements.has(id))elements.set(id,{dataset:{},style:{},setAttribute(k,v){this[k]=v;},replaceChildren(){},append(){},addEventListener(){},value:'0'});return elements.get(id);};
 const panel=Object.assign(elem('panel'),{open:false,querySelector:id=>elem(id),showModal(){this.open=true;},close(){this.open=false;}});
 let listener,requests=[];
 const ctx={document:{readyState:'complete',createElement:tag=>tag==='dialog'?panel:elem('new'+Math.random()),body:{append(){}},addEventListener:(name,fn)=>{if(name==='nx206-open')listener=fn;},dispatchEvent(){}},location:{search:''},URLSearchParams,Event:class{},setInterval:()=>1,clearInterval(){},fetch:(_u,init)=>new Promise(resolve=>requests.push({init,resolve})),confirm:()=>true,console};
 vm.runInNewContext(source,ctx);listener();
 const snap=mode=>({ok:true,mode,ready:mode==='stat',options:options207({}),criteria:{minMatches:10,minDays:3}});
 const resolve=(i,mode)=>requests[i].resolve({ok:true,json:async()=>snap(mode)});
 const tick=()=>new Promise(r=>setImmediate(r));
 resolve(0,'legacy');await tick();
 const btn=elem('#nx206-toggle');assert.equal(btn.disabled,false);assert.equal(btn['aria-pressed'],'false');
 btn.onclick();assert.equal(btn['aria-busy'],'true');assert.equal(btn.disabled,true);assert.equal(elem('#nx206-power-label').textContent,'Ligando automático…');assert.equal(JSON.parse(requests[1].init.body).action,'on');
 resolve(1,'stat');await tick();assert.equal(btn['aria-pressed'],'true');assert.equal(btn['aria-busy'],'false');assert.equal(elem('#nx206-power-label').textContent,'Desligar automático');
 btn.onclick();assert.equal(btn['aria-busy'],'true');assert.equal(JSON.parse(requests[2].init.body).action,'off');assert.equal(elem('#nx206-power-label').textContent,'Desligando automático…');
 resolve(2,'off');await tick();assert.equal(btn.disabled,false);assert.equal(btn['aria-pressed'],'false');
});
