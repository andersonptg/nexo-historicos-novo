import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {compileWeek,weekDates,weekPatterns189} from '../worker/src/nexo-week-pattern-v189.js';
const src=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8');
const box={};runInNewContext(src('nexo-v17-pattern-core.js'),box);
const {Weekly189}=box.NEXO_V17_PATTERN;
const plain=v=>JSON.parse(JSON.stringify(v));
const color=n=>n===0?'white':n<=7?'red':'black';
const BASE=1798069200;
const make=(nums,gaps=[])=>nums.map((n,i)=>[i+1,n,BASE+i*30,gaps.includes(i)?1:0]);
function exhaustive(rows,type){
 const seen=new Map();
 for(let i=0;i<rows.length;i++)for(let j=i;j<rows.length;j++){
  if(j>i&&rows[j][3])break;
  const tok=rows.slice(i,j+1).map(r=>type==='numbers'?'n:'+r[1]:color(r[1])).join(',');
  const x=seen.get(tok)||{count:0,next:Array(15).fill(0),missing:0};x.count++;
  if(rows[j+1]&&!rows[j+1][3])x.next[rows[j+1][1]]++;else x.missing++;seen.set(tok,x);
 }
 return [...seen].filter(([,v])=>v.count>=2).sort((a,b)=>a[0].localeCompare(b[0]));
}
function found(e,type,filters={}){
 const {total}=e.search({type,...filters});const out=[];
 for(let i=0;i<total;i+=30)out.push(...e.page(i,30).items);return plain(out);
}
test('exact repeats match brute force for many random histories, overlaps and gaps',()=>{
 let seed=17;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0);
 for(let k=0;k<120;k++){
  const rows=make(Array.from({length:5+rand()%24},()=>rand()%15),[3,12].filter(()=>rand()%2));
  const e=new Weekly189(rows);
  for(const t of ['numbers','colors']){
   const actual=found(e,t).map(p=>[p.tokens.join(','),{count:p.count,next:p.byNumber,missing:p.missing}]).sort((a,b)=>a[0].localeCompare(b[0]));
   assert.deepEqual(actual,exhaustive(rows,t));
  }
 }
});
test('arbitrary size, immediate next stone and final missing',()=>{
 const motif=[3,4,5,6,7,8,9,10,11,12,13,14,0,1,2,3,4,5,6,7,8];
 const e=new Weekly189(make([...motif,0,...motif],[22]));
 const result=found(e,'numbers',{length:motif.length}).find(p=>p.tokens[0]==='n:3');
 assert.equal(result.count,2);assert.equal(result.byNumber[0],1);assert.equal(result.missing,1);
 const d=plain(e.detail(result.id));assert.equal(d.tokenChunk.length,motif.length);assert.equal(d.entries[0].next.number,0);assert.equal(d.entries[1].next,null);
});
test('mixed closed groups and custom sequence use exact matching and deduplicate occurrence sets',()=>{
 const e=new Weekly189(make([4,8,1,0,4,9,1,7,4,10,1,6],[4,8]));
 const rows=found(e,'mixed',{length:3});
 const target=rows.find(p=>p.tokens.join(',')==='n:4,black,n:1');
 assert.ok(target);assert.equal(target.count,3);assert.equal(target.byNumber[0],1);assert.equal(target.byNumber[7],1);assert.equal(target.byNumber[6],1);
 assert.equal(new Set(rows.map(x=>x.tokens.join(','))).size,rows.length);
 const [custom]=found(e,'all',{custom:'4 preto 1'});assert.equal(custom.count,3);assert.deepEqual(custom.byNumber,target.byNumber);
 assert.throws(()=>e.search({custom:'99'}),/inválida/);
});
test('bounded broad mixed work explicitly reports partial, exact searches remain complete',()=>{
 const e=new Weekly189(make(Array.from({length:100},(_,i)=>i%7+1)));
 assert.equal(e.search({type:'all',budget:1}).mixedPartial,true);
 assert.equal(e.search({type:'numbers'}).mixedPartial,false);
 assert.equal(e.search({type:'colors',length:50}).total,1);
});
test('R2 snapshots deduplicate, reject conflicts and keep gaps',()=>{
 const r=(seq,number,minute_epoch)=>({seq,number,minute_epoch,color:color(number)});
 const data=compileWeek([{items:[r(1,3,BASE),r(2,4,BASE+30),r(3,8,BASE+60),r(4,8,BASE+90),r(5,1,BASE+120)]},{items:[r(1,3,BASE),r(2,6,BASE+30)],gaps:[{after_seq:3}]}],'blitz-double',BASE,BASE+604800);
 assert.deepEqual(data.rows.map(r=>[r[0],r[3]]),[[1,0],[3,1],[4,1],[5,0]]);
 assert.equal(data.coverage.conflicts,1);assert.equal(data.coverage.gaps,2);assert.equal(data.coverage.complete,false);
});
test('weekly reads R2 without writes, excludes records outside window, Brabet reports partial',async()=>{
 const stamp=BASE+604800,makeReq=game=>new Request('https://nexo.test/api/adm/padroes-semana-v189?game_id='+game);
 const keys=[],r={seq:9,number:0,minute_epoch:stamp-10,color:'white'};
 const env={R2:{async get(key){keys.push(key);if(key.endsWith('latest.json'))return {json:async()=>({game_id:'blitz-double',items:[r]})};if(key.endsWith('history.json'))return {json:async()=>({game_id:'brabet-double',items:[r]})};return null;},async list(){return {objects:[],truncated:false};},put(){throw Error('write forbidden');}}};
 let req=makeReq('blitz-double'),response=await weekPatterns189(req,env,new URL(req.url),stamp),body=await response.json();
 assert.equal(response.status,200);assert.equal(body.rows.length,1);assert.equal(body.coverage.complete,false);assert.equal(keys.filter(k=>k.includes('/days/')).length,weekDates(BASE,stamp).length);
 req=makeReq('brabet-double');body=await (await weekPatterns189(req,env,new URL(req.url),stamp)).json();assert.equal(body.coverage.complete,false);
 req=makeReq('invalid');assert.equal((await weekPatterns189(req,env,new URL(req.url),stamp)).status,400);
});
test('ADM uses existing page, authenticated route, same dock and one script',()=>{
 const adm=src('adm.html'),route=readFileSync(new URL('../worker/src/adm.js',import.meta.url),'utf8');
 assert.equal((adm.match(/id="page-padroes"/g)||[]).length,1);assert.equal((adm.match(/nexo-week-pattern-v189-ui.js/g)||[]).length,1);
 assert.ok(route.indexOf("if(!await authenticated(req,env))")<route.indexOf("if(path==='/api/adm/padroes-semana-v189')"));
 for(const p of ['adm.html','branco-vip.html','brabet-branco.html','brabet-cores.html'])assert.match(src(p),/nexo-dock-v1693.js\?v=1693&nx189=1/);
 const dock={module:{exports:{}}};runInNewContext(src('nexo-dock-v1693.js'),dock);assert.match(dock.module.exports.svg('Padrões'),/rect.*rect.*rect/);
 // Preserve the existing item rather than creating another one.
 const item={dataset:{v5Page:'padroes'},lastElementChild:{textContent:'Padrões'}};
 assert.equal(dock.module.exports.ensurePatterns({querySelectorAll:()=>[item]}, {},{location:{pathname:'/adm.html',hash:'#padroes'}}),item);
});

