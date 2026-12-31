import test from 'node:test';
import assert from 'node:assert/strict';
import {livePanel245,admitGroup245,completeGroup245,groupCycles245} from '../worker/src/nexo-auto-painel-v245.js';
import {newIndex206,observe206,save206,load206} from '../worker/src/nexo-stat206.js';
import {format247,short247,close247} from '../worker/src/nexo-adaptativo-v247.js';
import {feedbackReference247,auditReference246} from '../worker/public/nexo-reference-v246.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json';
const row=(seq,number)=>({seq,number,minute_epoch:now-5,color:number===0?'white':number<=7?'red':'black',id:'id'+seq});
function snapshot(h,target){
 const numbers=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const t=numbers[i];numbers[i]=numbers[i+7];numbers[i+7]=t;}
 const colors=[numbers.slice(1,8).reduce((a,b)=>a+b,0),numbers.slice(8).reduce((a,b)=>a+b,0),numbers[0]];
 return {version:241,modelVersion:243,referenceVersion:246,result:{head:{...h,game:'blitz-double'},learner243:{color:{target,sequence:[h.number],estimate:colors[target],methodId:1,method:'Teste',validated:false,test:{n:200,hit:90,days:8}},distribution:{numbers,colors,support:1000}}}};
}
async function setup(){
 const map=new Map(),docs=new Map(),events=[],config={runSession:'s',stat207Options:{maxGale:2,showNextNumber:true}};
 const storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};
 const R2={get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k)};
 const env={R2},s=newIndex206();s.ready=true;observe206(s,row(1,0));await save206(storage,s);
 let asks=0;
 async function go(seq,n,target,options={}){
  const r=row(seq,n);docs.set(key,{items:[r,...(docs.get(key)?.items||[])]});
  await livePanel245(env,storage,config,[r],Date.now()+10000,async(type,r,f)=>events.push({type,r,f:structuredClone(f)}),0,!!options.catchup,async(h,deadline,during)=>{asks++;if(options.advance)docs.set(key,{items:[row(seq+1,8),r]});return target===null?null:snapshot(h,target);},await load206(storage,true),true);
 }
 return {storage,go,events,config,R2,asks:()=>asks,state:()=>load206(storage,true)};
}
test('V247 switches target each Gale, preserves entry id and immutable evaluation, stops at G2',async()=>{
 const x=await setup();
 await x.go(2,14,1);await x.go(3,3,0);await x.go(4,12,1);await x.go(5,11,0);
 assert.deepEqual(x.events.map(e=>e.type),['entry_black','gale1','gale2','win_black']);
 assert.deepEqual(x.events.map(e=>e.f.target),['black','red','black','black']);
 assert.ok(x.events.every(e=>e.f.entryTarget247==='black'&&e.f.roundId==='id2'));
 assert.equal(x.asks(),3);
 const s=await x.state();assert.equal(s.audit247.color.n,3);assert.equal(s.audit247.color.hit,1);assert.equal(s.audit247.number.hit,1);assert.equal(s.cycles.win,1);assert.equal(s.pending,null);
 assert.deepEqual(s.audit247.recent.map(r=>[r.expectedColor,r.actual,r.color]),[['black',3,false],['red',12,false],['black',11,true]]);
 await x.go(6,8,0);assert.equal(x.events.at(-1).type,'entry_red');
});
test('V247 missing fresh analysis interrupts and does not count RED or send stale target',async()=>{
 const x=await setup();await x.go(2,14,1);await x.go(3,3,null);
 const s=await x.state();assert.equal(x.events.at(-1).type,'cancel247');assert.equal(s.cycles.red,0);assert.equal(s.cycles.cancelled,1);assert.equal(s.cycles.gale1,0);assert.equal(s.pending,null);
 assert.match(close247(x.events.at(-1).f,row(3,3),'cancel247'),/CICLO INTERROMPIDO/);
 const y=await setup();await y.go(2,14,1);await y.go(3,3,0,{advance:true});assert.equal(y.events.length,1);
});
test('V247 same group fence uses ORIGINAL target through changes, cancellation requires confirmed edit',async()=>{
 const x=await setup(),g={id:'-100',selected:true,admin:true},e={panel245:true,panel247:true,id:'stat206_id2_entry_black',type:'entry_black',runSession:'s'};
 await x.go(2,14,1);assert.equal(await admitGroup245(x.R2,g,e),true);
 await x.go(3,3,0);
 const p=(await x.state()).pending;assert.equal(p.target,'red');assert.equal((await groupCycles245(x.R2,[g],'s',p)).review,0);
 const c={...e,type:'cancel247',stat207EntryId:e.id,id:'cancel'};
 assert.equal(await admitGroup245(x.R2,g,c),true);
 await completeGroup245(x.R2,g,c,{completed:true,confirmed:{}});assert.equal((await groupCycles245(x.R2,[g],'s',p)).open,1);
 await completeGroup245(x.R2,g,c,{completed:true,confirmed:{'panel-edit247':{messageId:2}}});assert.equal((await groupCycles245(x.R2,[g],'s',p)).open,0);
});
test('V247 text compact and no wrong color/forced number; visible prior misses',()=>{
 const f={target:'red',nextNumber:{number:4,estimate:.13},records247:[{expectedColor:'black',expectedNumber:11,actual:3,color:false}]};
 assert.match(format247('ENTRAR LARANJA',f,{showNextNumber:true},1),/GALE 1[\s\S]*Possível pedra: 🟠 4[\s\S]*⚫11 → 🟠3 ×/);
 assert.doesNotMatch(short247(f,{showNextNumber:false}),/4/);
 assert.match(short247({...f,nextNumber:{number:11,estimate:.9}},{showNextNumber:true}),/sem líder/);
});
test('V247 prospective history feedback tracks method without changing probabilities or using future results',()=>{
 const h=row(2,14),prior=snapshot(h,1),next={head:row(3,11),tracking:{parts:[{seq:2,a:[14,11]}]}};
 const a=auditReference246(prior,next);assert.equal(a.methods[1].number.hit,1);assert.equal(a.methods[1].color.hit,1);
 const learner={...prior.result.learner243,color:{...prior.result.learner243.color,validated:true}};
 const outcome=feedbackReference247(learner,{methods:{1:{color:{n:200,hit:0}}}});
 assert.equal(outcome.color.validated,false);assert.equal(outcome.color.estimate,learner.color.estimate);assert.deepEqual(outcome.distribution,learner.distribution);
});
test('V247 enables number by default for new update; explicit saved opt-out persists',async()=>{
 const {options247}=await import('../worker/src/nexo-stat206.js');
 assert.equal(options247({stat207Options:{showNextNumber:false}}).showNextNumber,true);
 assert.equal(options247({stat247NumberConfigured:true,stat207Options:{showNextNumber:false}}).showNextNumber,false);
 assert.equal(options247({stat247NumberConfigured:true,stat207Options:{showNextNumber:true}}).showNextNumber,true);
});
