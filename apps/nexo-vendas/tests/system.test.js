import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {price,email,mpDecision,infDecision,hmac,mpSignature,sign,verify,validateTelegramJwt,b64,now} from '../src/core.js';
import worker,{settle,active,updateTelegram,cron} from '../src/worker.js';
const origin='https://nexo-vendas.example.com';
function env(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../migrations/0001.sql',import.meta.url),'utf8'));db.exec(readFileSync(new URL('../migrations/0002_v192.sql',import.meta.url),'utf8'));db.exec(readFileSync(new URL('../migrations/0003_v194.sql',import.meta.url),'utf8'));
 const prepare=s=>{const st=db.prepare(s);const bind=(...args)=>({first:async()=>st.get(...args)||null,all:async()=>({results:st.all(...args)}),run:async()=>({meta:st.run(...args)})});return{bind}};
 return {DB:{prepare,batch:async(a)=>{db.exec('BEGIN');try{const r=[];for(const x of a)r.push(await x.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}},db,PUBLIC_URL:origin,SESSION_SECRET:'x'.repeat(40),ADMIN_PASSWORD:'a'.repeat(24),SALES_ENABLED:'false',COMMERCE_APPROVED:'true',SELLER_NAME:'Vendedor teste',SUPPORT_EMAIL:'suporte@example.invalid',TERMS_URL:origin+'/termos',PRIVACY_URL:origin+'/privacidade',GUARD_ENABLED:'false',TG_BOT_TOKEN:'test-token',TG_WEBHOOK_SECRET:'testhook',TG_CLIENT_ID:'1234',TG_CLIENT_SECRET:'client-secret',MP_ACCESS_TOKEN:'test-mp',MP_WEBHOOK_SECRET:'test-signature',MP_COLLECTOR_ID:'123',INFINITE_HANDLE:'example',INFINITE_API_KEY:'test',INFINITE_WEBHOOK_SECRET:'z'.repeat(40),ASSETS:{fetch:()=>new Response('ok')}};
}
function group(e){e.db.prepare("INSERT INTO groups VALUES(?,?,?,?,?)").run('g1','VIP Branco','-1001234567890',1,1)}
function order(e,id='o1',provider='mp',user='42'){e.db.prepare("INSERT INTO orders(id,product_id,title,email,telegram_id,telegram_name,amount,days,group_ids,provider,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(id,'p','VIP','demo@example.invalid',user,'Teste',5000,30,'["g1"]',provider,now());return {...e.db.prepare('SELECT * FROM orders WHERE id=?').get(id)}}
const req=(e,path,opts={})=>worker.fetch(new Request(origin+path,opts),e,{waitUntil:()=>{}});
const post=(e,path,body,headers={})=>req(e,path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
const cookie=async(e,type,more={})=>'nx_'+type+'='+await sign(e.SESSION_SECRET,{type,exp:now()+1000,...more});
test('promoção é calculada no servidor, expira e não aceita preço inventado',()=>{const p={regular:8999,promo:5000,promo_on:1,promo_end:100};assert.equal(price(p,99),5000);assert.equal(price(p,100),8999);assert.equal(price({...p,promo:9999},1),8999);assert.equal(price({...p,promo_on:0},99),8999);assert.equal(email('a@b.com'),true);assert.equal(email('bad'),false)});
test('Mercado Pago: valor, moeda, recebedor, transação de produção e referência obrigatórios',()=>{const o={id:'o',provider:'mp',amount:5000};const p={id:'7',external_reference:'o',live_mode:true,collector_id:123,currency_id:'BRL',transaction_amount:50,status:'approved'};assert.equal(mpDecision(o,p,123),'paid');for(const bad of [{transaction_amount:1},{collector_id:1},{currency_id:'USD'},{live_mode:false},{external_reference:'outro'}])assert.equal(mpDecision(o,{...p,...bad},123),'ignore');assert.equal(mpDecision(o,{...p,status:'pending'},123),'pending');assert.equal(mpDecision({...o,payment_id:'7'},{...p,status:'refunded'},123),'revoked')});
test('InfinitePay: exige confirmação da API e o valor integral',()=>{const o={provider:'infinite',amount:5000};const p={success:true,paid:true,amount:5000,paid_amount:5500};assert.equal(infDecision(o,p),'paid');for(const bad of [{paid:false},{success:false},{amount:4999},{paid_amount:4999}])assert.equal(infDecision(o,{...p,...bad}),'pending')});
test('assinatura webhook Mercado Pago impede alteração da referência',async()=>{const ts='1798062286123',rid='abc',sig=await hmac('secret','id:123;request-id:abc;ts:'+ts+';');const h=new Headers({'x-request-id':rid,'x-signature':'ts='+ts+',v1='+sig});assert.equal(await mpSignature('secret',h,new URL(origin+'/?data.id=123')),true);assert.equal(await mpSignature('secret',h,new URL(origin+'/?data.id=124')),false)});
test('cookie autenticado: expiração, tipo e adulteração',async()=>{const token=await sign('secret',{type:'client',id:'42',exp:100});assert.equal((await verify('secret',token,'client',99)).id,'42');assert.equal(await verify('secret',token,'admin',99),null);assert.equal(await verify('secret',token,'client',100),null);assert.equal(await verify('secret',token+'x','client',99),null)});
test('OIDC verifica assinatura, público, validade e ID numérico do Telegram',async()=>{const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);const jwk=await crypto.subtle.exportKey('jwk',keys.publicKey);jwk.kid='key1';const encode=v=>b64(new TextEncoder().encode(JSON.stringify(v)));const a=encode({alg:'RS256',kid:'key1'});const b=encode({iss:'https://oauth.telegram.org',aud:'1234',sub:'89999999999',id:42,name:'Test',iat:now(),exp:now()+300});const c=b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(a+'.'+b)));assert.deepEqual(await validateTelegramJwt(a+'.'+b+'.'+c,'1234',{keys:[jwk]}),{id:'42',name:'Test'});assert.equal(await validateTelegramJwt(a+'.'+b+'.'+c,'5',{keys:[jwk]}),null);assert.equal(await validateTelegramJwt(a+'.'+b+'.AAAA','1234',{keys:[jwk]}),null)});
test('ADM não acessa sem sessão; CSRF, webhooks falsos e vendas desativadas falham fechados',async()=>{const e=env();assert.equal((await req(e,'/api/admin/data')).status,401);assert.equal((await post(e,'/api/admin/login',{password:e.ADMIN_PASSWORD},{Origin:'https://outro.example'})).status,403);assert.equal((await post(e,'/api/webhooks/telegram',{})).status,401);assert.equal((await post(e,'/api/webhooks/mp',{})).status,401);assert.equal((await post(e,'/api/orders',{},{Cookie:await cookie(e,'client',{id:'42',name:'Test'})})).status,503);const login=await post(e,'/api/admin/login',{password:e.ADMIN_PASSWORD});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);assert.equal((await req(e,'/api/admin/data',{headers:{Cookie:login.headers.get('set-cookie').split(';')[0]}})).status,200)});
test('oferta publica promoção, não expõe ID de grupo, cliente ou detalhes do servidor',async()=>{const e=env();group(e);const h={Cookie:await cookie(e,'admin')};let r=await post(e,'/api/admin/product',{title:'VIP',description:'Acesso',regular:8999,promo:5000,days:30,promo_on:true,provider:'infinite',group_ids:['g1'],enabled:true},h);assert.equal(r.status,200);const p=await (await req(e,'/api/public')).json();assert.equal(p.products[0].amount,5000);assert.equal(p.products[0].available,false);assert.deepEqual(p.products[0].groups,['VIP Branco']);assert.ok(!JSON.stringify(p).includes('-1001234567890'))});
test('pedido idempotente, renovação e revogação de apenas uma compra',async()=>{const e=env();group(e);let o=order(e);await settle(e,o,'1');await settle(e,o,'1');assert.equal(e.db.prepare('SELECT COUNT(*) AS n FROM entitlements').get().n,1);assert.equal(await active(e,'g1','42'),true);const expiry=e.db.prepare('SELECT expires FROM entitlements').get().expires;o=order(e,'o2');await settle(e,o,'2');assert.equal(e.db.prepare('SELECT MAX(expires) AS n FROM entitlements').get().n,expiry+30*86400);e.db.prepare("UPDATE orders SET status='revoked' WHERE id='o1'").run();assert.equal(await active(e,'g1','42'),true);e.db.prepare("UPDATE orders SET status='revoked' WHERE id='o2'").run();assert.equal(await active(e,'g1','42'),false)});
test('pedido de entrada não aceita convite compartilhado e protege somente ID que pagou',async()=>{const e=env();group(e);await settle(e,order(e),'1');e.db.prepare('INSERT INTO invites(id,group_id,telegram_id,url,expires) VALUES(?,?,?,?,?)').run('invite','g1','42','https://t.me/+test',now()+100);
const calls=[],original=globalThis.fetch;globalThis.fetch=async(url,opts)=>{calls.push(url.split('/').pop());return new Response(JSON.stringify({ok:true,result:true}),{headers:{'Content-Type':'application/json'}})};
try{const evt=id=>({chat_join_request:{chat:{id:-1001234567890},from:{id},invite_link:{invite_link:'https://t.me/+test'}}});await updateTelegram(e,evt(77));assert.deepEqual(calls,['declineChatJoinRequest']);calls.length=0;await updateTelegram(e,evt(42));assert.deepEqual(calls,['approveChatJoinRequest','revokeChatInviteLink']);assert.equal(e.db.prepare('SELECT used FROM invites').get().used,1);assert.equal(e.db.prepare('SELECT joined FROM members').get().joined,1)}finally{globalThis.fetch=original}});
test('guardião preserva administradores, não executa remoção no modo observação',async()=>{const e=env();group(e);const calls=[],original=globalThis.fetch;globalThis.fetch=async(url,opts)=>{const m=url.split('/').pop();calls.push(m);return new Response(JSON.stringify({ok:true,result:{status:'administrator'}}),{headers:{'Content-Type':'application/json'}})};
try{const event={chat_member:{chat:{id:-1001234567890},new_chat_member:{status:'member',user:{id:77}}}};await updateTelegram(e,event);assert.deepEqual(calls,[]);e.GUARD_ENABLED='true';await updateTelegram(e,event);assert.deepEqual(calls,['getChatMember']);assert.ok(!calls.includes('banChatMember'))}finally{globalThis.fetch=original}});
test('cliente não consegue listar os pedidos de outro e não gera convite sem acesso',async()=>{const e=env();group(e);await settle(e,order(e),'9');const h={Cookie:await cookie(e,'client',{id:'77',name:'Outro'})};assert.deepEqual((await (await req(e,'/api/orders',{headers:h})).json()).orders,[]);assert.equal((await post(e,'/api/invite',{group:'g1'},h)).status,403)});
test('checkout real é criado somente com preço do banco, identidade e grupo válidos',async()=>{const e=env();e.SALES_ENABLED='true';group(e);e.db.prepare('INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?,?,?)').run('p','VIP Branco','Acesso a grupo privado',8999,5000,null,1,30,'["g1"]','infinite',1);let sent;const orig=globalThis.fetch;globalThis.fetch=async(url,opt)=>{const m=url.split('/').pop();const d=JSON.parse(opt.body);let result;if(m==='getChat')result={type:'supergroup'};else if(m==='getMe')result={id:1};else if(m==='getChatMember')result={status:'administrator',can_invite_users:true,can_restrict_members:true};else if(m==='links'){sent=d;return new Response(JSON.stringify({url:'https://checkout.infinitepay.io/abcd'}))}else throw Error('Unexpected');return new Response(JSON.stringify({ok:true,result}))};
try{const r=await post(e,'/api/orders',{product:'p',amount:1,email:'cliente@example.invalid',consent:true},{Cookie:await cookie(e,'client',{id:'42',name:'Test'})});assert.equal(r.status,200);const x=await r.json();assert.equal(x.amount,5000);assert.equal(sent.items[0].price,5000);assert.equal(sent.options.single_payment,true);assert.equal(e.db.prepare('SELECT status FROM orders').get().status,'pending');assert.equal(await active(e,'g1','42'),false)}finally{globalThis.fetch=orig}});
test('InfinitePay: aviso sozinho não libera, consulta oficial simulada confirma somente o valor esperado',async()=>{const e=env();group(e);order(e,'o1','infinite');let good=false;const orig=globalThis.fetch;globalThis.fetch=async(url,opt)=>{if(url.endsWith('/payment_check'))return new Response(JSON.stringify({success:true,paid:good,amount:5000,paid_amount:5000}));return new Response(JSON.stringify({ok:false}),{status:400})};
try{const path='/api/webhooks/infinite/'+e.INFINITE_WEBHOOK_SECRET,d={order_nsu:'o1',transaction_nsu:'tx',invoice_slug:'slug',paid:true};assert.equal((await post(e,path,d)).status,200);assert.equal(await active(e,'g1','42'),false);good=true;assert.equal((await post(e,path,d)).status,200);assert.equal(await active(e,'g1','42'),true);assert.equal((await post(e,path,d)).status,200);assert.equal(e.db.prepare('SELECT COUNT(*) AS n FROM entitlements').get().n,1)}finally{globalThis.fetch=orig}});
test('checkout Mercado Pago usa BRL e referência imutável; webhook confirmado e contestação revogam',async()=>{const e=env();group(e);e.SALES_ENABLED='true';e.db.prepare('INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?,?,?)').run('p','VIP','Grupo',8999,5000,null,1,30,'["g1"]','mp',1);let reqBody,reference,paymentStatus='approved';const orig=globalThis.fetch;globalThis.fetch=async(url,opt)=>{const m=url.split('/').pop();if(m==='preferences'){reqBody=JSON.parse(opt.body);reference=reqBody.external_reference;return new Response(JSON.stringify({init_point:'https://www.mercadopago.com.br/checkout/xyz'}))}if(m==='999')return new Response(JSON.stringify({id:999,status:paymentStatus,collector_id:123,currency_id:'BRL',live_mode:true,transaction_amount:50,external_reference:reference}));const result=m==='getChat'?{type:'supergroup'}:m==='getMe'?{id:1}:m==='getChatMember'?{status:'administrator',can_invite_users:true,can_restrict_members:true}:true;return new Response(JSON.stringify({ok:true,result}))};
try{const r=await post(e,'/api/orders',{product:'p',amount:1,email:'cliente@example.invalid',consent:true},{Cookie:await cookie(e,'client',{id:'42',name:'Test'})});assert.equal(r.status,200);assert.equal(reqBody.items[0].unit_price,50);assert.equal(reqBody.items[0].currency_id,'BRL');const ts='1798062286123',rid='req',sig=await hmac(e.MP_WEBHOOK_SECRET,'id:999;request-id:req;ts:'+ts+';');const hdr={'x-request-id':rid,'x-signature':'ts='+ts+',v1='+sig};assert.equal((await post(e,'/api/webhooks/mp?data.id=999',{},hdr)).status,200);assert.equal(await active(e,'g1','42'),true);paymentStatus='charged_back';assert.equal((await post(e,'/api/webhooks/mp?data.id=999',{},hdr)).status,200);assert.equal(await active(e,'g1','42'),false)}finally{globalThis.fetch=orig}});
test('revogar compra anterior não deixa prazo não pago acumulado',async()=>{const e=env();group(e);await settle(e,order(e,'a'),'11');await settle(e,order(e,'b'),'12');const before=e.db.prepare("SELECT expires FROM entitlements WHERE order_id='b'").get().expires;e.db.exec('UPDATE orders SET notified=1');const r=await post(e,'/api/admin/revoke',{id:'a',confirm:true,reason:'Estorno confirmado'},{Cookie:await cookie(e,'admin')});assert.equal(r.status,200);const after=e.db.prepare("SELECT expires FROM entitlements WHERE order_id='b'").get().expires;assert.equal(before-after,30*86400);assert.equal(await active(e,'g1','42'),true)});

test('V192 importa grupos sem ativar guardião e preserva grupos existentes, deduplica robôs e guarda só ID de referência',async()=>{
 const e=env();group(e);const h={Cookie:await cookie(e,'admin')};
 const data={confirm:true,owner:'42',groups:[{chat_id:'-1001234567890',name:'Não sobrescrever',robots:['BLITZ Branco','BLITZ Cores']},{chat_id:'-1009876543210',name:'VIP Novo',robots:['BRABET Cores']}]};
 assert.equal((await post(e,'/api/admin/import-groups',data)).status,401);
 assert.equal((await post(e,'/api/admin/import-groups',data,h)).status,200);
 assert.equal((await post(e,'/api/admin/import-groups',data,h)).status,200);
 assert.equal(e.db.prepare('SELECT COUNT(*) n FROM groups').get().n,2);
 assert.equal(e.db.prepare('SELECT COUNT(*) n FROM signal_links').get().n,3);
 assert.equal(e.db.prepare("SELECT name FROM groups WHERE id='g1'").get().name,'VIP Branco');
 const fresh=e.db.prepare("SELECT * FROM groups WHERE chat_id='-1009876543210'").get();assert.equal(fresh.enabled,0);assert.equal(fresh.guard,0);
 assert.equal(e.db.prepare('SELECT telegram_id FROM owner_reference').get().telegram_id,'42');
 assert.equal(await active(e,'g1','42'),false);
});
test('V192 cortesia do ADM não finge compra, dá acesso e revogação não remove compra paga',async()=>{
 const e=env();group(e);const h={Cookie:await cookie(e,'admin')},c={Cookie:await cookie(e,'client',{id:'42',name:'Cliente'})};
 const g={group:'g1',telegram_id:'42',reason:'Convidado',confirm:true};
 assert.equal((await post(e,'/api/admin/manual',g)).status,401);
 assert.equal((await post(e,'/api/admin/manual',g,h)).status,200);
 assert.equal(await active(e,'g1','42'),false);
 assert.equal((await (await req(e,'/api/orders',{headers:c})).json()).access[0].expires,0);
 await settle(e,order(e),'2');
 assert.equal((await post(e,'/api/admin/manual',{...g,revoke:true},h)).status,200);
 assert.equal(await active(e,'g1','42'),true);
});
test('V192 só adição direta de ADM humano com permissão gera cortesia automática',async()=>{
 const e=env();group(e);let calls=[];const orig=globalThis.fetch;
 globalThis.fetch=async(url,opt)=>{calls.push(url.split('/').pop());let body=JSON.parse(opt.body);return new Response(JSON.stringify({ok:true,result:body.user_id===2?{status:'administrator',can_invite_users:true}:{status:'member'}}))};
 const event=(user,actor,extra={})=>({chat_member:{chat:{id:-1001234567890},old_chat_member:{status:'left',user:{id:user}},new_chat_member:{status:'member',user:{id:user}},from:{id:actor,is_bot:false},...extra}});
 try{
  await updateTelegram(e,event(55,2));await updateTelegram(e,event(56,3));await updateTelegram(e,event(57,2,{invite_link:{invite_link:'https://t.me/+test'}}));await updateTelegram(e,event(58,2,{from:{id:2,is_bot:true}}));
  assert.deepEqual(e.db.prepare('SELECT telegram_id FROM manual_access').all().map(x=>x.telegram_id),['55']);
  assert.equal(calls.length,2);
  e.GUARD_ENABLED='true';calls=[];await updateTelegram(e,event(55,2));assert.ok(!calls.includes('banChatMember'));
 }finally{globalThis.fetch=orig}
});
test('V192 e-mail somente depois de pagamento confirmado, link de acesso sem convite compartilhável e envio idempotente',async()=>{
 const e=env();group(e);e.EMAIL_ENABLED='true';e.RESEND_API_KEY='fake';e.EMAIL_FROM='vendas@example.invalid';let calls=[];
 const orig=globalThis.fetch;globalThis.fetch=async(url,opt)=>{assert.equal(url,'https://api.resend.com/emails');calls.push({headers:opt.headers,body:JSON.parse(opt.body)});return new Response(JSON.stringify({id:'accepted-1'}))};
 try{const o=order(e);await cron(e);assert.equal(calls.length,0);await settle(e,o,'123');await settle(e,o,'123');assert.equal(calls.length,1);assert.equal(calls[0].headers['Idempotency-Key'],'nexo-paid-o1');assert.deepEqual(calls[0].body.to,['demo@example.invalid']);assert.match(calls[0].body.text,/#acesso/);assert.ok(!calls[0].body.text.includes('t.me'));assert.equal(e.db.prepare('SELECT state FROM email_notices').get().state,'accepted')}finally{globalThis.fetch=orig}
});
test('V192 falha de e-mail deixa pagamento e acesso intactos, com reenvio controlado',async()=>{
 const e=env();group(e);e.EMAIL_ENABLED='true';e.RESEND_API_KEY='fake';e.EMAIL_FROM='vendas@example.invalid';
 const orig=globalThis.fetch;globalThis.fetch=async()=>new Response('{}',{status:503});
 try{await settle(e,order(e),'12');assert.equal(await active(e,'g1','42'),true);const x=e.db.prepare('SELECT * FROM email_notices').get();assert.equal(x.state,'pending');assert.equal(x.attempts,1);assert.ok(x.next_attempt>now())}finally{globalThis.fetch=orig}
});

test('V193 sessão do ADM tem caminho exclusivo e logout do membro não encerra sessão administrativa',async()=>{
 const e=env();
 const login=await post(e,'/api/admin/login',{password:e.ADMIN_PASSWORD});
 assert.equal(login.status,200);const cookies=login.headers.getSetCookie();assert.match(cookies[0],/Path=\/api\/admin; HttpOnly; Secure; SameSite=Lax/);
 assert.match(cookies[1],/Path=\/;.*Max-Age=0/);
 const h={Cookie:cookies[0].split(';')[0]};
 assert.deepEqual(await (await req(e,'/api/me',{headers:h})).json(),{client:null});
 assert.deepEqual(await (await req(e,'/api/admin/me',{headers:h})).json(),{admin:true});
 assert.deepEqual(await (await req(e,'/api/admin/me')).json(),{admin:false});
 assert.equal((await req(e,'/api/admin/data')).status,401);
 const logout=await post(e,'/api/logout',{},h);assert.match(logout.headers.get('Set-Cookie'),/^nx_client=/);assert.ok(!logout.headers.get('Set-Cookie').includes('nx_admin'));
 const a=await post(e,'/api/admin/logout',{},h);assert.ok(a.headers.getSetCookie().every(x=>x.startsWith('nx_admin=')));
 assert.equal((await req(e,'/adm')).headers.get('Location'),'/adm/');
});

test('V194 vitrine e capa são independentes da conexão, sem expor IDs Telegram',async()=>{
 const e=env();group(e);const h={Cookie:await cookie(e,'admin')};
 const data={id:'g1',listed:true,description:'Acesso VIP',photo:'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoIAAgAAUAmJaQAA3AA/vz0AAA='};
 assert.equal((await post(e,'/api/admin/group-card',data)).status,401);
 assert.equal((await post(e,'/api/admin/group-card',data,h)).status,200);
 let pub=await (await req(e,'/api/public')).json();assert.equal(pub.groups.length,1);assert.equal(pub.groups[0].name,'VIP Branco');assert.ok(!JSON.stringify(pub).includes('-1001234567890'));assert.match(pub.groups[0].photo,/^\/api\/group-photo\/g1/);
 const img=await req(e,pub.groups[0].photo);assert.equal(img.status,200);assert.equal(img.headers.get('Content-Type'),'image/webp');assert.equal(new TextDecoder().decode((await img.arrayBuffer()).slice(0,4)),'RIFF');
 assert.equal((await post(e,'/api/admin/group-card',{id:'g1',photo:'data:image/svg+xml;base64,abc'},h)).status,400);
 assert.equal((await post(e,'/api/admin/group-card',{id:'g1',listed:false},h)).status,200);
 pub=await (await req(e,'/api/public')).json();assert.equal(pub.groups.length,0);assert.equal((await req(e,'/api/group-photo/g1')).status,404);assert.equal((await req(e,'/api/admin/group-photo/g1')).status,401);assert.equal((await req(e,'/api/admin/group-photo/g1',{headers:h})).status,200);
 assert.equal(e.db.prepare("SELECT enabled FROM groups WHERE id='g1'").get().enabled,1);
});
test('V194 conexão exige guardião privado, permissões e webhook correto; sem alterar sinais',async()=>{
 const e=env();group(e);e.db.exec("UPDATE groups SET enabled=0");const h={Cookie:await cookie(e,'admin')};const orig=globalThis.fetch;let valid=false,calls=[];
 globalThis.fetch=async(url,opt)=>{const m=url.split('/').pop();calls.push(m);const result=m==='getChat'?{type:'supergroup',title:'VIP Branco'}:m==='getMe'?{id:1}:m==='getChatMember'?{status:'administrator',can_invite_users:true,can_restrict_members:true}:m==='getWebhookInfo'?{url:valid?origin+'/api/webhooks/telegram':'https://outro.example/webhook',allowed_updates:['chat_join_request','chat_member']}:null;assert.ok(result);return new Response(JSON.stringify({ok:true,result}))};
 try{assert.equal((await post(e,'/api/admin/group-connection',{id:'g1',enabled:true},h)).status,409);assert.equal(e.db.prepare('SELECT enabled FROM groups').get().enabled,0);valid=true;assert.equal((await post(e,'/api/admin/group-connection',{id:'g1',enabled:true},h)).status,200);assert.equal(e.db.prepare('SELECT enabled FROM groups').get().enabled,1);assert.ok(!calls.includes('setWebhook'));await settle(e,order(e),'777');assert.equal((await post(e,'/api/admin/group-connection',{id:'g1',enabled:false},h)).status,409)}finally{globalThis.fetch=orig}
});

test('V195 confirmação da gravação, revisão nova e substituição da capa sem alterar vitrine',async()=>{
 const e=env();group(e);const h={Cookie:await cookie(e,'admin')};
 const photo='data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoIAAgAAUAmJaQAA3AA/vz0AAA=';
 const r1=await (await post(e,'/api/admin/group-card',{id:'g1',listed:true,photo},h)).json();
 assert.equal(r1.has_photo,true);assert.ok(r1.updated>1e12);
 const r2=await (await post(e,'/api/admin/group-card',{id:'g1',photo},h)).json();
 assert.equal(r2.has_photo,true);assert.ok(r2.updated>r1.updated);
 const pub=await (await req(e,'/api/public')).json();assert.equal(pub.groups[0].photo,'/api/group-photo/g1?v='+r2.updated);
 const img=await req(e,'/api/admin/group-photo/g1?v='+r2.updated,{headers:h});assert.equal(img.status,200);assert.equal(img.headers.get('Content-Type'),'image/webp');assert.equal(img.headers.get('Cache-Control'),'no-store');assert.ok((await img.arrayBuffer()).byteLength>0);
 const r3=await (await post(e,'/api/admin/group-card',{id:'g1',photo:null},h)).json();assert.equal(r3.has_photo,false);assert.ok(r3.updated>r2.updated);
 const last=await (await req(e,'/api/public')).json();assert.equal(last.groups[0].photo,null);
});

test('V196 diagnóstico indica etapa e HTTP sem expor token, nunca liga se Telegram falhar',async()=>{
 const e=env();group(e);e.db.exec('UPDATE groups SET enabled=0');const h={Cookie:await cookie(e,'admin')};const orig=globalThis.fetch;
 try{
  for(const failAt of ['getMe','getChat','getChatMember','getWebhookInfo']){
   globalThis.fetch=async(url)=>{const m=url.split('/').pop();if(m===failAt)return new Response('detalhe privado '+e.TG_BOT_TOKEN,{status:403});const result=m==='getMe'?{id:1}:m==='getChat'?{type:'supergroup'}:m==='getChatMember'?{status:'administrator',can_invite_users:true,can_restrict_members:true}:{url:origin+'/api/webhooks/telegram',allowed_updates:['chat_join_request','chat_member']};return new Response(JSON.stringify({ok:true,result}))};
   const r=await post(e,'/api/admin/group-connection',{id:'g1'},h);const d=await r.json();assert.equal(d.step,failAt);assert.equal(d.reason,'Telegram '+failAt+': HTTP 403');assert.ok(!JSON.stringify(d).includes(e.TG_BOT_TOKEN));
   assert.equal((await post(e,'/api/admin/group-connection',{id:'g1',enabled:true},h)).status,409);assert.equal(e.db.prepare('SELECT enabled FROM groups').get().enabled,0);
  }
  globalThis.fetch=async()=>{throw Error('URL com segredo '+e.TG_BOT_TOKEN)};
  let d=await (await post(e,'/api/admin/group-connection',{id:'g1'},h)).json();assert.equal(d.reason,'Telegram getMe: falha de rede');assert.ok(!JSON.stringify(d).includes(e.TG_BOT_TOKEN));
  globalThis.fetch=async()=>new Response('invalid json');d=await (await post(e,'/api/admin/group-connection',{id:'g1'},h)).json();assert.equal(d.reason,'Telegram getMe: resposta inválida');
 }finally{globalThis.fetch=orig}
});

test('V197 compatibilidade Cloudflare: todas as consultas Telegram usam manual e rejeitam redirecionamento',async()=>{
 const e=env();group(e);e.db.exec('UPDATE groups SET enabled=0');const h={Cookie:await cookie(e,'admin')};const orig=globalThis.fetch;
 let calls=[];
 try{
  globalThis.fetch=async(url,opt)=>{
   assert.equal(opt.redirect,'manual');const m=url.split('/').pop();calls.push(m);
   const result=m==='getMe'?{id:1}:m==='getChat'?{type:'supergroup'}:m==='getChatMember'?{status:'administrator',can_invite_users:true,can_restrict_members:true}:{url:origin+'/api/webhooks/telegram',allowed_updates:['chat_join_request','chat_member']};
   return new Response(JSON.stringify({ok:true,result}));
  };
  let r=await post(e,'/api/admin/group-connection',{id:'g1',enabled:true},h);assert.equal(r.status,200);assert.deepEqual(calls,['getMe','getChat','getChatMember','getWebhookInfo']);
  e.db.exec('UPDATE groups SET enabled=0');calls=[];
  globalThis.fetch=async(url,opt)=>{assert.equal(opt.redirect,'manual');calls.push(url.split('/').pop());return new Response(null,{status:302,headers:{Location:'https://example.invalid/redirect'}})};
  r=await post(e,'/api/admin/group-connection',{id:'g1',enabled:true},h);assert.equal(r.status,409);
  assert.equal((await r.json()).error,'Telegram getMe: HTTP 302');assert.deepEqual(calls,['getMe']);assert.equal(e.db.prepare('SELECT enabled FROM groups').get().enabled,0);
 }finally{globalThis.fetch=orig}
});
test('V197 provedores também não seguem redirecionamentos com credenciais',async()=>{
 const e=env();order(e,'o1','infinite');const orig=globalThis.fetch;let calls=0;
 try{
  globalThis.fetch=async(url,opt)=>{calls++;assert.equal(opt.redirect,'manual');return new Response(null,{status:302,headers:{Location:'https://example.invalid/redirect'}})};
  const h={Cookie:await cookie(e,'client',{id:'42',name:'Test'})};
  const r=await post(e,'/api/orders/check',{order:'o1',payment_id:'123',transaction_nsu:'nsu',slug:'slug'},h);
  assert.ok(calls>=1);assert.equal(calls,1);assert.notEqual(e.db.prepare("SELECT status FROM orders WHERE id='o1'").get().status,'paid');
 }finally{globalThis.fetch=orig}
});

test('V198 editor único grava foto JPEG, descrição e preço atomicamente sem tocar convites',async()=>{
 const e=env();group(e);const h={Cookie:await cookie(e,'admin')};
 const photo='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAASACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDyaiiiuE/QAooooAKKKKACiiigD//Z';
 const saved={id:'g1',name:'VIP Branco atualizado',description:'Descrição VIP',listed:true,photo,plan:{title:'Mensal VIP',regular:8999,promo:5000,promo_on:true,days:30,provider:'mp',enabled:true}};
 assert.equal((await post(e,'/api/admin/group-offer',saved)).status,401);
 const r=await post(e,'/api/admin/group-offer',saved,h);assert.equal(r.status,200);const j=await r.json();assert.equal(j.has_photo,true);
 assert.equal(e.db.prepare('SELECT enabled FROM groups').get().enabled,1);assert.equal(e.db.prepare('SELECT guard FROM groups').get().guard,1);
 const pub=await (await req(e,'/api/public')).json();assert.equal(pub.groups[0].plans[0].amount,5000);assert.equal(pub.groups[0].plans[0].available,false);
 const img=await req(e,pub.groups[0].photo);assert.equal(img.headers.get('Content-Type'),'image/jpeg');assert.deepEqual(new Uint8Array(await img.arrayBuffer()),Uint8Array.from(atob(photo.split(',')[1]),c=>c.charCodeAt(0)));
 const prior=e.db.prepare('SELECT * FROM group_cards').get();assert.equal((await post(e,'/api/admin/group-offer',{...saved,name:'Não gravar',photo:null,plan:{...saved.plan,regular:1}},h)).status,400);assert.deepEqual(e.db.prepare('SELECT * FROM group_cards').get(),prior);
 const repeat=await post(e,'/api/admin/group-offer',saved,h);assert.equal(repeat.status,200);assert.equal(e.db.prepare('SELECT COUNT(*) n FROM products').get().n,1);
 assert.equal((await post(e,'/api/admin/group-offer',{...saved,listed:false},h)).status,200);const hidden=await (await req(e,'/api/public')).json();assert.equal(hidden.groups.length,0);assert.equal(hidden.products.length,0);
});
test('V198 sandbox Mercado Pago não cria pedido real nem libera acesso; conta recebedora precisa conferir',async()=>{
 const e=env();group(e);e.MP_TEST_TOKEN='test-sandbox';const h={Cookie:await cookie(e,'admin')};const orig=globalThis.fetch;let good=true;
 globalThis.fetch=async(url,opt)=>{if(url.endsWith('/users/me'))return new Response(JSON.stringify({id:good?123:999}));assert.equal(opt.headers.Authorization,'Bearer test-sandbox');return new Response(JSON.stringify({sandbox_init_point:'https://sandbox.mercadopago.com.br/test'}))};
 try{let r=await post(e,'/api/admin/payment-check',{provider:'mp',test:true},h);assert.equal(r.status,200);assert.equal((await r.json()).test,true);assert.equal(e.db.prepare('SELECT COUNT(*) n FROM orders').get().n,0);r=await post(e,'/api/admin/payment-check',{provider:'mp'},h);assert.equal(r.status,200);good=false;assert.equal((await post(e,'/api/admin/payment-check',{provider:'mp'},h)).status,409)}
 finally{globalThis.fetch=orig}
});
test('V198 produção exige aprovação específica por provedor e login Telegram',async()=>{
 const e=env();group(e);e.db.prepare('INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?,?,?)').run('p','VIP Branco','Acesso',5000,null,null,0,30,'["g1"]','mp',1);
 e.COMMERCE_CONFIG_JSON=JSON.stringify({enabled:true,providers:['infinite'],seller:'Vendedor',support:'support@example.invalid',terms:origin+'/termos',privacy:origin+'/privacidade'});
 let d=await (await req(e,'/api/public')).json();assert.equal(d.products[0].available,false);
 e.COMMERCE_CONFIG_JSON=JSON.stringify({enabled:true,providers:['mp'],seller:'Vendedor',support:'support@example.invalid',terms:origin+'/termos',privacy:origin+'/privacidade'});
 d=await (await req(e,'/api/public')).json();assert.equal(d.products[0].available,true);
 e.TG_CLIENT_SECRET='';d=await (await req(e,'/api/public')).json();assert.equal(d.products[0].available,false);
});
