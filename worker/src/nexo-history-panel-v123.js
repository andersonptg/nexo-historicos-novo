// ADM-only route: invoked after authentication. No Telegram token or motor changes.
const key='nexo-history-adm-v1/blitz-cores.json';
const read=async(env,k,fallback)=>{const obj=await env.R2.get(k);return obj?await obj.json():fallback;};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const validId=x=>typeof x==='string'&&/^-\d{5,20}$/.test(x);
function prefValid(p){return p===null||p&&typeof p.enabled==='boolean'&&Array.isArray(p.groups)&&p.groups.every(validId);}
export function eligibleGroups(groups,whiteGroups,whitePref){
 if(!Array.isArray(groups)||!Array.isArray(whiteGroups)||!prefValid(whitePref))throw Error('Dados de grupos invalidos');
 const excluded=new Set(whiteGroups.filter(g=>g?.admin===true&&(whitePref===null?g.selected===true:whitePref.enabled&&whitePref.groups.includes(String(g.id)))).map(g=>String(g.id)));
 const result=new Map();for(const g of groups){const id=String(g?.id||'');if(!validId(id)||g.admin!==true||excluded.has(id))continue;result.set(id,{id,name:String(g.name||g.title||id).slice(0,120),selected:g.selected===true});}
 return [...result.values()];
}
export async function historyPanelV123(req,env){
 if(!['GET','POST'].includes(req.method))return json({ok:false,error:'Metodo invalido'},405);
 if(req.method==='POST'&&(req.headers.get('Origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')))return json({ok:false,error:'Origem invalida'},403);
 try{
 const [groups,whiteGroups,whitePref,pref]=await Promise.all([read(env,'nexo-v3/telegram/groups.json',[]),read(env,'nexo-branco-vip/v1/groups.json',[]),read(env,'nexo-history-adm-v1/blitz-branco.json',null),read(env,key,null)]);
 if(!prefValid(pref))throw Error('Preferencia invalida');
 const allowed=eligibleGroups(groups,whiteGroups,whitePref),allowedIds=new Set(allowed.map(g=>g.id));
 const unavailable=(pref?.enabled?pref.groups:[]).filter(id=>!allowedIds.has(id));
 if(req.method==='GET')return json({ok:true,groups:allowed,pref,unavailable});
 const raw=await req.text();if(raw.length>12000)return json({ok:false,error:'Requisicao extensa'},400);
 let b;try{b=JSON.parse(raw)}catch{return json({ok:false,error:'JSON invalido'},400)}
 if(!b||!Array.isArray(b.groups)||b.groups.length>100||!b.groups.every(validId)||new Set(b.groups).size!==b.groups.length)return json({ok:false,error:'Selecao invalida'},400);
 if(b.groups.some(id=>!allowedIds.has(id)))return json({ok:false,error:'Grupo sem autorizacao atual. Atualize a lista.'},409);
 // Avoid overwriting another ADM's saved selection or losing unseen destinations.
 if(JSON.stringify(b.previous)!==JSON.stringify(pref))return json({ok:false,error:'Configuracao mudou. Atualize a lista antes de salvar.'},409);
 if(unavailable.length&&b.confirmUnavailable!==true)return json({ok:false,error:'Confirme a retirada dos destinos indisponiveis.'},409);
 const next={enabled:b.groups.length>0,groups:b.groups};await env.R2.put(key,JSON.stringify(next));
 return json({ok:true,groups:allowed,pref:next,unavailable:[]});
 }catch{return json({ok:false,error:'Nao foi possivel consultar ou salvar. Tente novamente.'},503)}
}
