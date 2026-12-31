import test from 'node:test';
import assert from 'node:assert/strict';
import {keys251,labels251,labels250,contextual250,referenceContext250,createContext250,table250,weekday251} from '../worker/public/nexo-context-v250.js';
import {trainCores249} from '../worker/public/nexo-cores-v249.js';
import {forecastPanel245} from '../worker/src/nexo-auto-painel-v245.js';
import {estimateText249} from '../worker/src/nexo-mensagens-v249.js';
const clock=labels250.length;
const now=Math.floor(Date.now()/60000)*60;
const rows=(n)=>({seq:100,number:n,minute_epoch:now,color:n===0?'white':n<=7?'red':'black',game:'blitz-double'});
test('V251 known minute and position only; future time/stone cannot change a key',()=>{
 const a=[4,11,7],m=[10,10,10],p=keys251(a,1,m,3);
 assert.equal(p.length,31);assert.equal(p[clock],10);assert.equal(p[clock+5],2);assert.equal(p[clock+6],10*6+2);assert.equal(p[14],1);
 assert.deepEqual(p,keys251([4,11,0],1,[10,10,999],3));
 assert.equal(keys251([11],0,[10],3)[clock+5],1);
 assert.equal(keys251(a,1,null,3)[clock],-1);
});
const pctRow=[675,670,720,710,640,680,620,662,640,670,690,650,670,660,643,10000];
const create=()=>({tables:labels251.map(()=>new Map()),global:Uint32Array.from(pctRow),rows:10000});
const live=(minute=35)=>({d:{day:'2026-12-31'},p:{a:[7,7,6,1,5],m:[minute-2,minute-1,minute-1,minute,minute]}});
test('V251 screenshot-like margin 0.79 pp: descriptive orange and #2, not a validated advantage',()=>{
 const closed=create(),today={...create(),global:new Uint32Array(16)},l=live();
 const k=keys251(l.p.a,4,l.p.m,weekday251(l.d.day));
 closed.tables[0].set(k[0],Uint32Array.from(pctRow));
 closed.tables[clock].set(k[clock],Uint32Array.from(pctRow));
 const c=contextual250(closed,today,l,{keys:keys251,labels:labels251,version:251});
 assert.equal(c.color.target,0);assert.equal(c.number.target,2);assert.equal(c.historicalEligible,undefined);
 assert.equal(c.weakColor,true);assert.equal(c.weakNumber,true);assert.equal(c.state,'referencia-proxima');assert.ok(c.marginColor<.01);
 const r={head:rows(5),context250:c},ref=referenceContext250(r);assert.equal(ref.number,2);assert.equal(ref.validated,false);
 const snap={version:241,modelVersion:243,coresVersion:249,contextVersion:251,result:{...r,cores249:{version:249,ready:false}}};
 assert.equal(forecastPanel245(snap,rows(5),true,false),null);const f=forecastPanel245(snap,rows(5),true,true);
 assert.equal(f.descriptive250,true);assert.match(estimateText249(f),/Diferença de cores: 0,79 p.p./);assert.match(estimateText249(f),/Número: 🟠 2 · 7,20%/);
});
test('V251 different known minutes with identical numbers can genuinely change the observed distribution',()=>{
 const closed=create(),today={...create(),global:new Uint32Array(16)},a=live(35),b=live(36);
 const r1=new Uint32Array(16),r2=new Uint32Array(16);r1[2]=80;r1[15]=80;r2[12]=80;r2[15]=80;
 closed.tables[clock].set(35,r1);closed.tables[clock].set(36,r2);
 const cfg={keys:keys251,labels:labels251,version:251};
 const x=contextual250(closed,today,a,cfg),y=contextual250(closed,today,b,cfg);
 assert.equal(x.color.target,0);assert.equal(x.number.target,2);assert.equal(y.color.target,1);assert.equal(y.number.target,12);
 assert.equal(x.evidence[0].method,'Minuto exato');assert.equal(y.evidence[0].support,80);
});
test('V251 true ties do not invent a color or number; a missing context keeps only descriptive general frequencies',()=>{
 const global=new Uint32Array(16).fill(100);global[15]=1500;
 const closed={...create(),global},today={...create(),global:new Uint32Array(16)},l=live();
 const cfg={keys:keys251,labels:labels251,version:251};
 const x=contextual250(closed,today,l,cfg);assert.equal(x.color,null);assert.equal(x.state,'sem-contexto');
 closed.tables[0].set(5,global);const y=contextual250(closed,today,l,cfg);assert.equal(y.color,null);assert.equal(y.number,null);assert.equal(y.state,'sem-lider-claro');
});
test('V251 temporal features available to same chronological calibration with minute index; no daily lookahead',()=>{
 const days=Array.from({length:24},(_,d)=>({day:new Date(Date.UTC(2026,10,d+1)).toISOString().slice(0,10),parts:[{seq:d*600+1,a:Uint8Array.from({length:600},(_,i)=>[4,7,11,12,3,8,2,0,5,14,6,10][i%12]),m:Uint16Array.from({length:600},(_,i)=>Math.floor(i/2))}]}));
 const cfg={keys:keys251,labels:labels251,version:251,tableFactory:table250};
 const model=trainCores249(days.slice(0,-1),cfg);assert.ok(model);
 const d=days.at(-1),p=d.parts[0],v=model.predict({d,p});assert.equal(v.methods,31);
 const ctx=createContext250(cfg),h={game:'blitz-double',seq:p.seq+p.a.length-1,number:p.a.at(-1),minute_epoch:Date.parse(d.day+'T03:00:00Z')/1000+p.m.at(-1)*60};
 const r=ctx(days,h);assert.equal(r.engineVersion,251);assert.ok(r.evidence.some(x=>x.method.includes('Minuto')||x.method.includes('minuto')));
 assert.ok(Math.abs(r.distribution.numbers.reduce((a,b)=>a+b,0)-1)<1e-8);
});
