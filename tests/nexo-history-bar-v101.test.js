import test from 'node:test';
import assert from 'node:assert/strict';
import {historyTextV102,updateHistoryBarV101} from '../worker/src/nexo-history-bar-v101.js';
import * as blitz from '../worker/src/adm.js';
import * as brabet from '../worker/src/brabet-cores-v64.js';
for(const [game,api,emoji] of [['blitz-double',blitz,'🟠'],['brabet-double',brabet,'🔴']]){
 test(game+' one normal text message, exact chronological results and final, duplicate ignored',async()=>{
  const active={},calls=[];let state=null;
  const run=async(seq,n,color)=>{const stones=api.galeStoneV99(active,{number:n,color});return updateHistoryBarV101({read:async()=>state,write:async s=>{state=s},call:async(m,b)=>{calls.push([m,b]);return {message_id:19}},chat:'-12345',seq,text:historyTextV102(stones,game)})};
  await run(1,3,'red');await run(2,7,'red');await run(3,12,'black');
  assert.deepEqual(calls.map(x=>x[0]),['sendMessage','editMessageText','editMessageText']);
  assert.equal(calls[2][1].message_id,19);assert.equal(calls[2][1].text,emoji+'3 | '+emoji+'7 | ⚫12');
  assert.equal(await updateHistoryBarV101({read:async()=>state,write:async()=>assert.fail(),call:async()=>assert.fail(),chat:'-12345',seq:2,text:'old'}),false);
  assert.equal(historyTextV102([{number:8,color:'black'},{number:1,color:'red'}],game),'⚫8 | '+emoji+'1');
 });
}
test('uncertain initial send never repeats',async()=>{let state=null,n=0;const args={read:async()=>state,write:async s=>state=s,call:async()=>{n++;throw Error('timeout')},chat:'-12345',seq:1,text:'🟠1'};await assert.rejects(updateHistoryBarV101(args));assert.equal(await updateHistoryBarV101({...args,seq:2}),false);assert.equal(n,1);});
test('large windows and invalid colors rejected',()=>{assert.equal(historyTextV102(Array.from({length:30},()=>({number:0,color:'white'})),'blitz-double').split(' | ').length,30);assert.throws(()=>historyTextV102([{number:0,color:'red'}],'blitz-double'));});

