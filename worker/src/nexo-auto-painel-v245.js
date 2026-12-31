// NEXO V245: one source for the site and the automatic Cores bot.
// Historical reference only: no fabricated validation or inflated Gale rates.
import {colorReference246,distribution246} from '../public/nexo-reference-v246.js';
import {projectContext250,referenceContext250} from '../public/nexo-context-v250.js';
import {projectCores249} from '../public/nexo-cores-v249.js';
import {feedback247,originalTarget247} from './nexo-adaptativo-v247.js';
import {newIndex206,save206,observe206,settle206,cancel206,sync206,options207,options247,observationLedger250} from './nexo-stat206.js';
const PREFIX='nexo-v1/games/blitz-double/';
const col=n=>n===0?'white':n<=7?'red':'black';
const valid=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===col(r.number);
const order=rows=>(Array.isArray(rows)?rows:[]).filter(valid).sort((a,b)=>a.seq-b.seq);
const pct=x=>(100*x).toFixed(2).replace('.',',')+'%';
const matches=(a,b)=>a&&b&&a.seq===b.seq&&a.number===b.number&&a.minute_epoch===b.minute_epoch;
const fresh=(r,now=Date.now())=>!!r&&now/1000-r.minute_epoch<=150&&r.minute_epoch-now/1000<=30;
const json=(bucket,key)=>bucket.get(key).then(o=>o?o.json():null);
export function forecastPanel245(snapshot,head,strict249=false,allowContext250=false){
 const official=strict249?projectCores249(snapshot?.result):snapshot?.result;
 const observed=!!(strict249&&allowContext250&&official?.cores249?.ready!==true&&[250,251].includes(snapshot?.contextVersion));
 const r=observed?projectContext250(snapshot?.result):official,l=r?.learner243,v=l?.color,d=l?.distribution;
 if(snapshot?.version!==241||snapshot.modelVersion!==243||!valid(head)||!matches(r?.head,head)||r.head.game!=='blitz-double')return null;
 const ref=observed?referenceContext250(snapshot.result):colorReference246(r),dist=distribution246(d);if(!ref||!dist||strict249&&(snapshot.coresVersion!==249||!observed&&(r.cores249?.ready!==true||ref.validated!==true)))return null;
 const cs=dist.colors,seq=ref.sequence,nextNumber=ref.number===null?null:{number:ref.number,estimate:ref.numberEstimate};
 return {policy:'panel-v245',...(strict249?{cores249:true,descriptive250:observed,marginColor251:ref.marginColor??null,weakColor251:!!ref.weakColor,weakNumber251:!!ref.weakNumber,numberReady249:!observed&&r.cores249.numberReady===true}:{}),seq:head.seq,target:['red','black'][ref.target],sequence:seq.slice(),numberedSequence:seq.slice(),length:seq.length,method:'panel245',methodLabel:String(v.method||d.method||'Painel').slice(0,160),total:d.support,validationTotal:v.test?.n||0,agreeingDays:v.test?.days||0,testHit:v.test?.hit||0,validated:ref.validated,estimate:ref.estimate,colors:['red','black','white'].map((color,i)=>({color,percentage:100*cs[i]})),nextNumber};
}
export function entryDetails245(f,o){
 const lines=[f.validated?'Referência do painel · evidência histórica, sem garantia.':'Referência histórica do painel · sem vantagem validada; não é previsão garantida.'];
 if(o.showProbability)lines.push('Estimativa histórica da próxima rodada: '+f.colors.map(c=>({red:'🟠',black:'⚫',white:'⚪'}[c.color])+' '+pct(c.percentage/100)).join(' | '));
 if(o.showNextNumber)lines.push(f.nextNumber?'Número mais observado da cor: '+(f.target==='red'?'🟠':'⚫')+f.nextNumber.number+' · '+pct(f.nextNumber.estimate)+' na próxima rodada (não garantido).':'Número: sem líder único na cor.');
 if(o.showDetails)lines.push('Formação: '+f.sequence.map(n=>({red:'🟠',black:'⚫',white:'⚪'}[col(n)])+n).join(' ')+' · '+f.methodLabel+' · '+f.total+' exemplos de treino; '+f.testHit+'/'+f.validationTotal+' no teste reservado.');
 return lines;
}
export async function livePanel245(env,storage,settings,rows,deadline,send,baselineSeq=0,catchup=false,request,preparedState,adaptive247=false,gale248=false,strict249=false,messageVersion=249){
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
  else if(!stale){
   const p=s.pending;
   const count=p?.adaptive247&&p.session===settings.runSession&&(p.lastSeq??p.seq)+1===r.seq;
   const record=count?feedback247(s,p,r):null;
   outcome=settle206(s,r,settings.runSession);
   if(record&&outcome)outcome={...outcome,record247:record};
  }
  observe206(s,r,(gap||catchup)&&i===0);
 }
 s.forecast=s.pending?.policy==='panel-v245'?{...s.pending}:null;
 const eligible=!stale&&current.seq>baselineSeq;
 if(stale)s.signalStatus='Rodada atrasada ou lacuna: sem reenvio; ciclos interrompidos exigem revisão do grupo.';
 else if(hadPending){
  if(s.pending?.adaptive247&&outcome?.type.startsWith('gale')){
   // Resolve the preceding target first. Only then acquire the new head.
   const snapshot=await request(current,deadline,true);
   const f=forecastPanel245(snapshot,current,s.pending?.cores249===true,s.pending?.descriptive250===true);
   const recheck=order((await json(env.R2,PREFIX+'latest.json'))?.items).at(-1);
   if(f&&matches(recheck,current)&&fresh(current)&&(!deadline||Date.now()<deadline-1000)){
    const p=s.pending;
    Object.assign(p,{target:f.target,sequence:f.sequence,numberedSequence:f.numberedSequence,length:f.length,method:f.method,methodLabel:f.methodLabel,total:f.total,validationTotal:f.validationTotal,agreeingDays:f.agreeingDays,testHit:f.testHit,validated:f.validated,estimate:f.estimate,colors:f.colors,nextNumber:f.nextNumber,numberReady249:f.numberReady249,marginColor251:f.marginColor251,weakColor251:f.weakColor251,weakNumber251:f.weakNumber251,referenceSeq247:current.seq});
    const previousGale248=p.galeEvent248||null;
    if(p.gale248)p.galeEvent248='stat206_'+current.id+'_'+outcome.type;
    outcome={...p,previousGale248,type:outcome.type,record247:outcome.record247};s.forecast={...p};
    s.signalStatus='Gale '+p.step+' · referência atualizada conforme a rodada confirmada.';
   }else{
    // No old color, forced switch, or late Gale. Close as interrupted, not RED.
    const p=s.pending,attempt=outcome.type;
    const cycles=p.descriptive250?s.observation250.cycles:s.cycles;cycles[attempt]=Math.max(0,(cycles[attempt]||0)-1);
    outcome={...p,step:outcome.record247?.step??Math.max(0,p.step-1),type:'cancel247',cancelled247:true,record247:outcome.record247};
    cancel206(s);s.lastCloseSeq=current.seq;s.forecast=null;
    s.signalStatus='Ciclo interrompido: sem referência nova para o Gale. Não conta como RED.';
    if(!matches(recheck,current)||!fresh(current)||deadline&&Date.now()>=deadline-1000)outcome=null;
   }
  }else s.signalStatus=s.pending?'Ciclo em andamento · configuração anterior até o resultado.':'Ciclo encerrado; próxima rodada confirmada habilita nova análise.';
 }
 else if(eligible&&current.seq>Math.max(s.lastCloseSeq||0,s.lastEntrySeq||0)){
  // Only a free cycle requests a fresh projection. Gale settlement never waits.
  const snapshot=await request(current,deadline);
  const f=forecastPanel245(snapshot,current,strict249,settings.stat250Mode==='acompanhamento');
  const recheck=order((await json(env.R2,PREFIX+'latest.json'))?.items).at(-1);
  if(f&&matches(recheck,current)&&fresh(current)&&(!deadline||Date.now()<deadline-1000)){
   s.forecast=f;s.pending={...f,...(strict249&&snapshot?.contextVersion===251?{messages252:true,...(messageVersion===254?{messages254:true}:{})}:{}),...(adaptive247?{adaptive247:true,entryTarget247:f.target,referenceSeq247:current.seq,...(gale248?{gale248:true}: {})}:{}),session:settings.runSession,minute_epoch:current.minute_epoch,roundId:current.id,step:0,options:{...(adaptive247?options247(settings):options207(settings))},galeStones:[],firstEvaluated:false};
   s.lastEntrySeq=current.seq;if(f.descriptive250)observationLedger250(s).stats.predictions++;else s.stats.predictions++;
   s.signalStatus=f.descriptive250?'V251 · acompanhamento contextual (sem vantagem validada).':strict249?'V251 · análise validada; ciclo aberto.':adaptive247?'Referência do painel V247 · ciclo aberto; opções fixas, análise a cada Gale.':'Referência do painel V245 · ciclo aberto; cor e opções fixas.';
  }else s.signalStatus=strict249?(settings.stat250Mode==='acompanhamento'?(!snapshot?'V253 · projeção contextual ainda indisponível no prazo de envio.':!matches(recheck,current)||!fresh(current)?'V253 · rodada mudou ou está atrasada; sem reenvio.':deadline&&Date.now()>=deadline-1000?'V253 · prazo de envio encerrado.':!f?'V253 · contexto atual sem líder único ou suporte suficiente.':'V253 · aguardando rodada livre.'):'V253 · modo validado aguardando evidência histórica e confirmação ao vivo.'):'Sem referência atual do painel (índice, empate ou rodada mudou). Não usa palpite antigo.';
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
const terminal=e=>(['win_red','win_black','win_white','red'].includes(e.type)||e.panel247===true&&e.type==='cancel247');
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
 if(!evt.panel245||!terminal(evt)||!progress?.completed||!['text','media','panel-edit247','main-final248','result-text249'].some(k=>Number(progress.confirmed?.[k]?.messageId)>0))return;
 const lock=await json(bucket,lockKey(group.id));
 if(lock?.session===evt.runSession&&lock.entryId===evt.stat207EntryId)await bucket.delete(lockKey(group.id));
}
export async function groupCycles245(bucket,groups,session,pending){
 const states=await Promise.all(groups.filter(g=>g.selected&&g.admin&&String(g.id).startsWith('-')).slice(0,5).map(g=>json(bucket,lockKey(g.id))));
 const active=states.filter(s=>s?.session===session);const id=pending?.policy==='panel-v245'?'stat206_'+pending.roundId+'_entry_'+originalTarget247(pending):null;
 return {groups:states.length,open:active.length,review:active.filter(s=>s.entryId!==id).length};
}
