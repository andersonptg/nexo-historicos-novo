import test from 'node:test';
import assert from 'node:assert/strict';
import {processNewRounds as blitz} from '../worker/src/adm.js';
import {processNewRounds as brabet} from '../worker/src/brabet-cores-v64.js';

for(const [name,root,gameId,process] of [
 ['Blitz','nexo-v3/','blitz-double',blitz],
 ['Brabet','nexo-brabet-cores/v64/','brabet-double',brabet]
]){
 test(`V100 ${name}: ADM pausado nao muda ciclos, placar ou fila`,async()=>{
  const sid='a'.repeat(32), mem=new Map(), writes=[];
  const put=(k,v)=>mem.set(k,JSON.stringify(v));
  put(root+'admin/settings.json',{botEnabled:false});
  put(root+'admin/strategies.json',[{id:sid,name:'Teste isolado',enabled:true,archived:false,gameId,target:'black',pattern:['red'],maxGale:2,messages:{},media:{}}]);
  put(root+'runtime/'+sid+'.json',{lastSeq:1,recent:[],active:null});
  const R2={get:async k=>mem.has(k)?{json:async()=>JSON.parse(mem.get(k))}:null,
   put:async(k,v)=>{writes.push(k);mem.set(k,String(v));},delete:async k=>{writes.push(k);mem.delete(k);},list:async()=>({objects:[],truncated:false})};
  const before=[...mem],r={seq:2,id:'b'.repeat(32),number:2,color:'red',minute_epoch:Math.floor(Date.now()/60000)*60};
  await process({R2},{id:gameId},[r]);
  assert.deepEqual(writes,[]);assert.deepEqual([...mem],before);
 });
}
