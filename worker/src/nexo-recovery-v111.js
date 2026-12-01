// NEXO V111: called ONLY from existing authenticated ADM route.
const prefix='nexo-recovery-v111/';
const targets=['blitz-branco','blitz-cores','brabet-branco','brabet-cores','all'];
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
async function get(e,k){const o=await e.R2.get(prefix+k);return o?await o.json():null;}
async function put(e,k,x){await e.R2.put(prefix+k,JSON.stringify(x));}
export async function recovery111(req,e,path){try{
 const r=path.slice('/api/adm/recovery/v111/'.length), now=Date.now();
 if(req.method==='GET'&&r==='command'){const c=await get(e,'cmd');return json({ok:true,command:c&&c.expires>now?c:null});}
 if(req.method==='GET'&&r==='status'){const p=await get(e,'report'), c=await get(e,'cmd');const online=!!p&&now-p.at>=0&&now-p.at<360000;
 return json({ok:true,online,at:p?.at||null,report:online?p.report:null,command:c?{id:c.id,target:c.target,state:p?.ack?.id===c.id?'respondido':c.expires<=now?'expirado':'pendente',result:p?.ack?.id===c.id?p.ack.result:''}:null});}
 if(req.method!=='POST')return json({ok:false},405);
 if(req.headers.get('Origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({ok:false},403);
 const raw=await req.text();if(raw.length>10000)return json({ok:false},413);const b=JSON.parse(raw);
 if(r==='action'){
 if(!targets.includes(b.target)||!['reconnect','auto'].includes(b.action)||(b.action==='auto'&&typeof b.enabled!=='boolean'))return json({ok:false},400);
 const c=await get(e,'cmd'),p=await get(e,'report');if(c&&c.expires>now&&p?.ack?.id!==c.id)return json({ok:false,error:'Já existe um comando pendente.'},409);
 const cmd={id:crypto.randomUUID(),action:b.action,target:b.target,created:now,expires:now+15*60000};if(b.action==='auto')cmd.enabled=b.enabled;await put(e,'cmd',cmd);return json({ok:true,id:cmd.id});}
 if(r==='report'){
 const report={};for(const target of targets.slice(0,-1)){const x=b.report?.[target];if(!x||typeof x.auto!=='boolean')return json({ok:false},400);const y={auto:x.auto};for(const key of ['motor','coleta','historico','captura','telegram','placar']){if(typeof x[key]!=='string'||x[key].length>180)return json({ok:false},400);y[key]=x[key];}report[target]=y;}
 let ack=null;if(b.ack!==null&&b.ack!==undefined){if(typeof b.ack.id!=='string'||! /^[0-9a-f-]{36}$/.test(b.ack.id)||typeof b.ack.result!=='string'||b.ack.result.length>1000)return json({ok:false},400);ack={id:b.ack.id,result:b.ack.result};}
 await put(e,'report',{at:now,report,ack});return json({ok:true});}
 return json({ok:false},404);
}catch{return json({ok:false,error:'Recuperação indisponível.'},400);}}
