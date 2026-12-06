import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V161.8: decorative reel resets to white for three seconds, all 15 targets possible',()=>{
 const module={exports:{}};runInNewContext(read('nexo-v1618-reel.js'),{module});const m=module.exports;
 const original={exports:{}};runInNewContext(read('nexo-v144-card.js'),{module:original});
 assert.deepEqual(Array.from(m.ORDER),Array.from(original.exports.ORDER));assert.equal(m.CYCLE,8050);assert.equal(m.HOLD,3000);assert.equal(m.CYCLE-m.SPIN-m.RESULT,3000);
 for(let i=0;i<15;i++)for(let j=0;j<15;j++){
  const r=m.plan(i,()=> (j+.5)/15);assert.equal(r.target,j);assert.equal(m.mod(m.position(i,r,m.SPIN)),j);assert.equal(m.position(i,r,0),i);assert.equal(m.position(i,r,m.CYCLE),m.WHITE);assert.equal(m.mod(m.position(i,r,m.SPIN+m.RESULT-1)),j);
  assert(m.position(i,r,m.SPIN/4)-i>m.position(i,r,m.SPIN)-m.position(i,r,3*m.SPIN/4));
 }
 // NEXO V8: roleta original na vitrine, não na abertura.
 assert.match(read('nexo-v144-card.js'),/NexoReel1618\.start\(reel\)/);assert.match(read('nexo-ui-v7.css'),/nexo-v144-stones\.webp/);
 assert.match(read('nexo-v1615-launch.css'),/nx1618-reel.*animation:none/);
 // NEXO V7.1: a vitrine agora usa o botão nativo com roleta decorativa.
 const card=read('nexo-v144-card.js'), ui=read('nexo-ui-v7.css');
 assert.match(card,/NEXO_CARD_V7/);
 assert.match(card,/nxv7-blitz/);
 assert.match(card,/nxv7-reel/);
 assert.match(card,/nxv7-cta/);
 assert.match(card,/ABRIR HISTÓRICO/);
 assert.match(card,/setAttribute\('aria-hidden','true'\)/);
 assert.match(card,/card\.append\(reel,cta\)/);
 assert.doesNotMatch(card,/card\.onclick\s*=/);
 assert.match(ui,/\.nxv7-blitz:active/);
 assert.match(ui,/\.nxv7-blitz:focus-visible/);
 assert.match(ui,/prefers-reduced-motion/);
 assert.match(read('historicos.html'),/nexo-ui-v7\.css/);
 const html=read('historicos.html');assert.match(html,/nexo-v1618-reel\.js/);assert.doesNotMatch(html,/<script[^>]+nexo-v1615-launch\.js/);assert.doesNotMatch(html,/<div id="nx141-launch"/);
 assert.doesNotMatch(read('nexo-v1618-reel.js'),/\bfetch\s*\(|XMLHttpRequest|\/api\//);
});
