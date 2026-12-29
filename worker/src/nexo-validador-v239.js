import {validatorPage239} from './nexo-validador-page-v239.js';
import {readSession145} from './nexo-session-v145.js';
import {publicAnalytics219} from './nexo-public-analytics-v219.js';
const ROOT='/api/adm/validador-v239';
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const privateReply=res=>{const h=new Headers(res.headers);h.set('Cache-Control','private, no-store');h.set('X-Content-Type-Options','nosniff');h.set('X-Robots-Tag','noindex, nofollow');return new Response(res.body,{status:res.status,headers:h});};
export async function validator239(req,env){
 const url=new URL(req.url),path=url.pathname;
 // Asset path is redirected to the cookie-scoped protected page, also when opened directly.
 if(path==='/nexo-validador-v239.html')return new Response(null,{status:302,headers:{Location:ROOT,'Cache-Control':'no-store'}});
 if(path!==ROOT&&!path.startsWith(ROOT+'/'))return null;
 if(req.method!=='GET')return json({ok:false,error:'Método inválido'},405);
 if(!await readSession145(req,env)){
  if(path===ROOT)return new Response(null,{status:302,headers:{Location:'/adm.html','Cache-Control':'no-store'}});
  return json({ok:false,error:'Acesso exclusivo do proprietário'},403);
 }
 if(path===ROOT)return new Response(validatorPage239,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; object-src 'none'"}});
 const suffix=path.slice(ROOT.length);if(suffix!=='/archive'&&suffix!=='/day')return json({ok:false,error:'Rota inexistente'},404);
 url.pathname='/api/analytics-v221'+suffix;
 // Read-only reuse of the confirmed archive. Session is checked before every read.
 return privateReply(await publicAnalytics219(new Request(url,{method:'GET'}),env));
}
