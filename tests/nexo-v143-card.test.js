import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V143: simulacao decorativa Blitz, ordem, sorteio sem cor repetida, freio e 15s',()=>{
 const module={exports:{}};const code=read('nexo-v143-card.js');runInNewContext(code,{module});const m=module.exports;
 assert.deepEqual(Array.from(m.ORDER),[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13]);assert.equal(m.WAIT,15000);
 for(let i=0;i<15;i++)for(let k=0;k<101;k++){
  const r=m.nextRound(i,()=>k/101);assert.notEqual(m.color(m.ORDER[i]),m.color(m.ORDER[r.target]));assert.equal(m.mod(i+r.travel,15),r.target);assert(r.travel>=60);assert(r.duration>=4200&&r.duration<5200);
 }
 assert.equal(m.ease(0),0);assert.equal(m.ease(1),1);assert(m.ease(.25)>1-m.ease(.75));
 assert.doesNotMatch(code,/\bfetch\s*\(|XMLHttpRequest|\/api\//);assert.match(code,/n67-platform-cards \.n67-platform-card/);assert.match(code,/Simulação/);
 const html=read('historicos.html');assert.match(html,/nexo-v143-card\.js\?v=143/);assert.match(html,/nexo-v143-card\.css\?v=143/);assert.match(html,/nexo-v142-owner\.js/);assert.match(html,/nexo-v141-launch\.js/);
 const sw=read('nexo-pro-sw.js');assert.match(sw,/nexo-pro-public-v143/);assert.match(sw,/nexo-v143-stones\.webp/);
});
