// Synthetic, deliberately predictable archive only for dispatch/state-machine regression tests.
// No production audit or fabricated historical result is installed.
import {observe206} from '../worker/src/nexo-stat206.js';
export function validatedFixture214(s,nums,row,now){
 for(let day=16;day>=1;day--)for(let i=0;i<24;i++){
  for(const [j,n] of [1,8,0,4].entries()){
   nums.push(n);observe206(s,row(nums.length,n,now-20-day*86400),j===0);
  }
 }
 for(const [j,n] of [1,8].entries()){nums.push(n);observe206(s,row(nums.length,n,now-20),j===0);}
 s.ready=true;
 s.audit214={lastSeq:0,items:Array.from({length:100},(_,i)=>({seq:i+1,day:'synthetic-'+(i%4),exact:1,base:.5,loss:.02,baseLoss:.5}))};
}
