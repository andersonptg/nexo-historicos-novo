import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('V194 atalho ADM de vendas nas quatro páginas administrativas, sem botão ADM na vitrine',()=>{
 for(const p of ['adm.html','brabet-cores.html','branco-vip.html','brabet-branco.html']){const h=read('worker/public/'+p);assert.match(h,/nexo-vendas-grupos-v192\.js\?v=194/);assert.match(h,/nexo-vendas-dock-v194\.css/)}
 const j=read('worker/public/nexo-vendas-grupos-v192.js');assert.match(j,/get\('\/api\/adm\/me'\)/);assert.match(j,/nx194-sales-dock-item/);assert.match(j,/NX194_SYNC_REQUEST/);
 const h=read('apps/nexo-vendas/public/index.html');assert.match(h,/data-page="grupos"/);assert.doesNotMatch(h,/data-page="admin"|\/adm\//);
});
test('V194 vitrine com capa, interruptores e seletor de imagem; conexão não habilita guardião',()=>{
 const j=read('apps/nexo-vendas/public/adm/adm.js');assert.match(j,/role="switch"/);assert.match(j,/Buscar grupos do NEXO/);assert.match(j,/type="file" accept="image\/png,image\/jpeg,image\/webp"/);assert.match(j,/compressCover/);
 const worker=read('apps/nexo-vendas/src/worker.js');assert.match(worker,/group-connection/);assert.match(worker,/group-card/);assert.doesNotMatch(worker,/setWebhook/);
});
