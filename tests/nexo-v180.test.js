import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
function lib(n){const module={exports:{}};runInNewContext(read(n),{module});return module.exports;}
const H=lib('nexo-history-order-v180.js'),S=lib('nexo-white-show-v180.js');
const row=(id,t,seq,number=4)=>({id,minute_epoch:t,seq,number});
const ids=a=>Array.from(a,r=>r.id);
test('V180 newest first before truncation, numerical seq, fixed order when source reverses, immutable input',()=>{
 const a=[row('a',100,1),row('b',160,'9'),row('c',160,'10'),row('d',220,11)];
 assert.deepEqual(ids(H.order(a)),['d','c','b','a']);assert.deepEqual(ids(H.order(a.slice().reverse())),['d','c','b','a']);assert.deepEqual(ids(a),['a','b','c','d']);
 const ties=[row('z',100,null),row('a',100,null)];assert.deepEqual(ids(H.order(ties)),ids(H.order(ties.slice().reverse())));
});
test('V180 no stale snapshot replaces newer, no effect on first sample, repeat, older or unprovable tie',()=>{
 const a=row('a',100,1),b=row('b',100,2,0),c=row('c',160,3,0);
 assert.equal(H.stale(b,[a]),true);assert.equal(H.stale(b,[]),true);assert.equal(H.stale(b,[c]),false);
 assert.equal(H.newHead(null,[c]),false);assert.equal(H.newHead(b,[b]),false);assert.equal(H.newHead(b,[a]),false);
 assert.equal(H.newHead(a,[b]),true);assert.equal(H.newHead(b,[c]),true);assert.equal(H.newHead(row('x',100,null),[row('y',100,null,0)]),false);
});
function virtualHost(){
 let nodes=[],created=0,moves=0,removes=0;
 const host={get children(){return nodes},get firstElementChild(){return nodes[0]||null},insertBefore(el,target){moves++;const i=nodes.indexOf(el);if(i>=0)nodes.splice(i,1);const j=target?nodes.indexOf(target):nodes.length;nodes.splice(j<0?nodes.length:j,0,el);}};
 const make=r=>{created++;const el={dataset:{},id:r.id,classList:{contains:()=>false},get nextElementSibling(){return nodes[nodes.indexOf(el)+1]||null},remove(){removes++;nodes.splice(nodes.indexOf(el),1)}};return el;};
 return {host,make,stats:()=>({created,moves,removes})};
}
test('V180 stable incremental grid, no rebuild when source flips, exact new position and preserved old node',()=>{
 const v=virtualHost(),a=row('a',100,1),b=row('b',160,2),c=row('c',220,3);
 H.reconcile(v.host,H.order([a,b]),v.make,()=>{},'blitz');const ref=v.host.children[0],before=v.stats();
 H.reconcile(v.host,H.order([b,a]),v.make,()=>{},'blitz');assert.deepEqual(v.stats(),before);
 H.reconcile(v.host,H.order([a,c,b]),v.make,()=>{},'blitz');assert.deepEqual(Array.from(v.host.children,e=>e.id),['c','b','a']);assert.equal(v.host.children[1],ref);assert.equal(v.stats().created,3);assert.equal(v.stats().moves,before.moves+1);
 H.reconcile(v.host,H.order([c,b]),v.make,()=>{},'blitz');assert.deepEqual(Array.from(v.host.children,e=>e.id),['c','b']);assert.equal(v.stats().removes,1);
});
test('V180 one musical cue of six seconds, finite limited samples, audible musical phrase and fading tail',()=>{
 let seed=47;const x=S.pcm(16000,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));assert.equal(x.length,96000);assert.equal(S.DURATION,6);assert.ok(x.every(a=>Number.isFinite(a)&&Math.abs(a)<=.501));const rms=(a,b)=>Math.sqrt(x.slice(a*16000,b*16000).reduce((r,v)=>r+v*v,0)/((b-a)*16000));assert.ok(rms(1,4)>.025);assert.ok(rms(5.9,6)<rms(1,4));assert.deepEqual(Array.from(S.BURSTS),[.5,1.5,2.5,3.5,4.5,5]);
});
test('V180 active page has one new show, no legacy Royal script, no mutation-based replay',()=>{
 const p=read('historicos.html'),pro=read('nexo-pro-v180.js'),h=read('nexo-v67.js'),sw=read('nexo-pro-sw.js');
 assert.equal((p.match(/src="\/nexo-pro-v180\.js/g)||[]).length,1);
 assert.equal((p.match(/src="\/nexo-white-show-v180\.js/g)||[]).length,1);
 assert.doesNotMatch(p,/src="\/nexo-(?:firework-v169|pro)\.js/);assert.doesNotMatch(pro,/Efeito Royal|nx103WhiteEffect|nx105FireworkPCM/);
 assert.match(pro,/nexo:white-confirmed-v180/);assert.match(h,/NX180\.newHead/);assert.match(h,/nx180LiveHead=null/);assert.match(h,/dataset\.nx104Scope==='live'/);assert.match(h,/NX180\.reconcile/);assert.match(sw,/history-order\|white-show\|pro/);
});
test('V180 animation has one finite layer, no interaction and reduced motion',()=>{
 const s=read('nexo-white-show-v180.js');assert.match(s,/pointer-events:none/);assert.match(s,/elapsed>=DURATION/);assert.match(s,/prefers-reduced-motion/);assert.match(s,/holder\.remove/);assert.match(s,/BURSTS\[next\]/);
});
test('V180 bundled wav is original 6-second PCM, no synthesis during live render',()=>{
 const b=readFileSync('worker/public/nexo-white-show-v180.wav');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');assert.equal(b.readUInt32LE(24),24000);assert.equal(b.readUInt32LE(40),288000);assert.equal(b.length,288044);
 const live=read('nexo-white-show-v180.js').split('function start(win,')[1];assert.doesNotMatch(live,/pcm\(audio\.sampleRate/);assert.match(live,/source.buffer=audioBuffer/);
});
test('V180 show stops after 6s, cancels frames, removes exactly one overlay',()=>{
 let next=0,queue=new Map(),count=0,removed=0,ended=0;const ctx={setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},arc(){}};
 const element=()=>({style:{},isConnected:true,setAttribute(){},append(){},getContext:()=>ctx,remove(){if(this.isConnected)removed++;this.isConnected=false;}});
 const doc={hidden:false,createElement:element,body:{append(){count++;}}};const w={document:doc,innerWidth:360,innerHeight:700,devicePixelRatio:1,performance:{now:()=>0},matchMedia:()=>({matches:false}),addEventListener(){},removeEventListener(){},requestAnimationFrame:f=>{queue.set(++next,f);return next;},cancelAnimationFrame:i=>queue.delete(i)};
 const show=S.start(w,{onEnd:()=>ended++});assert.ok(show);assert.equal(count,1);for(let t=0;t<=6100;t+=50){const callbacks=[...queue.values()];queue.clear();callbacks.forEach(f=>f(t));}assert.equal(removed,1);assert.equal(ended,1);assert.equal(queue.size,0);show.stop();assert.equal(ended,1);
 w.matchMedia=()=>({matches:true});assert.equal(S.start(w),null);
});
