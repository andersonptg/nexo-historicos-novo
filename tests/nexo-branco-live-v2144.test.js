import test from 'node:test';
import assert from 'node:assert/strict';
import {new213,append213} from '../worker/src/nexo-gerador-index-v213.js';
import {forecast214} from '../worker/src/nexo-stat214-analise.js';
import {generateColors214,whiteMinutes214} from '../worker/src/nexo-gerador-modelo-v214.js';
import {combineWhite2144,jointWhite2144,whiteReport2144} from '../worker/src/nexo-branco-inteligente-v2144.js';
import {advancePrivateWhite2144,linkWhite2144,whiteLiveStatus2144,auditScore2144} from '../worker/src/nexo-branco-privado-live-v2144.js';
const t=Math.floor(Date.now()/60000)*60,owner='111111111',prefix='nexo-v1/games/blitz-double/';
const row=(seq,number,minute_epoch=t)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black'});
test('V214.4 finds a white-specific historical formation even while red remains the most frequent color; chronological evidence and actual number order',()=>{
 const s=new213(),base=t-16*86400;let seq=0;
 for(let d=0;d<16;d++)for(let i=0;i<120;i++){const b=base+d*86400+i*180,day=new Date(b*1000).toISOString().slice(0,10);for(const [j,n] of [1,8,5,i%3===0?0:4,12,12,8,2].entries())append213(s,row(++seq,n,b+Math.floor(j/3)*60),j===0,day);}
 for(const n of [1,8,5])append213(s,row(++seq,n,t),false,new Date(t*1000).toISOString().slice(0,10));
 const normal=generateColors214(s),white=forecast214(s,Infinity,1800000,{whiteOnly:true}),minute=whiteMinutes214(s,t*1000+5000),joint=jointWhite2144(s,t*1000+5000).candidate;
 assert.equal(normal.forecast.target,'red');assert.equal(white.target,'white');assert.ok(white.probabilities[2]<.5&&white.probabilities[2]>white.baseline[2]);assert.ok(white.validation.count>=20);
 assert.ok(joint?.validated);assert.ok(Number.isFinite(joint.lower));
 const f=combineWhite2144(s,normal,minute,t*1000+5000);assert.equal(f.validated,true);assert.equal(f.kind,'next');assert.deepEqual(f.numberedSequence,[1,8,5]);assert.match(whiteReport2144(f,row(seq,5)),/⚪ BRANCO/);
 assert.ok(f.estimated<1);assert.ok(f.compared.some(x=>x.source==='context'));assert.ok(f.compared.some(x=>x.source==='formation'));
});
test('V214.4 white minute validation screening has finite confidence bounds and never uses expired target',()=>{
 const s=new213(),base=t-16*86400;let seq=0;
 for(let d=0;d<16;d++)for(let i=0;i<24;i++)for(let j=0;j<12;j++){
  const a=base+d*86400+(i*12+j)*60,ds=new Date(a*1000).toISOString().slice(0,10);
  for(const n of (j===0?[4,9]:j===1?[0,12]:[2,13]))append213(s,row(++seq,n,a),false,ds);
 }
 for(const n of [4,9])append213(s,row(++seq,n,t),false,new Date(t*1000).toISOString().slice(0,10));
 const m=whiteMinutes214(s,t*1000+1000);assert.equal(m.validated,true);assert.ok(Number.isFinite(m.lower));assert.ok(m.lower>m.baseline);
 const f=combineWhite2144(s,generateColors214(s),m,t*1000+1000);assert.ok(f.compared.some(x=>x.source==='minutes'));assert.ok(f.estimated<1);
 assert.equal(whiteMinutes214(s,(t+601)*1000).target,null);
});
function fake(){
 const docs=new Map([['nexo-v3/telegram/owner.json',{id:owner}]]),m=new Map(),sent=[];
 const env={R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null}};
 const st={get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v))};
 const bots=[{botId:'100001',role:'white-live',enabled:true,webhookConfirmed:true,revision:1,liveIdentity:'a',liveSince:1},{botId:'100002',role:'query',enabled:true,webhookConfirmed:true,revision:1},{botId:'100003',role:'white-live',enabled:true,webhookConfirmed:true,revision:1,liveIdentity:'b',liveSince:1}];
 const registry=async()=>structuredClone(bots);const send=async(c,id,text)=>sent.push({bot:c.botId,id,text});
 let rows=[];
 const add=r=>{rows.push(r);docs.set(prefix+'latest.json',{items:rows.slice().reverse()});return r};
 const seed=Array.from({length:100},(_,i)=>({seq:i+1,day:'day'+(i%4),hit:1,base:.1,loss:.01,baseLoss:.81}));
 const advance=(h,f,live=true)=>advancePrivateWhite2144(env,st,h,f,live,registry,send);
 return {docs,st,bots,add,advance,seed,sent,env};
}
const forecast=(r,kind='next',minute=null)=>({validated:true,seq:r.seq,length:2,kind,minute,estimated:.8,baseline:.07,trainTotal:100,trainHits:90,testTotal:50,testHits:45,method:'Teste',numberedSequence:[8,r.number]});
test('V214.4 scheduled minute only sends in advance through linked dedicated bot; closes full minute, no retries, no other bots',async()=>{
 const h=fake(),old=Date.now;try{
  Date.now=()=>t*1000+5000;await linkWhite2144(h.st,h.bots[0],owner);await h.st.put('nx2144/audit',{next:[],minute:h.seed,previous:null,lastClose:100,lastHead:100});
  const a=h.add(row(103,5,t)),f=forecast(a,'minute',t+120);
  assert.equal((await h.advance(a,f)).state,'scheduled');assert.equal(h.sent.length,0);
  Date.now=()=>t*1000+65000;const b=h.add(row(104,8,t+60));await h.advance(b,null);
  assert.equal(h.sent.length,1);assert.equal(h.sent[0].bot,'100001');assert.equal(h.sent[0].id,owner);assert.match(h.sent[0].text,/Minuto:/);
  await h.advance(b,null);assert.equal(h.sent.length,1);
  Date.now=()=>t*1000+125000;const c=h.add(row(105,0,t+120));await h.advance(c,null);assert.equal(h.sent.length,1);
  const d=h.add(row(106,7,t+120));await h.advance(d,null);assert.equal(h.sent.length,1);
  Date.now=()=>t*1000+185000;const e=h.add(row(107,9,t+180));await h.advance(e,null);assert.equal(h.sent.length,2);assert.match(h.sent[1].text,/Branco observado/);assert.match(h.sent[1].text,/0 · 7/);
  await h.advance(e,null);assert.equal(h.sent.length,2);assert.equal((await whiteLiveStatus2144(h.st,h.bots[0],owner)).last.state,'resolved');
 }finally{Date.now=old;}
});
test('V214.4 no sends without forward validation, on pause, past minute, missing round or unverified owner',async()=>{
 const h=fake(),old=Date.now;try{
  Date.now=()=>t*1000+5000;await linkWhite2144(h.st,h.bots[0],owner);
  let a=h.add(row(10,5));assert.equal((await h.advance(a,forecast(a))).state,'observing');assert.equal(h.sent.length,0);
  let b=h.add(row(11,0));await h.advance(b,null);assert.equal((await whiteLiveStatus2144(h.st,h.bots[0],owner)).next.count,1);
  await h.st.put('nx2144/audit',{next:h.seed,minute:h.seed,previous:null,lastHead:11,lastClose:11});
  a=h.add(row(13,4));await h.advance(a,forecast(a,'minute',t-60));assert.equal(h.sent.length,0);
  const c=h.add(row(14,8));await h.advance(c,forecast(c,'minute',t+120));assert.equal(h.sent.length,0);
  Date.now=()=>t*1000+65000;const d=h.add(row(16,12,t+60));await h.advance(d,null);assert.equal(h.sent.length,0);
  h.bots[0].enabled=false;const e=h.add(row(18,4,t+60));await h.advance(e,forecast(e));assert.equal(h.sent.length,0);
  assert.equal(auditScore2144([]).ready,false);assert.equal(auditScore2144(h.seed).ready,true);
 }finally{Date.now=old;}
});

test('V214.4 optional private trial reports are labeled experimental, never delivered via query bot or unlinked owner',async()=>{
 const h=fake(),old=Date.now;try{
  Date.now=()=>t*1000+5000;h.bots[0].liveTest=true;h.bots[2].liveTest=true;await linkWhite2144(h.st,h.bots[0],owner);
  const a=h.add(row(10,4));await h.advance(a,forecast(a));assert.equal(h.sent.length,1);assert.equal(h.sent[0].bot,'100001');assert.match(h.sent[0].text,/OBSERVAÇÃO EXPERIMENTAL/);assert.match(h.sent[0].text,/não é sinal validado/);
  const b=h.add(row(11,8));await h.advance(b,null);assert.equal(h.sent.length,2);assert.match(h.sent[1].text,/RESULTADO EXPERIMENTAL/);
 }finally{Date.now=old;}
});
