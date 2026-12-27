import test from 'node:test';
import assert from 'node:assert/strict';
import {whiteControl2143,setWhiteMode2143,liveNeeded2143,recordShared2143,whiteAdvance2143} from '../worker/src/nexo-ao-vivo-v2143.js';
import {requestSharedAuto2143} from '../worker/src/nexo-gerador-telegram-v214.js';
import {newIndex206,save206,load206,live206} from '../worker/src/nexo-stat206.js';
const root='nexo-branco-vip/v1/',prefix='nexo-v1/games/blitz-double/';
const cfg=root+'config.json',group='-100100001',other='-100100002',owner='9876543';
const t=Math.floor(Date.now()/60000)*60, row=(seq,number)=>({seq,number,minute_epoch:t,color:number===0?'white':number<=7?'red':'black',id:String(seq).padStart(32,'0')});
const f=(seq,target='white')=>({target,seq,length:2,validated:true,policy:'validated-v214',probabilities:target==='white'?[.1,.1,.8]:[.8,.1,.1],baseline:[7/15,7/15,1/15]});
function setup(){
 const docs=new Map([[cfg,{catalogV155:true,enabled:false,runEpoch:1,revision:1}],[root+'groups.json',[{id:group,selected:true,admin:true},{id:other,selected:true,admin:false}]],['nexo-v3/telegram/owner.json',{id:owner}]]),state=new Map();
 const env={R2:{get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>docs.set(k,JSON.parse(v))}};
 const st={get:async k=>structuredClone(state.get(k)),put:async(k,v)=>state.set(k,structuredClone(v)),transaction:async fn=>fn({put:async(k,v)=>state.set(k,structuredClone(v))})};
 return {docs,env,st};
}
test('V214.3 Branco: independent mode requires paused master; selected authorized destinations only; private owner isolated',async()=>{
 const {docs,env}=setup();
 assert.equal(await liveNeeded2143(env),false);
 await setWhiteMode2143(env,true);assert.equal((await whiteControl2143(env)).active,false);
 docs.get(cfg).enabled=true;assert.equal(await liveNeeded2143(env),true);
 assert.deepEqual((await whiteControl2143(env)).targets,[group]);
 await assert.rejects(setWhiteMode2143(env,false),/Pause/);
 docs.get(cfg).privateOnly=true;assert.deepEqual((await whiteControl2143(env)).targets,[owner]);
 docs.get(cfg).enabled=false;await setWhiteMode2143(env,false);assert.equal(await liveNeeded2143(env),false);
 docs.set('nexo-v3/admin/settings.json',{stat206Enabled:true,botEnabled:false});assert.equal(await liveNeeded2143(env),true);
});
test('V214.3 Branco: no retrospective entry, no send without quality, matching shared head once, actual result only to confirmed targets and no send when paused',async()=>{
 const {docs,env,st}=setup(),sent=[];
 await setWhiteMode2143(env,true);docs.get(cfg).enabled=true;
 let head=row(10,4);
 const advance=(forecast,ready=true,live=true)=>whiteAdvance2143(env,st,head,forecast,{ready},live,async(token,id,text)=>sent.push({id,text}),async()=>'123456:'+'a'.repeat(35),'mesma análise',async()=>head);
 assert.equal((await advance(f(10))).state,'baseline');assert.equal(sent.length,0);
 head=row(11,5);assert.equal((await advance(f(11),false)).state,'waiting');
 head=row(12,6);assert.equal((await advance(f(12,'black'))).state,'waiting');
 head=row(13,7);assert.equal((await advance(f(13),true,false)).state,'waiting');
 assert.equal((await advance(f(13))).state,'sent');assert.deepEqual(sent,[{id:group,text:'mesma análise'}]);
 assert.equal((await advance(f(13))).state,'unchanged');assert.equal(sent.length,1);
 head=row(14,0);assert.equal((await advance(f(14))).state,'settled');assert.match(sent[1].text,/⚪0 — Branco observado/);assert.equal(sent[1].id,group);
 head=row(15,8);docs.get(cfg).enabled=false;assert.equal((await advance(f(15))).state,'paused');assert.equal(sent.length,2);
});
test('V214.3 shared audit: separate observations, no repeats or missing rounds',async()=>{
 const {env,st}=setup();
 await recordShared2143(env,st,row(10,1),f(10));
 let q=await recordShared2143(env,st,row(11,0),null);assert.equal(q.white.count,1);assert.equal(q.colors.count,0);
 q=await recordShared2143(env,st,row(11,0),null);assert.equal(q.white.count,1);
 await recordShared2143(env,st,row(12,8),f(12,'red'));
 q=await recordShared2143(env,st,row(13,4),null);assert.equal(q.colors.count,1);assert.equal(q.white.count,1);
 await recordShared2143(env,st,row(14,8),f(14));q=await recordShared2143(env,st,row(16,0),null);assert.equal(q.white.count,1);assert.equal(q.white.ready,false);
});
test('V214.3 Cores: same shared result but Branco cannot open a Cores cycle; missing shared analysis cannot open one either',async()=>{
 const {env,st,docs}=setup();
 const s=newIndex206();s.ready=true;s.lastSeq=10;s.lastAt=t;s.lastNumber=4;await save206(st,s);
 const settings={runSession:'shared',runStartedAt:t-20,stat206Enabled:true,botEnabled:false};const sent=[];
 const r=row(11,8);docs.set(prefix+'latest.json',{items:[r]});
 await live206(env,st,settings,[r],Date.now()+5000,async e=>sent.push(e),0,false,{head:r,forecast:f(11),quality:{colors:{ready:true}}});
 const after=await load206(st);assert.equal(after.forecast.target,'white');assert.equal(after.pending,null);assert.equal(sent.length,0);
 const r2=row(12,3);docs.set(prefix+'latest.json',{items:[r2,r]});await live206(env,st,settings,[r2],Date.now()+5000,async e=>sent.push(e),0,false,null);
 assert.equal((await load206(st)).pending,null);assert.equal(sent.length,0);
});
test('V214.3 shared coordinator rejects mismatched sequence or number',async()=>{
 let head=row(11,8),reply={ok:true,head,forecast:f(11)};
 const env={NEXO_COORDINATOR:{idFromName:x=>x,get:()=>({fetch:async()=>Response.json(reply)})}};
 assert.deepEqual(await requestSharedAuto2143(env,head),reply);
 reply={...reply,head:{...head,number:4}};assert.equal(await requestSharedAuto2143(env,head),null);
});
