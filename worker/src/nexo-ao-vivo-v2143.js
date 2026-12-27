// Shared prospective validation and isolated Branco next-round observations.
import {auditRound214,auditStatus214} from './nexo-stat214-analise.js';
const WHITE_ROOT='nexo-branco-vip/v1/',MODE=WHITE_ROOT+'auto-next-v2143.json',AUDIT='nx214/live-audit-2143',STATE='nx214/white-live-2143';
const PREFIX='nexo-v1/games/blitz-double/';
const get=async(env,key,d=null)=>{const o=await env.R2.get(key);return o?o.json():d};
const put=(env,key,v)=>env.R2.put(key,JSON.stringify(v),{httpMetadata:{contentType:'application/json'}});
const day=r=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(r.minute_epoch*1000);
const same=(a,b)=>!!a&&!!b&&a.seq===b.seq&&a.number===b.number&&a.minute_epoch===b.minute_epoch;
const fresh=r=>!!r&&Date.now()/1000-r.minute_epoch>=0&&Date.now()/1000-r.minute_epoch<=95;
const ids=x=>/^[1-9]\d{4,19}$/.test(String(x||''));
const groupId=x=>/^-[1-9]\d{4,19}$/.test(String(x||''));
export async function whiteMode2143(env){return (await get(env,MODE,{enabled:false})).enabled===true;}
export async function whiteControl2143(env){
 const [mode,cfg,owner,groups]=await Promise.all([get(env,MODE,{enabled:false}),get(env,WHITE_ROOT+'config.json',{}),get(env,'nexo-v3/telegram/owner.json'),get(env,WHITE_ROOT+'groups.json',[])]);
 const master=cfg.catalogV155===true&&cfg.enabled===true,enabled=mode.enabled===true;
 const targets=cfg.privateOnly===true?(ids(owner?.id)?[String(owner.id)]:[]):[...new Set(groups.filter(g=>g.selected===true&&g.admin===true&&groupId(g.id)).map(g=>String(g.id)))];
 return {enabled,master,active:enabled&&master,targets,session:String(mode.session||'')+':'+String(cfg.runEpoch||0)+':'+String(cfg.revision||0)};
}
export async function setWhiteMode2143(env,enabled){
 if(typeof enabled!=='boolean')throw Error('Modo inválido');
 const cfg=await get(env,WHITE_ROOT+'config.json',{});if(cfg.enabled===true)throw Error('Pause o robô Branco no painel dele antes de mudar o modo.');
 await put(env,MODE,{enabled,session:crypto.randomUUID(),at:Date.now()});
 return whiteControl2143(env);
}
export async function liveNeeded2143(env){
 const [colors,white]=await Promise.all([get(env,'nexo-v3/admin/settings.json',{}),whiteControl2143(env)]);
 return colors.stat206Enabled===true&&colors.botEnabled!==true||white.active;
}
export async function auditView2143(st){
 const a=await st.get(AUDIT)||{};
 return {colors:auditStatus214(a.colors),white:auditStatus214(a.white)};
}
export async function recordShared2143(env,st,head,f){
 const a=await st.get(AUDIT)||{colors:null,white:null,previous:null};
 if(!fresh(head)||a.previous?.head?.seq>=head.seq)return auditView2143(st);
 const p=a.previous;
 if(p&&p.head.seq+1===head.seq&&head.minute_epoch>=p.head.minute_epoch&&head.minute_epoch-p.head.minute_epoch<=120&&!await get(env,PREFIX+'recovery-gaps/'+p.head.seq+'.json')){
  const kind=p.f?.target==='white'?'white':'colors';
  a[kind]=auditRound214(a[kind],p.f,head,day(head));
 }
 a.previous={head:{seq:head.seq,number:head.number,minute_epoch:head.minute_epoch},f:f?.validated&&f.target?{policy:f.policy,seq:f.seq,length:f.length,target:f.target,validated:true,auditEligible:true,probabilities:f.probabilities,baseline:f.baseline}:null};
 await st.put(AUDIT,a);return {colors:auditStatus214(a.colors),white:auditStatus214(a.white)};
}
export async function whiteAdvance2143(env,st,head,f,quality,live,send,tokenProvider,report,latest){
 const ctrl=await whiteControl2143(env),previous=await st.get(STATE);
 if(!ctrl.active||!ctrl.targets.length){if(previous?.pending)await st.put(STATE,{session:ctrl.session,seq:head?.seq||0,pending:null,handled:true});return {state:'paused'};}
 if(previous?.session!==ctrl.session){await st.put(STATE,{session:ctrl.session,seq:head?.seq||0,pending:null,handled:true});return {state:'baseline'};}
 if(!fresh(head)||head.seq<previous.seq||head.seq===previous.seq&&(previous.handled||!live))return {state:'unchanged'};
 const p=head.seq>previous.seq?previous.pending:null;
 const state={session:ctrl.session,seq:head.seq,pending:null,handled:!!live||!!p};
 await st.put(STATE,state); // persist before every external side effect; no ambiguous retry
 const still=async id=>{const cur=await whiteControl2143(env);return cur.active&&cur.session===ctrl.session&&cur.targets.includes(id)&&same(await latest(),head)&&fresh(head);};
 const tokenOK=token=>typeof token==='string'&&/^\d{5,15}:[A-Za-z0-9_-]{20,}$/.test(token);
 if(p){
  if(head.seq!==p.seq+1||head.minute_epoch<p.minute_epoch||head.minute_epoch-p.minute_epoch>120||await get(env,PREFIX+'recovery-gaps/'+p.seq+'.json'))return {state:'cancelled-gap'};
  const token=await tokenProvider();if(!tokenOK(token))return {state:'token-unavailable'};
  for(const id of p.sent||[]){if(!await still(id))break;try{await send(token,id,'NEXO · BRANCO · RESULTADO\nRodada #'+head.seq+' · '+(head.number===0?'⚪0 — Branco observado':(head.number<=7?'🟠':'⚫')+head.number+' — Branco não observado')+'\nReferência histórica; sem garantia.');}catch{}}
  return {state:'settled'};
 }
 if(!live||!f?.validated||f.target!=='white'||!quality?.ready||f.seq!==head.seq)return {state:'waiting'};
 if(!await still(ctrl.targets[0]))return {state:'stale'};
 const token=await tokenProvider();if(!tokenOK(token))return {state:'token-unavailable'};
 const pending={seq:head.seq,minute_epoch:head.minute_epoch,sent:[]};
 state.pending=pending;await st.put(STATE,state);
 for(const id of ctrl.targets){
  if(!await still(id))break;
  try{await send(token,id,report);pending.sent.push(id);await st.put(STATE,state);}catch{/* at-most-once; never repeat ambiguous delivery */}
 }
 return {state:pending.sent.length?'sent':'unconfirmed',sent:pending.sent.length};
}
