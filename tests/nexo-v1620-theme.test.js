import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V1620: tema unico no cabecalho, modo espaco ligado ao mesmo controle',()=>{
 const code=read('nexo-pro.js'),space=read('nexo-space-v1.js'),h=read('historicos.html'),c=read('nexo-v1620-theme.css');
 assert.match(code,/theme.id='nx1620-theme'/);assert.match(code,/menu.before\(theme\)/);assert.match(code,/saved\('light',saved\('light'\)/);assert.match(code,/theme.setAttribute\('aria-label',theme.title\)/);
 assert.match(space,/getElementById\('nx1620-theme'\)/);assert.match(space,/direction.after\(button\)/);assert.doesNotMatch(space,/button:nth-child\(2\)/);
 assert.match(h,/nexo-v1620-theme\.css/);assert.match(c,/npro-light/);assert.match(c,/focus-visible/);assert.doesNotMatch(c,/\.n67-stone(?:-tile|-time|-double)?\s*\{/);
});
test('V1620: cada giro retorna ao branco por tres segundos e todas as pedras sao possiveis',()=>{
 const module={exports:{}};runInNewContext(read('nexo-v1618-reel.js'),{module});const m=module.exports;assert.equal(m.HOLD,3000);assert.equal(m.SPIN,4200);assert.equal(m.CYCLE,8050);
 for(let i=0;i<15;i++)for(let j=0;j<15;j++){const r=m.plan(i,()=> (j+.5)/15);for(const t of [4200,4400,5049])assert.equal(m.mod(m.position(i,r,t)),j);for(const t of [5050,7000,8050])assert.equal(m.position(i,r,t),m.WHITE);assert.equal(m.position(i,r,0),i);}
});
