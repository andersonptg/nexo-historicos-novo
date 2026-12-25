import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {seasonAdmin,seasonPublic} from '../worker/src/nexo-season-v105-server.js';
const origin='https://nexo-historicos-novo.nexopro.workers.dev';
const mk=(p,modern=false)=>new URL(p+(modern?'?festival_engine=205':''),origin);
const owner=async()=>({owner160:true});
const initial={mode:'natal',revision:37,festival:{fireworks:true,music:true}};
function memory(state=initial){let v=structuredClone(state),n=0,writes=0;return {get state(){return v},get writes(){return writes},R2:{async get(){return {etag:String(n),json:async()=>structuredClone(v)}},async put(k,s,opts){if(opts.onlyIf.etagMatches!==String(n))return null;v=JSON.parse(s);n++;writes++;return {etag:String(n)};}}};}
const OFF={fireworks:false,music:false};
async function publicGet(e,modern){let u=mk('/api/public/season-v105',modern);let r=await seasonPublic(new Request(u),e,u);return r.json();}
async function adminGet(e,modern){let u=mk('/api/adm/season-v105',modern);let r=await seasonAdmin(new Request(u),e,u,owner);return r.json();}
async function post(e,modern,b,auth=owner,org=origin){const u=mk('/api/adm/season-v105',modern);return seasonAdmin(new Request(u,{method:'POST',headers:{Origin:org,'Content-Type':'application/json'},body:JSON.stringify(b)}),e,u,auth);}
test('V205 defaults to OFF in production even when old stored flags were true; no writes',async()=>{
 const e=memory({...initial,festivalEngine:204});for(const modern of [false,true]){
  const v=await publicGet(e,modern);assert.equal(v.mode,'natal');assert.equal(v.revision,37);assert.deepEqual(v.festival,OFF);
  assert.deepEqual((await adminGet(e,modern)).festival,OFF);
 }
 assert.equal(e.writes,0);assert.deepEqual(e.state,{...initial,festivalEngine:204});
});
test('V205 only explicit new owner save activates effects; legacy clients stay OFF, sound independent',async()=>{
 const e=memory(),b={mode:'natal',revision:37,festival:{fireworks:true,music:false}};
 assert.equal((await post(e,true,b,async()=>({}))).status,403);
 assert.equal((await post(e,true,b,owner,'https://other.test')).status,403);
 assert.equal((await post(e,false,b)).status,409);
 assert.equal((await post(e,true,b)).status,200);
 assert.equal(e.state.festivalEngine,205);
 assert.deepEqual((await publicGet(e,true)).festival,b.festival);
 const u=mk('/api/public/season-v105');const fromHeader=await seasonPublic(new Request(u,{headers:{'X-Nexo-Festival-Engine':'205'}}),e,u);assert.deepEqual((await fromHeader.json()).festival,b.festival);
 assert.deepEqual((await publicGet(e,false)).festival,OFF);
 const old=new URL('/api/public/season-v105?festival_engine=204',origin);assert.deepEqual((await (await seasonPublic(new Request(old),e,old)).json()).festival,OFF);
 assert.equal((await post(e,false,{mode:'none',revision:38,festival:OFF})).status,409);
 assert.equal((await post(e,false,{mode:'none',revision:38})).status,200);
 assert.deepEqual((await publicGet(e,true)).festival,b.festival);
 assert.equal((await post(e,true,{mode:'none',revision:39,festival:OFF})).status,200);
 assert.deepEqual((await publicGet(e,true)).festival,OFF);
});
test('V205 emergency env still shuts down both immediately and prevents enable',async()=>{
 const e=memory({...initial,festivalEngine:205});e.NEXO_FESTIVAL_EMERGENCY='1';
 assert.deepEqual((await publicGet(e,true)).festival,OFF);
 assert.equal((await adminGet(e,true)).festivalSuspended,true);
 assert.equal((await post(e,true,{mode:'natal',revision:37,festival:initial.festival})).status,409);
});
const src=readFileSync(new URL('../worker/public/nexo-festival-v199.js',import.meta.url),'utf8');
function sim(width,height,mem){
 let raf, seq=0, calls=0,max=0,clear=0;const colors=new Set(),rockets=[],blooms=[];const nodes=[],listeners=new Map(),events=new Map(),style={};
 const c={setTransform(){},clearRect(){clear++},drawImage(img,x,y,ww,hh,...args){assert.ok(img.naturalWidth===1440);assert.ok(ww===240&&hh===240);calls++;colors.add(img.url);if(x===0&&y===0)rockets.push(args[1]);else blooms.push(args[1]);},set filter(v){assert.fail('Runtime canvas filter');},set shadowBlur(v){assert.fail('Runtime blur');}};
 const cls={add(){},remove(){}};
 function elem(tag){return {tag,style:{},removed:false,attrs:{},setAttribute(k,v){this.attrs[k]=v},getContext(){return c},remove(){this.removed=true},compareDocumentPosition(){return 0}}}
 const append=e=>{if(!nodes.includes(e))nodes.push(e);};
 class Image{constructor(){this.naturalWidth=1440;this.naturalHeight=1200;}set src(v){this.url=v;this.onload?.()}}
 const doc={hidden:false,documentElement:{dataset:{}},head:{append},body:{classList:cls,append},createElement:elem,getElementById:id=>nodes.find(e=>e.id===id&&!e.removed),querySelector:()=>null,addEventListener:(k,v)=>listeners.set(k,v)};
 const win={innerWidth:width,innerHeight:height,devicePixelRatio:3,navigator:{deviceMemory:mem,hardwareConcurrency:8},matchMedia:()=>({matches:false,addEventListener(){}}),Image,requestAnimationFrame(fn){raf=fn;return ++seq},cancelAnimationFrame(){raf=null},addEventListener(k,v){events.set(k,v)}};
 runInNewContext(src,{window:win,document:doc,sessionStorage:{getItem(){return null}},Node:{DOCUMENT_POSITION_FOLLOWING:4},setTimeout:()=>1,clearTimeout(){}});
 win.NexoFestival199.apply({fireworks:true,music:false});
 return {doc,win,canvas:doc.getElementById('nx199-fireworks'),step(t){calls=0;const f=raf;f?.(t);max=Math.max(max,calls);},get max(){return max},get clear(){return clear},colors,rockets,blooms,hide(){doc.hidden=true;listeners.get('visibilitychange')();},active:()=>nodes.filter(e=>!e.removed&&e.tag==='canvas')};
}
test('V205 desktop at 4K and mobile 3x DPR: bounded pixels, 2–3 draws per frame for 2 minutes',()=>{
 for(const [w,h,mem,cap,draws] of [[3840,2160,8,700000,3],[430,932,3,360000,2],[1024,768,4,360000,2]]){
  const s=sim(w,h,mem);assert.ok(s.canvas.width*s.canvas.height<=cap);
  for(let i=1;i<7200;i++)s.step(i*1000/60);
  assert.ok(s.max>=1&&s.max<=draws);assert.ok(s.clear>0);assert.equal(s.colors.size,4);assert.ok(s.rockets.some(y=>y>h*.75));assert.ok(s.blooms.some(y=>y<h*.5));s.hide();assert.equal(s.active().length,0);s.step(130000);
 }
});
test('V205 slow device lowers canvas budget dynamically; off stops entirely',()=>{
 const s=sim(1600,1000,8);assert.ok(s.canvas.width*s.canvas.height>360000);
 for(let i=1;i<20;i++)s.step(i*130);
 assert.ok(s.canvas.width*s.canvas.height<=360000);
 s.win.NexoFestival199.apply(OFF);assert.equal(s.active().length,0);
});
test('V205 assets local and bounded, updated client opt-in and legacy runtime removed',()=>{
 for(let i=1;i<=4;i++){const a=readFileSync(new URL('../worker/public/nexo-fogos-v205-'+i+'.webp',import.meta.url));assert.equal(a.subarray(0,4).toString(),'RIFF');assert.equal(a.subarray(8,12).toString(),'WEBP');assert.ok(a.length<550000);}
 const css=readFileSync(new URL('../worker/public/nexo-festival-v199.css',import.meta.url),'utf8');
 assert.match(css,/#nx199-fireworks\s*\{[^}]*z-index:44!important;pointer-events:none!important/s);
 assert.match(src,/drawImage/);assert.doesNotMatch(src,/\.filter\s*=|shadowBlur\s*=|createRadialGradient|\.arc\(/);
 const season=readFileSync(new URL('../worker/public/nexo-season-v107/season.js',import.meta.url),'utf8');assert.match(season,/X-Nexo-Festival-Engine.*205/);assert.match(season,/nexo-festival-v199\.js\?v=205/);
 const adm=readFileSync(new URL('../worker/public/nexo-season-adm-v105.js',import.meta.url),'utf8');assert.match(adm,/X-Nexo-Festival-Engine.*205/);
});
