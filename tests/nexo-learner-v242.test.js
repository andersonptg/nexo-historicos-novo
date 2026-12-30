import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {train242,createLearner242,audit242,applyProspective242} from '../worker/public/nexo-learner-v242.js';
import {agreeMonitor241} from '../worker/src/nexo-monitor-shared-v241.js';
import {analyze240} from '../worker/public/nexo-monitor-core-v241.js';
const pattern=[0,3,12,4,8,2,11,6,13,1,14,5,10,7,9];
const date=i=>new Date(Date.UTC(2026,10,20+i)).toISOString().slice(0,10);
function day(d,rows,seq){return {day:d,parts:[{seq,a:Uint8Array.from(rows),m:Uint16Array.from(rows,(_,i)=>Math.floor(i/2)+600)}]};}
const history=Array.from({length:30},(_,i)=>day(date(i),Array.from({length:600},(_,j)=>pattern[j%15]),i*800+1));
const live=day(date(30),[0,3,12,4,8,2],30001),p=live.parts[0];
const h={game:'blitz-double',seq:p.seq+p.a.length-1,number:p.a.at(-1),minute_epoch:Date.parse(live.day+'T13:02:00Z')/1000};
test('V242 learns a real deterministic synthetic rule; number is independent, validation uses separate dates',()=>{
 const learner=train242(history),r=learner.predict({d:live,p});
 assert.equal(r.methods,24);assert.equal(r.trainingDays+r.selectionDays+r.testDays,history.length);
 assert.equal(r.color.target,1);assert.equal(r.number.target,11);assert.ok(r.color.validated);assert.ok(r.number.validated);
 assert.equal(r.color.test.hit,r.color.test.n);assert.equal(r.number.test.hit,r.number.test.n);
 // Test dates may invalidate the rule but may not change which method or
 // next number was selected by earlier data.
 const altered=history.map(d=>d.day<r.testStart?d:day(d.day,Array.from({length:600},(_,j)=>pattern[(j+5)%15]===11?2:pattern[(j+5)%15]),d.parts[0].seq));
 const t=train242(altered).predict({d:live,p});assert.equal(t.number.methodId,r.number.methodId);assert.equal(t.number.target,r.number.target);assert.equal(t.number.validated,false);
});
test('V242 independent uniform simulations are not claimed to have a validated advantage',()=>{
 let seed=8531;const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*15);};
 const hist=Array.from({length:30},(_,i)=>day(date(i),Array.from({length:700},next),i*800+1));
 const r=train242(hist).predict({d:live,p});
 assert.notEqual(r.color?.validated,true);assert.notEqual(r.number?.validated,true);
});
test('V242 model refresh ignores current day and uses only confirmed complete parts',()=>{
 const f=createLearner242(),r=f([...history,live],h);assert.equal(r.number.target,11);
 assert.equal(f([...history.slice(0,6),live],h).color,null);
 const bad={...h,seq:h.seq+1};assert.equal(f([...history,live],bad),null);
 const l2=day(live.day,[0,3,12,4,8,2,11],30001),h2={...h,seq:h.seq+1,number:11,minute_epoch:h.minute_epoch+60};
 assert.equal(f([...history,l2],h2).number.target,6);assert.equal(f([...history,l2],h2).trainingDays,r.trainingDays);
});
test('V242 one-step audit counts each candidate exactly once and never uses a third-round outcome',()=>{
 const prev={result:{head:h,learner242:{color:{target:1,validated:true},number:{target:11,validated:true}}}};
 const l2=day(live.day,[0,3,12,4,8,2,11],30001),h2={...h,seq:h.seq+1,number:11,minute_epoch:h.minute_epoch+60};
 const result={head:h2,tracking:{day:live.day,parts:[{seq:30001,a:Array.from(l2.parts[0].a)}]},learner242:{color:{target:0,validated:false},number:{target:6,validated:false}}};
 const a=audit242(prev,result);assert.equal(a.color.hit,1);assert.equal(a.number.hit,1);assert.equal(a.color.validatedN,1);
 const p2={result:{...result,audit242:a}};assert.equal(audit242(p2,result).color.n,1);
 const gap=audit242(p2,{...result,head:{...h2,seq:h2.seq+2,number:6}});assert.equal(gap.color.n,1);assert.equal(gap.last,null);
 const next={...result,head:{...h2,seq:h2.seq+1,number:9},tracking:{day:live.day,parts:[{seq:30001,a:[0,3,12,4,8,2,11,9]}]}};
 const miss=audit242(p2,next);assert.equal(miss.color.n,2);assert.equal(miss.color.hit,1);assert.equal(miss.number.hit,1);
});
test('V242 Telegram: descriptive estimates do not trigger, independent contradictory number is not attached',()=>{
 const original={head:h,forecast:{seq:h.seq,target:'black',validated:true}};
 const v={target:1,sequence:[2],method:'teste',test:{n:100,hit:80},validated:false};
 const snap={version:241,modelVersion:243,result:{head:h,learner243:{color:v,number:{target:2,validated:true,test:{n:100,hit:70}}}}};
 assert.equal(agreeMonitor241(original,snap,h).forecast.target,null);v.validated=true;
 const ok=agreeMonitor241(original,snap,h);assert.equal(ok.forecast.target,'black');assert.equal(ok.forecast.monitor241.number,null);assert.equal(ok.forecast.monitor241.exact,null);
 assert.equal(agreeMonitor241(original,{...snap,modelVersion:241},h).forecast.target,null);
});
test('V242 UI verifies next confirmed round and uses independent number, no Gale marker or observation window',()=>{
 const read=f=>readFileSync(new URL('../worker/public/'+f,import.meta.url),'utf8'),js=read('nexo-monitor-v242.js'),css=read('nexo-monitor-v242.css'),html=read('historicos.html');
 assert.doesNotMatch(js,/begin240|advance240|ª casa|cycle/);assert.match(js,/r\.audit242/);assert.match(js,/learn\?\.number/);assert.match(css,/data-validated="1"\]\[data-color\]/);assert.match(html,/nexo-monitor-v243\.js\?v=243/);
});

