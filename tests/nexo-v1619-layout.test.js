import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';
const read=n=>readFileSync('worker/public/'+n,'utf8');
test('V8.1: abertura direta, botao acessivel, aviso legal e manifesto',()=>{
 // NEXO V8.1: verifica o visual ativo e a transferência do conteúdo legal.
 const h=read('historicos.html'),c=read('nexo-ui-v7.css'),manual=read('nexo-manual.html');
 assert.doesNotMatch(h,/<div\b[^>]*\bid="nx141-launch"/);assert.doesNotMatch(h,/<script\b[^>]*nexo-v1615-launch\.js/);
 assert.doesNotMatch(h,/data-src="\/nexo-v135-splash\.webp"/);assert.match(h,/NEXO_NO_OLD_SPLASH_V8/);
 assert.match(c,/#nx141-launch,#n67-splash\{display:none!important;visibility:hidden!important;pointer-events:none!important\}/);
 assert.match(c,/nxv7-blitz:active/);assert.match(c,/nxv7-blitz:focus-visible/);assert.match(c,/prefers-reduced-motion/);assert.match(c,/nexo-v144-stones\.webp/);
 assert.match(h,/nexo-install-v8\.js/);assert.match(c,/\.nxv8-install-grid/);
 assert(h.indexOf('class="nxv8-legal"')>h.indexOf('id="nx158-platforms"'));assert.match(h,/18\+/);assert.match(h,/nexo-manual\.html#nx1619-legal-title/);assert.doesNotMatch(h,/<section class="nx1619-legal"/);
 assert.match(manual,/id="nx1619-legal-title"/);assert.match(manual,/1\.394/);assert.match(manual,/13\.709/);assert.match(manual,/gov\.br\/fazenda/);assert.doesNotMatch(h,/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/);
 const m=JSON.parse(read('nexo-pro.webmanifest'));assert.equal(m.id,'/historicos.html');assert.equal(m.start_url,'/historicos.html');assert.equal(m.name,'HISTÓRICO BLITZ');assert.equal(m.icons.length,3);
 for(const icon of m.icons){assert(existsSync('worker/public'+icon.src));const b=readFileSync('worker/public'+icon.src);const n=Number(icon.sizes.split('x')[0]);assert.equal(b.readUInt32BE(16),n);assert.equal(b.readUInt32BE(20),n);}
});