for(const [game,api,emoji,root] of [['blitz-double',blitz,'🟠','nexo-v3/'],['brabet-double',brabet,'🔴','nexo-brabet-cores/v64/']]){
 for(const target of ['black','red'])for(const showEntry of [true,false])for(const reply of [undefined,false,true])test(game+' '+target+' dispatch: entry='+showEntry+', reply='+reply+', only one text, final sticker unchanged',async()=>{
  const docs=new Map(),put=(k,v)=>docs.set(k,JSON.stringify(v)),calls=[];let msg=100;
  const env={NEXO_ACTIVE_GAME:game,NEXO_BOT_ENCRYPTION_KEY:'test-only-v101'.repeat(4),R2:{get:async k=>docs.has(k)?{json:async()=>JSON.parse(docs.get(k))}:null,put:async(k,v)=>{docs.set(k,typeof v==='string'?v:JSON.stringify(v));return {}},delete:async k=>docs.delete(k),list:async({prefix})=>({objects:[...docs.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})}};
  const enc=new TextEncoder(),iv=crypto.getRandomValues(new Uint8Array(12)),key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(env.NEXO_BOT_ENCRYPTION_KEY)),'AES-GCM',false,['encrypt']);
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('NEXO-V4-BOT')},key,enc.encode('123456:'+('a'.repeat(32))));
  put(root+'telegram/bot-encrypted.json',{version:1,iv:btoa(String.fromCharCode(...iv)),ciphertext:btoa(String.fromCharCode(...new Uint8Array(cipher)))});
  put(root+'telegram/groups.json',[{id:'-98765',selected:true,admin:true}]);put(root+'admin/settings.json',{botEnabled:true,privateOnly:false});
  put(root+'admin/global-signals.json',{galeFormat:'stones',sendMainEntryV102:showEntry,replyEntryV103:reply,templates:{green:{saved:true,type:'sticker',assetId:'sticker-test'}}});
  put(root+'media/catalog.json',[{id:'sticker-test',kind:'sticker',fileId:'fake-file'}]);
  const strategy={id:'a'.repeat(32),name:'Teste',enabled:true,archived:false,gameId:game,pattern:['white'],target,maxGale:2,messages:{entry_black:'ENTRADA ORIGINAL',entry_red:'ENTRADA ORIGINAL'},media:{},showAfterPattern:false,showStoneAfter:false,updatedAt:1};
  put(root+'admin/'+(game==='blitz-double'?'strategies-blitz-v1.json':'strategies.json'),[strategy]);put(root+'runtime/'+strategy.id+'.json',{lastSeq:0,recent:[],active:null});
  const original=globalThis.fetch;globalThis.fetch=async(url,opt)=>{const method=String(url).split('/').at(-1),body=JSON.parse(opt.body||'{}');const result=method==='getMe'?{id:123456}:method==='getChatMember'?{status:'administrator'}:{message_id:++msg};calls.push({method,body,result});return Response.json({ok:true,result})};
  try{
   const rounds=target==='black'?[[0,'white'],[3,'red'],[7,'red'],[12,'black']]:[[0,'white'],[8,'black'],[12,'black'],[3,'red']];
   for(let i=0;i<rounds.length;i++){const [number,color]=rounds[i];await api.processNewRounds(env,{id:game},[{seq:i+1,id:(i+100).toString(16).padStart(32,'0'),number,color,minute_epoch:Math.floor(Date.now()/60000)*60}]);}
   const bars=calls.filter(x=>x.method==='editMessageText'||(x.method==='sendMessage'&&/^[🟠🔴⚫⚪]/u.test(x.body.text||'')));assert.ok(bars.every(x=>!x.body.reply_markup));assert.equal(bars.length,3);assert.deepEqual(bars.map(x=>x.method),['sendMessage','editMessageText','editMessageText']);assert.equal(bars[1].body.message_id,bars[2].body.message_id);
   const entryCall=calls.find(x=>x.method==='sendMessage'&&x.body.text==='ENTRADA ORIGINAL');
   if(showEntry&&reply===true)assert.deepEqual(bars[0].body.reply_parameters,{message_id:entryCall.result.message_id,allow_sending_without_reply:true});else assert.equal(bars[0].body.reply_parameters,undefined);
   assert.ok(bars.slice(1).every(x=>!x.body.reply_parameters));
   assert.equal(bars[2].body.text,target==='black'?emoji+'3 | '+emoji+'7 | ⚫12':'⚫8 | ⚫12 | '+emoji+'3');
   assert.equal(calls.filter(x=>x.method==='sendMessage'&&x.body.text==='ENTRADA ORIGINAL').length,showEntry?1:0);assert.equal(calls.filter(x=>x.method==='sendSticker'&&x.body.sticker==='fake-file').length,1);assert.ok(calls.findIndex(x=>x.method==='sendSticker')>calls.findLastIndex(x=>x.method==='editMessageText'));
  }finally{globalThis.fetch=original;}
 });
}

test('old V101 keyboard removed on first text edit; no additional message',async()=>{let state={state:'sent',messageId:17,seq:1};const calls=[];await updateHistoryBarV101({read:async()=>state,write:async s=>state=s,call:async(m,b)=>calls.push([m,b]),chat:'-12345',seq:2,text:'🟠1 | 🟠2'});assert.equal(calls[0][0],'editMessageText');assert.equal(calls[0][1].message_id,17);assert.deepEqual(calls[0][1].reply_markup,{inline_keyboard:[]});assert.equal(state.format,'text-v102');});
