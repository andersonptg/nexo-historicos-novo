import {mode206} from './nexo-stat206.js'; // V209: manual and statistical Cores share an exclusive mode.
// V176: collection is authoritative independently of any Telegram bot.
export const isolated176=env=>env?.NEXO_HISTORY_INDEPENDENT_V176==='1'&&env?.NEXO_ACTIVE_GAME==='blitz-double';
const SETTINGS='nexo-v3/admin/settings.json';
const GAP='nexo-v3/runtime/cores-queue-gap-v176.json';
const latest='nexo-v1/games/blitz-double/latest.json';
async function read(env,key){const x=await env.R2.get(key);return x?await x.json():null;}
const write=(env,key,data)=>env.R2.put(key,JSON.stringify(data),{httpMetadata:{contentType:'application/json'}});
export async function mainHistory176(env,now=Math.floor(Date.now()/1000)){
 try{
  const h=await read(env,latest),last=h?.items?.[0],age=now-Number(last?.minute_epoch||0);
  return {fresh:Number.isFinite(age)&&age>=-120&&age<=150&&Number(last?.minute_epoch)>0,age:Number(last?.minute_epoch)>0&&Number.isFinite(age)?age:null,seq:Number.isSafeInteger(last?.seq)?last.seq:null};
 }catch{return {fresh:false,age:null,seq:null};}
}
export function shouldReturnToCloud176(state,now=Date.now()){
 if(state?.mode!=='termux')return false;
 const last=Number(state.lastAt||state.switchedAt||0);
 return !Number.isFinite(last)||last<=0||last>now+5000||now-last>180000;
}
// No Cores enqueue while off. R2 history already committed by caller.
// If a live Cores job cannot be stored, archive collection continues; rebase next
// accepted job rather than replay uncertain/old Telegram events.
export async function queueIndependent176(env,gameId,observed,catchup,queue){
 const top=Math.max(0,...observed.map(r=>Number(r.seq)||0));
 let gap=null;
 try{
  const st=await read(env,SETTINGS);
  if(mode206(st)==='off')return {state:'paused',confirmed:true};
  gap=await read(env,GAP);
  if(!observed.length)return {state:gap?'recovering':'idle',confirmed:!gap};
  await queue({gameId,rows:observed,catchup:!!catchup||!!gap});
  if(gap)try{await env.R2.delete(GAP);}catch{/* next job rebases conservatively */}
  return {state:gap?'rebased':'queued',confirmed:true};
 }catch{
  // The absence of a confirmed signal job cannot undo valid observed history.
  try{await write(env,GAP,{seq:Math.max(top,Number(gap?.seq)||0),at:Date.now()});}catch{}
  return {state:'degraded',confirmed:false};
 }
}
