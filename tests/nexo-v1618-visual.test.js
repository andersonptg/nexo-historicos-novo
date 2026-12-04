import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V161.8: decorative splash cycles in 5.3s, decelerates, all 15 targets possible',()=>{
 const module={exports:{}};runInNewContext(read('nexo-v1618-reel.js'),{module});const m=module.exports;
 const original={exports:{}};runInNewContext(read('nexo-v144-card.js'),{module:original});
 assert.deepEqual(Array.from(m.ORDER),Array.from(original.exports.ORDER));assert.equal(m.CYCLE,5300);assert.equal(m.HOLD,3000);assert.equal(m.CYCLE-m.SPIN,3000);
 for(let i=0;i<15;i++)for(let j=0;j<15;j++){
  const r=m.plan(i,()=> (j+.5)/15);assert.equal(r.target,j);assert.equal(m.mod(m.position(i,r,m.SPIN)),j);assert.equal(m.position(i,r,0),i);assert.equal(m.position(i,r,m.CYCLE),m.position(i,r,m.SPIN));
  assert(m.position(i,r,m.SPIN/4)-i>m.position(i,r,m.SPIN)-m.position(i,r,3*m.SPIN/4));
 }
 const launch=read('nexo-v1615-launch.js');assert.match(launch,/DURATION=12000/);assert.match(launch,/NexoReel1618\.start\(reel\)/);assert.match(launch,/stopReel\(\)/);
 assert.match(read('nexo-v1615-launch.css'),/nx1618-reel.*animation:none/);
 assert.match(read('nexo-v144-card.js'),/nexo-v1618-blitz\.webp/);assert.match(read('nexo-v144-card.css'),/max-width:560px/);assert(existsSync('worker/public/nexo-v1618-blitz.webp'));
 const html=read('historicos.html');assert.match(html,/nexo-v1618-reel\.js/);assert.match(html,/nexo-v1615-launch\.js/);
 assert.doesNotMatch(read('nexo-v1618-reel.js'),/\bfetch\s*\(|XMLHttpRequest|\/api\//);
});
