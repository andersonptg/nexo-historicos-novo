import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V161.9: indicador circular, fundo adaptativo, botao compacto e rodape legal',()=>{
 const h=read('historicos.html'),c=read('nexo-v1619-layout.css'),j=read('nexo-v1615-launch.js');
 assert.match(h,/class="nx141-progress nx1619-progress"/);assert.match(h,/class="nx1619-ring" data-nx141-fill role="progressbar"/);assert.match(h,/data-nx141-percent>0%/);assert.match(j,/DURATION=12000/);assert.match(j,/ready\?100:99/);assert.match(j,/count\(\)===4/);assert.match(j,/setProperty\('--nx-progress',p\+'%'\)/);
 assert.match(c,/center\/cover no-repeat/);assert.match(c,/100dvh/);assert.match(c,/conic-gradient/);assert.match(c,/prefers-reduced-motion/);assert.match(c,/max-width:440px/);assert.match(c,/nx1618-compact:active/);assert.match(c,/nx1618-compact:focus-visible/);
 assert(h.indexOf('class="nx1619-legal"')>h.indexOf('id="nx158-platforms"'));assert.match(h,/1\.394/);assert.match(h,/13\.709/);assert.match(h,/gov\.br\/fazenda/);assert.doesNotMatch(h,/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/);
 const m=JSON.parse(read('nexo-pro.webmanifest'));assert.equal(m.id,'/historicos.html');assert.equal(m.start_url,'/historicos.html');assert.equal(m.name,'HISTÓRICO BLITZ');assert.equal(m.icons.length,3);
 for(const icon of m.icons){assert(existsSync('worker/public'+icon.src));const b=readFileSync('worker/public'+icon.src);const n=Number(icon.sizes.split('x')[0]);assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);}
});
