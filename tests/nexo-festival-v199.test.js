import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seasonAdmin,seasonPublic} from '../worker/src/nexo-season-v105-server.js';
const origin='https://nexo.test',adm=new URL('/api/adm/season-v105',origin),pub=new URL('/api/public/season-v105',origin);
const owner=async()=>({owner160:true});
function env(){let val=null,revision=0;return {R2:{async get(){return val===null?null:{etag:String(revision),json:async()=>JSON.parse(val)}},async put(k,v,{onlyIf}){if(onlyIf.etagDoesNotMatch==='*'&&val!==null||onlyIf.etagMatches&&onlyIf.etagMatches!==String(revision))return null;val=v;revision++;return {etag:String(revision)};}}};}
const post=(e,b,auth=owner,org=origin)=>seasonAdmin(new Request(adm,{method:'POST',headers:{'Content-Type':'application/json',Origin:org},body:JSON.stringify(b)}),e,adm,auth);
const get=async e=>{const r=await seasonPublic(new Request(pub),e,pub);assert.match(r.headers.get('Cache-Control'),/no-store/);return r.json();};
const src=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8');
test('V199: new effects default OFF; theme remains independently selected and legacy writes preserve effects',async()=>{
 const e=env();assert.deepEqual(await get(e),{ok:true,mode:'none',revision:0});
 assert.equal((await post(e,{mode:'natal',revision:0})).status,200);
 assert.equal((await post(e,{mode:'natal',revision:1,festival:{fireworks:true,music:false}})).status,200);
 assert.deepEqual(await get(e),{ok:true,mode:'natal',revision:2,festival:{fireworks:true,music:false}});
 assert.equal((await post(e,{mode:'ano2027',revision:2})).status,200);
 assert.deepEqual(await get(e),{ok:true,mode:'ano2027',revision:3,festival:{fireworks:true,music:false}});
 assert.equal((await post(e,{mode:'ano2027',revision:3,festival:{fireworks:false,music:true}})).status,200);
 assert.deepEqual(await get(e),{ok:true,mode:'ano2027',revision:4,festival:{fireworks:false,music:true}});
 assert.equal((await post(e,{mode:'ano2027',revision:4,festival:{fireworks:true,music:true}})).status,200);
 assert.equal((await post(e,{mode:'ano2027',revision:5,festival:{fireworks:false,music:false}})).status,200);
 assert.deepEqual(await get(e),{ok:true,mode:'ano2027',revision:6,festival:{fireworks:false,music:false}});
});
test('V199: unauthenticated member, foreign origin, stale revision, malformed flags cannot change settings',async()=>{
 const e=env(),p={mode:'natal',revision:0,festival:{fireworks:true,music:true}};
 assert.equal((await post(e,p,async()=>({id:'member'}))).status,403);
 assert.equal((await post(e,p,owner,'https://other.test')).status,403);
 for(const f of [null,[],{fireworks:'true',music:false},{fireworks:true},{fireworks:true,music:true,other:1}])assert.equal((await post(e,{...p,festival:f})).status,400);
 assert.equal((await post(e,p)).status,200);
 assert.equal((await post(e,{...p,festival:{fireworks:false,music:false}})).status,409);
 assert.deepEqual((await get(e)).festival,{fireworks:true,music:true});
});
test('V199: existing poll loads only one ambience module, owner controls are independent, layer cannot intercept clicks',()=>{
 const s=src('nexo-season-v107/season.js'),adm=src('nexo-season-adm-v105.js'),c=src('nexo-festival-v199.css'),j=src('nexo-festival-v199.js');
 assert.match(s,/syncFestival199\(j.festival\)/);assert.match(s,/setInterval\(refresh,15000\)/);assert.doesNotMatch(s,/nx109-silent-firework/);
 assert.match(adm,/festival:\{fireworks:fireworks.checked,music:music.checked\}/);
 assert.match(c,/#nx199-fireworks\s*\{[^}]*z-index:-1!important;pointer-events:none!important/s);
 assert.match(c,/prefers-reduced-motion:reduce/);assert.match(j,/audio.loop=true/);assert.match(j,/audio.pause\(\)/);assert.match(j,/39000/);
 const mp3=readFileSync(new URL('../worker/public/nexo-festival-v199.mp3',import.meta.url));assert.ok(mp3.length>100000&&mp3.length<1500000);
});
import {runInNewContext} from 'node:vm';
test('V199 runtime: each independent toggle starts/stops only itself; one canvas/audio; local pause; reduced motion and hidden-tab safety',async()=>{
 const nodes=[],listeners=new Map(),mediaListeners=new Map();
 const classList={add(){},remove(){}};
 const doc={hidden:false,documentElement:{dataset:{}},addEventListener:(n,fn)=>listeners.set(n,fn),querySelector:()=>null,getElementById:id=>nodes.find(n=>n.id===id&&!n.removed),createElement:make};
 function make(tag){const e={tag,style:{},classList,removed:false,attrs:{},events:{},span:{},paused:true,
  setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this.events[k]=fn;},querySelector(){return this.span;},
  remove(){this.removed=true;},getContext(){return {setTransform(){}};},play(){this.paused=false;this.events.play?.();return Promise.resolve();},
  pause(){this.paused=true;this.events.pause?.();},compareDocumentPosition(){return 0;}};
  return e;
 }
 const append=e=>{if(!nodes.includes(e))nodes.push(e);};doc.body={classList,append};doc.head={append};
 const media={matches:false,addEventListener:(n,f)=>mediaListeners.set(n,f)};
 let raf=0;const win={document:doc,innerWidth:900,innerHeight:700,devicePixelRatio:2,matchMedia:()=>media,requestAnimationFrame:()=>++raf,cancelAnimationFrame(){},addEventListener(){}};
 const sessionStorage={getItem:()=>null,setItem(){}};
 runInNewContext(src('nexo-festival-v199.js'),{window:win,document:doc,sessionStorage,Node:{DOCUMENT_POSITION_FOLLOWING:4},setTimeout:()=>1,clearTimeout(){}});
 const api=win.NexoFestival199,active=tag=>nodes.filter(n=>n.tag===tag&&!n.removed),settle=()=>new Promise(r=>setImmediate(r));
 api.apply({fireworks:true,music:false});assert.equal(active('canvas').length,1);assert.equal(active('audio').length,0);
 api.apply({fireworks:true,music:false});assert.equal(active('canvas').length,1);
 api.apply({fireworks:true,music:true});await settle();assert.equal(active('audio').length,1);assert.equal(active('audio')[0].loop,true);assert.equal(active('audio')[0].paused,false);
 api.apply({fireworks:false,music:true});await settle();assert.equal(active('canvas').length,0);assert.equal(active('audio')[0].paused,false);
 const button=doc.getElementById('nx199-music-control');button.events.click();assert.equal(active('audio')[0].paused,true);assert.equal(button.hidden,false);
 api.apply({fireworks:true,music:true});assert.equal(active('audio')[0].paused,true);assert.equal(active('canvas').length,1);
 media.matches=true;mediaListeners.get('change')();assert.equal(active('canvas').length,0);
 api.apply({fireworks:false,music:false});assert.equal(button.hidden,true);assert.equal(active('audio')[0].paused,true);assert.equal(active('audio').length,1);
 media.matches=false;api.apply({fireworks:true,music:false});doc.hidden=true;listeners.get('visibilitychange')();assert.equal(active('canvas').length,0);
});
