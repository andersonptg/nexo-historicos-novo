// V116: independent local history mirror, never used as a signal source.
const BASE='nexo-local-history-v116/';
const games=['blitz','brabet'];
const maxAge={blitz:150,brabet:300};
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const get=async(e,k)=>{const o=await e.R2.get(BASE+k);return o?await o.json():null};
const put=(e,k,v)=>e.R2.put(BASE+k,JSON.stringify(v));
const alive=(c,now)=>c&&Number.isSafeInteger(c.expires)&&c.expires>now;
export function validateSnapshot(b,now=Date.now()){
 if(!b||!b.games||typeof b.games!=='object')throw Error('invalid');
 const result={};
 for(const g of games){const x=b.games[g];if(!x||!Array.isArray(x.rows)||x.rows.length>100||!Number.isSafeInteger(x.total)||x.total<x.rows.length||typeof x.running!=='boolean'||typeof x.auto!=='boolean')throw Error('invalid');
 let prev=Infinity;const rows=x.rows.map(r=>{if(!r||!Number.isSafeInteger(r.minute_epoch)||r.minute_epoch%60!==0||r.minute_epoch<1600000000||r.minute_epoch>Math.floor(now/1000)+120||r.minute_epoch>prev||!Number.isInteger(r.number)||r.number<0||r.number>14||r.color!==(r.number===0?'white':r.number<=7?'red':'black'))throw Error('invalid');prev=r.minute_epoch;return {minute_epoch:r.minute_epoch,number:r.number,color:r.color}});
 result[g]={rows,total:x.total,running:x.running,auto:x.auto};}
 let ack=null;if(b.ack!=null){if(typeof b.ack.id!=='string'||! /^[0-9a-f-]{36}$/.test(b.ack.id)||!['requested','failed'].includes(b.ack.result))throw Error('invalid');ack={id:b.ack.id,result:b.ack.result};}
 return {games:result,ack};
}
export function view(snapshot,cmd,now=Date.now()){
 const online=!!snapshot&&now-snapshot.at>=0&&now-snapshot.at<=180000;
 const data={};for(const g of games){const x=snapshot?.games?.[g];const age=x?.rows?.length?Math.max(0,Math.floor(now/1000)-x.rows[0].minute_epoch):null;data[g]={rows:x?.rows||[],total:x?.total||0,running:online&&x?.running===true,auto:online&&x?.auto===true,age,recente:online&&age!==null&&age<=maxAge[g]};}
 return {ok:true,online,at:snapshot?.at||null,games:data,command:cmd?{id:cmd.id,target:cmd.target,state:snapshot?.ack?.id===cmd.id?snapshot.ack.result:alive(cmd,now)?'pending':'expired'}:null};
}
export async function localHistoryIngest(req,e,tokenOK){
 if(!tokenOK(req,e))return json({ok:false,error:'Nao autorizado'},401);
 if(req.method!=='POST')return json({ok:false},405);
 if(!e.R2)return json({ok:false,error:'R2 indisponivel'},503);
 try{const raw=await req.text();if(raw.length>30000)return json({ok:false},413);let s;try{s=validateSnapshot(JSON.parse(raw))}catch{return json({ok:false,error:'Snapshot invalido'},400)};const now=Date.now();const cmd=await get(e,'command.json');await put(e,'snapshot.json',{...s,at:now});return json({ok:true,command:alive(cmd,now)&&s.ack?.id!==cmd.id?cmd:null});}catch{return json({ok:false,error:'R2 indisponivel'},503)}
}
// Only invoked after routeAdmin's existing session and origin checks.
export async function localHistoryAdmin(req,e,path){
 if(!e.R2)return json({ok:false,error:'R2 indisponivel'},503);
 try{const now=Date.now();const s=await get(e,'snapshot.json'),c=await get(e,'command.json');
 if(path.endsWith('/status')&&req.method==='GET')return json(view(s,c,now));
 if(!path.endsWith('/reconnect')||req.method!=='POST')return json({ok:false},405);
 if(req.headers.get('Origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({ok:false},403);
 if(!s||now-s.at>180000||now<s.at)return json({ok:false,error:'Tablet sem comunicacao recente'},409);
 const raw=await req.text();if(raw.length>150)return json({ok:false},413);let b;try{b=JSON.parse(raw)}catch{return json({ok:false},400)}
 if(![...games,'all'].includes(b?.target))return json({ok:false},400);
 if(alive(c,now)&&s.ack?.id!==c.id)return json({ok:false,error:'Reconexao anterior pendente'},409);
 const cmd={id:crypto.randomUUID(),target:b.target,created:now,expires:now+300000};await put(e,'command.json',cmd);return json({ok:true,id:cmd.id});
 }catch{return json({ok:false,error:'R2 indisponivel'},503)}
}
