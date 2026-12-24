import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {captureURL,captureLive,liveCapturePage} from '../worker/src/nexo-live-capture-v188.js';
import {whitePhoto} from '../worker/src/nexo-white-photo-v63.js';
import {historyPreview} from '../worker/src/brabet-cores-preview-v64.js';
const stamp=Math.floor(Date.now()/1000)-10;
const row=(seq,number,minute_epoch=stamp)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black'});
const rows=[row(100,8),row(101,0),row(102,3)];
const page=readFileSync(new URL('../worker/public/historicos.html',import.meta.url),'utf8');
const secret='test-private-key-not-in-url';
const signatureSelector='#nx188-capture[data-ready="1"]';
function fake(){
 const records=new Map([['nexo-v1/games/blitz-double/latest.json',{game_id:'blitz-double',items:rows}],['nexo-cloud-v5/games/brabet-double/history.json',{game_id:'brabet-double',items:[...rows].reverse()}],['nexo-ui/v105/season.json',{mode:'natal',revision:1}]]);
 const png=new Uint8Array(128);png.set([137,80,78,71,13,10,26,10]);const d=new DataView(png.buffer);d.setUint32(16,1200);d.setUint32(20,450);
 const calls=[];
 const env={NEXO_V1_INGEST_TOKEN:secret,R2:{get:async key=>records.has(key)?{json:async()=>records.get(key)}:null},ASSETS:{fetch:async req=>{assert.equal(new URL(req.url).pathname,'/historicos.html');return new Response(page);}}};
 env.NEXO_COLORS_BROWSER={quickAction:async (type,options)=>{
  assert.equal(type,'screenshot');assert.equal(options.selector,signatureSelector);assert.equal(options.waitForSelector.selector,signatureSelector);assert.equal('html' in options,false);
  assert.ok(options.url.startsWith('https://nexo-historicos-novo.lipesanderson.workers.dev/historicos.html?'));
  assert.ok(!options.url.includes(secret));
  const url=new URL(options.url),r=await liveCapturePage(new Request(url),env,url);
  assert.equal(r.status,200);const html=await r.text();
  calls.push(html);return new Response(png);
 }};
 return {env,records,calls};
}
test('Branco screenshot loads real signed NEXO page with exact neighboring rows, latest theme and shared styles',async()=>{
 const {env,calls}=fake();const req=new Request('https://internal/white',{method:'POST',body:JSON.stringify({seq:101,minute:stamp,rows})});
 const res=await whitePhoto(req,env,'blitz-double');assert.equal(res.status,200);const data=await res.json();assert.equal(data.seq,101);assert.equal(data.visualVersion,188);assert.ok(data.photo);
 assert.equal(calls.length,1);const h=calls[0];assert.match(h,/data-nx107="natal"/);assert.match(h,/nexo-visual-v186.css/);assert.match(h,/nexo-stone-v188.js/);
 assert.doesNotMatch(h,/nexo-pro-white.png|nexo-brabet-branco-v1.png|test-private-key/);
 const model=JSON.parse(h.match(/id="nx188-data">([^<]+)/)[1]);assert.deepEqual(model.map(x=>x.number),[8,0,3]);assert.deepEqual(model.map(x=>x.seq),[100,101,102]);
});
test('no photo while neighbor missing, duplicated, or inconsistent',async()=>{
 const {env,records,calls}=fake();
 for(const items of [rows.slice(0,2),[...rows,rows[1]],[rows[0],row(101,9),rows[2]]]){
  records.set('nexo-v1/games/blitz-double/latest.json',{items});
  await assert.rejects(()=>captureLive(env,'blitz-double',rows)); 
 }
 assert.equal(calls.length,0);
});
test('color result may be captured immediately without next stone',async()=>{
 const {env,records,calls}=fake();records.set('nexo-v1/games/blitz-double/latest.json',{items:[rows[0]]});
 const img=await captureLive(env,'blitz-double',[rows[0]]);assert.ok(img.length>100);assert.match(calls[0],/data-mode="single"/);
});
test('private capture URL rejects tampering, invalid signature, missing key, and changed confirmed results',async()=>{
 const {env,records}=fake();const url=new URL(await captureURL(env,'brabet-double',rows));const req=u=>new Request(u);
 assert.equal((await liveCapturePage(req(url),env,url)).status,200);
 const changed=new URL(url);changed.searchParams.set('nx188capture',changed.searchParams.get('nx188capture').replace('101,0','101,5'));assert.equal((await liveCapturePage(req(changed),env,changed)).status,403);
 assert.equal((await liveCapturePage(req(url),{...env,NEXO_V1_INGEST_TOKEN:'wrong'},url)).status,403);
 records.set('nexo-cloud-v5/games/brabet-double/history.json',{items:[rows[0],rows[1]]});assert.equal((await liveCapturePage(req(url),env,url)).status,503);
});
test('Brabet actual history preview uses same URL and photo renderer',async()=>{
 const {env,calls}=fake();const r=await historyPreview(env);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.match(calls[0],/data-nexo-game="brabet-double"/);
});
test('direction left only reverses the visual order; white remains centered',async()=>{
 const {env,calls}=fake();await captureLive(env,'blitz-double',rows,'left');assert.deepEqual(JSON.parse(calls[0].match(/id="nx188-data">([^<]+)/)[1]).map(x=>x.number),[3,0,8]);
});
test('history shared component loaded before actual grid script; capture readiness requires updated image',()=>{
 assert.match(page,/nexo-stone-v188\.js[\s\S]*nexo-v67\.js/);
 const js=readFileSync(new URL('../worker/public/nexo-v67.js',import.meta.url),'utf8');assert.match(js,/window\.NexoStone188\?\.make/);
 const capture=readFileSync(new URL('../worker/public/nexo-capture-v188.js',import.meta.url),'utf8');assert.match(capture,/image\.decode\(\)/);assert.match(capture,/crop\.dataset\.ready='1'/);
 const visual=readFileSync(new URL('../worker/public/nexo-visual-v186.css',import.meta.url),'utf8');assert.match(visual,/nexo-v186-white\.png/);
});
