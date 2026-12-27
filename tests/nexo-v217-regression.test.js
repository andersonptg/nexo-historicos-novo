import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advancePrivateWhite2144,linkWhite2144,whiteLiveStatus2144} from '../worker/src/nexo-branco-privado-live-v2144.js';
const owner='111111111',t=Math.floor(Date.now()/60000)*60,key='nexo-v1/games/blitz-double/latest.json';
const row=(seq,number,minute_epoch=t)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black'});
function fake(){
 const docs=new Map([['nexo-v3/telegram/owner.json',{id:owner}]]),data=new Map(),sent=[],rows=[];
 const bot={botId:'100001',role:'white-live',enabled:true,webhookConfirmed:true,revision:1,liveIdentity:'a',liveSince:1};
 const st={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 const env={R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null}};
 const add=r=>{rows.push(r);docs.set(key,{items:rows.slice()});return r};
 const advance=(h,f,live)=>advancePrivateWhite2144(env,st,h,f,live,async()=>[bot],async(...args)=>sent.push(args));
 return {bot,st,add,advance,sent};
}
const forecast=r=>({validated:true,seq:r.seq,length:2,kind:'next',estimated:.3,baseline:.07,numberedSequence:[8,r.number]});
test('V217 pending analysis retains live head without consuming it; maintenance retries only the same confirmed head',async()=>{
 const h=fake();await linkWhite2144(h.st,h.bot,owner);let a=h.add(row(10,5));
 assert.equal((await h.advance(a,null,true)).reason,'analysis-pending');
 assert.equal((await h.st.get('nx2144/audit')).lastHead,0);
 assert.equal((await h.advance(a,forecast(a),false)).state,'observing');
 assert.equal(h.sent.length,0);
 const b=h.add(row(11,0));assert.equal((await h.advance(b,null,true)).state,'done');
 assert.equal((await whiteLiveStatus2144(h.st,h.bot,owner)).next.count,1);
 assert.equal(h.sent.length,0);
});
test('V217 does not open an unconfirmed historical head, resend, or invent validation',async()=>{
 const h=fake();const a=h.add(row(10,5));assert.equal((await h.advance(a,forecast(a),false)).state,'unchanged');
 assert.equal((await h.advance(a,null,true)).reason,'analysis-pending');
 const b=h.add(row(11,4));assert.equal((await h.advance(b,forecast(b),false)).state,'unchanged');
 assert.equal((await h.advance(a,forecast(a),false)).state,'stale');
 assert.equal((await h.advance(b,{...forecast(b),validated:false},true)).reason,'evidence-insufficient');
 assert.equal((await h.advance(b,forecast(b),true)).state,'unchanged');
 assert.equal(h.sent.length,0);assert.equal((await whiteLiveStatus2144(h.st,h.bot,owner)).next.count,0);
});
test('V217 /start does not reset verified link timestamp; identity change still requires relink',async()=>{
 const h=fake();await linkWhite2144(h.st,h.bot,owner);
 const first=await h.st.get('nx2144/link/100001');await h.st.put('nx2144/link/100001',{...first,at:1});
 await linkWhite2144(h.st,h.bot,owner);assert.equal((await h.st.get('nx2144/link/100001')).at,1);
 h.bot.liveIdentity='b';assert.equal((await whiteLiveStatus2144(h.st,h.bot,owner)).linked,false);
 await linkWhite2144(h.st,h.bot,owner);assert.equal((await whiteLiveStatus2144(h.st,h.bot,owner)).linked,true);
});
test('V217 paused dedicated bot does not deliver, does not affect other modules',async()=>{
 const h=fake();h.bot.enabled=false;const a=h.add(row(10,4));
 assert.equal((await h.advance(a,forecast(a),true)).state,'paused');assert.equal(h.sent.length,0);
 assert.equal(await h.st.get('nx2144/audit'),undefined);
});
test('V217 visual scope: no API or storage calls; approved stone retained; reduced-motion and hidden-tab limits',()=>{
 const read=n=>readFileSync(new URL('../worker/public/'+n,import.meta.url),'utf8');
 const js=read('nexo-v217-visual.js'),css=read('nexo-v217-visual.css');
 assert.doesNotMatch(js,/fetch\(|localStorage|setInterval|\.innerHTML\s*=/);
 for(const s of ['blitz-colors','blitz-white','brabet-colors','brabet-white','home','vip','stat','themes','media'])assert.ok(css.includes(s),s);
 for(const s of ['prefers-reduced-motion','nx217-hidden','ano2027','nexo-v216-blitz-white.png','nexo-v217-reveillon.webp'])assert.ok(css.includes(s),s);
 assert.match(css,/content:"11"/);assert.match(css,/content:"4"/);
});
