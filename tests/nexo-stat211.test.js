import test from 'node:test';
import assert from 'node:assert/strict';
import {newIndex206,observe206} from '../worker/src/nexo-stat206.js';
import {forecast211,evaluate211,methodLabels211} from '../worker/src/nexo-stat211-analise.js';

const color=n=>n===0?'white':n<=7?'red':'black';
function make(days){
 const s=newIndex206();let seq=0;
 for(let d=0;d<days.length;d++){
  for(const nums of days[d])for(let i=0;i<nums.length;i++){
   const n=nums[i];observe206(s,{seq:++seq,number:n,color:color(n),minute_epoch:1764547200+d*86400+seq%120},i===0,'2025-12-'+String(d+1).padStart(2,'0'));
  }
 }
 return s;
}
const repeat=(n,a)=>Array.from({length:n},()=>a);
const method=(f,name)=>f.methods.find(x=>x.method===name);
test('V211: six methods, combined first number and exact colors exclude wrong anchors',()=>{
 const days=Array.from({length:3},()=>[...repeat(4,[3,8,5,12]),...repeat(4,[5,8,5,1])]);
 const f=forecast211(make([...days,[[3,9,4]]]));
 assert.equal(f.methods.length,6);assert.equal(Object.keys(methodLabels211).length,6);
 const a=method(f,'anchorColor'),c=method(f,'color'),n=method(f,'number');
 assert.equal(a.observedLength,3);assert.equal(a.observedTotal,12);
 assert.equal(c.observedLength,3);assert.equal(c.observedTotal,24);
 assert.ok(n.observedLength<3);
});
test('V211: reverse anchor uses the historical preceding result, not its successor',()=>{
 const s=make([...Array.from({length:3},()=>[...repeat(4,[12,8,5,3,1]),...repeat(4,[1,8,5,6,12])]),[[3,4,9]]]);
 const f=forecast211(s),m=method(f,'anchorColorMirror');
 assert.equal(m.observedLength,3);assert.equal(m.observedTotal,12);
 assert.equal(method(f,'colorMirror').observedTotal,24);
 assert.equal(method(f,'anchorColor').observedLength,0);
});
test('V211: chronological holdout confirms an estimate, smooths raw 100%, and beats baseline',()=>{
 const s=make([...Array.from({length:3},()=>repeat(4,[3,9,4,12])),[[3,9,4]]]);
 const f=forecast211(s);
 assert.equal(f.target,'black');assert.equal(f.validated,true);
 assert.ok(f.trainTotal>=5);assert.ok(f.validationTotal>=3);
 assert.equal(f.trainDays,2);assert.equal(f.validationDays,1);
 assert.ok(f.validation.score<f.validation.baselineScore);
 assert.ok(Math.abs(f.colors.reduce((v,x)=>v+x.estimated,0)-100)<1e-9);
 const b=f.colors.find(v=>v.color==='black');assert.equal(b.percentage,100);assert.ok(b.estimated<100);
 assert.ok(f.colors.every(v=>v.estimated>0));
 assert.equal(f.anchorNumber,s.corpus[s.corpusLength-f.length]);
});
test('V211: holdout disagreement blocks the entry even if training appears perfect',()=>{
 const f=forecast211(make([repeat(5,[1,8,4]),repeat(5,[1,8,4]),repeat(5,[1,8,12]),[[1,8]]]));
 assert.equal(f.leader,'red');assert.equal(f.target,null);assert.equal(f.validated,false);
 assert.ok(f.blockers.includes('validationLeader'));
 assert.deepEqual(f.validation.counts,[0,5,0]);
});
test('V211: no self-count, no single-day certainty, no white entry in Cores',()=>{
 const sole=forecast211(make([[[1,8,1,8]]]));
 assert.equal(sole.target,null);assert.ok(sole.colors.every(v=>v.estimated<100));
 const white=forecast211(make([...Array.from({length:3},()=>repeat(5,[1,8,0])),[[1,8]]]));
 assert.equal(white.target,null);
 assert.equal(white.colors.find(v=>v.color==='white').percentage,100);
});
test('V211: no training formation may cross a gap or reserved validation boundary',()=>{
 const s=make([[[3,9]],[[4,12]],[[3,9,4]],[[12]],[[3,9,4]]]);
 const f=forecast211(s);
 assert.ok(method(f,'number').observedLength<3);
 assert.equal(f.target,null);
});
test('V211: retrospective evaluation is not counted as a live forecast',()=>{
 const f=forecast211(make([...Array.from({length:3},()=>repeat(4,[3,9,4,12])),[[3,9,4]]]));
 assert.equal(evaluate211(null,f,{seq:f.seq+1,color:'black'}),null);
 const live={...f,auditEligible:true};
 assert.equal(evaluate211(null,live,{seq:f.seq+2,color:'black'}),null);
 const a=evaluate211(null,live,{seq:f.seq+1,color:'black'});
 assert.equal(a.count,1);assert.equal(a.exact,1);assert.ok(a.brierSum<a.baseSum);
});
test('V211: all six longest matches agree with a non-overlapping exhaustive reference',()=>{
 let seed=1129;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%15);
 for(let t=0;t<45;t++){
  const days=Array.from({length:4},()=>Array.from({length:5},()=>Array.from({length:7},random)));
  const s=make(days),f=forecast211(s),suffix=days.at(-1).at(-1);
  for(const v of f.methods){
   let longest=0,count=0;
   const rev=v.method.endsWith('Mirror'),isNumber=v.method.startsWith('number'),anchor=v.method.startsWith('anchor');
   for(let len=2;len<=suffix.length;len++){
    let found=0;const q=suffix.slice(-len);
    for(let d=0;d<days.length;d++) for(let k=0;k<days[d].length;k++){
     const block=days[d][k];
     for(let start=0;start+len<=block.length;start++){
      const at=rev?start-1:start+len;
      if(at<0||at>=block.length)continue;
      // Same current block: formation AND result must be earlier than the current suffix.
      if(d===days.length-1&&k===days[d].length-1&&Math.max(start+len-1,at)>=block.length-len)continue;
      const h=block.slice(start,start+len);if(rev)h.reverse();
      if(h.every((x,i)=>isNumber||anchor&&i===0?x===q[i]:color(x)===color(q[i])))found++;
     }
    }
    if(found){longest=len;count=found;}
   }
   assert.equal(v.observedLength,longest,v.method+' length '+t);
   assert.equal(v.observedTotal,count,v.method+' count '+t);
  }
 }
});