test('V189B: color matches retain each complete actual numbered occurrence and real next stone',()=>{
 const e=new Weekly189(make([4,8,1,0,2,9,7,5,3,10,6,0],[4,8]));
 const [pattern]=found(e,'colors',{length:3}).filter(p=>p.tokens.join(',')==='red,black,red');
 assert.equal(pattern.count,3);assert.deepEqual(pattern.sample,[4,8,1]);
 const d=plain(e.detail(pattern.id));
 assert.deepEqual(d.sampleChunk,[4,8,1]);
 assert.deepEqual(d.entries.map(x=>x.numbers),[[4,8,1],[2,9,7],[3,10,6]]);
 assert.deepEqual(d.entries.map(x=>x.next.number),[0,5,0]);
});
test('V189B: even patterns longer than 100 stones expose every real number, no fabricated or duplicate stones',()=>{
 const motif=Array.from({length:213},(_,i)=>i%15);
 const e=new Weekly189(make([...motif,7,...motif,9],[214]));
 const p=found(e,'numbers',{length:213}).find(x=>x.sample[0]===0);
 assert.equal(p.length,213);assert.equal(p.sample.length,100);
 const chunks=[0,100,200].map(i=>plain(e.detail(p.id,0,20,i)));
 assert.deepEqual(chunks.flatMap(d=>d.sampleChunk),motif);
 for(let i=0;i<2;i++)assert.deepEqual(chunks.flatMap(d=>d.entries[i].numbers),motif);
 assert.equal(chunks[2].entries[0].next.number,7);
 assert.equal(chunks[2].entries[1].next.number,9);
});
test('V189B: keep V169.2 authenticated route order and display real stones in cards and occurrence details',()=>{
 const route=readFileSync(new URL('../worker/src/adm.js',import.meta.url),'utf8'),ui=src('nexo-week-pattern-v189-ui.js'),css=src('nexo-week-pattern-v189.css');
 assert.match(route,/if\(!await authenticated\(req,env\)\)return err\([^\n]+\);\s*if\(path==='\/api\/adm\/nexo-pro-public\/edit'\)/);
 assert.match(ui,/numberedStrip\(p.sample,p.sampleRules,game.value\)/);
 assert.match(ui,/numberedStrip\(e.numbers,p.tokenChunk,game.value\)/);
 assert.match(ui,/nx189-stone-ring/);assert.match(css,/nx189-stone-ring\{[^}]*border-radius:50%/);assert.match(ui,/nx189-zero/);
 assert.match(src('adm.html'),/nexo-week-pattern-v189-ui.js\?v=189&rev=b/);
});
