import test from 'node:test';
import assert from 'node:assert/strict';
import {forecastPanel245,entryDetails245,livePanel245,admitGroup245,completeGroup245,groupCycles245} from '../worker/src/nexo-auto-painel-v245.js';
import {newIndex206,observe206,save206,load206,options207,validOptions207} from '../worker/src/nexo-stat206.js';
const now=Math.floor(Date.now()/1000),key='nexo-v1/games/blitz-double/latest.json';
const row=(seq,number,minute_epoch=now-5)=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black',id:'id'+seq});
function data(head,target=0){
 const p=[.06,.07,.07,.07,.13,.07,.07,.07,.06,.06,.06,.06,.06,.06,.03];
 if(target===1)for(let i=1;i<=7;i++){const tmp=p[i];p[i]=p[i+7];p[i+7]=tmp;}
 const colors=[p.slice(1,8).reduce((a,b)=>a+b,0),p.slice(8).reduce((a,b)=>a+b,0),p[0]];
 return {version:241,modelVersion:243,result:{head:{...head,game:'blitz-double'},learner243:{color:{target,sequence:[head.number],method:'Minuto + pedra',estimate:colors[target],validated:false,test:{n:200,hit:98,days:8}},distribution:{numbers:p,colors,support:1500}}}};
}
function setup(){
 const map=new Map(),docs=new Map();
 const storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};
 const R2={get:async k=>docs.has(k)?{json:async()=>structuredClone(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,JSON.parse(v));return {etag:'x'};},delete:async k=>docs.delete(k)};
 return {storage,R2,docs,env:{R2}};
}
test('V245 one coherent panel distribution, exact head, number inside color, no simulated accuracy',()=>{
 const h=row(10,4),s=data(h);const f=forecastPanel245(s,h);
 assert.equal(f.target,'red');assert.equal(f.nextNumber.number,4);assert.equal(f.nextNumber.estimate,.13);assert.equal(f.validated,false);assert.ok(Math.abs(f.estimate-.55)<1e-8);
 assert.equal(forecastPanel245(s,row(11,4)),null);assert.equal(forecastPanel245(s,row(10,8)),null);assert.equal(forecastPanel245(s,row(10,4,now-6)),null);
 const bad=data(h);bad.result.learner243.distribution.numbers[0]=.7;assert.equal(forecastPanel245(bad,h),null);
 const opposite=data(h,1);assert.equal(forecastPanel245(opposite,h).nextNumber.number,11);
 const tied=data(h);const p=tied.result.learner243.distribution;p.numbers=Array(15).fill(1/15);p.colors=[7/15,7/15,1/15];tied.result.learner243.color.estimate=7/15;assert.equal(forecastPanel245(tied,h),null);
});
test('V245 number checkbox independent; old options accepted, nonboolean rejected',()=>{
 const opts=options207({}),f=forecastPanel245(data(row(10,4)),row(10,4));
 assert.equal(opts.showNextNumber,false);assert.equal(validOptions207(opts),true);
 const old={...opts};delete old.showNextNumber;assert.equal(validOptions207(old),true);
 assert.equal(validOptions207({...opts,showNextNumber:'true'}),false);
 const off=entryDetails245(f,{showDetails:true});assert.ok(!off.some(s=>s.includes('Número mais observado')));assert.match(off[0],/sem vantagem validada/);
 const on=entryDetails245(f,{showNextNumber:true});assert.match(on[1],/🟠4 · 13,00%/);assert.equal(on.length,2);
});
test('V245 fixed color G1 G2 RED; no reforecast mid-cycle or new entry on final round, then new panel color',async()=>{
 const {storage,docs,env}=setup(),s=newIndex206();s.ready=true;observe206(s,row(1,0));await save206(storage,s);
 let config={runSession:'s',stat207Options:{maxGale:2,showNextNumber:true}},requests=0,events=[];
 async function go(seq,n,target=0,catchup=false,deadline=Date.now()+10000){
  const r=row(seq,n);docs.set(key,{items:[r,...(docs.get(key)?.items||[])]});
  await livePanel245(env,storage,config,[r],deadline,async(type,r,f)=>events.push({type,seq:r.seq,target:f.target,options:f.options}),0,catchup,async h=>{requests++;return data(h,target);},await load206(storage,true));
 }
 await go(2,4);config.stat207Options={maxGale:0,showNextNumber:false};
 await go(3,11,1);await go(4,12,1);await go(5,9,1);
 assert.deepEqual(events.map(x=>x.type),['entry_red','gale1','gale2','red']);assert.ok(events.every(x=>x.target==='red'&&x.options.maxGale===2&&x.options.showNextNumber));assert.equal(requests,1);
 await go(6,3,1);await go(6,3,1);
 assert.equal(events.at(-1).type,'entry_black');assert.equal(events.at(-1).options.maxGale,0);assert.equal(events.at(-1).options.showNextNumber,false);assert.equal(requests,2);
 await go(7,0);assert.equal(events.at(-1).type,'win_white');assert.equal(requests,2);
 await go(8,4,0,true);assert.equal(requests,2);
 await go(9,5,0,false,Date.now()-1);assert.equal(requests,2);
});
test('V245 catches head advancing during analysis, no old signal; no leader means no signal',async()=>{
 const {storage,docs,env}=setup(),s=newIndex206();s.ready=true;observe206(s,row(1,0));await save206(storage,s);
 let sent=0,requests=0;const h=row(2,4);docs.set(key,{items:[h]});
 await livePanel245(env,storage,{runSession:'s'},[h],Date.now()+10000,async()=>sent++,0,false,async()=>{requests++;docs.set(key,{items:[row(3,9),h]});return data(h);},await load206(storage,true));
 assert.equal(sent,0);assert.equal(requests,1);
 await livePanel245(env,storage,{runSession:'s'},[row(3,9)],Date.now()+10000,async()=>sent++,0,false,async()=>null,await load206(storage,true));assert.equal(sent,0);
});
test('V245 group-specific lock survives Gale, ambiguous/expired final, reopens only after confirmed terminal',async()=>{
 const {R2}=setup(),a={id:'-1001',selected:true,admin:true},b={id:'-1002',selected:true,admin:true},priv={id:'123456',private:true};
 const e={panel245:true,type:'entry_red',id:'stat206_id2_entry_red',runSession:'s',seq:2};
 const g={...e,type:'gale1',id:'g1',stat207EntryId:e.id},win={...g,type:'win_red',id:'w'},next={...e,id:'stat206_id5_entry_black',seq:5,type:'entry_black'};
 assert.equal(await admitGroup245(R2,priv,e),false);assert.equal(await admitGroup245(R2,a,e),true);assert.equal(await admitGroup245(R2,b,e),true);
 assert.equal(await admitGroup245(R2,a,g),true);assert.equal(await admitGroup245(R2,a,next),false);
 await completeGroup245(R2,a,g,{completed:true,confirmed:{text:{messageId:11}}});assert.equal(await admitGroup245(R2,a,next),false);
 await completeGroup245(R2,a,win,{completed:true,confirmed:{}});assert.equal(await admitGroup245(R2,a,next),false);
 await completeGroup245(R2,a,win,{completed:true,confirmed:{text:{messageId:12}}});
 assert.equal(await admitGroup245(R2,a,next),true);assert.equal(await admitGroup245(R2,b,next),false);
 assert.deepEqual(await groupCycles245(R2,[a,b],'s',{policy:'panel-v245',roundId:'id5',target:'black'}),{groups:2,open:2,review:1});
 assert.equal(await admitGroup245(R2,b,{...next,runSession:'new'}),true);
});
