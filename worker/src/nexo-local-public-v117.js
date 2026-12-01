// Public read-only view of the V116 mirror. Never used as a signal input.
import {view} from './nexo-local-history-v116.js';
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':status===200?'public, max-age=20':'no-store','X-Content-Type-Options':'nosniff'}});
export async function localPublic117(req,env,now=Date.now()){
 if(req.method!=='GET')return reply({ok:false,error:'Metodo nao permitido'},405);
 if(!env.R2)return reply({ok:false,error:'Armazenamento indisponivel'},503);
 try{
  const o=await env.R2.get('nexo-local-history-v116/snapshot.json');
  const raw=o?await o.json():null;
  const s=view(raw,null,now);const games={};
  for(const g of ['blitz','brabet']){const x=s.games[g];games[g]={rows:x.rows.slice(0,100).map(r=>({minute_epoch:r.minute_epoch,number:r.number,color:r.color})),total:x.total,age:x.age,recente:x.recente};}
  return reply({ok:true,at:s.at,online:s.online,games});
 }catch{return reply({ok:false,error:'Historico local indisponivel'},503);}
}
