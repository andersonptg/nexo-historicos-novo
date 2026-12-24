/* NEXO V189: authenticated read-only weekly observation, no signals or strategy writes. */
const TZ='America/Sao_Paulo',WEEK=7*24*3600;
const GAMES={'blitz-double':{gap:120},'brabet-double':{gap:240}};
const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
function day(t){const p=fmt.formatToParts(new Date(t*1000));return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-');}
export function weekDates(start,end){const dates=new Set();for(let t=start;t<=end;t+=86400)dates.add(day(t));dates.add(day(end));return [...dates];}
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'}});
const color=n=>n===0?'white':n<=7?'red':'black';
const valid=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>=1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===color(r.number);
async function read(env,key,game){const obj=await env.R2.get(key);if(!obj)return null;const d=await obj.json();if(d?.game_id!==game||!Array.isArray(d.items))throw Error('Arquivo histórico incompatível');return d;}
export function compileWeek(docs,game,start,end,{archiveLimited=false}={}){
 const bySeq=new Map(),conflict=new Set(),declared=new Set();let invalid=0;
 for(const d of docs.filter(Boolean)){
  for(const g of d.gaps||[])if(Number.isSafeInteger(g?.after_seq))declared.add(g.after_seq);
  for(const r of d.items){
   if(!valid(r)){invalid++;continue;}
   if(r.minute_epoch<start||r.minute_epoch>end)continue;
   const old=bySeq.get(r.seq);
   if(old&&(old.number!==r.number||old.minute_epoch!==r.minute_epoch||old.color!==r.color))conflict.add(r.seq);
   else if(!old)bySeq.set(r.seq,r);
  }
 }
 const records=[...bySeq.values()].filter(r=>!conflict.has(r.seq)).sort((a,b)=>a.seq-b.seq);
 const rows=[];let gaps=0,previous=null;
 for(const r of records){
  const split=!!previous&&(r.seq!==previous.seq+1||r.minute_epoch<previous.minute_epoch||r.minute_epoch-previous.minute_epoch>GAMES[game].gap||declared.has(previous.seq));
  if(split)gaps++;
  rows.push([r.seq,r.number,r.minute_epoch,split?1:0]);previous=r;
 }
 const dates=weekDates(start,end),observed=new Set(rows.map(r=>day(r[2]))),missing=dates.filter(d=>!observed.has(d));
 const first=rows.length?Math.min(...rows.map(r=>r[2])):null,last=rows.length?Math.max(...rows.map(r=>r[2])):null;
 const complete=first!==null&&first<=start+GAMES[game].gap&&last>=end-GAMES[game].gap&&!gaps&&!conflict.size&&!invalid&&!missing.length&&!archiveLimited;
 return {ok:true,version:189,game,start,end,rows,coverage:{complete,first,last,rounds:rows.length,gaps,conflicts:conflict.size,invalid,missingDays:missing,archiveLimited,source:game==='blitz-double'?'R2 · arquivo diário confirmado':'R2 · histórico e arquivos de recuperação BRABET'}};
}
export async function weekPatterns189(req,env,url,stamp=Math.floor(Date.now()/1000)){
 if(req.method!=='GET')return json({ok:false,error:'Somente leitura'},405);
 const game=url.searchParams.get('game_id')||'blitz-double';
 if(!Object.hasOwn(GAMES,game))return json({ok:false,error:'Plataforma inválida'},400);
 if(!env.R2)return json({ok:false,error:'Histórico indisponível'},503);
 const start=stamp-WEEK;let docs=[],archiveLimited=false;
 try{
  if(game==='blitz-double'){
   const keys=weekDates(start,stamp).map(d=>'nexo-v1/games/blitz-double/days/'+d+'.json');
   keys.push('nexo-v1/games/blitz-double/latest.json');
   docs=await Promise.all(keys.map(k=>read(env,k,game)));
  }else{
   const p='nexo-cloud-v5/';
   docs.push(await read(env,p+'games/brabet-double/history.json',game));
   // Recover only snapshots of the same confirmed collection/sequence namespace.
   if(typeof env.R2.list==='function'){
    const candidates=[];let cursor;
    for(let page=0;page<3;page++){
     const list=await env.R2.list({prefix:p+'recovery/archive-brabet-double-',limit:1000,...(cursor?{cursor}:{})});
     for(const item of list.objects||[]){const when=item.uploaded?new Date(item.uploaded).getTime()/1000:null;if(when===null||when>=start)candidates.push(item);}
     if(!list.truncated)break;
     if(!list.cursor||page===2){archiveLimited=true;break;}cursor=list.cursor;
    }
    candidates.sort((a,b)=>(new Date(b.uploaded||0).getTime()-new Date(a.uploaded||0).getTime())||b.key.localeCompare(a.key));
    if(candidates.length>24)archiveLimited=true;
    // Keep subrequests bounded. Missing snapshots are reported as partial, never invented.
    for(let i=0;i<Math.min(24,candidates.length);i+=4)docs.push(...await Promise.all(candidates.slice(i,i+4).map(x=>read(env,x.key,game))));
   }
  }
  return json(compileWeek(docs,game,start,stamp,{archiveLimited}));
 }catch{return json({ok:false,error:'Não foi possível consultar o histórico confirmado da semana.'},503);}
}
