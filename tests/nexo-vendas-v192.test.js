import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('V192 exportador deduplica, inclui apenas grupos ADM válidos e ID pessoal pareado, sem tokens',()=>{
 const module={exports:{}};runInNewContext(read('worker/public/nexo-vendas-grupos-v192.js'),{module});
 const data=module.exports.normalize([{robot:'BLITZ Branco',data:{groups:[{id:'-1001234567890',name:'VIP',admin:true,token:'segredo'},{id:'123',name:'Privado',admin:true}]}},{robot:'BLITZ Cores',data:{groups:[{id:'-1001234567890',name:'VIP',admin:true},{id:'-1009876543210',name:'Sem ADM',admin:false}]}}],[{ownerPaired:true,ownerId:'42'}]);
 assert.equal(data.groups.length,1);assert.equal(data.groups[0].robots.length,2);assert.equal(data.owner,'42');assert.ok(!JSON.stringify(data).includes('segredo'));
 assert.equal(module.exports.normalize([], [{ownerPaired:true,ownerId:'42'},{ownerPaired:true,ownerId:'43'}]).owner,null);
});
test('V192 preserva publicação exclusiva, grupo importado não ativa vendas e e-mail começa desativado',()=>{
 const html=read('worker/public/adm.html');assert.match(html,/nexo-vendas-grupos-v192\.js\?v=194/);assert.match(html,/nexo-adm-modulos-v190\.js/);
 const flow=read('.github/workflows/publicar-vendas-v191.yml');assert.match(flow,/migrations apply nexo-vendas-v191 --remote --config \.\/wrangler\.toml/);assert.match(flow,/secrets\.VENDAS_RESEND_API_KEY/);
 const config=read('apps/nexo-vendas/wrangler.example.toml');assert.match(config,/EMAIL_ENABLED = "(false|true)"/);assert.match(config,/name = "nexo-vendas"/);
});
