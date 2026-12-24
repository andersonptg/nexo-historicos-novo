import {now,uuid,b64,sha256,sign,verify,eq,price,email,ids,chat,str,num,isAdmin,isMember,mpDecision,infDecision,mpSignature,validateTelegramJwt} from './core.js';
const DAY=86400;
const q=(e,s,...p)=>e.DB.prepare(s).bind(...p);
const one=(e,s,...p)=>q(e,s,...p).first();
const all=async(e,s,...p)=>(await q(e,s,...p).all()).results;
const run=(e,s,...p)=>q(e,s,...p).run();
const audit=(e,event,detail)=>run(e,'INSERT INTO audit(at,event,detail) VALUES(?,?,?)',now(),event,String(detail).slice(0,250));
const secret=e=>e.SESSION_SECRET||'';
const config=e=>secret(e).length>=32&&/^https:\/\/[^/]+$/.test(e.PUBLIC_URL||'');
const policyUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
function commerce(e){
 const old={enabled:e.SALES_ENABLED==='true'&&e.COMMERCE_APPROVED==='true',providers:['mp','infinite'],seller:e.SELLER_NAME||'',support:e.SUPPORT_EMAIL||'',terms:e.TERMS_URL||'',privacy:e.PRIVACY_URL||''};
 if(!e.COMMERCE_CONFIG_JSON)return old;
 try{const c=JSON.parse(e.COMMERCE_CONFIG_JSON);return {enabled:c.enabled===true,providers:Array.isArray(c.providers)?c.providers.filter(x=>['mp','infinite'].includes(x)):[],seller:String(c.seller||'').slice(0,120),support:String(c.support||''),terms:String(c.terms||''),privacy:String(c.privacy||'')}}catch{return {...old,enabled:false,providers:[]}}
}
const live=e=>{const c=commerce(e);return c.enabled&&c.providers.length>0&&Boolean(c.seller&&email(c.support)&&policyUrl(c.terms)&&policyUrl(c.privacy)&&e.TG_CLIENT_ID&&e.TG_CLIENT_SECRET&&e.TG_BOT_TOKEN&&e.TG_WEBHOOK_SECRET)};
const liveProvider=(e,p)=>live(e)&&commerce(e).providers.includes(p)&&readyProvider(e,p);
const guard=e=>e.GUARD_ENABLED==='true';
function readyProvider(e,p){return p==='mp'?Boolean(e.MP_ACCESS_TOKEN&&e.MP_COLLECTOR_ID&&e.MP_WEBHOOK_SECRET):Boolean(e.INFINITE_API_KEY&&e.INFINITE_HANDLE&&e.INFINITE_WEBHOOK_SECRET?.length>=24)}
const cookie=(name,value,age,path='/')=>name+'='+encodeURIComponent(value)+'; Path='+path+'; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
const fromCookie=(r,n)=>{try{return decodeURIComponent((r.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(n+'='))?.slice(n.length+1)||'')}catch{return ''}};
const session=(r,e,type)=>config(e)?verify(secret(e),fromCookie(r,'nx_'+type),type):null;
function response(data,status=200,headers={}){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}})}
const fail=(message,status=400)=>response({error:message},status);
const redirect=(to,headers={})=>new Response(null,{status:303,headers:{Location:to,'Cache-Control':'no-store',...headers}});
async function body(r,max=25000){if(!r.headers.get('Content-Type')?.includes('application/json'))throw Error('JSON obrigatório');const n=Number(r.headers.get('Content-Length')||0);if(n>max)throw Error('Solicitação muito grande');const text=await r.text();if(text.length>max)throw Error('Solicitação muito grande');return JSON.parse(text)}
// Compatibility date 2026-12-01: manual returns redirects without following them. Non-2xx is always rejected.
async function api(url,opt={}){const r=await fetch(url,{...opt,redirect:'manual',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Falha na integração externa: '+r.status);return r.json()}
class TelegramError extends Error{
 constructor(method,code){super('Telegram '+method+': '+code);this.method=method;this.code=code}
}
const tg=async(e,m,data)=>{
 const token=String(e.TG_BOT_TOKEN||'').trim();
 if(!token)throw new TelegramError(m,'token ausente');
 // Never expose the request URL, response body or error stack: the URL contains the token.
 const controller=new AbortController();let expired=false;
 const timer=setTimeout(()=>{expired=true;controller.abort()},12000);
 try{
  let r;
  try{r=await fetch('https://api.telegram.org/bot'+token+'/'+m,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data),redirect:'manual',signal:controller.signal})}
  catch{throw new TelegramError(m,expired?'tempo limite':'falha de rede')}
  if(!r.ok)throw new TelegramError(m,'HTTP '+r.status);
  let j;
  try{j=await r.json()}catch{throw new TelegramError(m,expired?'tempo limite':'resposta inválida')}
  if(j?.ok!==true)throw new TelegramError(m,Number.isInteger(j?.error_code)&&j.error_code>=400&&j.error_code<=599?'API '+j.error_code:'resposta recusada');
  return j.result;
 }finally{clearTimeout(timer)}
};
const mp=(e,path,opts={})=>api('https://api.mercadopago.com'+path,{...opts,headers:{Authorization:'Bearer '+e.MP_ACCESS_TOKEN,'Content-Type':'application/json',...opts.headers}});
const inf=(e,path,data)=>api('https://api.checkout.infinitepay.io'+path,{method:'POST',headers:{'X-Api-Key':e.INFINITE_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data)});
const safeUrl=(s,domains)=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&domains.some(d=>u.hostname===d||u.hostname.endsWith('.'+d))?u.href:null}catch{return null}};
const listIds=s=>JSON.parse(s);
async function limited(e,key,limit,seconds){const t=now();const x=await one(e,'INSERT INTO limits(key,hits,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits',key,t+seconds,t,t);return x.hits>limit}
async function active(e,g,u){return Boolean(await one(e,"SELECT 1 AS ok FROM entitlements x JOIN orders o ON o.id=x.order_id WHERE x.group_id=? AND x.telegram_id=? AND x.expires>? AND o.status='paid' LIMIT 1",g,u,now()))}
async function authorized(e,g,u){return await active(e,g,u)||Boolean(await one(e,'SELECT 1 AS ok FROM manual_access WHERE group_id=? AND telegram_id=?',g,u))}
const ROBOTS=new Set(['BLITZ Cores','BLITZ Branco','BRABET Cores','BRABET Branco']);
const emailReady=e=>e.EMAIL_ENABLED==='true'&&Boolean(e.RESEND_API_KEY&&email(e.EMAIL_FROM));
async function notifyEmail(e,id){
 if(!emailReady(e))return;
 const t=now(),o=await one(e,"SELECT * FROM orders WHERE id=? AND status='paid'",id);if(!o||!email(o.email))return;
 const claim=await one(e,"UPDATE email_notices SET attempts=attempts+1,first_attempt=CASE WHEN first_attempt=0 THEN ? ELSE first_attempt END,next_attempt=? WHERE order_id=? AND state='pending' AND next_attempt<=? AND attempts<6 AND (first_attempt=0 OR first_attempt>?) RETURNING attempts",t,t+600,id,t,t-82800);if(!claim)return;
 try{
  const result=await api('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+e.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'nexo-paid-'+o.id},body:JSON.stringify({from:'NEXO Vendas <'+e.EMAIL_FROM+'>',to:[o.email],subject:'NEXO | Pagamento confirmado — seu acesso VIP',text:'Seu pagamento NEXO foi confirmado. Para acessar os grupos, abra '+e.PUBLIC_URL+'/#acesso e entre com a mesma conta Telegram usada na compra. Gere seu convite individual. Se você não reconhece esta compra, ignore esta mensagem.'+(email(e.SUPPORT_EMAIL)?' Suporte: '+e.SUPPORT_EMAIL:'')})});
  if(typeof result.id!=='string'||!result.id)throw Error('Envio não confirmado');
  await run(e,"UPDATE email_notices SET state='accepted',provider_id=? WHERE order_id=?",result.id,id);
 }catch{
  await run(e,"UPDATE email_notices SET next_attempt=?,state=CASE WHEN attempts>=6 THEN 'review' ELSE 'pending' END WHERE order_id=?",now()+Math.min(3600,300*2**claim.attempts),id);
 }
}
async function allowedGroup(e,row){if(!row?.enabled)throw Error('Grupo indisponível');const c=await tg(e,'getChat',{chat_id:row.chat_id});if(!['supergroup','channel'].includes(c.type)||c.username||c.active_usernames?.length)throw Error('Grupo deve ser privado e do tipo supergrupo/canal');const bot=await tg(e,'getMe',{});const m=await tg(e,'getChatMember',{chat_id:row.chat_id,user_id:bot.id});if(!isAdmin(m)||!m.can_invite_users||!m.can_restrict_members)throw Error('Bot precisa administrar convites e membros');return c}
async function connection(e,g){
 if(!e.TG_BOT_TOKEN||!e.TG_WEBHOOK_SECRET)return {ok:false,step:'credentials',reason:'Configure o bot guardião dedicado pelo Termux (V195). O grupo ainda está protegido contra ativação incorreta.'};
 let step='getMe';
 try{
  const bot=await tg(e,'getMe',{});if(!Number.isSafeInteger(bot?.id)||bot.id<=0)return {ok:false,step,reason:'Telegram getMe: resposta inválida'};
  step='getChat';const c=await tg(e,'getChat',{chat_id:g.chat_id});
  if(!c||!['supergroup','channel'].includes(c.type)||c.username||c.active_usernames?.length)return {ok:false,step,reason:'Grupo deve ser privado e do tipo supergrupo/canal'};
  step='getChatMember';const member=await tg(e,'getChatMember',{chat_id:g.chat_id,user_id:bot.id});
  if(!isAdmin(member)||!member.can_invite_users||!member.can_restrict_members)return {ok:false,step,reason:'Bot precisa administrar convites e membros'};
  step='getWebhookInfo';const wh=await tg(e,'getWebhookInfo',{});
  if(wh?.url!==e.PUBLIC_URL+'/api/webhooks/telegram'||!Array.isArray(wh.allowed_updates)||!['chat_join_request','chat_member'].every(k=>wh.allowed_updates.includes(k)))return {ok:false,step,reason:'O webhook de acesso ainda não está conectado. Abra Integrações.'};
  return {ok:true,step:'verified',name:String(c.title||g.name).slice(0,80)};
 }catch(err){
  return {ok:false,step,reason:err instanceof TelegramError?err.message:'Telegram '+step+': falha interna de integração'};
 }
}
async function paidActive(e,g){return Boolean(await one(e,"SELECT 1 AS ok FROM entitlements x JOIN orders o ON o.id=x.order_id WHERE x.group_id=? AND x.expires>? AND o.status='paid' LIMIT 1",g,now()))}
function jpegPhoto(value){
 const prefix='data:image/jpeg;base64,';
 if(typeof value!=='string'||!value.startsWith(prefix)||value.length>90000||!/^[A-Za-z0-9+/]+={0,2}$/.test(value.slice(prefix.length)))throw Error('Imagem JPEG inválida');
 const raw=value.slice(prefix.length),b=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
 if(b.length<20||b.length>65000||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)throw Error('Imagem JPEG inválida');
 let i=2,w=0,h=0;while(i+3<b.length){if(b[i++]!==255)throw Error('JPEG inválido');while(b[i]===255)i++;const m=b[i++];if(m===218)break;
  const n=b[i]*256+b[i+1];if(n<2||i+n>b.length)throw Error('JPEG inválido');
  if([192,193,194].includes(m)){if(n<8)throw Error('JPEG inválido');h=b[i+3]*256+b[i+4];w=b[i+5]*256+b[i+6];}
  i+=n;
 }
 if(!w||!h||w>1200||h>1200)throw Error('Dimensões da capa inválidas');return 'jpeg:'+raw;
}
function photoData(value){
 if(typeof value==='string'&&value.startsWith('data:image/jpeg;base64,'))return jpegPhoto(value);
 if(typeof value!=='string'||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)||value.length>140000)throw Error('Imagem inválida');
 const bytes=atob(value.slice(23));if(bytes.length<20||bytes.length>102400||bytes.slice(0,4)!=='RIFF'||bytes.slice(8,12)!=='WEBP'||!['VP8 ','VP8L','VP8X'].includes(bytes.slice(12,16)))throw Error('Imagem WebP inválida');
 const len=bytes.charCodeAt(4)+bytes.charCodeAt(5)*256+bytes.charCodeAt(6)*65536+bytes.charCodeAt(7)*16777216;
 if(len+8!==bytes.length||bytes.length<30)throw Error('Imagem WebP inválida');
 const u=i=>bytes.charCodeAt(i),kind=bytes.slice(12,16);let width=0,height=0;
 if(kind==='VP8X'){width=1+u(24)+u(25)*256+u(26)*65536;height=1+u(27)+u(28)*256+u(29)*65536}
 else if(kind==='VP8L'&&u(20)===47){const bits=(u(21)|(u(22)<<8)|(u(23)<<16)|(u(24)<<24))>>>0;width=1+(bits&16383);height=1+((bits>>>14)&16383)}
 else if(kind==='VP8 '&&u(23)===157&&u(24)===1&&u(25)===42){width=(u(26)|u(27)<<8)&16383;height=(u(28)|u(29)<<8)&16383}
 if(!width||!height||width>1200||height>1200)throw Error('Dimensões da capa inválidas');return value.slice(23)
}
function imageResponse(b64){const jpeg=b64.startsWith('jpeg:'),binary=atob(jpeg?b64.slice(5):b64);return new Response(Uint8Array.from(binary,c=>c.charCodeAt(0)),{headers:{'Content-Type':jpeg?'image/jpeg':'image/webp','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}})}
async function invitation(e,g,u){
 if(!await authorized(e,g.id,u))throw Error('Acesso não ativo');
 await allowedGroup(e,g);
 const existing=await one(e,'SELECT url FROM invites WHERE group_id=? AND telegram_id=? AND used=0 AND expires>? AND url IS NOT NULL ORDER BY expires DESC LIMIT 1',g.id,u,now()+30);
 if(existing)return existing.url;
 const exp=now()+900;
 const link=await tg(e,'createChatInviteLink',{chat_id:g.chat_id,name:'NEXO '+u.slice(-8),expire_date:exp,creates_join_request:true});
 if(!safeUrl(link.invite_link,['t.me']))throw Error('Convite inválido');
 await run(e,'INSERT INTO invites(id,group_id,telegram_id,url,expires) VALUES(?,?,?,?,?)',uuid(),g.id,u,link.invite_link,exp);
 return link.invite_link
}
async function notify(e,order){if(!order||order.status!=='paid'||order.notified)return;
 const claim=await one(e,"UPDATE orders SET notify_attempt=? WHERE id=? AND status='paid' AND notified=0 AND notify_attempt<? RETURNING id",now(),order.id,now()-120);if(!claim)return;
 try{
  const links=[];
  for(const gid of listIds(order.group_ids)){
   const g=await one(e,'SELECT * FROM groups WHERE id=?',gid);
   if(!g?.enabled)continue;
   // Existing valid members don't need a new invitation.
   const m=await tg(e,'getChatMember',{chat_id:g.chat_id,user_id:Number(order.telegram_id)});
   if(isMember(m))continue;
   const url=await invitation(e,g,order.telegram_id);
   links.push([{text:'Entrar em '+g.name.slice(0,48),url}]);
  }
  const msg='Pagamento confirmado. Seu acesso NEXO está disponível. Os convites expiram em 15 minutos; novos convites estão disponíveis em '+e.PUBLIC_URL+'/';
  await tg(e,'sendMessage',{chat_id:Number(order.telegram_id),text:msg,...(links.length?{reply_markup:{inline_keyboard:links}}:{})});
  await run(e,'UPDATE orders SET notified=1 WHERE id=?',order.id);
 }catch{await audit(e,'notificacao_pendente',order.id)}
}
async function settle(e,o,pid){
 if(o.status==='revoked')return;
 if(o.status==='paid'){if(o.payment_id!==pid)await run(e,'UPDATE orders SET review=? WHERE id=?','Pagamento adicional; conferir no provedor',o.id);return}
 const t=now(),statements=[q(e,"UPDATE orders SET status='paid',payment_id=?,paid_at=?,review=NULL WHERE id=? AND status='pending'",pid,t,o.id)];
 for(const gid of listIds(o.group_ids))statements.push(q(e,`INSERT OR IGNORE INTO entitlements(order_id,group_id,telegram_id,expires)
 SELECT o.id,?,o.telegram_id,MAX(?,COALESCE((SELECT MAX(x.expires) FROM entitlements x JOIN orders prev ON prev.id=x.order_id WHERE x.telegram_id=o.telegram_id AND x.group_id=? AND prev.status='paid'),0))+o.days*86400
 FROM orders o WHERE o.id=? AND o.status='paid' AND o.payment_id=?`,gid,t,gid,o.id,pid));
 statements.push(q(e,"INSERT OR IGNORE INTO email_notices(order_id) SELECT id FROM orders WHERE id=? AND status='paid' AND payment_id=?",o.id,pid));
 await e.DB.batch(statements);
 await audit(e,'pagamento_confirmado',o.id);
 await notifyEmail(e,o.id);
}
async function revoke(e,o,reason){
 const batch=[q(e,"UPDATE orders SET status='revoked',review=? WHERE id=? AND status='paid'",reason,o.id)];
 // Recompute stacked renewal periods after a refund; a refunded purchase cannot extend another paid period.
 for(const gid of listIds(o.group_ids))batch.push(q(e,`WITH RECURSIVE ranked AS (
  SELECT x.order_id,o.paid_at,o.days,ROW_NUMBER() OVER(ORDER BY o.paid_at,o.id) rn FROM entitlements x JOIN orders o ON o.id=x.order_id WHERE x.group_id=? AND x.telegram_id=? AND o.status='paid'
 ), schedule AS (
  SELECT order_id,rn,paid_at+days*86400 AS finish FROM ranked WHERE rn=1
  UNION ALL SELECT r.order_id,r.rn,MAX(r.paid_at,s.finish)+r.days*86400 FROM ranked r JOIN schedule s ON r.rn=s.rn+1
 ) UPDATE entitlements SET expires=(SELECT finish FROM schedule WHERE schedule.order_id=entitlements.order_id) WHERE group_id=? AND telegram_id=? AND order_id IN (SELECT order_id FROM schedule)`,gid,o.telegram_id,gid,o.telegram_id));
 await e.DB.batch(batch);await audit(e,'acesso_revogado',o.id)
}
async function confirmMP(e,id,expected){if(!readyProvider(e,'mp')||!/^\d{1,30}$/.test(String(id)))return;
 const p=await mp(e,'/v1/payments/'+id);if(expected&&String(p.external_reference)!==expected)return;const o=await one(e,'SELECT * FROM orders WHERE id=?',String(p.external_reference||''));
 if(!o)return;const v=mpDecision(o,p,e.MP_COLLECTOR_ID);
 if(v==='paid'){await settle(e,o,String(p.id));await notify(e,await one(e,'SELECT * FROM orders WHERE id=?',o.id))}
 else if(v==='revoked')await revoke(e,o,'Estorno ou contestação confirmado pelo Mercado Pago');
}
async function confirmInfinite(e,d){
 const id=d.order_nsu,tx=d.transaction_nsu,slug=d.invoice_slug||d.slug;
 if(!readyProvider(e,'infinite')||typeof id!=='string'||typeof tx!=='string'||typeof slug!=='string'||tx.length>100||slug.length>200)return;
 const o=await one(e,"SELECT * FROM orders WHERE id=? AND provider='infinite'",id);if(!o)return;
 const checked=await inf(e,'/payment_check',{handle:e.INFINITE_HANDLE,order_nsu:o.id,transaction_nsu:tx,slug});
 if(infDecision(o,checked)==='paid'){
  await settle(e,o,tx);await run(e,'UPDATE orders SET provider_slug=? WHERE id=? AND payment_id=?',slug,o.id,tx);await notify(e,await one(e,'SELECT * FROM orders WHERE id=?',o.id))
 }else if(o.status==='paid'&&o.payment_id===tx){await run(e,'UPDATE orders SET review=? WHERE id=?','InfinitePay: conferir possível estorno ou alteração no extrato',o.id)}
 // The API does not conclusively identify a refund. Never revoke merely on an unsigned event.
 if(o.status==='paid'&&o.payment_id===tx&&String(d.event||d.type||'').includes('refund'))await run(e,'UPDATE orders SET review=? WHERE id=?','InfinitePay: conferir estorno no extrato',o.id)
}
async function removeUnauthorized(e,g,user){
 const before=await tg(e,'getChatMember',{chat_id:g.chat_id,user_id:Number(user)});
 if(isAdmin(before)||!isMember(before)||await authorized(e,g.id,user))return;
 if(!guard(e)||!g.guard||!g.enabled)return;
 await allowedGroup(e,g);
 if(await authorized(e,g.id,user))return;
 // This operation only affects an observed, non-admin member without an entitlement.
 await tg(e,'banChatMember',{chat_id:g.chat_id,user_id:Number(user)});
 await tg(e,'unbanChatMember',{chat_id:g.chat_id,user_id:Number(user),only_if_banned:true});
 await run(e,'UPDATE members SET joined=0,updated=? WHERE group_id=? AND telegram_id=?',now(),g.id,user);
 await audit(e,'membro_sem_acesso_removido',g.id+':'+user)
}
async function updateTelegram(e,v){
 const j=v.chat_join_request;
 if(j){
  const g=await one(e,'SELECT * FROM groups WHERE chat_id=? AND enabled=1',String(j.chat.id));if(!g)return;
  const user=String(j.from.id),url=j.invite_link?.invite_link;
  const link=url?await one(e,'SELECT * FROM invites WHERE url=? AND group_id=?',url,g.id):null;
  const permit=link&&link.telegram_id===user&&!link.used&&link.expires>now()&&await authorized(e,g.id,user);
  if(permit){
   await tg(e,'approveChatJoinRequest',{chat_id:g.chat_id,user_id:Number(user)});
   await run(e,'UPDATE invites SET used=1 WHERE id=?',link.id);
   await run(e,'INSERT INTO members(group_id,telegram_id,joined,updated) VALUES(?,?,1,?) ON CONFLICT(group_id,telegram_id) DO UPDATE SET joined=1,updated=excluded.updated',g.id,user,now());
   try{await tg(e,'revokeChatInviteLink',{chat_id:g.chat_id,invite_link:link.url})}catch{await audit(e,'convite_revogacao_pendente',link.id)}
   await audit(e,'entrada_aprovada',g.id+':'+user);
  }else if(link||(guard(e)&&g.guard)){
   await tg(e,'declineChatJoinRequest',{chat_id:g.chat_id,user_id:Number(user)});await audit(e,'entrada_recusada',g.id+':'+user)
  }
 }
 const m=v.chat_member;
 if(m){
  const g=await one(e,'SELECT * FROM groups WHERE chat_id=? AND enabled=1',String(m.chat.id));if(!g)return;
  const u=String(m.new_chat_member.user.id),joined=isMember(m.new_chat_member)?1:0;
  const actor=String(m.from?.id||'');
  // Only a genuine direct human-admin addition is an exemption. Never an invite, bot action, or self-join.
  if(joined&&m.old_chat_member&&!isMember(m.old_chat_member)&&!isAdmin(m.new_chat_member)&&ids(actor)&&actor!==u&&m.from.is_bot===false&&!m.invite_link&&!m.via_join_request&&!m.via_chat_folder_invite_link&&!await active(e,g.id,u)){
   const by=await tg(e,'getChatMember',{chat_id:g.chat_id,user_id:Number(actor)});
   if(isAdmin(by)&&(by.status==='creator'||by.can_invite_users)){
    await run(e,'INSERT OR IGNORE INTO manual_access(group_id,telegram_id,granted_by,reason,granted_at) VALUES(?,?,?,?,?)',g.id,u,actor,'Adicionado diretamente por ADM Telegram',now());
    await audit(e,'cortesia_adm_telegram',g.id+':'+u);
   }
  }
  await run(e,'INSERT INTO members(group_id,telegram_id,joined,updated) VALUES(?,?,?,?) ON CONFLICT(group_id,telegram_id) DO UPDATE SET joined=excluded.joined,updated=excluded.updated',g.id,u,joined,now());
  if(joined&&!isAdmin(m.new_chat_member)&&guard(e)&&g.guard)await removeUnauthorized(e,g,u)
 }
 // No /buy commands, no digital sale inside the Telegram bot.
}
async function cron(e){
 await run(e,'DELETE FROM limits WHERE expires<?',now());
 await run(e,"UPDATE email_notices SET state='review' WHERE state='pending' AND first_attempt>0 AND first_attempt<=?",now()-82800);
 if(emailReady(e))for(const x of await all(e,"SELECT n.order_id FROM email_notices n JOIN orders o ON o.id=n.order_id WHERE n.state='pending' AND n.next_attempt<=? AND o.status='paid' ORDER BY n.next_attempt LIMIT 10",now()))await notifyEmail(e,x.order_id);
 for(const o of await all(e,"SELECT * FROM orders WHERE status='paid' AND notified=0 ORDER BY paid_at LIMIT 10"))await notify(e,o);
 if(guard(e))for(const m of await all(e,`SELECT m.telegram_id,g.* FROM members m JOIN groups g ON g.id=m.group_id WHERE m.joined=1 AND g.guard=1 AND g.enabled=1 AND NOT EXISTS(SELECT 1 FROM entitlements x JOIN orders o ON o.id=x.order_id WHERE x.group_id=g.id AND x.telegram_id=m.telegram_id AND x.expires>? AND o.status='paid') AND NOT EXISTS(SELECT 1 FROM manual_access a WHERE a.group_id=g.id AND a.telegram_id=m.telegram_id) ORDER BY m.updated LIMIT 30`,now())){
  try{await removeUnauthorized(e,m,m.telegram_id);await run(e,'UPDATE members SET updated=? WHERE group_id=? AND telegram_id=?',now(),m.id,m.telegram_id)}catch{await audit(e,'revisao_guardiao',m.id+':'+m.telegram_id)}
 }
}
async function handler(r,e,ctx){
 const u=new URL(r.url),p=u.pathname,method=r.method;
 if(p==='/adm'&&method==='GET')return redirect('/adm/');
 if(!p.startsWith('/api/')){const res=await e.ASSETS.fetch(r);const h=new Headers(res.headers);h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');return new Response(res.body,{status:res.status,headers:h})}
 if(!config(e))return fail('Configuração inicial pendente.',503);
 if(u.origin!==e.PUBLIC_URL)return fail('Host não autorizado',403);
 if(!p.startsWith('/api/webhooks/')&&method==='POST'&&r.headers.get('Origin')!==e.PUBLIC_URL)return fail('Origem inválida',403);
 if(p==='/api/public'&&method==='GET'){
  const rows=await all(e,'SELECT * FROM products WHERE enabled=1 ORDER BY title');
  const products=[];for(const x of rows){const gs=await Promise.all(listIds(x.group_ids).map(g=>one(e,'SELECT g.name,g.enabled,c.listed FROM groups g LEFT JOIN group_cards c ON c.group_id=g.id WHERE g.id=?',g)));if(gs.some(g=>!g?.enabled||g.listed===0))continue;
   products.push({id:x.id,title:x.title,description:x.description,regular:x.regular,amount:price(x),days:x.days,groups:gs.map(g=>g.name),provider:x.provider,available:liveProvider(e,x.provider)})}
  const cards=await all(e,'SELECT g.id,g.name,g.enabled,c.description,c.updated,CASE WHEN c.photo_b64 IS NULL THEN 0 ELSE 1 END AS has_photo FROM group_cards c JOIN groups g ON g.id=c.group_id WHERE c.listed=1 ORDER BY g.name');
  const groups=cards.map(g=>({id:g.id,name:g.name,description:g.description,photo:g.has_photo?'/api/group-photo/'+encodeURIComponent(g.id)+'?v='+g.updated:null,plans:rows.filter(x=>listIds(x.group_ids).includes(g.id)).map(x=>products.find(p=>p.id===x.id)).filter(Boolean).map(({id,title,amount,days,available})=>({id,title,amount,days,available}))}));
  return response({products,groups,results:await all(e,'SELECT title,from_day,to_day,wins,losses,source,note,created FROM results WHERE published=1 ORDER BY to_day DESC LIMIT 20'),nexo:policyUrl(e.NEXO_URL)||'',seller:{name:commerce(e).seller,support:commerce(e).support,terms:policyUrl(commerce(e).terms),privacy:policyUrl(commerce(e).privacy)}})
 }
 if(p.startsWith('/api/group-photo/')&&method==='GET'){
  const id=decodeURIComponent(p.slice('/api/group-photo/'.length));const row=await one(e,'SELECT photo_b64 FROM group_cards WHERE group_id=? AND listed=1',id);
  return row?.photo_b64?imageResponse(row.photo_b64):fail('Imagem não encontrada',404);
 }
 if(p==='/api/auth/telegram'&&method==='GET'){
  if(!e.TG_CLIENT_ID||!e.TG_CLIENT_SECRET)return fail('Login Telegram não configurado',503);
  const state=uuid(),verifier=b64(crypto.getRandomValues(new Uint8Array(40))),s=await sign(secret(e),{type:'oauth',state,verifier,exp:now()+300});
  const a=new URL('https://oauth.telegram.org/auth');for(const [k,v] of Object.entries({client_id:e.TG_CLIENT_ID,redirect_uri:e.PUBLIC_URL+'/api/auth/callback',response_type:'code',scope:'openid profile telegram:bot_access',state,code_challenge:b64(await sha256(verifier)),code_challenge_method:'S256'}))a.searchParams.set(k,v);
  return redirect(a.href,{'Set-Cookie':cookie('nx_oauth',s,300)})
 }
 if(p==='/api/auth/callback'&&method==='GET'){
  const s=await session(r,e,'oauth');if(!s||!eq(s.state,u.searchParams.get('state')||'')||!u.searchParams.get('code'))return fail('Login expirado ou inválido',401);
  const form=new URLSearchParams({grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:e.PUBLIC_URL+'/api/auth/callback',client_id:e.TG_CLIENT_ID,code_verifier:s.verifier});
  const reply=await api('https://oauth.telegram.org/token',{method:'POST',headers:{Authorization:'Basic '+btoa(e.TG_CLIENT_ID+':'+e.TG_CLIENT_SECRET),'Content-Type':'application/x-www-form-urlencoded'},body:form});
  const keys=await api('https://oauth.telegram.org/.well-known/jwks.json');const user=await validateTelegramJwt(reply.id_token,e.TG_CLIENT_ID,keys);if(!user)return fail('Identidade Telegram não confirmada',401);
  const headers=new Headers({Location:'/#comprar','Cache-Control':'no-store'});headers.append('Set-Cookie',cookie('nx_client',await sign(secret(e),{type:'client',...user,exp:now()+8*3600}),8*3600));headers.append('Set-Cookie',cookie('nx_oauth','',0));return new Response(null,{status:303,headers})
 }
 if(p==='/api/me'&&method==='GET'){const c=await session(r,e,'client');return response({client:c?{id:c.id,name:c.name}:null})}
 if(p==='/api/admin/me'&&method==='GET')return response({admin:Boolean(await session(r,e,'admin'))});
 if(p==='/api/admin/logout'&&method==='POST'){const h=new Headers({'Content-Type':'application/json','Cache-Control':'no-store'});h.append('Set-Cookie',cookie('nx_admin','',0,'/api/admin'));h.append('Set-Cookie',cookie('nx_admin','',0));return new Response('{"ok":true}',{headers:h})}
 if(p==='/api/admin/login'&&method==='POST'){
  if(!e.ADMIN_PASSWORD||e.ADMIN_PASSWORD.length<20)return fail('Administrador não configurado',503);
  if(await limited(e,'admin:'+String(r.headers.get('CF-Connecting-IP')||'local'),6,900))return fail('Tente novamente em 15 minutos',429);
  const b=await body(r);if(typeof b.password!=='string'||b.password.length>256||!eq(b64(await sha256(b.password)),b64(await sha256(e.ADMIN_PASSWORD))))return fail('Credenciais inválidas',401);
  const h=new Headers({'Content-Type':'application/json','Cache-Control':'no-store'});h.append('Set-Cookie',cookie('nx_admin',await sign(secret(e),{type:'admin',exp:now()+4*3600}),4*3600,'/api/admin'));h.append('Set-Cookie',cookie('nx_admin','',0));return new Response('{"ok":true}',{headers:h})
 }
 if(p==='/api/logout'&&method==='POST'){const h=new Headers({'Content-Type':'application/json','Cache-Control':'no-store'});h.append('Set-Cookie',cookie('nx_client','',0));return new Response('{"ok":true}',{headers:h})}
 if(p==='/api/webhooks/mp'&&method==='POST'){
  if(!readyProvider(e,'mp')||!await mpSignature(e.MP_WEBHOOK_SECRET,r.headers,u))return fail('Notificação inválida',401);
  await confirmMP(e,u.searchParams.get('data.id'));return response({ok:true})
 }
 if(p.startsWith('/api/webhooks/infinite/')&&method==='POST'){
  if(!readyProvider(e,'infinite')||!eq(p.split('/').pop(),e.INFINITE_WEBHOOK_SECRET))return fail('Notificação inválida',401);
  await confirmInfinite(e,await body(r));return response({ok:true})
 }
 if(p==='/api/webhooks/telegram'&&method==='POST'){
  if(!e.TG_WEBHOOK_SECRET||!eq(r.headers.get('X-Telegram-Bot-Api-Secret-Token')||'',e.TG_WEBHOOK_SECRET))return fail('Notificação inválida',401);
  await updateTelegram(e,await body(r));return response({ok:true})
 }
 if(p==='/api/orders'&&method==='POST'){
  const c=await session(r,e,'client');if(!c)return fail('Conecte a conta Telegram',401);
  if(!live(e))return fail('Vendas ainda não ativadas',503);
  if(await limited(e,'order:'+c.id,5,600))return fail('Aguarde antes de criar outro pedido',429);
  const b=await body(r);if(!email(b.email)||b.consent!==true)return fail('Informe e-mail válido e aceite as condições');
  const x=await one(e,'SELECT * FROM products WHERE id=? AND enabled=1',String(b.product));if(!x||!liveProvider(e,x.provider))return fail('Oferta indisponível',409);
  const gs=listIds(x.group_ids);for(const gid of gs){const g=await one(e,'SELECT g.*,c.listed FROM groups g LEFT JOIN group_cards c ON c.group_id=g.id WHERE g.id=?',gid);if(g?.listed===0)return fail('Oferta indisponível',409);await allowedGroup(e,g)}
  const id=uuid(),amount=price(x),t=now();
  await run(e,'INSERT INTO orders(id,product_id,title,email,telegram_id,telegram_name,amount,days,group_ids,provider,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)',id,x.id,x.title,b.email.trim().toLowerCase(),c.id,c.name,amount,x.days,x.group_ids,x.provider,t);
  let link;const back=e.PUBLIC_URL+'/?order='+id;
  if(x.provider==='mp'){
   const pref=await mp(e,'/checkout/preferences',{method:'POST',headers:{'X-Idempotency-Key':id},body:JSON.stringify({items:[{id:x.id,title:x.title,currency_id:'BRL',quantity:1,unit_price:amount/100}],payer:{email:b.email},external_reference:id,back_urls:{success:back,pending:back,failure:back},notification_url:e.PUBLIC_URL+'/api/webhooks/mp',auto_return:'approved',expires:true,expiration_date_from:new Date(t*1000).toISOString(),expiration_date_to:new Date((t+3600)*1000).toISOString()})});
   link=safeUrl(pref.init_point,['mercadopago.com.br','mercadopago.com']);
  }else{
   const result=await inf(e,'/links',{handle:e.INFINITE_HANDLE,items:[{quantity:1,price:amount,description:x.title}],order_nsu:id,redirect_url:back,webhook:{url:e.PUBLIC_URL+'/api/webhooks/infinite/'+e.INFINITE_WEBHOOK_SECRET,events:['paid','refunded','canceled']},options:{single_payment:true,valid_until:new Date((t+3600)*1000).toISOString(),payment_methods_enabled:['pix','credit_card']}});
   link=safeUrl(result.url,['infinitepay.io']);
  }
  if(!link)throw Error('Checkout não confirmado pelo provedor');
  await run(e,'UPDATE orders SET checkout_url=? WHERE id=?',link,id);return response({id,url:link,amount})
 }
 if(p==='/api/orders'&&method==='GET'){
  const c=await session(r,e,'client');if(!c)return fail('Conecte a conta Telegram',401);
  const os=await all(e,'SELECT id,title,amount,status,created,paid_at,checkout_url,provider FROM orders WHERE telegram_id=? ORDER BY created DESC LIMIT 100',c.id);
  const access=await all(e,`SELECT g.id,g.name,MAX(x.expires) AS expires FROM entitlements x JOIN orders o ON o.id=x.order_id JOIN groups g ON g.id=x.group_id WHERE x.telegram_id=? AND x.expires>? AND o.status='paid' AND g.enabled=1 GROUP BY g.id,g.name`,c.id,now());const manual=await all(e,'SELECT g.id,g.name,0 AS expires FROM groups g JOIN manual_access a ON a.group_id=g.id WHERE a.telegram_id=? AND g.enabled=1',c.id);
  return response({orders:os,access:[...access,...manual.filter(m=>!access.some(a=>a.id===m.id))]})
 }
 if(p==='/api/orders/check'&&method==='POST'){
  const c=await session(r,e,'client');if(!c)return fail('Conecte a conta Telegram',401);
  if(await limited(e,'check:'+c.id,20,600))return fail('Aguarde para consultar novamente',429);
  const b=await body(r),o=await one(e,'SELECT * FROM orders WHERE id=? AND telegram_id=?',String(b.order),c.id);if(!o)return fail('Pedido não encontrado',404);
  if(o.provider==='mp'&&b.payment_id)await confirmMP(e,b.payment_id,o.id);
  if(o.provider==='infinite'&&b.transaction_nsu)await confirmInfinite(e,{order_nsu:o.id,transaction_nsu:b.transaction_nsu,slug:b.slug});
  const fresh=await one(e,'SELECT status FROM orders WHERE id=?',o.id);return response(fresh)
 }
 if(p==='/api/invite'&&method==='POST'){
  const c=await session(r,e,'client');if(!c)return fail('Conecte a conta Telegram',401);
  if(await limited(e,'invite:'+c.id,12,900))return fail('Aguarde antes de gerar outro convite',429);
  const b=await body(r),g=await one(e,'SELECT * FROM groups WHERE id=?',String(b.group));if(!g||!await authorized(e,g.id,c.id))return fail('Acesso não ativo',403);
  return response({url:await invitation(e,g,c.id)})
 }
 if(p.startsWith('/api/admin/')){
  if(!await session(r,e,'admin'))return fail('Acesso restrito',401);
  if(p==='/api/admin/data'&&method==='GET'){
   const orders=await all(e,'SELECT id,title,email,telegram_id,telegram_name,amount,status,provider,created,paid_at,review FROM orders ORDER BY created DESC LIMIT 200');
   return response({products:await all(e,'SELECT * FROM products ORDER BY title'),groups:await all(e,'SELECT g.*,COALESCE(c.listed,0) AS listed,COALESCE(c.description,\'\') AS card_description,COALESCE(c.updated,0) AS card_updated,CASE WHEN c.photo_b64 IS NULL THEN 0 ELSE 1 END AS has_photo FROM groups g LEFT JOIN group_cards c ON c.group_id=g.id ORDER BY g.name'),links:await all(e,'SELECT * FROM signal_links'),owner:await one(e,'SELECT telegram_id FROM owner_reference WHERE id=1'),manual:await all(e,'SELECT * FROM manual_access ORDER BY granted_at DESC LIMIT 300'),emails:await all(e,'SELECT order_id,state,attempts FROM email_notices ORDER BY rowid DESC LIMIT 200'),orders,summary:await one(e,"SELECT COUNT(CASE WHEN status='paid' THEN 1 END) AS sales,COALESCE(SUM(CASE WHEN status='paid' THEN amount END),0) AS gross,COUNT(CASE WHEN status='pending' THEN 1 END) AS pending FROM orders"),active:await one(e,"SELECT COUNT(DISTINCT x.telegram_id) AS total FROM entitlements x JOIN orders o ON o.id=x.order_id WHERE o.status='paid' AND x.expires>?",now()),results:await all(e,'SELECT * FROM results ORDER BY created DESC LIMIT 100'),audit:await all(e,'SELECT * FROM audit ORDER BY id DESC LIMIT 40'),config:{sales:live(e),guard:guard(e),email:emailReady(e),guardBot:Boolean(e.TG_BOT_TOKEN&&e.TG_WEBHOOK_SECRET),telegram:Boolean(e.TG_BOT_TOKEN&&e.TG_WEBHOOK_SECRET&&e.TG_CLIENT_ID&&e.TG_CLIENT_SECRET),mp:readyProvider(e,'mp'),mpTest:Boolean(e.MP_TEST_TOKEN),infinite:readyProvider(e,'infinite'),approvedProviders:commerce(e).providers}})
  }
  if(p.startsWith('/api/admin/group-photo/')&&method==='GET'){const id=decodeURIComponent(p.slice('/api/admin/group-photo/'.length));const row=await one(e,'SELECT photo_b64 FROM group_cards WHERE group_id=?',id);return row?.photo_b64?imageResponse(row.photo_b64):fail('Imagem não encontrada',404)}
  if(method!=='POST')return fail('Rota inexistente',404);
  const b=await body(r,['/api/admin/group-card','/api/admin/group-offer'].includes(p)?145000:25000);
  if(p==='/api/admin/group-connection'){
   const g=await one(e,'SELECT * FROM groups WHERE id=?',String(b.id));if(!g)return fail('Grupo não encontrado',404);
   if(b.enabled===true){const status=await connection(e,g);if(!status.ok)return fail(status.reason,409);await run(e,'UPDATE groups SET enabled=1 WHERE id=?',g.id);await audit(e,'grupo_conectado',g.id);return response({ok:true,enabled:true})}
   if(b.enabled===false){if(await paidActive(e,g.id))return fail('Há assinantes ativos. Oculte a vitrine em vez de desativar convites.',409);await run(e,'UPDATE groups SET enabled=0 WHERE id=?',g.id);await audit(e,'grupo_pausado',g.id);return response({ok:true,enabled:false})}
   const check=await connection(e,g);return response(check);
  }
  if(p==='/api/admin/group-offer'){
   const g=await one(e,'SELECT * FROM groups WHERE id=?',String(b.id));if(!g)return fail('Grupo não encontrado',404);
   const old=await one(e,'SELECT * FROM group_cards WHERE group_id=?',g.id);
   const name=str(b.name,80),description=String(b.description??'').trim();
   if(description.length>240)return fail('Descrição de até 240 caracteres');
   let photo=old?.photo_b64||null;
   try{if(b.photo!==undefined)photo=b.photo===null?null:photoData(b.photo)}catch{return fail('Foto inválida. Selecione novamente uma imagem JPG, PNG ou WebP.')}
   const updated=Math.max(Date.now(),Number(old?.updated||0)+1),listed=b.listed===true?1:0;
   const stm=[q(e,'UPDATE groups SET name=? WHERE id=?',name,g.id),q(e,'INSERT INTO group_cards(group_id,listed,description,photo_b64,updated) VALUES(?,?,?,?,?) ON CONFLICT(group_id) DO UPDATE SET listed=excluded.listed,description=excluded.description,photo_b64=excluded.photo_b64,updated=excluded.updated',g.id,listed,description,photo,updated)];
   let productId=null;
   if(b.plan!==undefined){
    const p=b.plan;if(!p||typeof p!=='object')return fail('Plano inválido');
    productId=String(p.id||'vip-'+g.id);
    if(productId.length>120)return fail('Plano inválido');
    const prior=await one(e,'SELECT * FROM products WHERE id=?',productId);
    if(prior){const ids=listIds(prior.group_ids);if(ids.length!==1||ids[0]!==g.id)return fail('Plano vinculado a outros grupos; edite em Planos combinados.',409)}
    else if(productId!=='vip-'+g.id)return fail('Plano não encontrado',404);
    const title=str(p.title,100),regular=num(p.regular,100,10000000),promo=p.promo==null?null:num(p.promo,100,regular),days=num(p.days,1,3650);
    if(!['mp','infinite'].includes(p.provider)||p.promo_on&&!promo)return fail('Oferta inválida');
    const end=p.promo_end==null?null:num(p.promo_end,1,4102444800);
    stm.push(q(e,'INSERT INTO products(id,title,description,regular,promo,promo_end,promo_on,days,group_ids,provider,enabled) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,regular=excluded.regular,promo=excluded.promo,promo_end=excluded.promo_end,promo_on=excluded.promo_on,days=excluded.days,provider=excluded.provider,enabled=excluded.enabled',productId,title,description||title,regular,promo,end,p.promo_on?1:0,days,JSON.stringify([g.id]),p.provider,p.enabled?1:0));
   }
   stm.push(q(e,'INSERT INTO audit(at,event,detail) VALUES(?,?,?)',now(),'vip_configurado',g.id));
   await e.DB.batch(stm);
   return response({ok:true,has_photo:Boolean(photo),updated,product_id:productId});
  }
  if(p==='/api/admin/payment-check'){
   if(b.provider!=='mp')return fail('Selecione Mercado Pago');
   if(b.test===true){
    if(!e.MP_TEST_TOKEN)return fail('Credencial de teste não cadastrada',409);
    const id='nexo-test-'+uuid();
    const pref=await mp({...e,MP_ACCESS_TOKEN:e.MP_TEST_TOKEN},'/checkout/preferences',{method:'POST',headers:{'X-Idempotency-Key':id},body:JSON.stringify({items:[{id:'test',title:'Teste de integração NEXO (sem acesso VIP)',currency_id:'BRL',quantity:1,unit_price:1}],external_reference:id})});
    const url=safeUrl(pref.sandbox_init_point,['mercadopago.com.br','mercadopago.com']);
    if(!url)return fail('Provedor não retornou um checkout de teste',409);
    return response({ok:true,url,test:true});
   }
   if(!readyProvider(e,'mp'))return fail('Credenciais de produção pendentes',409);
   const account=await mp(e,'/users/me',{method:'GET'});
   if(String(account.id)!==String(e.MP_COLLECTOR_ID))return fail('Conta recebedora não corresponde à credencial cadastrada',409);
   return response({ok:true,account:'••••'+String(account.id).slice(-4)});
  }
  if(p==='/api/admin/group-card'){
   const g=await one(e,'SELECT id FROM groups WHERE id=?',String(b.id));if(!g)return fail('Grupo não encontrado',404);
   const old=await one(e,'SELECT * FROM group_cards WHERE group_id=?',g.id);
   const description=b.description===undefined?(old?.description||''):String(b.description).trim();
   if(description.length>240)return fail('Descrição de até 240 caracteres');
   let photo=old?.photo_b64||null;if(b.photo!==undefined)photo=b.photo===null?null:photoData(b.photo);
   const listed=b.listed===undefined?(old?.listed||0):b.listed===true?1:0;
   await run(e,'INSERT INTO group_cards(group_id,listed,description,photo_b64,updated) VALUES(?,?,?,?,?) ON CONFLICT(group_id) DO UPDATE SET listed=excluded.listed,description=excluded.description,photo_b64=excluded.photo_b64,updated=excluded.updated',g.id,listed,description,photo,Math.max(Date.now(),Number(old?.updated||0)+1));
   const saved=await one(e,'SELECT updated,CASE WHEN photo_b64 IS NULL THEN 0 ELSE 1 END AS has_photo FROM group_cards WHERE group_id=?',g.id);
   await audit(e,'vitrine_grupo_configurada',g.id);return response({ok:true,has_photo:Boolean(saved.has_photo),updated:saved.updated});
  }
  if(p==='/api/admin/import-groups'){
   if(b.confirm!==true||!Array.isArray(b.groups)||b.groups.length>80)return fail('Confirme a importação de até 80 grupos');
   const items=[];
   for(const g of b.groups){
    if(!chat(String(g.chat_id))||!Array.isArray(g.robots))return fail('Grupo inválido');
    const robots=[...new Set(g.robots)];if(!robots.length||robots.some(x=>!ROBOTS.has(x)))return fail('Robô desconhecido');
    items.push({chat_id:String(g.chat_id),name:str(g.name,80),robots});
   }
   if(b.owner&&!ids(String(b.owner)))return fail('ID de referência inválido');
   for(const g of items){
    await run(e,'INSERT OR IGNORE INTO groups(id,name,chat_id,enabled,guard) VALUES(?,?,?,0,0)',uuid(),g.name,g.chat_id);
    const row=await one(e,'SELECT id FROM groups WHERE chat_id=?',g.chat_id);
    for(const robot of g.robots)await run(e,'INSERT OR IGNORE INTO signal_links(group_id,robot) VALUES(?,?)',row.id,robot);
   }
   if(b.owner)await run(e,'INSERT INTO owner_reference(id,telegram_id,updated) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET telegram_id=excluded.telegram_id,updated=excluded.updated',String(b.owner),now());
   await audit(e,'grupos_nexo_importados',String(items.length));return response({ok:true,total:items.length});
  }
  if(p==='/api/admin/manual'){
   const g=await one(e,'SELECT id FROM groups WHERE id=?',String(b.group));const u=String(b.telegram_id);
   if(!g||!ids(u)||b.confirm!==true)return fail('Grupo, ID e confirmação obrigatórios');
   if(b.revoke===true){await run(e,'DELETE FROM manual_access WHERE group_id=? AND telegram_id=?',g.id,u);await audit(e,'cortesia_revogada',g.id+':'+u)}
   else {await run(e,'INSERT INTO manual_access(group_id,telegram_id,granted_by,reason,granted_at) VALUES(?,?,?,?,?) ON CONFLICT(group_id,telegram_id) DO UPDATE SET reason=excluded.reason,granted_at=excluded.granted_at,granted_by=excluded.granted_by',g.id,u,'ADM site',str(b.reason,160),now());await audit(e,'cortesia_adm_site',g.id+':'+u)}
   return response({ok:true});
  }
  if(p==='/api/admin/group'){
   const id=b.id||uuid(),name=str(b.name,80),chatId=String(b.chat_id);if(!chat(chatId))return fail('ID de supergrupo/canal privado inválido');
   const old=await one(e,'SELECT * FROM groups WHERE id=?',id);if(old&&old.chat_id!==chatId)return fail('Não mude o ID de um grupo existente; crie outro');
   const g={id,name,chat_id:chatId,enabled:b.enabled?1:0,guard:b.guard?1:0};
   if(g.enabled&&!old?.enabled){const status=await connection(e,g);if(!status.ok)return fail(status.reason,409)}
   if(old?.enabled&&!g.enabled&&await paidActive(e,g.id))return fail('Há assinantes ativos. Oculte a vitrine em vez de desativar convites.',409);
   await run(e,'INSERT INTO groups(id,name,chat_id,enabled,guard) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,enabled=excluded.enabled,guard=excluded.guard',id,name,chatId,g.enabled,g.guard);
   await audit(e,'grupo_configurado',id);return response({ok:true,id})
  }
  if(p==='/api/admin/product'){
   const id=b.id||uuid(),title=str(b.title,100),description=str(b.description,400),regular=num(b.regular,100,10000000),promo=b.promo==null?null:num(b.promo,100,regular),days=num(b.days,1,3650);
   const groups=[...new Set(b.group_ids||[])];if(!groups.length||groups.length>8)return fail('Selecione de 1 a 8 grupos');
   for(const g of groups)if(!await one(e,'SELECT id FROM groups WHERE id=?',g))return fail('Grupo inválido');
   if(!['mp','infinite'].includes(b.provider)||b.promo_on&&!promo)return fail('Oferta inválida');
   const end=b.promo_end==null?null:num(b.promo_end,1,4102444800);
   await run(e,'INSERT INTO products(id,title,description,regular,promo,promo_end,promo_on,days,group_ids,provider,enabled) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,regular=excluded.regular,promo=excluded.promo,promo_end=excluded.promo_end,promo_on=excluded.promo_on,days=excluded.days,group_ids=excluded.group_ids,provider=excluded.provider,enabled=excluded.enabled',id,title,description,regular,promo,end,b.promo_on?1:0,days,JSON.stringify(groups),b.provider,b.enabled?1:0);
   await audit(e,'oferta_configurada',id);return response({ok:true,id})
  }
  if(p==='/api/admin/revoke'){
   const o=await one(e,'SELECT * FROM orders WHERE id=?',String(b.id));if(!o||o.status!=='paid'||b.confirm!==true)return fail('Confirmação necessária');
   await revoke(e,o,str(b.reason,160));ctx?.waitUntil(cron(e));return response({ok:true})
  }
  if(p==='/api/admin/result'){
   const id=b.id||uuid(),title=str(b.title,100),a=str(b.from_day,10),z=str(b.to_day,10);
   if(!/^\d{4}-\d{2}-\d{2}$/.test(a)||!/^\d{4}-\d{2}-\d{2}$/.test(z)||a>z)return fail('Período inválido');
   const wins=num(b.wins,0,1000000),losses=num(b.losses,0,1000000);if(wins+losses===0)return fail('Informe pelo menos um resultado');
   const source=str(b.source,200),note=str(b.note,500);
   await run(e,'INSERT INTO results(id,title,from_day,to_day,wins,losses,source,note,published,created) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,from_day=excluded.from_day,to_day=excluded.to_day,wins=excluded.wins,losses=excluded.losses,source=excluded.source,note=excluded.note,published=excluded.published',id,title,a,z,wins,losses,source,note,b.published?1:0,now());
   await audit(e,'resultado_configurado',id);return response({ok:true,id})
  }
  return fail('Rota inexistente',404)
 }
 return fail('Rota inexistente',404)
}
export default {async fetch(r,e,ctx){try{return await handler(r,e,ctx)}catch(err){/* Never expose provider response, token or PII in errors. */return fail('Operação não concluída. Verifique configuração, dados e permissões.',400)}},async scheduled(event,e,ctx){if(config(e))ctx.waitUntil(cron(e))}};
export {active,settle,cron,updateTelegram,confirmMP,confirmInfinite,handler};
