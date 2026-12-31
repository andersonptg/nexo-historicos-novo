import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyze240 as previous} from '../worker/public/nexo-monitor-core-v240.js';
import {analyze240 as current,makeIndexDays241,headKey240,advance240,begin240} from '../worker/public/nexo-monitor-core-v241.js';
import {agreeMonitor241,prepareMonitor241,publicMonitor241,readMonitor241} from '../worker/src/nexo-monitor-shared-v241.js';
const today='2026-12-29',stamp=d=>Date.parse(d+'T20:12:00Z')/1000;
const dates=Array.from({length:28},(_,i)=>new Date(Date.UTC(2026,11,i+1)).toISOString().slice(0,10));
const seq=[2,12,3,0,2,8,0,5,9,1],pattern=Array.from({length:12},()=>seq).flat();
function part(day,a,seq){return {day,parts:[{seq,a:Uint8Array.from(a),m:Uint16Array.from(a,()=>1032)}]};}
const history=dates.map((d,i)=>part(d,pattern,i*200+1));
const head={game:'blitz-double',seq:10004,number:0,minute_epoch:stamp(today)};
const days=[...history,part(today,[2,12,3,0],10001)];
test('V241 terminal feature acceleration returns exactly the same V240 computations, both train and test',()=>{
 const r0=previous(days,head),r1=current(days,head);assert.deepEqual(r1,r0);
 const long=part(today,[4,8,1,2,12,3,0],9998);const a=[...history,long];assert.deepEqual(current(a,head),previous(a,head));
});
function indexed(ds,h=head){
 let a=[],t=[],daySpans=[];
 for(const d of ds){daySpans.push({day:d.day,start:a.length});for(const p of d.parts){for(let i=0;i<p.a.length;i++){a.push(p.a[i]);t.push(stamp(d.day));}a.push(255);t.push(0);}}
 a.pop();t.pop();return {generation:'gen',ready:true,lastSeq:h.seq,lastAt:h.minute_epoch,corpusLength:a.length,corpus:Uint8Array.from(a),ticks:Uint32Array.from(t),daySpans,rows:a.length};
}
test('V241 server index adapter preserves dates and latest real sequence, cuts gaps and reuses closed days',()=>{
 const source=indexed(days),convert=makeIndexDays241(),a=convert(source),b=convert(source);
 assert.strictEqual(a[0],b[0]);assert.equal(a.at(-1).parts.at(-1).seq,10001);assert.deepEqual([...a.at(-1).parts[0].a],[2,12,3,0]);
 const r=current(a,head),p=previous(days,head);assert.deepEqual(r,p);
 const broken={...source,ticks:source.ticks.slice()};broken.ticks[broken.corpusLength-2]-=120;assert.equal(convert(broken).at(-1).parts.length>1,true);
});
test('V241 Telegram only accepts a same-head concordant candidate, never overrides existing eligibility or Gale',()=>{
 const r=current(days,head),target=r.colors.target===0?'red':'black';
 r.learner243={color:{target:r.colors.target,sequence:r.colors.sequence,method:'fixture validada',validated:true,test:{n:100,hit:90}},number:{target:r.colors.number,validated:true,test:{n:100,hit:80}}};const snapshot={version:241,modelVersion:243,result:r};
 const old={head,forecast:{seq:head.seq,target,validated:true,policy:'validated-v214',length:4},quality:{colors:{ready:true,count:100}},numbers:[]};
 const ok=agreeMonitor241(old,snapshot,head);
 assert.equal(agreeMonitor241({...old,head:{...head,seq:head.seq-1}},snapshot,head),null);
 assert.equal(ok.forecast.target,target);assert.equal(ok.forecast.monitor241.state,'agreement');assert.equal(ok.forecast.monitor241.number,r.colors.number);assert.strictEqual(ok.quality,old.quality);
 const opp={...old,forecast:{...old.forecast,target:target==='red'?'black':'red'}};
 assert.equal(agreeMonitor241(opp,snapshot,head).forecast.target,null);
 assert.equal(agreeMonitor241(old,null,head).forecast.target,null);
 assert.equal(agreeMonitor241(old,{version:241,modelVersion:243,result:{...r,head:{...head,seq:head.seq-1}}},head).forecast.target,null);
 const no={...old,forecast:{...old.forecast,target:null}};assert.equal(agreeMonitor241(no,snapshot,head).forecast.target,null);
 assert.equal(agreeMonitor241(old,snapshot,head).forecast.length,4);
});
test('V241 server publishes one confirmed snapshot and reuses it; public read cannot modify state or prepare',async()=>{
 const values=new Map(),store={},s=indexed(days),now=()=>stamp(today)*1000+1000;let builds=0,reads=0;
 const env={R2:{get:async k=>{reads++;return values.has(k)?{json:async()=>values.get(k)}:null;},put:async(k,v)=>values.set(k,JSON.parse(v))}};
 const req=()=>new Request('https://internal/v241/monitor-prepare',{method:'POST',body:'{}'});
 const deps={maintain:async()=>{builds++;return s;},latest:async()=>head,now};
 const x=await prepareMonitor241(req(),env,store,deps);assert.equal(x.status,200);const data=await x.json();assert.equal(data.version,241);assert.equal(data.boundaryVersion,244);assert.ok(data.result.boundary244);assert.equal(data.result.tracking.parts[0].seq,10001);
 assert.deepEqual(data.result.colors,previous(days,head).colors);
 const y=await prepareMonitor241(req(),env,store,deps);assert.equal(y.status,200);assert.equal(builds,1);assert.equal(values.size,1);
 const publicPost=await publicMonitor241(new Request('https://nexo/api/monitor-v241',{method:'POST'}),env);assert.equal(publicPost.status,405);assert.equal(values.size,1);
 const stale=await publicMonitor241(new Request('https://nexo/api/monitor-v241'),env);assert.ok([200,503].includes(stale.status));assert.equal(stale.headers.get('Cache-Control'),'no-store');
 const reqWrong=new Request('https://internal/v241/monitor-prepare',{method:'POST',body:JSON.stringify({head:{...head,seq:1}})});
 assert.equal((await prepareMonitor241(reqWrong,env,store,deps)).status,409);
 assert.equal(builds,1);
 const key=[...values.keys()][0],legacy={...data,result:{...data.result,audit243:{color:{n:20,hit:9}}}};delete legacy.boundaryVersion;delete legacy.result.boundary244;values.set(key,legacy);
 const migrated=await (await prepareMonitor241(req(),env,store,deps)).json();assert.equal(migrated.boundaryVersion,244);assert.deepEqual(migrated.result.audit243,{color:{n:20,hit:9}});assert.equal(builds,2);
});
test('V241 UI renders new head while separate existing observation remains anchored',()=>{
 const js=readFileSync(new URL('../worker/public/nexo-monitor-v241.js',import.meta.url),'utf8'),html=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8'),css=readFileSync(new URL('../worker/public/nexo-monitor-v241.css',import.meta.url),'utf8');
 assert.match(js,/const selected=choice\(r\),v=selected==='white'\?r.white:r.colors/);
 assert.match(js,/fetch\('\/api\/monitor-v241'/);assert.doesNotMatch(js,/new Worker/);
 assert.match(js,/advance240\(prev,r.tracking/);assert.match(html,/nexo-monitor-v246\.js\?v=246/);assert.match(css,/nx241-neon/);assert.match(css,/prefers-reduced-motion/);
});
test('V241 independent preparation, public read-only route, existing Telegram cycle settlement and deadlines preserved',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),idx=read('worker/src/index.js'),adm=read('worker/src/adm.js'),stat=read('worker/src/nexo-stat206.js');
 assert.match(idx,/path==='\/v241\/monitor-prepare'/);assert.match(idx,/path==='\/api\/monitor-v241'/);assert.match(idx,/waitUntil\(warmMonitor241\(this.env\)\)/);
 assert.match(adm,/await livePanel245/);assert.doesNotMatch(adm,/requestSharedAuto2143|agreeMonitor241/);assert.match(adm,/requestMonitor241\(env,head,limit,6500\)/);
 assert.match(adm,/catchup,async\(head,limit,during=false\)=>/);assert.match(read('worker/src/nexo-auto-painel-v245.js'),/if\(hadPending\)\{/);assert.match(stat,/step<max/);assert.match(stat,/Date.now\(\)<deadline/);
});
test('V241 browser update: latest reference changes immediately after response while older observation remains in second round',async()=>{
 const vm=await import('node:vm'),core=await import('../worker/public/nexo-monitor-core-v241.js');
 function node(){return {dataset:{},attrs:{},hidden:false,textContent:'',value:'',handlers:{},children:[],setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(x){this.children.push(x);},replaceChildren(...x){this.children=x;},addEventListener(k,f){this.handlers[k]=f;}};}
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
 const modes=['auto','color','white'].map(m=>Object.assign(node(),{dataset:{nx240Mode:m}}));
 get('nx240').querySelectorAll=()=>modes;get('n67-history').dataset.nexoGame='blitz-double';get('nx137-pause').setAttribute('aria-pressed','false');
 const events={},window={NexoAnalysisHead223:head,addEventListener:(k,f)=>events[k]=f};
 const document={getElementById:get,createElement:()=>node(),addEventListener(){},hidden:false};
 const source=readFileSync(new URL('../worker/public/nexo-monitor-v241.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/,'');
 const r=current(days,head),tracking=ns=>({day:today,parts:[{seq:10001,a:ns,m:ns.map(()=>1032)}]});
 const r1={...r,tracking:tracking([2,12,3,0])};
 let next=r1,now=stamp(today)*1000,requests=0;
 const fetcher=async()=>{requests++;const data=next;return {ok:true,json:async()=>({version:241,result:data})};};
 vm.runInNewContext(source,{...core,document,window,fetch:fetcher,AbortController,MutationObserver:class{observe(){}},Date:class extends Date{static now(){return now;}},setInterval(){},setTimeout,clearTimeout});
 modes[1].handlers.click();await new Promise(setImmediate);
 const panel=get('nx240'),grid=get('nx6-grid'),old=r.colors.target;
 assert.equal(get('nx240-marker').textContent,'1ª casa');assert.equal(get('nx240-target').dataset.color,String(old));assert.equal(panel.dataset.state,'ready');
 const opposite=1-old,n=opposite===0?4:8,h2={...head,seq:head.seq+1,number:n};
 next={...r,head:h2,colors:{...r.colors,target:opposite,number:n},tracking:tracking([2,12,3,0,n])};
 window.NexoAnalysisHead223=h2;events['nexo:history-head-v223']({detail:h2});
 assert.equal(panel.dataset.state,'waiting');assert.equal(get('nx240-target').dataset.color,String(old));
 await new Promise(setImmediate);
 assert.equal(get('nx240-target').dataset.color,String(opposite));assert.equal(get('nx240-title').textContent,(opposite===0?'Laranja':'Preto')+' · '+n);
 assert.equal(get('nx240-marker').textContent,'2ª casa');assert.match(get('nx240-marker-info').textContent,/Observação anterior/);
 assert.strictEqual(get('nx240'),panel);assert.deepEqual(grid.children,[]);assert.equal(requests,2);
 events['nexo:history-pause-v223']({detail:{paused:true}});assert.equal(panel.dataset.state,'waiting');
});
