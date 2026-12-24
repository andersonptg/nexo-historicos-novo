import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('prévia independente: configura promoção, simula compra e cria acesso sem serviços externos',async()=>{
 const window={};runInNewContext(readFileSync(new URL('../preview-demo.js',import.meta.url),'utf8'),{window,Date,Math,JSON});
 const call=window.NEXO_SIM;assert.equal(window.NEXO_DEMO,true);const p=(await call('/public')).products[0];assert.equal(p.amount,5000);
 await call('/admin/login',{password:'demo'});assert.equal((await call('/me')).admin,true);const a=await call('/admin/data');assert.ok(a.groups.length>=2);
 await call('/admin/product',{...a.products[0],group_ids:['g1'],regular:9000,promo:4500});assert.equal((await call('/public')).products[0].amount,4500);
 await call('/demo/connect',{});const o=await call('/orders',{product:'p1',email:'demo@example.invalid',consent:true});assert.equal(o.amount,4500);assert.equal((await call('/orders')).access.length,0);
 await call('/demo/pay',{id:o.id});assert.equal((await call('/orders')).access[0].name,'VIP Branco');assert.equal((await call('/orders')).orders[0].status,'paid');
});
