// V214.4: live white bot, independent of all existing motors, tokens and destinations.
import {valid213,recent213} from './nexo-gerador-index-v213.js';
import {lower214} from './nexo-stat214-analise.js';
import {whiteReport2144,fmt2144} from './nexo-branco-inteligente-v2144.js';
const PREFIX='nexo-v1/games/blitz-double/',AUDIT='nx2144/audit',OWNER='nexo-v3/telegram/owner.json';
const get=async(env,k)=>{const o=await env.R2.get(k);return o?o.json():null};
const linkKey=id=>'nx2144/link/'+id,deliveryKey=id=>'nx2144/delivery/'+id;
const day=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(t*1000);
const ownerId=async env=>String((await get(env,OWNER))?.id||'');
export const isLiveWhite2144=c=>c?.role==='white-live';
export async function linkWhite2144(st,c,chat){
 const existing=await st.get(linkKey(c.botId));
 if(existing?.chat===chat&&existing.identity===c.liveIdentity)return;
 await st.put(linkKey(c.botId),{chat,identity:c.liveIdentity,at:Date.now()});
}
export async function linkedWhite2144(st,c,owner){const x=await st.get(linkKey(c.botId));return !!x&&x.identity===c.liveIdentity&&x.chat===String(owner)&&/^[1-9]\d{4,19}$/.test(x.chat)?x:null;}
export function auditScore2144(items=[]){
 const n=items.length,days=new Set(items.map(x=>x.day)).size,exact=items.reduce((a,b)=>a+b.hit,0),expected=items.reduce((a,b)=>a+b.base,0),loss=items.reduce((a,b)=>a+b.loss,0),baseLoss=items.reduce((a,b)=>a+b.baseLoss,0);
 return {count:n,days,exact,expected,ready:n>=100&&days>=3&&exact>expected&&lower214(exact,n)>expected/n&&loss+.02*n<baseLoss,required:100,requiredDays:3};
}
export async function whiteLiveStatus2144(st,c,owner){
 const a=await st.get(AUDIT)||{},link=await linkedWhite2144(st,c,owner),d=await st.get(deliveryKey(c.botId));
 return {health:await st.get('nx2144/health')||null,pending:!!a.previous,linked:!!link,next:auditScore2144(a.next),minute:auditScore2144(a.minute),last:d?.identity===c.liveIdentity?{state:d.state,seq:d.seq,minute:d.minute}:null};
}
const headRef=h=>({seq:h.seq,number:h.number,minute_epoch:h.minute_epoch});
const same=(a,b)=>a&&b&&a.seq===b.seq&&a.number===b.number&&a.minute_epoch===b.minute_epoch;
async function observed(env,rows,p){
 const i=rows.findIndex(x=>same(x,p.head));if(i<0)return {state:'gap'};
 let prev=rows[i],target=[];
 for(const r of rows.slice(i+1)){
  if(r.seq!==prev.seq+1||r.minute_epoch<prev.minute_epoch||r.minute_epoch-prev.minute_epoch>60||await get(env,PREFIX+'recovery-gaps/'+prev.seq+'.json'))return {state:'gap'};
  prev=r;
  if(p.f.kind==='next')return {state:'done',hit:Number(r.number===0),stone:r,stones:[r.number],closeSeq:r.seq};
  if(r.minute_epoch===p.f.minute)target.push(r.number);
  if(r.minute_epoch>p.f.minute)return target.length?{state:'done',hit:Number(target.includes(0)),stones:target,stone:r,closeSeq:r.seq}:{state:'gap'};
 }
 return {state:'waiting'};
}
function shouldSend(f,now){
 if(f.kind==='minute'){const d=f.minute-now/1000;return d>=10&&d<=60;}
 return true;
}
export async function advancePrivateWhite2144(env,st,head,forecast,live,registry,send){
 const active=(await registry()).filter(x=>isLiveWhite2144(x)&&x.enabled&&x.webhookConfirmed),owner=await ownerId(env);
 if(!active.length)return {state:'paused'};
 if(!recent213(head))return {state:'stale'};
 const rows=((await get(env,PREFIX+'latest.json'))?.items||[]).filter(valid213).sort((a,b)=>a.seq-b.seq);
 if(!same(rows.at(-1),head))return {state:'stale'};
 const a=await st.get(AUDIT)||{next:[],minute:[],previous:null,lastClose:0,lastHead:0};
 const freshBot=async c=>{
  const w=(await registry()).find(x=>x.botId===c.botId);
  if(!isLiveWhite2144(w)||!w.enabled||!w.webhookConfirmed||w.revision!==c.revision||w.liveIdentity!==c.liveIdentity||await ownerId(env)!==owner)return false;
  return !!await linkedWhite2144(st,w,owner)&&same(((await get(env,PREFIX+'latest.json'))?.items||[]).filter(valid213).sort((a,b)=>a.seq-b.seq).at(-1),head)&&recent213(head);
 };
 // Complete a single chronological, non-overlapping observation before opening another.
 let p=a.previous;
 if(p){
  const outcome=await observed(env,rows,p);
  if(outcome.state==='done'||outcome.state==='gap'){
   if(outcome.state==='done'){
    const v=p.f,entry={seq:outcome.closeSeq,day:day(outcome.stone.minute_epoch),hit:outcome.hit,base:v.baseline,loss:(v.estimated-outcome.hit)**2,baseLoss:(v.baseline-outcome.hit)**2};
    if([entry.base,entry.loss,entry.baseLoss].every(Number.isFinite))a[v.kind]=[...(a[v.kind]||[]).slice(-199),entry];
   }
   a.previous=null;a.lastClose=head.seq;a.lastHead=Math.max(a.lastHead,head.seq);await st.put(AUDIT,a);
   for(const c of active){
    const d=await st.get(deliveryKey(c.botId));
    if(d?.seq!==p.head.seq||d.identity!==c.liveIdentity||d.revision!==c.revision||d.state!=='sent')continue;
    await st.put(deliveryKey(c.botId),{...d,state:outcome.state==='done'?'resolved':'cancelled'});
    if(!await freshBot(c))continue;
    const when=p.f.kind==='minute'?'Minuto '+fmt2144(p.f.minute):'Próxima rodada após #'+p.head.seq;
    const message=outcome.state==='done'?(d.test?'NEXO · BRANCO · RESULTADO EXPERIMENTAL\n':'NEXO · BRANCO · RESULTADO\n')+when+'\nPedras: '+outcome.stones.join(' · ')+'\n'+(outcome.hit?'⚪ Branco observado.':'Branco não observado.'):'NEXO · BRANCO · OBSERVAÇÃO CANCELADA\nLacuna no histórico; resultado não confirmado.';
    try{await send(c,owner,message);}catch{}
   }
   return {state:outcome.state};
  }
 }else{
  // A confirmed live head can be retried while current; never use a historical head as a new observation.
  if(head.seq<=a.lastHead||(!live&&!same(a.liveHead,head)))return {state:'unchanged'};
  if(live)a.liveHead=headRef(head);
  if(!forecast||forecast.seq!==head.seq){
   if(live)await st.put(AUDIT,a);
   return {state:'waiting',reason:'analysis-pending'};
  }
  a.lastHead=head.seq;
  if(!forecast?.validated||forecast.seq!==head.seq||!['next','minute'].includes(forecast.kind)||!Number.isSafeInteger(forecast.length)||head.seq-forecast.length+1<=a.lastClose||
   !(forecast.estimated>forecast.baseline&&forecast.baseline>=0&&forecast.estimated<1)||forecast.kind==='minute'&&forecast.minute-Date.now()/1000<45){
   await st.put(AUDIT,a);return {state:'waiting',reason:forecast.validated?'formation-ineligible':'evidence-insufficient'};
  }
  const ready=auditScore2144(a[forecast.kind]).ready;
  p={head:headRef(head),f:forecast,at:Date.now(),ready};a.previous=p;await st.put(AUDIT,a);
 }
 // If a minute isn't close yet, retain the frozen analysis and wait for a confirmed head.
 // A next-round report must never be sent after that round is observed.
 if(!p.ready&&!active.some(c=>c.liveTest===true))return {state:'observing',reason:'validation-required'};
 if(!shouldSend(p.f,Date.now())||p.f.kind==='next'&&!same(p.head,head))return {state:p.ready?'scheduled':'observing',reason:'minute-window'};
 let confirmed=false,uncertain=false,unlinked=false;
 for(const c of active){
  if(!p.ready&&c.liveTest!==true)continue;
  const link=await linkedWhite2144(st,c,owner);
  if(!link||link.at>p.at||Number(c.liveSince||Infinity)>p.at){unlinked=true;continue;}
  const d=await st.get(deliveryKey(c.botId));
  if(d?.identity===c.liveIdentity&&d.seq===p.head.seq){confirmed||=d.state==='sent';uncertain||=d.state==='unconfirmed';continue;}
  if(!await freshBot(c))continue;
  const pending={seq:p.head.seq,identity:c.liveIdentity,revision:c.revision,minute:p.f.minute,test:!p.ready,state:'unconfirmed'};
  await st.put(deliveryKey(c.botId),pending); // no automatic retry of ambiguous Telegram delivery
  try{await send(c,owner,p.ready?whiteReport2144(p.f,p.head):whiteReport2144(p.f,p.head).replace('NEXO · BRANCO AO VIVO','NEXO · BRANCO · OBSERVAÇÃO EXPERIMENTAL\nEm validação prospectiva — não é sinal validado.'));await st.put(deliveryKey(c.botId),{...pending,state:'sent'});confirmed=true;}catch{uncertain=true;}
 }
 return {state:'processed',reason:confirmed?'delivery-confirmed':uncertain?'delivery-unconfirmed':unlinked?'waiting-link':null};
}

