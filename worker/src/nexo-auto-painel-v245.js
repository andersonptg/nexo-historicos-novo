// NEXO V245: one source for the site and the automatic Cores bot.
// Historical reference only: no fabricated validation or inflated Gale rates.
import {colorReference246,distribution246} from '../public/nexo-reference-v246.js';
import {newIndex206,save206,observe206,settle206,cancel206,sync206,options207} from './nexo-stat206.js';
const PREFIX='nexo-v1/games/blitz-double/';
const col=n=>n===0?'white':n<=7?'red':'black';
const valid=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===col(r.number);
const order=rows=>(Array.isArray(rows)?rows:[]).filter(valid).sort((a,b)=>a.seq-b.seq);
const pct=x=>(100*x).toFixed(2).replace('.',',')+'%';
const matches=(a,b)=>a&&b&&a.seq===b.seq&&a.number===b.number&&a.minute_epoch===b.minute_epoch;
const fresh=(r,now=Date.now())=>!!r&&now/1000-r.minute_epoch<=150&&r.minute_epoch-now/1000<=30;
const json=(bucket,key)=>bucket.get(key).then(o=>o?o.json():null);
export function forecastPanel245(snapshot,head){
 const r=snapshot?.result,l=r?.learner243,v=l?.color,d=l?.distribution;
 if(snapshot?.version!==241||snapshot.modelVersion!==243||!valid(head)||!matches(r?.head,head)||r.head.game!=='blitz-double')return null;
 const ref=colorReference246(r),dist=distribution246(d);if(!ref||!dist)return null;
 const cs=dist.colors,seq=ref.sequence,nextNumber=ref.number===null?null:{number:ref.number,estimate:ref.numberEstimate};
 return {policy:'panel-v245',seq:head.seq,target:['red','black'][ref.target],sequence:seq.slice(),numberedSequence:seq.slice(),length:seq.length,method:'panel245',methodLabel:String(v.method||d.method||'Painel').slice(0,160),total:d.support,validationTotal:v.test?.n||0,agreeingDays:v.test?.days||0,testHit:v.test?.hit||0,validated:ref.validated,estimate:ref.estimate,colors:['red','black','white'].map((color,i)=>({color,percentage:100*cs[i]})),nextNumber};
}
export function entryDetails245(f,o){
 const lines=[f.validated?'Referência do painel · evidência histórica, sem garantia.':'Referência histórica do painel · sem vantagem validada; não é previsão garantida.'];
 if(o.showProbability)lines.push('Estimativa histórica da próxima rodada: '+f.colors.map(c=>({red:'🟠',black:'⚫',white:'⚪'}[c.color])+' '+pct(c.percentage/100)).join(' | '));
 if(o.showNextNumber)lines.push(f.nextNumber?'Número mais observado da cor: '+(f.target==='red'?'🟠':'⚫')+f.nextNumber.number+' · '+pct(f.nextNumber.estimate)+' na próxima rodada (não garantido).':'Número: sem líder único na cor.');
 if(o.showDetails)lines.push('Formação: '+f.sequence.map(n=>({red:'🟠',black:'⚫',white:'⚪'}[col(n)])+n).join(' ')+' · '+f.methodLabel+' · '+f.total+' exemplos de treino; '+f.testHit+'/'+f.validationTotal+' no teste reservado.');
 return lines;
}
export async function livePanel245(env,storage,settings,rows,deadline,send,baselineSeq=0,catchup=false,request,preparedState){
 let s=preparedState;
 if(!s){s=newIndex206();await save206(storage,s);return;}
 if(!s.ready)return;
 const current=order(rows).at(-1);if(!current||current.seq<=s.lastSeq)return;
 const latest=await json(env.R2,PREFIX+'latest.json'),head=order(latest?.items).at(-1),incoming=order(latest?.items).filter(r=>r.seq>s.lastSeq&&r.seq<=current.seq);
 if(!incoming.length||incoming[0].seq!==s.lastSeq+1){
  s.forecast=null;s.signalStatus='Lacuna no histórico: sem reenvio; confira os ciclos no Telegram.';cancel206(s);await save206(storage,s);await sync206(env,storage,s,settings.runSession,true,settings,false);return;
 }
 const previous=s.tail.at(-1),gap=!!previous&&(s.gapAfter.includes(previous.seq)||current.minute_epoch<previous.minute_epoch||current.minute_epoch-previous.minute_epoch>120);
 const stale=catchup||incoming.length!==1||!matches(head,current)||!fresh(current)||gap||!!deadline&&Date.now()>=deadline;
 const hadPending=!!s.pending;
 let outcome=null;
 for(let i=0;i<incoming.length;i++){
  const r=incoming[i];
  if(stale&&i===0){cancel206(s);if(hadPending)s.lastCloseSeq=r.seq;}
  else if(!stale)outcome=settle206(s,r,settings.runSession);
  observe206(s,r,(gap||catchup)&&i===0);
 }
 s.forecast=s.pending?.policy==='panel-v245'?{...s.pending}:null;
 const eligible=!stale&&current.seq>baselineSeq;
 if(stale)s.signalStatus='Rodada atrasada ou lacuna: sem reenvio; ciclos interrompidos exigem revisão do grupo.';
 else if(hadPending)s.signalStatus=s.pending?'Ciclo em andamento · cor fixa até GREEN, BRANCO ou RED.':'Ciclo encerrado; próxima rodada confirmada habilita nova análise.';
 else if(eligible&&current.seq>Math.max(s.lastCloseSeq||0,s.lastEntrySeq||0)){
  // Only a free cycle requests a fresh projection. Gale settlement never waits.
  const snapshot=await request(current,deadline);
  const f=forecastPanel245(snapshot,current);
  const recheck=order((await json(env.R2,PREFIX+'latest.json'))?.items).at(-1);
  if(f&&matches(recheck,current)&&fresh(current)&&(!deadline||Date.now()<deadline-1000)){
   s.forecast=f;s.pending={...f,session:settings.runSession,minute_epoch:current.minute_epoch,roundId:current.id,step:0,options:{...options207(settings)},galeStones:[],firstEvaluated:false};
   s.lastEntrySeq=current.seq;s.stats.predictions++;
   s.signalStatus='Referência do painel V245 · ciclo aberto; cor e opções fixas.';
  }else s.signalStatus='Sem referência atual do painel (índice, empate ou rodada mudou). Não usa palpite antigo.';
 }else s.signalStatus='Aguardando uma nova rodada confirmada.';
 await save206(storage,s);
 if(!eligible||deadline&&Date.now()>=deadline)return;
 if(outcome)await send(outcome.type,current,outcome,deadline);
 else if(!hadPending&&s.pending?.seq===current.seq)await send('entry_'+s.pending.target,current,s.pending,deadline);
}
// Durable per-chat fence. A missed/uncertain final event cannot be followed
// by a new entry in that chat. Explicit stop/start creates a new session.
const lockKey=id=>'nexo-v245/group-cycle/'+encodeURIComponent(String(id))+'.json';
const entry=e=>['entry_red','entry_black'].includes(e.type);
const terminal=e=>['win_red','win_black','win_white','red'].includes(e.type);
export async function admitGroup245(bucket,group,evt){
 if(!evt.panel245)return true;
 if(group.private||!String(group.id).startsWith('-'))return false;
 const lock=await json(bucket,lockKey(group.id));
 if(entry(evt)){
  if(lock?.session===evt.runSession&&lock.entryId!==evt.id)return false;
  if(lock?.session===evt.runSession&&lock.entryId===evt.id)return true;
  await bucket.put(lockKey(group.id),JSON.stringify({session:evt.runSession,entryId:evt.id,seq:evt.seq,target:evt.type,at:evt.at}));
  return true;
 }
 return lock?.session===evt.runSession&&lock.entryId===evt.stat207EntryId;
}
export async function completeGroup245(bucket,group,evt,progress){
 if(!evt.panel245||!terminal(evt)||!progress?.completed||!['text','media'].some(k=>Number(progress.confirmed?.[k]?.messageId)>0))return;
 const lock=await json(bucket,lockKey(group.id));
 if(lock?.session===evt.runSession&&lock.entryId===evt.stat207EntryId)await bucket.delete(lockKey(group.id));
}
export async function groupCycles245(bucket,groups,session,pending){
 const states=await Promise.all(groups.filter(g=>g.selected&&g.admin&&String(g.id).startsWith('-')).slice(0,5).map(g=>json(bucket,lockKey(g.id))));
 const active=states.filter(s=>s?.session===session);const id=pending?.policy==='panel-v245'?'stat206_'+pending.roundId+'_entry_'+pending.target:null;
 return {groups:states.length,open:active.length,review:active.filter(s=>s.entryId!==id).length};
}
