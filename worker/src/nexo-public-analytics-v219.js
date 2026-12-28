// Public read-only archive, entirely independent from Telegram.
const P='nexo-v1/games/blitz-double/';
const check=r=>Number.isSafeInteger(r?.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===(r.number===0?'white':r.number<=7?'red':'black');
const TIME_ALPHABET='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export function compact219(doc,day,timed=false){
 if(doc?.game_id!=='blitz-double'||doc.day!==day||!Array.isArray(doc.items))throw Error('Arquivo inválido');
 const rows=doc.items.filter(check).sort((a,b)=>a.seq-b.seq),runs=[];
 let prev=null,run=null,rejected=doc.items.length-rows.length;
 const count=new Map();for(const r of rows)count.set(r.seq,(count.get(r.seq)||0)+1);
 for(const r of rows){
  // Duplicates cannot establish reliable continuity.
  if(count.get(r.seq)>1){rejected++;prev=null;continue;}
  if(!prev||r.seq!==prev.seq+1||r.minute_epoch<prev.minute_epoch||r.minute_epoch-prev.minute_epoch>60){run={seq:r.seq,first:r.minute_epoch,last:r.minute_epoch,n:'',...(timed?{t:''}:{})};runs.push(run);}
  if(timed)run.t+=TIME_ALPHABET[r.minute_epoch-run.last];
  run.n+=r.number.toString(16);run.last=r.minute_epoch;prev=r;
 }
 return {day,runs,total:runs.reduce((n,r)=>n+r.n.length,0),excluded:rejected,updated_at:doc.updated_at||null};
}
const reply=(data,status=200,cache='no-store')=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache,'X-Content-Type-Options':'nosniff'}});
export async function publicAnalytics219(req,env){
 if(req.method!=='GET')return reply({error:'Método inválido'},405);
 if(!env.R2)return reply({error:'Histórico indisponível'},503);
 const u=new URL(req.url);
 const timed=u.pathname.startsWith('/api/analytics-v221/'),prefix=timed?'/api/analytics-v221':'/api/analytics-v219';
 if(u.pathname===prefix+'/archive'){
  const cursor=u.searchParams.get('cursor')||undefined,gapsCursor=u.searchParams.get('gapsCursor')||undefined;
  if((cursor?.length||0)>2000||(gapsCursor?.length||0)>2000)return reply({error:'Cursor inválido'},400);
  const [page,gp]=await Promise.all([
   u.searchParams.get('daysDone')==='1'?{objects:[]}:env.R2.list({prefix:P+'days/',limit:500,...(cursor?{cursor}:{})}),
   u.searchParams.get('gapsDone')==='1'?{objects:[]}:env.R2.list({prefix:P+'recovery-gaps/',limit:1000,...(gapsCursor?{cursor:gapsCursor}:{})})
  ]);
  return reply({days:page.objects.filter(o=>/^\d{4}-\d{2}-\d{2}\.json$/.test(o.key.slice((P+'days/').length))).map(o=>({day:o.key.slice(-15,-5),revision:o.etag||String(o.uploaded||'')})),cursor:page.truncated?page.cursor:null,gaps:gp.objects.map(o=>Number(o.key.match(/\/(\d+)\.json$/)?.[1])).filter(Number.isSafeInteger),gapsCursor:gp.truncated?gp.cursor:null},200,'public, max-age=20');
 }
 if(u.pathname===prefix+'/day'){
  const day=u.searchParams.get('day')||'';
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day+'T00:00:00Z'))||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day)return reply({error:'Data inválida'},400);
  const o=await env.R2.get(P+'days/'+day+'.json');if(!o)return reply({error:'Arquivo indisponível'},404);
  const revision=o.etag||String(o.uploaded||'');
  return reply({...compact219(await o.json(),day,timed),revision},200,u.searchParams.get('rev')===revision?'public, max-age=86400, immutable':'no-store');
 }
 return reply({error:'Rota inexistente'},404);
}