test('V242 methods that deteriorate in prospective results are demoted, never promoted by audit',()=>{
 const r={color:{validated:true,methodId:2},number:{validated:false,methodId:3}},a={methods:{color:{2:{n:300,hit:35}},number:{3:{n:300,hit:250}}}};
 const v=applyProspective242(r,a);assert.equal(v.color.validated,false);assert.equal(v.color.prospectiveBlocked,true);assert.equal(v.number.validated,false);assert.equal(r.color.validated,true);
});
test('V242 browser: each confirmed head replaces current reference; previous result shown exactly once, no three-house marker',async()=>{
 const vm=await import('node:vm'),core=await import('../worker/public/nexo-monitor-core-v241.js');
 function node(){return {dataset:{},attrs:{},hidden:false,textContent:'',value:'',handlers:{},children:[],setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(x){this.children.push(x);},replaceChildren(...x){this.children=x;},addEventListener(k,f){this.handlers[k]=f;}};}
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:h,addEventListener:(k,f)=>events[k]=f};
 const document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 const source=readFileSync(new URL('../worker/public/nexo-monitor-v242.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,'');
 const first=analyze240([...history,live],h);first.learner242={color:{target:1,sequence:[8,2],method:'Teste',validated:false,test:{n:100,hit:46},overall:{n:500,hit:230}},number:{target:3,method:'Teste independente',validated:false,test:{n:100,hit:7}},methods:24,trainingDays:16,testDays:7};first.tracking=live;first.audit242={last:null};
 let next=first,now=h.minute_epoch*1000,requests=0;
 const fetcher=async()=>{requests++;const data=next;return {ok:true,json:async()=>({version:241,modelVersion:242,result:data})};};
 vm.runInNewContext(source,{...core,document,window,fetch:fetcher,AbortController,MutationObserver:class{observe(){}},Date:class extends Date{static now(){return now;}},setInterval(){},setTimeout,clearTimeout});
 modes[1].handlers.click();await new Promise(setImmediate);const panel=get('nx240');
 assert.match(get('nx240-title').textContent,/Preto/);assert.match(get('nx240-number').textContent,/^3 ·/);assert.equal(get('nx240-target').dataset.validated,'0');
 const h2={...h,seq:h.seq+1,number:9,minute_epoch:h.minute_epoch+60};now=h2.minute_epoch*1000;next={...first,head:h2,learner242:{...first.learner242,color:{...first.learner242.color,target:0,validated:true},number:{...first.learner242.number,target:12}},audit242:{color:{hit:1,n:1},number:{hit:0,n:1},last:{actual:9,color:true,number:false,expectedColor:1,expectedNumber:3}}};
 window.NexoAnalysisHead223=h2;events['nexo:history-head-v223']({detail:h2});assert.equal(panel.dataset.state,'waiting');await new Promise(setImmediate);
 assert.equal(panel.dataset.state,'ready');assert.match(get('nx240-title').textContent,/Laranja/);assert.match(get('nx240-number').textContent,/^12 ·/);assert.equal(get('nx240-target').dataset.validated,'1');
 assert.equal(get('nx240-marker').textContent,'Rodada conferida');assert.match(get('nx240-marker-info').textContent,/Saiu 9/);assert.equal(requests,2);
});
