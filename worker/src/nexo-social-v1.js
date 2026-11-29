// NEXO SOCIAL V1 — called only AFTER existing ADM authentication and origin check.
const KEY='nexo-social/v1/workspace.json';
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const fail=(error,status=400)=>response({ok:false,error},status);
export function groupURL(raw){
 const u=new URL(String(raw).trim());
 if(u.protocol!=='https:'||!['facebook.com','www.facebook.com','m.facebook.com'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Use um link HTTPS de grupo do Facebook.');
 const m=u.pathname.match(/^\/groups\/([a-zA-Z0-9_.-]{1,150})\/?$/);if(!m||['feed','discover','create','joins'].includes(m[1].toLowerCase()))throw Error('Use o endereço principal /groups/ID, não um link de publicação.');
 return 'https://www.facebook.com/groups/'+m[1].toLowerCase()+'/';
}
// Public metadata only: no session, redirects, group discovery or Facebook credentials.
export function suggestedName(url){const part=groupURL(url).split('/')[4];return /^\d+$/.test(part)?'Grupo '+part:part.replace(/[_.-]+/g,' ').replace(/\b\w/g,c=>c.toUpperCase()).slice(0,150)}
export function ownGroupURL(raw){if(raw==null||raw==='')return '';if(typeof raw!=='string'||raw.length>600)throw Error('Link próprio inválido.');const u=new URL(raw.trim());if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use um link HTTPS válido.');if(['facebook.com','www.facebook.com','m.facebook.com'].includes(u.hostname))return groupURL(raw);if(u.hostname!=='t.me'||!/^\/(?:\+[A-Za-z0-9_-]{1,128}|joinchat\/[A-Za-z0-9_-]{1,128}|[A-Za-z0-9_]{5,32})\/?$/.test(u.pathname))throw Error('Use um link de grupo do Facebook ou Telegram.');return 'https://t.me'+u.pathname.replace(/\/$/,'');}
export function publicName(html){for(const tag of html.match(/<meta\b[^>]{1,2000}>/gi)||[]){if(!/\bproperty\s*=\s*["']og:title["']/i.test(tag))continue;const m=tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);if(!m)continue;const value=(m[1]??m[2]).replace(/&(?:amp|quot|apos|lt|gt|#39|#x27);/gi,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'"}[x.toLowerCase()]||x)).replace(/\s*\|\s*Facebook\s*$/i,'').trim();if(value&&value.length<=150&&!/^(?:facebook|log in|login|entrar|inicia sessão|facebook groups|grupos do facebook)(?:\b|$)/i.test(value)&&!/[<>]/.test(value))return value;}return '';}
export async function lookupGroup(raw,fetcher=fetch){const url=groupURL(raw),fallback={name:suggestedName(url),source:'suggestion'};try{const r=await fetcher(url,{redirect:'manual',signal:AbortSignal.timeout(3500),headers:{Accept:'text/html'},credentials:'omit'});if(!r.ok||!r.body||!r.headers.get('content-type')?.includes('text/html')){await r.body?.cancel();return fallback;}const reader=r.body.getReader(),decoder=new TextDecoder();let html='',size=0;try{while(size<262144){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;html+=decoder.decode(value.subarray(0,Math.max(0,262144-(size-value.byteLength))),{stream:true});const name=publicName(html);if(name)return {name,source:'public'};}}finally{await reader.cancel().catch(()=>{});}return fallback;}catch{return fallback;}}
const str=(x,max)=>{if(typeof x!=='string'||x.length>max)throw Error('Texto inválido ou muito longo.');return x.trim()};
const time=x=>{if(typeof x!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(x))throw Error('Horário inválido.');return x};
const id=x=>{if(typeof x!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(x))throw Error('ID inválido.');return x};
const date=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x)||!Number.isFinite(Date.parse(x))||new Date(x).toISOString().slice(0,10)!==x)throw Error('Data inválida.');return x};
export function validate(x){
 if(!x||!Array.isArray(x.groups)||!Array.isArray(x.logs)||x.groups.length>1000||x.logs.length>5000)throw Error('Dados inválidos ou limite de armazenamento atingido.');
 const ids=new Set(),urls=new Set();const groups=x.groups.map(g=>{const gid=id(g.id),url=groupURL(g.url);if(ids.has(gid)||urls.has(url))throw Error('Grupo duplicado.');ids.add(gid);urls.add(url);if(!['admin','member'].includes(g.role)||typeof g.active!=='boolean'||typeof g.authorized!=='boolean'||(g.active&&!g.authorized)||!Array.isArray(g.days)||g.days.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Configuração inválida.');return {id:gid,url,name:str(g.name,150)||suggestedName(url),role:g.role,active:g.active,authorized:g.authorized,time:time(g.time),days:[...new Set(g.days)],message:str(g.message,10000),notes:str(g.notes,1000)};});
 const keys=new Set();const logs=x.logs.map(l=>{const gid=id(l.groupId),day=date(l.day),key=gid+':'+day;if(keys.has(key)||!['done','skipped','scheduled'].includes(l.status))throw Error('Registro repetido ou inválido.');keys.add(key);return {groupId:gid,day,status:l.status,name:str(l.name,150),at:str(l.at,40)};});
 return {groups,logs,message:str(x.message,10000),ownLink:ownGroupURL(x.ownLink??'')};
}
export async function socialAdmin(req,env){
 if(!['GET','PUT'].includes(req.method))return fail('Método não permitido.',405);
 try{const lookup=new URL(req.url).searchParams.get('lookup');if(req.method==='GET'&&lookup!==null)return response({ok:true,...await lookupGroup(lookup)});const old=await env.R2.get(KEY);const base=old?await old.json():{revision:0,groups:[],logs:[],message:''};
 if(req.method==='GET')return response({ok:true,ownLink:'',...base});
 if(!req.headers.get('content-type')?.includes('application/json'))return fail('JSON obrigatório.',415);
 // Bound actual streamed body rather than relying on Content-Length.
 const reader=req.body?.getReader();if(!reader)return fail('Corpo ausente.');let n=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2_000_000){await reader.cancel();return fail('Arquivo muito grande.',413)}parts.push(value)}const bytes=new Uint8Array(n);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length}const input=JSON.parse(new TextDecoder().decode(bytes));
 if(input.revision!==base.revision)return fail('Dados foram alterados em outra aba. Atualize antes de salvar.',409);
 const data={...validate(input),revision:base.revision+1};const put=await env.R2.put(KEY,JSON.stringify(data),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});if(!put)return fail('Conflito de gravação. Atualize antes de salvar.',409);return response({ok:true,...data});
 }catch(e){return fail(e instanceof SyntaxError?'JSON inválido.':String(e.message||'Falha de armazenamento').slice(0,180));}
}
