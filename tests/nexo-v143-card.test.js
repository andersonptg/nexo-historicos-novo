import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V144: simulacao decorativa Blitz, ordem, sorteio sem cor repetida, freio e 2s',()=>{
 const module={exports:{}};const code=read('nexo-v144-card.js');runInNewContext(code,{module});const m=module.exports;
 assert.deepEqual(Array.from(m.ORDER),[3,12,4,0,11,5,10,6,14,1,8,7,9,2,13]);assert.equal(m.WAIT,2000);
 for(let i=0;i<15;i++)for(let k=0;k<101;k++){
  const r=m.nextRound(i,()=>k/101);assert.notEqual(m.color(m.ORDER[i]),m.color(m.ORDER[r.target]));assert.equal(m.mod(i+r.travel,15),r.target);assert(r.travel>=60);assert(r.duration>=4200&&r.duration<5200);
 }
 assert.equal(m.ease(0),0);assert.equal(m.ease(1),1);assert(m.ease(.25)>1-m.ease(.75));
 assert.doesNotMatch(code,/\bfetch\s*\(|XMLHttpRequest|\/api\//);assert.match(code,/n67-platform-cards \.n67-platform-card/);assert.match(code,/Simulação/);
 const html=read('historicos.html');
 const assets=Array.from(
  html.matchAll(/\b(?:src|href)="([^"]+)"/g),
  m=>new URL(m[1],'https://nexo.invalid')
 );
 for(const file of [
  'nexo-v144-card.js',
  'nexo-v144-card.css',
  'nexo-v145-session.js'
 ]){
  assert.equal(assets.filter(u=>
   u.origin==='https://nexo.invalid' &&
   u.pathname==='/'+file
  ).length,1);
  assert(read(file).length>0);
 }
 const launch=assets.filter(u=>
  u.origin==='https://nexo.invalid' &&
  /^\/nexo-v\d+-launch\.js$/.test(u.pathname)
 );
 // NEXO V8.1: a roleta original pertence ao botão; nenhuma abertura antiga.
 assert.equal(launch.length,0);
 assert.match(code,/NEXO_CARD_V8/);
 assert.match(code,/NexoReel1618\.start\(reel\)/);
 assert.match(code,/nx1615-stone/);
 assert.match(read('nexo-ui-v7.css'),/nexo-v144-stones\.webp/);
 assert.equal(assets.filter(u=>u.origin==='https://nexo.invalid'&&u.pathname==='/nexo-v1618-reel.js').length,1);

 const sw=read('nexo-pro-sw.js');assert.match(sw,/nexo-pro-public-v145/);assert.match(sw,/nexo-v144-stones\.webp/);
});
