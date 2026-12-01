
const base='nexo-recovery-adm-v1/';
const actions=['historico','captura','auto'];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function get(env,key){const obj=await env.R2.get(base+key);return obj?await obj.json():null;}
async function put(env,key,value){await env.R2.put(base+key,JSON.stringify(value));}
const fields=['historico','branco','captura','conexao','config','fila','auto','ultimo'];
function cleanStatus(input){const s={};for(const k of fields){if(typeof input?.[k]!=='string')throw Error('invalid');s[k]=input[k].slice(0,400);}return s;}
async function body(req){if(req.headers.get('Origin')!==new URL(req.url).origin)throw Error('origin');if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))throw Error('type');const raw=await req.text();if(raw.length>8000)throw Error('size');return JSON.parse(raw);}
export async function recoveryAdm(req,env,path){
 try{
  const now=Date.now();const route=path.slice('/api/adm/recovery/'.length);
  if(route==='status'&&req.method==='GET'){
   const report=await get(env,'report');const online=!!report&&now-report.at<90000&&now>=report.at;
   const commands={};for(const action of actions){const c=await get(env,'cmd-'+action);if(c){const ack=report?.acks?.[action];commands[action]={id:c.id,state:ack?.id===c.id?'respondido':c.expires<now?'expirado':'pendente',result:ack?.id===c.id?ack.result:''};}}
   return json({ok:true,online,at:report?.at||null,status:online?report.status:null,commands});
  }
  if(route==='commands'&&req.method==='GET'){
   const commands=[];for(const action of actions){const c=await get(env,'cmd-'+action);if(c&&c.expires>=now)commands.push(c);}
   return json({ok:true,commands});
  }
  if(route==='action'&&req.method==='POST'){
   const b=await body(req);if(!actions.includes(b.action)|| (b.action==='auto'&&typeof b.enabled!=='boolean'))return json({ok:false},400);
   const c={id:crypto.randomUUID(),action:b.action,created:now,expires:now+15*60000};if(b.action==='auto')c.enabled=b.enabled;
   await put(env,'cmd-'+b.action,c);return json({ok:true,id:c.id});
  }
  if(route==='report'&&req.method==='POST'){
   const b=await body(req);const status=cleanStatus(b.status);const acks={};
   for(const action of actions){const a=b.acks?.[action];if(a&&typeof a.id==='string'&&/^[0-9a-f-]{36}$/.test(a.id)&&typeof a.result==='string')acks[action]={id:a.id,result:a.result.slice(0,400)};}
   await put(env,'report',{at:now,status,acks});return json({ok:true});
  }
  return json({ok:false},404);
 }catch{return json({ok:false,error:'Recuperação indisponível ou requisição inválida.'},400);}
}
