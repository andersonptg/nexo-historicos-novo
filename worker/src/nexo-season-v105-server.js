/* NEXO V205 — owner-only settings; old clients cannot restart the overloaded V199 renderer. */
const KEY='nexo-ui/v105/season.json';
const MODES=new Set(["none","natal","ano2027","carnaval","pascoa","mulher","maes","namorados","junina","pais","independencia","halloween","primavera","verao","outono","inverno","cliente","aniversario","consciencia","finados","proclamacao","trabalhador","professores","outubro-rosa","novembro-azul"]);
const ENGINE=205;
const validFestival=f=>f!==null&&typeof f==='object'&&!Array.isArray(f)&&Object.keys(f).length===2&&typeof f.fireworks==='boolean'&&typeof f.music==='boolean';
const defaults=()=>({mode:'none',revision:0});
const off=()=>({fireworks:false,music:false});
const gated=(env,url)=>url.hostname==='nexo-historicos-novo.nexopro.workers.dev'||env.NEXO_FESTIVAL_REQUIRE_ENGINE==='1';
const emergency=env=>env.NEXO_FESTIVAL_EMERGENCY==='1';
const modern=(req,url)=>req.headers.get('X-Nexo-Festival-Engine')===String(ENGINE)||url.searchParams.get('festival_engine')===String(ENGINE);
function effective(req,env,url,state){
 if(emergency(env)||(gated(env,url)&&(!modern(req,url)||state.festivalEngine!==ENGINE)))return {...state,festival:off()};
 return state;
}
const sameFestival=(a,b)=>(a?.fireworks===true)===(b?.fireworks===true)&&(a?.music===true)===(b?.music===true);
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'}});
const err=(error,status=400)=>json({ok:false,error},status);
async function read(env){
 const obj=await env.R2.get(KEY);if(!obj)return {...defaults(),etag:null};
 const p=await obj.json();if(!MODES.has(p?.mode)||!Number.isSafeInteger(p.revision)||p.revision<0)throw Error('Configuração inválida');
 if(p.festival!==undefined&&!validFestival(p.festival))throw Error('Configuração de efeitos inválida');
 return {mode:p.mode,revision:p.revision,...(p.festival!==undefined?{festival:p.festival}:{}),...(p.festivalEngine===ENGINE?{festivalEngine:ENGINE}:{}),etag:obj.etag};
}
const view=({mode,revision,festival})=>({ok:true,mode,revision,...(festival!==undefined?{festival}:{})});
export async function seasonPublic(req,env,url){
 if(url.pathname!=='/api/public/season-v105')return null;
 if(req.method!=='GET')return err('Método inválido',405);
 if(!env.R2)return err('Configuração indisponível',503);
 try{return json(view(effective(req,env,url,await read(env))));}catch{return err('Configuração indisponível',503);}
}
export async function seasonAdmin(req,env,url,authorize){
 if(url.pathname!=='/api/adm/season-v105')return null;
 const owner=await authorize(req,env);if(!owner?.owner160)return err('Somente o proprietário',403);
 if(!['GET','POST'].includes(req.method))return err('Método inválido',405);
 if(req.method==='POST'&&req.headers.get('Origin')!==url.origin)return err('Origem inválida',403);
 if(!env.R2)return err('Configuração indisponível',503);
 try{
  const old=await read(env);
  const adminView=s=>({...view(effective(req,env,url,s)),...((emergency(env)||gated(env,url)&&!modern(req,url))?{festivalSuspended:true}:{}),...(gated(env,url)&&!modern(req,url)?{festivalUpdateRequired:true}:{})});
  if(req.method==='GET')return json(adminView(old));
  if(!req.headers.get('Content-Type')?.startsWith('application/json'))return err('Formato inválido',415);
  const raw=await req.text();if(raw.length>1000)return err('Dados excessivos',413);
  let b;try{b=JSON.parse(raw);}catch{return err('JSON inválido');}
  if(!MODES.has(b?.mode)||!Number.isSafeInteger(b?.revision))return err('Tema inválido');
  if(b.festival!==undefined&&!validFestival(b.festival))return err('Efeitos inválidos');
  if(b.revision!==old.revision)return err('Configuração mudou. Consulte novamente.',409);
  if(emergency(env)&&(b.festival?.fireworks===true||b.festival?.music===true))return err('Efeitos temporariamente suspensos.',409);
  if(gated(env,url)&&!modern(req,url)&&b.festival!==undefined)return err('Atualize a página do ADM para utilizar os novos efeitos.',409);
  // A new owner save explicitly confirms the settings shown by the new interface.
  const approved=old.festivalEngine===ENGINE||modern(req,url)&&b.festival!==undefined&&!emergency(env);
  const festival=b.festival??old.festival;
  if(b.mode===old.mode&&sameFestival(old.festival,festival)&&approved===(old.festivalEngine===ENGINE))return json(adminView(old));
  const next={mode:b.mode,revision:old.revision+1,...(festival!==undefined?{festival}:{}),...(approved?{festivalEngine:ENGINE}:{})};
  const saved=await env.R2.put(KEY,JSON.stringify(next),{httpMetadata:{contentType:'application/json'},onlyIf:old.etag?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
  return saved?json(adminView(next)):err('Configuração mudou. Consulte novamente.',409);
 }catch{return err('Não foi possível salvar a decoração',503);}
}
