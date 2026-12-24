import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('V193 loja de membros sem navegação ADM e administração em página própria',()=>{
 const member=read('apps/nexo-vendas/public/index.html'),admin=read('apps/nexo-vendas/public/adm/index.html'),mjs=read('apps/nexo-vendas/public/app.js'),ajs=read('apps/nexo-vendas/public/adm/adm.js');
 assert.match(member,/data-area="member"/);assert.match(admin,/data-area="admin"/);
 assert.doesNotMatch(member,/data-page="admin"|\/adm\/|Painel ADM/);
 assert.doesNotMatch(mjs,/\/admin\/login|\/admin\/data|\/admin\/manual/);
 assert.match(ajs,/\/admin\/login/);assert.match(ajs,/\/admin\/import-groups/);
 assert.match(ajs,/\/admin\/me/);
 assert.match(member,/Não é o site oficial da Blaze/);
 assert.match(read('worker/public/adm.html'),/href="https:\/\/nexo-vendas\.nexopro\.workers\.dev\/adm\/"/);
 assert.match(read('worker/public/nexo-vendas-grupos-v192.js'),/SALES\+'\/adm\/'/);
});
test('V193 logo fornecida tem PNG válido e os três temas usam controles funcionais',()=>{
 for(const page of ['index.html','adm/index.html']){
 const h=read('apps/nexo-vendas/public/'+page);assert.match(h,/src="\/blaze-logo\.png"/);for(const theme of ['red','green','white'])assert.ok(h.includes('data-theme-choice="'+theme+'"'));
 }
 const img=readFileSync(new URL('../apps/nexo-vendas/public/blaze-logo.png',import.meta.url));
 assert.equal(img.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const css=read('apps/nexo-vendas/public/style.css');assert.match(css,/data-theme=green/);assert.match(css,/data-theme=white/);assert.match(read('apps/nexo-vendas/public/theme.js'),/localStorage.setItem/);
});
