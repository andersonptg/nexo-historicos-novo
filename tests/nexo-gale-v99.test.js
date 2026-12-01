import test from 'node:test';
import assert from 'node:assert/strict';
import * as blitz from '../worker/src/adm.js';
import * as brabet from '../worker/src/brabet-cores-v64.js';
import worker from '../worker/src/index.js';
function memory(){
 const m=new Map();const R2={get:async k=>m.has(k)?{json:async()=>JSON.parse(m.get(k)),body:m.get(k)}:null,put:async(k,v)=>{m.set(k,typeof v==='string'?v:JSON.stringify(v));return {}},delete:async k=>m.delete(k),list:async({prefix,limit=100})=>({objects:[...m.keys()].filter(k=>k.startsWith(prefix)).slice(0,limit).map(key=>({key})),truncated:false})};
 return {m,R2,put:(k,v)=>m.set(k,JSON.stringify(v))};
}
const id=n=>n.toString(16).padStart(32,'0');
for(const [name,api,game,root,emoji] of [['Blitz',blitz,'blitz-double','nexo-v3/','🟠'],['Brabet',brabet,'brabet-double','nexo-brabet-cores/v64/','🔴']]){
 test(name+' formatador: divisoria fina, sem texto e sem misturar ciclos',()=>{
  let a={};let x=api.galeStoneV99(a,{color:'red',number:2});assert.equal(api.galeTextV99(game,'stones','gale1',x),emoji+' 2');
  let y=api.galeStoneV99(a,{color:'red',number:7});assert.equal(api.galeTextV99(game,'stones','gale2',y),emoji+' 2 │ '+emoji+' 7');assert.equal(x.length,1);
  assert.equal(api.galeTextV99(game,'text','gale2',y),null);assert.equal(api.galeTextV99(game,'stones','win_white',y),null);assert.equal(api.galeTextV99('other','stones','gale2',y),null);
  assert.equal(api.galeTextV99(game,'stones','gale2',api.galeStoneV99({}, {color:'black',number:10})),'⚫ 10');
 });
 for(const count of [1,65])test(name+' fluxo persistente '+count+' estrategias, troca de ciclo e modo tradicional',async()=>{
  const {m,R2,put}=memory();const env={R2,NEXO_ACTIVE_GAME:game};const key=root+'admin/'+(name==='Blitz'?'strategies-blitz-v1.json':'strategies.json');
  const ss=Array.from({length:count},(_,i)=>({id:id(i+1),name:'Regra '+i,gameId:game,pattern:['red'],target:'black',enabled:true,archived:false,maxGale:2,messages:{gale1:'TEXTO 1',gale2:'TEXTO 2'},media:{},updatedAt:1}));
  put(key,ss);put(root+'admin/settings.json',{botEnabled:true,privateOnly:false});put(root+'admin/global-signals.json',{galeFormat:'stones',templates:{}});
  for(const s of ss)put(root+'runtime/'+s.id+'.json',{lastSeq:0,recent:[],active:null});
  const run=(seq,n,color)=>api.processNewRounds(env,{id:game},[{seq,id:id(seq+1000),number:n,color,minute_epoch:Math.floor(Date.now()/60000)*60}]);
  const ev=()=>[...m].filter(([k])=>k.startsWith(root+'events/')).map(([,v])=>JSON.parse(v));
  await run(1,4,'red');await run(2,2,'red');await run(3,7,'red');await run(4,10,'black');
  assert.equal(ev().find(e=>e.seq===2&&e.type==='gale1')?.message,emoji+' 2');assert.equal(ev().find(e=>e.seq===3&&e.type==='gale2')?.message,emoji+' 2 │ '+emoji+' 7');
  assert.ok(ev().some(e=>e.seq===4&&e.type==='win_black'));
  await run(5,4,'red');await run(6,3,'red');assert.equal(ev().find(e=>e.seq===6&&e.type==='gale1')?.message,emoji+' 3');
  put(root+'admin/global-signals.json',{galeFormat:'text',templates:{}});await run(7,5,'red');assert.equal(ev().find(e=>e.seq===7&&e.type==='gale2')?.message,'TEXTO 2');
 });
}
test('ADM: modo independente, autenticacao e preservacao dos textos',async()=>{
 const {R2,put}=memory();const env={R2,NEXO_ADM_PASSWORD:'h'.repeat(38),NEXO_ACTIVE_GAME:'blitz-double'};
 const req=(path,method='GET',body,cookie='')=>new Request('https://nexo.test'+path,{method,headers:{Origin:'https://nexo.test','Content-Type':'application/json',Cookie:cookie},...(body?{body:JSON.stringify(body)}:{})});
 const body={mode:'galeFormat',galeFormat:'stones',sendMainEntryV102:false,replyEntryV103:true},a='/api/adm/global-signals',b='/api/adm/brabet-cores/global-signals';
 assert.equal((await worker.fetch(req(a,'PUT',body),env)).status,401);
 const login=await worker.fetch(req('/api/adm/login','POST',{password:env.NEXO_ADM_PASSWORD}),env);assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 put('nexo-v3/admin/global-signals.json',{templates:{gale1:{saved:true,text:'ANTIGO',type:'text'}}});
 const saved=await worker.fetch(req(a,'PUT',body,cookie),env);assert.equal(saved.status,200);const c=(await saved.json()).config;assert.equal(c.galeFormat,'stones');assert.equal(c.templates.gale1.text,'ANTIGO');
 assert.notEqual((await (await worker.fetch(req(b,'GET',null,cookie),env)).json()).config.galeFormat,'stones');
 assert.equal(c.sendMainEntryV102,false);assert.equal(c.replyEntryV103,true);
 assert.equal((await (await worker.fetch(req(b,'GET',null,cookie),env)).json()).config.replyEntryV103,false);
 assert.notEqual((await (await worker.fetch(req(b,'GET',null,cookie),env)).json()).config.sendMainEntryV102,false);
 assert.equal((await worker.fetch(req(b,'PUT',{...body,sendMainEntryV102:true,replyEntryV103:false},cookie),env)).status,200);
 assert.equal((await worker.fetch(req(a,'PUT',{...body,sendMainEntryV102:'false'},cookie),env)).status,400);
 assert.equal((await (await worker.fetch(req(b,'GET',null,cookie),env)).json()).config.sendMainEntryV102,true);
 assert.equal((await (await worker.fetch(req(b,'GET',null,cookie),env)).json()).config.replyEntryV103,false);
 assert.equal((await worker.fetch(req(a,'PUT',{...body,replyEntryV103:'true'},cookie),env)).status,400);
 assert.equal((await worker.fetch(req(a,'PUT',{mode:'galeFormat',galeFormat:'bad'},cookie),env)).status,400);
 assert.equal((await worker.fetch(req(a,'PUT',{mode:'galeFormat',galeFormat:'text'},cookie),env)).status,200);
 assert.equal((await (await worker.fetch(req(a,'GET',null,cookie),env)).json()).config.sendMainEntryV102,false);
 assert.equal((await (await worker.fetch(req(a,'GET',null,cookie),env)).json()).config.replyEntryV103,true);
 assert.equal((await (await worker.fetch(req(b,'GET',null,cookie),env)).json()).config.galeFormat,'stones');
});
