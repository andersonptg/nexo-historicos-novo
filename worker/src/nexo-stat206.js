// NEXO V206: empirical, exact triple of consecutive numbers -> next colour.
// SQLite-backed DO storage keeps an incremental index; no per-round archive scan.
export const STAT_KEY='nexo-v206-stat/index';
export const STAT_ID='stat206';
const PREFIX='nexo-v1/games/blitz-double/';
const MIN_MATCH=10;
export const mode206=s=>s?.stat206Enabled===true?(s.botEnabled===true?'off':'stat'):s?.botEnabled===true?'legacy':'off';
export const enabled206=(s,stat)=>mode206(s)===(stat?'stat':'legacy');
const valid=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===(r.number===0?'white':r.number<=7?'red':'black');
const colors=['red','black','white'];
const indexOf=ns=>((ns[0]*15+ns[1])*15+ns[2])*3;
const order=rows=>rows.filter(valid).sort((a,b)=>a.seq-b.seq);
const fresh=()=>Math.floor(Date.now()/1000);
export const newIndex206=()=>({version:206,ready:false,requested:true,counts:new Uint32Array(15**3*3),tail:[],lastSeq:0,firstAt:null,lastAt:null,rows:0,days:0,excluded:0,breaks:0,transitions:0,lastKey:'',gapAfter:[],gapCursor:null,gapsReady:false,forecast:null,pending:null,stats:{predictions:0,exact:0,miss:0,unresolved:0},updatedAt:0});
export function observe206(s,r,breakBefore=false){
 if(!valid(r)||r.seq<=s.lastSeq)return false;
 const prev=s.tail.at(-1);
 if(breakBefore||(prev&&(r.seq!==prev.seq+1||r.minute_epoch<prev.minute_epoch||r.minute_epoch-prev.minute_epoch>120||s.gapAfter.includes(prev.seq)))){s.tail=[];s.breaks++;}
 if(s.tail.length===3){
  const i=indexOf(s.tail.map(x=>x.number))+colors.indexOf(r.color);s.counts[i]++;s.transitions++;
 }
 s.tail=[...s.tail,r].slice(-3);s.lastSeq=r.seq;s.rows++;s.firstAt??=r.minute_epoch;s.lastAt=r.minute_epoch;
 return true;
}
export function forecast206(s,min=MIN_MATCH){
 if(s.tail.length!==3)return null;
 const sequence=s.tail.map(r=>r.number),i=indexOf(sequence),counts=Array.from(s.counts.slice(i,i+3)),total=counts.reduce((a,b)=>a+b,0);
 const ranked=colors.map((color,j)=>({color,count:counts[j],percentage:total?100*counts[j]/total:null})).sort((a,b)=>b.count-a.count);
 // No arbitrary tie breaking; no claims of predictive skill from frequency alone.
 return {seq:s.lastSeq,sequence,total,colors:colors.map((color,j)=>({color,count:counts[j],percentage:total?100*counts[j]/total:null})),target:total>=min&&ranked[0].count>ranked[1].count?ranked[0].color:null,minimum:min};
}
async function read(bucket,key){const o=await bucket.get(key);return o?o.json():null;}
export async function load206(storage){return await storage.get(STAT_KEY)||null;}
export async function save206(storage,s){s.updatedAt=Date.now();await storage.put(STAT_KEY,s);}
export function status206(s,settings){return {mode:mode206(settings),ready:!!s?.ready,requested:!!s?.requested,rows:s?.rows||0,days:s?.days||0,firstAt:s?.firstAt||null,lastAt:s?.lastAt||null,lastSeq:s?.lastSeq||0,transitions:s?.transitions||0,excluded:s?.excluded||0,breaks:s?.breaks||0,forecast:s?.forecast||null,stats:s?.stats||{predictions:0,exact:0,miss:0,unresolved:0},updatedAt:s?.updatedAt||null,minMatches:MIN_MATCH,error:s?.error||null};}
export function settle206(s,r,session){
 const p=s.pending;if(!p)return null;
 if(r.seq<=p.seq)return null;
 s.pending=null;
 if(p.session!==session||r.seq!==p.seq+1||!valid(r)||r.minute_epoch<p.minute_epoch||r.minute_epoch-p.minute_epoch>120||s.gapAfter.includes(p.seq)){s.stats.unresolved++;return null;}
 const exact=r.color===p.target;s.stats[exact?'exact':'miss']++;
 return {...p,exact,type:r.color==='white'?'win_white':exact?(p.target==='red'?'win_red':'win_black'):'red'};
}
export function cancel206(s){if(s?.pending){s.stats.unresolved++;s.pending=null;}return s;}
export async function build206(env,storage,s){
 if(!s||s.ready)return s;
 // Explicit source gap records: do not train across reconnections.
 if(!s.gapsReady){const page=await env.R2.list({prefix:PREFIX+'recovery-gaps/',limit:1000,...(s.gapCursor?{cursor:s.gapCursor}:{})});
  for(const o of page.objects||[]){const m=o.key.match(/\/(\d+)\.json$/);if(m)s.gapAfter.push(Number(m[1]));}
  s.gapAfter=[...new Set(s.gapAfter)];s.gapCursor=page.cursor||null;s.gapsReady=!page.truncated;
  await save206(storage,s);if(!s.gapsReady)return s;
 }
 const prefix=PREFIX+'days/';
 const page=await env.R2.list({prefix,limit:6,...(s.lastKey?{startAfter:s.lastKey}:{})});
 const keys=(page.objects||[]).map(x=>x.key).sort();
 for(const key of keys){
  if(!/^\d{4}-\d{2}-\d{2}\.json$/.test(key.slice(prefix.length))){s.lastKey=key;continue;}
  const doc=await read(env.R2,key);
  if(!doc||doc.game_id!=='blitz-double'||!Array.isArray(doc.items))throw Error('Arquivo diário inválido: '+key.slice(prefix.length));
  s.excluded+=doc.items.filter(r=>!valid(r)).length;
  for(const r of order(doc.items))observe206(s,r);
  s.days++;s.lastKey=key;
 }
 if(!page.truncated){
  const latest=await read(env.R2,PREFIX+'latest.json');
  const head=order(latest?.items||[]).at(-1);
  // A newly ingested day can appear during backfill. If latest's window cannot
  // bridge the cursor, restart rather than silently claiming full coverage.
  const appended=order(latest?.items||[]).filter(r=>r.seq>s.lastSeq);
  if(s.lastSeq&&appended.length&&appended[0].seq>s.lastSeq+1){
   const reset=newIndex206();reset.error='Arquivo avançou durante indexação; reconstruindo.';await save206(storage,reset);return reset;
  }
  for(const r of appended)observe206(s,r);
  if(!s.days||!head||s.lastSeq!==head.seq){s.error='Histórico diário ou rodada recente indisponível';await save206(storage,s);return s;}
  s.ready=true;s.error=null;s.forecast=forecast206(s);
 }
 await save206(storage,s);return s;
}
export async function sync206(env,storage,s,session=null,breakBefore=false){
 if(!s?.ready)return s;
 const latest=await read(env.R2,PREFIX+'latest.json'),rows=order(latest?.items||[]).filter(r=>r.seq>s.lastSeq);
 if(rows.length&&rows[0].seq>s.lastSeq+1){
  const reset=newIndex206();reset.stats=s.stats;cancel206(s);reset.error='Janela recente não cobre o intervalo; reindexando.';await save206(storage,reset);return reset;
 }
 for(let i=0;i<rows.length;i++){if(breakBefore&&i===0)cancel206(s);else settle206(s,rows[i],session);observe206(s,rows[i],breakBefore&&i===0);}
 if(rows.length){s.forecast=forecast206(s);await save206(storage,s);}
 return s;
}
// Called only for fresh confirmed job in the single coordinator, never on archive load.
export async function live206(env,storage,settings,rows,deadline,send,baselineSeq=0,catchup=false){
 let s=await load206(storage);
 if(!s){s=newIndex206();await save206(storage,s);return;}
 if(!s.ready)return;
 const current=order(rows).at(-1);if(!current)return;
 // A replay cannot issue another signal. Only the newest actual R2 head qualifies.
 if(current.seq<=s.lastSeq)return;
 const latest=await read(env.R2,PREFIX+'latest.json'),head=order(latest?.items||[]).at(-1);
 const incoming=order(latest?.items||[]).filter(r=>r.seq>s.lastSeq&&r.seq<=current.seq);
 if(!incoming.length||incoming[0].seq>s.lastSeq+1){s=await sync206(env,storage,s,settings.runSession,true);return;}
 let outcome=null;
 for(let i=0;i<incoming.length;i++){
  const r=incoming[i];
  if(catchup&&i===0)cancel206(s);
  else {const p=settle206(s,r,settings.runSession);if(r.seq===current.seq)outcome=p;}
  observe206(s,r,catchup&&i===0);
 }
 s.forecast=forecast206(s);
 const eligible=!catchup&&head?.seq===current.seq&&current.seq>baselineSeq&&(!deadline||Date.now()<deadline)&&fresh()-current.minute_epoch<=150;
 const f=s.forecast;
 if(eligible&&f?.target){s.pending={...f,session:settings.runSession,minute_epoch:current.minute_epoch,roundId:current.id};s.stats.predictions++;}
 // Persist cursor and forecast before any external side effect; uncertain sends are never replayed.
 await save206(storage,s);
 if(!eligible)return;
 if(outcome)await send(outcome.type,current,outcome,deadline);
 if(f?.target&&(!deadline||Date.now()<deadline))await send('entry_'+f.target,current,s.pending,deadline);
}
