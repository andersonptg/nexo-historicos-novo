window.NEXO_DEMO=true;
(()=>{
const t=()=>Math.floor(Date.now()/1000),demo={admin:false,client:null,groups:[{id:'g1',name:'VIP Branco',chat_id:'-1000000000001',enabled:1,guard:0},{id:'g2',name:'VIP Cores',chat_id:'-1000000000002',enabled:1,guard:0}],products:[{id:'p1',title:'VIP Branco',description:'Acesso à comunidade privada e acompanhamento de históricos.',regular:8999,promo:5000,promo_on:1,promo_end:null,days:30,group_ids:'["g1"]',provider:'infinite',enabled:1},{id:'p2',title:'VIP completo',description:'Acesso às duas comunidades privadas.',regular:12999,promo:null,promo_on:0,promo_end:null,days:30,group_ids:'["g1","g2"]',provider:'mp',enabled:1}],orders:[{id:'ex1',title:'VIP Branco',email:'cliente1@example.invalid',telegram_name:'Cliente de exemplo',amount:5000,status:'paid',provider:'infinite',created:t()-1800},{id:'ex2',title:'VIP completo',email:'cliente2@example.invalid',telegram_name:'Outro cliente de exemplo',amount:12999,status:'pending',provider:'mp',created:t()-350}],access:[],results:[{id:'r1',title:'Exemplo de relatório VIP',from_day:'2026-12-20',to_day:'2026-12-22',wins:12,losses:5,source:'Dados fictícios para demonstração',note:'Exemplo de apresentação, sem dados reais da NEXO.',published:1}],audit:[{at:t()-200,event:'Exemplo: entrada aprovada',detail:'Registro fictício'},{at:t()-1800,event:'Exemplo: pagamento confirmado',detail:'Registro fictício'}],config:{sales:false,guard:false,telegram:false,mp:false,infinite:false}};
const clone=x=>JSON.parse(JSON.stringify(x)),price=p=>p.promo_on&&p.promo&&(!p.promo_end||p.promo_end>t())?p.promo:p.regular;
const put=(xs,b)=>{const id=b.id||'demo-'+Math.random().toString(36).slice(2,10);const n={...b,id};const i=xs.findIndex(x=>x.id===id);if(i<0)xs.push(n);else xs[i]=n;return {ok:true,id}};
window.NEXO_SIM=async(p,d)=>{
if(p==='/me')return clone({admin:demo.admin,client:demo.client});
if(p==='/demo/connect'){demo.client={id:'1234567',name:'Comprador de demonstração'};return{ok:true}}
if(p==='/admin/login'){demo.admin=true;return{ok:true}}
if(p==='/logout'){demo.admin=false;demo.client=null;return{ok:true}}
if(p==='/public')return clone({products:demo.products.filter(x=>x.enabled).map(x=>({id:x.id,title:x.title,description:x.description,regular:x.regular,amount:price(x),days:x.days,provider:x.provider,groups:JSON.parse(x.group_ids).map(g=>demo.groups.find(a=>a.id===g)?.name||'Grupo'),available:true})),results:demo.results.filter(x=>x.published),nexo:'https://nexo-historicos-novo.nexopro.workers.dev'});
if(p==='/admin/data')return clone({...demo,summary:{gross:demo.orders.filter(x=>x.status==='paid').reduce((a,b)=>a+b.amount,0),sales:demo.orders.filter(x=>x.status==='paid').length,pending:demo.orders.filter(x=>x.status==='pending').length},active:{total:1+demo.access.length}});
if(p==='/admin/product')return put(demo.products,{...d,group_ids:JSON.stringify(d.group_ids)});
if(p==='/admin/group')return put(demo.groups,d);
if(p==='/admin/result')return put(demo.results,d);
if(p==='/admin/revoke'){if(!d.confirm)throw Error('Confirme a revogação');const x=demo.orders.find(x=>x.id===d.id);if(x)x.status='revoked';demo.access=demo.access.filter(a=>a.order!==d.id);return{ok:true}}
if(p==='/orders'&&d){if(!demo.client)throw Error('Conecte o Telegram');const x=demo.products.find(x=>x.id===d.product),id='sim-'+Math.random().toString(36).slice(2);demo.orders.unshift({id,title:x.title,amount:price(x),email:d.email,telegram_name:demo.client.name,provider:x.provider,product:x.id,status:'pending',created:t(),sim:true});return{id,amount:price(x)}}
if(p==='/orders')return clone({orders:demo.orders.filter(x=>x.sim),access:demo.access});
if(p==='/demo/pay'){const x=demo.orders.find(x=>x.id===d.id&&x.sim);if(!x||x.status!=='pending')throw Error('Pedido inválido');x.status='paid';const prod=demo.products.find(a=>a.id===x.product);for(const g of JSON.parse(prod.group_ids)){demo.access.push({id:g,name:demo.groups.find(a=>a.id===g).name,expires:t()+prod.days*86400,order:x.id})}demo.audit.unshift({at:t(),event:'Simulação: pagamento confirmado',detail:x.id});return{ok:true}}
if(p==='/invite')return{url:'#'};throw Error('Ação não disponível na prévia')
};
})();
