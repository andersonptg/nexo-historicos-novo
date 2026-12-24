import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(relative)=>readFileSync(new URL('../'+relative,import.meta.url),'utf8');
test('V191: central de vendas tem um único acesso e mantém os módulos ADM',()=>{
 const html=read('worker/public/adm.html');
 assert.equal((html.match(/id="nx191-vendas"/g)||[]).length,1);
 assert.match(html,/id="page-geral"[^>]*>\s*<div id="nx191-vendas"/);
 assert.match(html,/href="https:\/\/nexo-vendas\.nexopro\.workers\.dev\/adm\/"/);
 assert.match(html,/nexo-vendas-adm-v191\.css\?v=191/);
 for(const id of ['login','login-form','logout','nav','page-geral','page-estrategias','strategy-list']) assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/nexo-adm-modulos-v190\.js/);
 assert.match(read('apps/nexo-vendas/public/adm/index.html'),/https:\/\/nexo-historicos-novo\.nexopro\.workers\.dev\/adm\.html/);
});
test('V191: banco, Worker e deployment são exclusivos de vendas',()=>{
 const conf=read('apps/nexo-vendas/wrangler.example.toml');
 assert.match(conf,/^name = "nexo-vendas"$/m);
 assert.match(conf,/^database_name = "nexo-vendas-v191"$/m);
 assert.match(conf,/^database_id = "SUBSTITUIR_ID_D1"$/m);
 assert.match(conf,/NX_VENDAS_PROJECT = "NEXO_VENDAS_V191"/);
 for(const key of ['SALES_ENABLED','COMMERCE_APPROVED','GUARD_ENABLED']) assert.match(conf,new RegExp('^'+key+' = "(true|false)"$','m'));
 const workflow=read('.github/workflows/publicar-vendas-v191.yml');
 assert.match(workflow,/working-directory: apps\/nexo-vendas/);
 assert.match(workflow,/d1 migrations apply nexo-vendas-v191 --remote/);
 assert.match(workflow,/secrets\.VENDAS_SESSION_SECRET/);
 assert.match(workflow,/secrets\.VENDAS_ADMIN_PASSWORD/);
});
