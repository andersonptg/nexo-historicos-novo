import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {captureURL,liveCapturePage} from '../worker/src/nexo-live-capture-v188.js';
import {maintainGenerator214} from '../worker/src/nexo-gerador-telegram-v214.js';
import {new213,append213} from '../worker/src/nexo-gerador-index-v213.js';
import {whiteMinutes214} from '../worker/src/nexo-gerador-modelo-v214.js';
const t=Math.floor(Date.now()/60000)*60;
const row=(seq,number,minute_epoch=t)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black'});
const root='nexo-v1/games/blitz-double/',rows=[row(100,8),row(101,0),row(102,3)];
const page=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');
const script=readFileSync(new URL('../worker/public/nexo-capture-v188.js',import.meta.url),'utf8');
test('V218 real signed screenshot inherits current history CSS in cascade order for every theme, independent of brand',async()=>{
 for(const mode of ['none','natal','ano2027','carnaval','halloween','inverno']){
  const docs=new Map([[root+'latest.json',{game_id:'blitz-double',items:rows}],['nexo-ui/v105/season.json',{mode,revision:1}]]);
  const env={NEXO_V1_INGEST_TOKEN:'fixture',R2:{get:async key=>docs.has(key)?{json:async()=>docs.get(key)}:null},ASSETS:{fetch:async()=>new Response(page.replace('</head>','<link rel="stylesheet" href="/nexo-v999-theme.css?v=1"><link rel="stylesheet" href="https://example.invalid/ext.css"></head>'))}};
  const url=new URL(await captureURL(env,'blitz-double',rows)),r=await liveCapturePage(new Request(url),env,url);
  assert.equal(r.status,200);const html=await r.text();
  assert.match(html,new RegExp('data-nx107="'+mode+'"'));
  assert.ok(html.indexOf('nexo-visual-v186.css')<html.indexOf('nexo-v2161-white.css'));
  assert.ok(html.indexOf('nexo-v2161-white.css')<html.indexOf('nexo-v217-visual.css'));
  assert.match(html,/nexo-v999-theme\.css/);assert.doesNotMatch(html,/example\.invalid/);
  assert.match(html,/nexo-capture-v188\.js\?v=218/);
  assert.deepEqual(JSON.parse(html.match(/id="nx188-data">([^<]+)/)[1]).map(r=>r.number),[8,0,3]);
 }
});
test('V218 capture refuses outdated Blitz asset even if legacy CSS is present; Brabet keeps its own scope',async()=>{
 async function simulate(game,asset,{theme='natal',decode=true}={}){
  const crop={dataset:{}},rootNode={dataset:{nx107:theme},style:{setProperty(){}}},stone={},grid={children:[],append(n){this.children.push(n)},querySelectorAll:()=>[stone]};
  let decoded=0;
  const hist={dataset:{nexoGame:game}};
  const doc={documentElement:rootNode,readyState:'complete',fonts:{ready:Promise.resolve()},getElementById:id=>({'nx6-grid':grid,'nx188-capture':crop,'nx188-data':{textContent:JSON.stringify(rows)},'n67-history':hist}[id])};
  const origin='https://nexo-historicos-novo.nexopro.workers.dev';
  const ctx={document:doc,window:{NexoStone188:{make:r=>r}},location:{origin},URL,Set,JSON,Promise,
   getComputedStyle:(node,pseudo)=>node===rootNode?{getPropertyValue:()=> 'url("/nexo-v216-blitz-white.png?v=216")'}:{backgroundImage:pseudo?'none':'url("'+origin+'/'+asset+'")',display:pseudo==='::after'?'none':'block',content:'none'},
   Image:class{async decode(){decoded++;if(!decode)throw Error('asset unavailable')}},
   requestAnimationFrame:fn=>fn()};
  await vm.runInNewContext(script,ctx);
  return {ready:crop.dataset.ready,decoded};
 }
 for(const theme of ['none','natal','ano2027','halloween']){
  assert.equal((await simulate('blitz-double','nexo-v216-blitz-white.png',{theme})).ready,'1');
  assert.equal((await simulate('blitz-double','nexo-v186-white.png',{theme})).ready,undefined);
  assert.equal((await simulate('brabet-double','nexo-v186-white.png',{theme})).ready,'1');
 }
 assert.equal((await simulate('blitz-double','nexo-v216-blitz-white.png',{decode:false})).ready,undefined);
});
test('V218 keep approved frozen minute ahead of expensive index, no duplicate even on index failure',async()=>{
 const oldNow=Date.now,oldFetch=globalThis.fetch;
 const now=t*1000+5000,owner='111111111',botId='100001',token=botId+':'+('x'.repeat(30)),secret='A'.repeat(48),head=row(102,3,t),start=row(101,8,t-60);
 const iv=new Uint8Array(12),key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret)),{name:'AES-GCM'},false,['encrypt']);
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('NEXO-GERADOR-V213')},key,new TextEncoder().encode(token));
 const b64=x=>btoa(String.fromCharCode(...new Uint8Array(x)));
 const bot={botId,role:'white-live',enabled:true,webhookConfirmed:true,revision:1,liveIdentity:'a',liveSince:1,encrypted:{iv:b64(iv),data:b64(encrypted)}};
 const docs=new Map([[root+'latest.json',{items:[start,head]}],['nexo-gerador-v214/registry.json',{version:214,bots:[bot]}],['nexo-v3/telegram/owner.json',{id:owner}]]);
 const f={validated:true,kind:'minute',minute:t+60,length:2,seq:start.seq,estimated:.2,baseline:.07,trainTotal:100,trainHits:20,testTotal:40,testHits:12,numberedSequence:[3,8],method:'fixture'};
 const data=new Map([['nx2144/link/'+botId,{chat:owner,identity:'a',at:1}],['nx2144/audit',{next:[],minute:[],lastClose:0,lastHead:start.seq,previous:{head:{seq:start.seq,number:start.number,minute_epoch:start.minute_epoch},f,ready:true,at:now-60000}}]]);
 const order=[];
 const env={NEXO_BOT_ENCRYPTION_KEY:secret,R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,list:async()=>{order.push('index');throw Error('fixture index unavailable')}}};
 const st={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 try{
  Date.now=()=>now;
  globalThis.fetch=async (url,opts)=>{assert.ok(String(url).endsWith('/sendMessage'));assert.equal(JSON.parse(opts.body).chat_id,owner);order.push('telegram');return new Response(JSON.stringify({ok:true,result:{message_id:1}}));};
  const r=await maintainGenerator214(env,st,true);assert.equal(r.status,503);
  assert.deepEqual(order,['telegram','index']);assert.equal(data.get('nx2144/delivery/'+botId).state,'sent');
  assert.equal(data.get('nx2144/health').reason,'delivery-confirmed');
  await maintainGenerator214(env,st,true);assert.equal(order.filter(x=>x==='telegram').length,1);
 }finally{Date.now=oldNow;globalThis.fetch=oldFetch;}
});
test('V218 minute engine still screens short samples and uses real chronology',()=>{
 const s=new213();for(let i=0;i<60;i++)append213(s,row(i+1,i%15,t-60*Math.floor((59-i)/2)),false);
 const f=whiteMinutes214(s,t*1000+5000);assert.equal(f.validated,false);assert.equal(f.target,null);
});
