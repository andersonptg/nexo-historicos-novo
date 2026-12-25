import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isolated176,mainHistory176,shouldReturnToCloud176,queueIndependent176} from '../worker/src/nexo-independencia-v176.js';
const settings='nexo-v3/admin/settings.json',gap='nexo-v3/runtime/cores-queue-gap-v176.json',latest='nexo-v1/games/blitz-double/latest.json';
const white='nexo-branco-vip/v1/config.json';
function fixture(on){
 const data=new Map([[settings,{botEnabled:on}],[white,{enabled:true}],[latest,{items:[{seq:9,minute_epoch:1000}]}]]);
 const env={NEXO_HISTORY_INDEPENDENT_V176:'1',NEXO_ACTIVE_GAME:'blitz-double',R2:{get:async k=>data.has(k)?{json:async()=>structuredClone(data.get(k))}:null,put:async(k,v)=>data.set(k,JSON.parse(v)),delete:async k=>data.delete(k)}};
 return {data,env};
}
test('V176 Cores desligado não enfileira sinais nem altera Branco/histórico',async()=>{
 const {data,env}=fixture(false),before=structuredClone([...data]);
 const result=await queueIndependent176(env,'blitz-double',[{seq:10}],false,()=>{throw Error('não pode chamar Cores')});
 assert.deepEqual(result,{state:'paused',confirmed:true});assert.deepEqual([...data],before);
});
test('V176 falha Cores preserva histórico/Branco e rebasa a próxima entrega',async()=>{
 const {data,env}=fixture(true),h=structuredClone(data.get(latest)),w=structuredClone(data.get(white));
 const fail=await queueIndependent176(env,'blitz-double',[{seq:10}],false,async()=>{throw Error('Telegram/fila')});
 assert.equal(fail.confirmed,false);assert.equal(data.get(gap).seq,10);assert.deepEqual(data.get(latest),h);assert.deepEqual(data.get(white),w);
 let job;const next=await queueIndependent176(env,'blitz-double',[{seq:11}],false,x=>{job=x;});
 assert.equal(job.catchup,true);assert.equal(next.state,'rebased');assert.equal(data.has(gap),false);
});
test('V176 volta à nuvem somente após fonte Termux perder confirmação',()=>{
 const now=500000;assert.equal(shouldReturnToCloud176({mode:'cloud',lastAt:0},now),false);
 assert.equal(shouldReturnToCloud176({mode:'termux',lastAt:now-1000},now),false);
 assert.equal(shouldReturnToCloud176({mode:'termux',switchedAt:now-1000},now),false);
 assert.equal(shouldReturnToCloud176({mode:'termux',lastAt:now-180001},now),true);
 assert.equal(shouldReturnToCloud176({mode:'termux',lastAt:0},now),true);
});
test('V176 frescor exige rodada real e política depende do Blitz',async()=>{
 const {env,data}=fixture(true);assert.equal(isolated176(env),true);
 assert.equal(isolated176({...env,NEXO_ACTIVE_GAME:'brabet-double'}),false);
 assert.equal((await mainHistory176(env,1050)).fresh,true);assert.equal((await mainHistory176(env,1160)).fresh,false);
 data.delete(latest);assert.deepEqual(await mainHistory176(env,1160),{fresh:false,age:null,seq:null});
});
test('V176 interfaces e endpoints não usam comandos globais de robôs',()=>{
 const read=p=>readFileSync(p,'utf8');
 const ui=read('worker/public/nexo-independencia-v176.js');
 assert.match(ui,/\/api\/adm\/cloud\/recover-v176/);assert.doesNotMatch(ui,/\/api\/adm\/(?:branco-vip|telegram)/);
 const rec=read('worker/public/nexo-recovery-ui-v111.js');assert.doesNotMatch(rec,/target:'all'/);
 const w=read('worker/public/nexo-branco-adm-v148.js');assert.doesNotMatch(w,/\/api\/adm\/(?:cloud|telegram)/);
 const c=read('worker/src/nexo-cloud-v5.js');assert.match(c,/isolated176\(this.env\).*histórico Blitz é contínuo/);
 const main=read('worker/src/index.js');assert.match(main,/queueIndependent176\(env,game.id,observed/);
});
