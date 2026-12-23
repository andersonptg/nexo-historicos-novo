import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const base='worker/public/nexo-season-v107/';
const css=readFileSync(base+'season.css','utf8'),src=readFileSync(base+'season.js','utf8');
const cat=JSON.parse(readFileSync(base+'themes.json','utf8'));
const docClass=(classes='')=>{let data=new Set(classes.split(/\s+/).filter(Boolean));return{contains:n=>data.has(n),add:n=>data.add(n),remove:(...n)=>n.forEach(x=>data.delete(x)),toggle:(n,v)=>v?data.add(n):data.delete(n)}};
function fixture(){
 let root={dataset:{},style:{setProperty(){}}},nodes=[];
 function make(tag){
  const e={tag,className:'',children:[],dataset:{},style:{props:{},setProperty(k,v){this.props[k]=v;}},attrs:{},classList:docClass(),isConnected:true,hidden:false,append(...xs){for(const x of xs){x.parent=this;this.children.push(x);}},prepend(x){x.parent=this;this.children.unshift(x);},remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);},setAttribute(k,v){this.attrs[k]=v;},querySelector(q){return this.children.find(x=>q.includes('.nx107-banner')&&x.className==='nx107-banner')||null;}};
  nodes.push(e);return e;
 }
 const body=make('body'),main=make('main');body.append(main);
 const doc={documentElement:root,body,currentScript:{},hidden:false,readyState:'loading',addEventListener(){},getElementById(){return null;},querySelector(q){return q==='main,[role=main]'?main:null;},querySelectorAll(q){return nodes.filter(e=>e.isConnected&&q.split(',').some(p=>p.startsWith('.')&&e.className.split(' ').includes(p.slice(1))));},createElement:make};
 let reply={mode:'none',revision:0,ok:true},requests=[];
 const ctx={document:doc,location:{pathname:'/historicos.html'},window:{},AbortController,setTimeout,clearTimeout,fetch:async(path,opts)=>{requests.push({path,opts});return{ok:true,json:async()=>reply}}};
 runInNewContext(src.replace(/\}\)\(\);\s*$/, "globalThis.t={apply,refresh,scene:()=>overlay,configure(v){catalog=v;},mode:()=>mode};})();"),ctx);
 ctx.t.configure(cat);
 return{...ctx.t,root,body,main,requests,reply(v){reply=v;}};
}
test('V182 existing manual mode only; no calendar, additional selector or write request',async()=>{
 const f=fixture();await f.refresh();assert.equal(f.mode(),'none');assert.equal(f.scene(),null);
 f.reply({ok:true,mode:'natal',revision:1});await f.refresh();assert.equal(f.mode(),'natal');assert.equal(f.root.dataset.nx107,'natal');
 const old=f.scene(),snow=old.children.find(x=>x.className==='nx182-snow');assert.equal(snow.children.length,36);assert.equal(snow.attrs['aria-hidden'],'true');
 assert.ok(snow.children.every(x=>x.style.props['--nx182-crystal'].includes('natal-v182-floco-')));
 // Repeated polls and the same configured revision do not recreate a layer.
 await f.refresh();assert.equal(f.scene(),old);assert.equal(old.children.filter(x=>x.className==='nx182-snow').length,1);
 f.reply({ok:true,mode:'none',revision:0});await f.refresh();assert.equal(f.mode(),'natal');
 f.reply({ok:true,mode:'inverno',revision:2});await f.refresh();assert.equal(f.mode(),'inverno');assert.equal(old.isConnected,false);assert.ok(!f.scene().children.some(x=>x.className==='nx182-snow'));
 f.reply({ok:true,mode:'none',revision:3});await f.refresh();assert.equal(f.scene(),null);assert.equal(f.root.dataset.nx107,'none');
 assert.ok(f.requests.every(r=>r.path==='/api/public/season-v105'&&!r.opts.method&&r.opts.cache==='no-store'));
 assert.doesNotMatch(src,/new Date\(|Date\.now\(|localStorage|Math\.random/);
});
test('V182 scoped art applies to correct class only, with pointer safety and reduced motion',()=>{
 const block=css.slice(css.indexOf('/* V182 NEXO Natal'));
 assert.match(block,/html\[data-nx107=natal\].*#n67-brand/);
 const white=readFileSync('worker/public/nexo-visual-v186.css','utf8');
 assert.match(white,/\.n67-stone-tile\.n67-stone-white/);
 assert.doesNotMatch(block,/\.n67-stone-white[^{}]*::after/);
 assert.match(block,/pointer-events:none!important/);
 assert.match(block,/prefers-reduced-motion:reduce/);
 assert.match(block,/animation:none!important/);
 assert.doesNotMatch(block,/\.n67-stone-orange|\.n67-stone-black|\.nx129-stone/);
 assert.doesNotMatch(block,/background-color\s*:/);
 for(const p of ['gorro','floco-1','floco-2','floco-3']){
  const f=readFileSync(base+'premium/natal-v182-'+p+'.png');assert.equal(f.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(f[25],6,'PNG RGBA');
 }
});
test('V182 themed pages use latest decoration once; no duplicate Christmas mode',()=>{
 assert.equal(cat.natal.label,'Natal');
 const files=readdirSync('worker/public').filter(p=>p.endsWith('.html'));
 let count=0;
 for(const p of files){
  const h=readFileSync('worker/public/'+p,'utf8');if(!h.includes('nexo-season-v107/season.js?'))continue;
  count++;assert.equal((h.match(/\/nexo-season-v107\/season\.js\?/g)||[]).length,1,p);
  assert.match(h,/\/nexo-season-v107\/season\.js\?v=109(?:&nx172=1)?&nx182=1"/,p);
  assert.match(h,/\/nexo-season-v107\/season\.css\?v=109&nx182=1&nx186=1"/,p);
 }
 assert.ok(count>=20);
});
