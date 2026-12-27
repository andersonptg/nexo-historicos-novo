// Separate archive index for on-demand Telegram, no writes to the main history or signal engines.
import {forecast211} from './nexo-stat211-analise.js';
const PREFIX='nexo-v1/games/blitz-double/',KEY='nx213/index',CHUNK=8192,GAP=255;
const read=async(env,k)=>{const o=await env.R2.get(k);return o?o.json():null};
export const valid213=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&r.minute_epoch%60===0&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===(r.number===0?'white':r.number<=7?'red':'black');
const fmtDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});const day=t=>fmtDay.format(t*1000);
const chunk=(g,i)=>'nx213/chunk/'+g+'/'+i;
export function new213(){return {generation:crypto.randomUUID(),corpus:new Uint8Array(CHUNK),ticks:new Uint32Array(CHUNK),corpusLength:0,runLength:0,rows:0,lastSeq:0,lastAt:0,daySpans:[],lastDay:null,ready:false,lastKey:'',gapsReady:false,gapCursor:null,gapAfter:[],saved:0,error:null};}
export function append213(s,r,explicit=false,archiveDay=null){
 if(!valid213(r)||r.seq<=s.lastSeq)return false;
 const sep=s.lastSeq>0&&(explicit||r.seq!==s.lastSeq+1||r.minute_epoch<s.lastAt||r.minute_epoch-s.lastAt>120||s.gapAfter.includes(s.lastSeq));
 const need=s.corpusLength+(sep?2:1);
 if(need>s.corpus.length){const size=Math.max(need,s.corpus.length*2),a=new Uint8Array(size),b=new Uint32Array(size);a.set(s.corpus);b.set(s.ticks);s.corpus=a;s.ticks=b;}
 if(sep){s.corpus[s.corpusLength]=GAP;s.ticks[s.corpusLength++]=0;s.runLength=0;}
 const d=archiveDay||day(r.minute_epoch);
 if(d!==s.lastDay){s.daySpans.push({day:d,start:s.corpusLength});s.lastDay=d;}
 s.corpus[s.corpusLength]=r.number;s.ticks[s.corpusLength++]=r.minute_epoch;s.rows++;s.lastSeq=r.seq;s.lastAt=r.minute_epoch;s.runLength++;return true;
}
const cache=new WeakMap();
export async function load213(st){
 const m=await st.get(KEY);if(!m)return new213();
 const c=cache.get(st);if(c&&c.generation===m.generation&&c.corpusLength===m.corpusLength)return {...m,corpus:c.corpus,ticks:c.ticks,saved:m.corpusLength};
 const n=m.corpusLength;if(!Number.isSafeInteger(n)||n<0||n>3000000)throw Error('Índice inválido ou muito grande');
 let size=CHUNK;while(size<n)size*=2;const corpus=new Uint8Array(size),ticks=new Uint32Array(size);
 for(let start=0;start<Math.ceil(n/CHUNK);start+=12){
  const arr=await Promise.all(Array.from({length:Math.min(12,Math.ceil(n/CHUNK)-start)},(_,i)=>st.get(chunk(m.generation,start+i))));
  for(let i=0;i<arr.length;i++){const x=arr[i],p=(start+i)*CHUNK,len=Math.min(CHUNK,n-p);if(!(x?.n instanceof Uint8Array)||!(x?.t instanceof Uint32Array)||x.n.length!==len||x.t.length!==len)throw Error('Parte do índice ausente');corpus.set(x.n,p);ticks.set(x.t,p);}
 }
 const s={...m,corpus,ticks,saved:n};cache.set(st,s);return s;
}
export async function save213(st,s){
 const {corpus,ticks,saved,...meta}=s;const write=async tx=>{
  for(let i=Math.floor(saved/CHUNK);i<Math.ceil(s.corpusLength/CHUNK);i++){const p=i*CHUNK,end=Math.min(p+CHUNK,s.corpusLength);await tx.put(chunk(s.generation,i),{n:corpus.slice(p,end),t:ticks.slice(p,end)});}
  await tx.put(KEY,meta);
 };
 if(typeof st.transaction==='function')await st.transaction(write);else await write(st);
 s.saved=s.corpusLength;cache.set(st,s);
}
const order=rows=>Array.isArray(rows)?rows.filter(valid213).sort((a,b)=>a.seq-b.seq):[];
export async function maintain213(env,st){
 let s=await load213(st);
 if(!s.ready){
  if(!s.gapsReady){const page=await env.R2.list({prefix:PREFIX+'recovery-gaps/',limit:1000,...(s.gapCursor?{cursor:s.gapCursor}:{})});for(const o of page.objects||[]){const m=o.key.match(/\/(\d+)\.json$/);if(m)s.gapAfter.push(Number(m[1]));}s.gapAfter=[...new Set(s.gapAfter)];s.gapCursor=page.cursor||null;s.gapsReady=!page.truncated;await save213(st,s);if(!s.gapsReady)return s;}
  const prefix=PREFIX+'days/',page=await env.R2.list({prefix,limit:5,...(s.lastKey?{startAfter:s.lastKey}:{})});
  for(const o of (page.objects||[]).sort((a,b)=>a.key.localeCompare(b.key))){
   const d=o.key.slice(prefix.length,-5);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){s.lastKey=o.key;continue;}
   const doc=await read(env,o.key);if(doc?.game_id!=='blitz-double'||!Array.isArray(doc.items))throw Error('Arquivo diário indisponível');
   // Invalid records create an explicit break; never join around a missing real round.
   for(const r of order(doc.items))append213(s,r,false,d);
   s.lastKey=o.key;
  }
  if(page.truncated){await save213(st,s);return s;}
 }
 const latest=await read(env,PREFIX+'latest.json'),rows=order(latest?.items||[]),head=rows.at(-1);
 if(!head){s.error='Histórico recente indisponível';s.ready=false;await save213(st,s);return s;}
 const incoming=rows.filter(r=>r.seq>s.lastSeq);
 if(s.lastSeq&&incoming.length&&incoming[0].seq>s.lastSeq+1){
  const gap=await read(env,PREFIX+'recovery-gaps/'+s.lastSeq+'.json');
  if(!gap){const reset=new213();reset.error='Lacuna de atualização; reconstruindo índice';await save213(st,reset);return reset;}
 }
 for(const r of incoming){const gap=s.lastSeq&&await read(env,PREFIX+'recovery-gaps/'+s.lastSeq+'.json');append213(s,r,!!gap);}
 s.ready=!!s.lastKey&&s.lastSeq===head.seq;s.error=s.ready?null:'Índice aguardando rodada do histórico';await save213(st,s);return s;
}
export const latest213=async env=>order((await read(env,PREFIX+'latest.json'))?.items||[]).at(-1);
export const recent213=(r,now=Date.now())=>!!r&&now/1000-r.minute_epoch>=0&&now/1000-r.minute_epoch<=95;
export function colors213(s){return forecast211(s);}
