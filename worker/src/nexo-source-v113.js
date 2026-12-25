// V113: exclusive authority over MAIN Blitz history, not Telegram engine selection.
const KEY='nexo-history-source-v113';
const fresh=(t,now)=>Number.isSafeInteger(t)&&now-t>=0&&now-t<=180000;
export async function sourceState(st){const x=await st.get(KEY);return x&&['cloud','termux'].includes(x.mode)?x:{mode:'cloud',revision:0,baseline:false,probeAt:0,lastAt:0,lastSource:null};}
export function validLocalWindow(rows,now){return Array.isArray(rows)&&rows.length>=8&&rows.length<=200&&rows.every((r,i)=>r&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch%60===0&&r.minute_epoch>1600000000&&r.minute_epoch<=now+120&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===(r.number===0?'white':r.number<=7?'red':'black')&&(!i||rows[i-1].minute_epoch>=r.minute_epoch))&&now-rows[0].minute_epoch<=150;}
export async function localProbe(st,state,rows,now=Date.now()){
 if(!validLocalWindow(rows,Math.floor(now/1000)))throw Error('Janela local invalida ou desatualizada');
 if(!fresh(state.probeAt,now)||now-state.probeAt>=45000){state={...state,probeAt:now};await st.put(KEY,state);}
 return state;
}
export async function switchSource(st,mode,now=Date.now()){
 if(!['cloud','termux'].includes(mode))throw Error('Modo invalido');
 const s=await sourceState(st);
 if(s.mode===mode)return s;
 if(await st.get('nexo-cloud-main-v1-pending'))throw Error('Gravacao anterior pendente; aguarde a recuperacao');
 if(mode==='termux'&&!fresh(s.probeAt,now))throw Error('Termux ainda nao confirmou uma janela recente');
 /* NEXO_INDEPENDENTE_V176 */ const x={...s,mode,revision:s.revision+1,baseline:true,lastAt:0,lastSource:null,switchedAt:now};await st.put(KEY,x);return x;
}
export async function recordSource(st,state,origin,added,now=Date.now()){
 if(origin!==state.mode)throw Error('Origem incompativel');
 if(state.lastSource!==origin||!fresh(state.lastAt,now)||now-state.lastAt>=45000||(state.baseline&&added)){
  await st.put(KEY,{...state,lastSource:origin,lastAt:now,baseline:state.baseline&&!added});
 }
}
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
// NEXO_UI_V114: expose only bounded operational diagnostics.
export async function sourceStatus(st,now=Date.now()){
 const s=await sourceState(st);
 return {...s,serverNow:now,pending:!!await st.get('nexo-cloud-main-v1-pending')};
}
export async function sourceAdmin(req,env){
 if(!env.NEXO_COORDINATOR)return json({ok:false,error:'Coordenador Cloudflare indisponível'},503);
 if(env.NEXO_ACTIVE_GAME!=='blitz-double'||env.NEXO_CLOUD_MAIN_BRIDGE!=='1'||env.NEXO_CORES_LOCAL_RETIRED!=='1')return json({ok:false,error:'Configuração de integração Blitz não confirmada'},503);
 const stub=env.NEXO_COORDINATOR.get(env.NEXO_COORDINATOR.idFromName('nexo-blitz-double-v11'));
 if(req.method==='GET'){try{return await stub.fetch('https://nexo.internal/v113/source',{method:'GET'});}catch{return json({ok:false,error:'Coordenador não respondeu; verifique cota e conexão'},503);}}
 if(req.method!=='POST'||req.headers.get('Origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({ok:false},403);
 const raw=await req.text();if(raw.length>200)return json({ok:false},413);
 let x;try{x=JSON.parse(raw)}catch{return json({ok:false},400)}
 if(!['cloud','termux'].includes(x?.mode))return json({ok:false},400);
 try{return await stub.fetch('https://nexo.internal/v113/source',{method:'POST',body:JSON.stringify({mode:x.mode})});}catch{return json({ok:false,error:'Coordenador não confirmou a alteração; consulte o estado novamente'},503);}
}
