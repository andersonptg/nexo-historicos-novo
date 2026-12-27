/* NEXO V188: open a live NEXO history URL in Browser Run, never synthetic PNG.
   The capture view uses the history's actual shared stone DOM and current CSS.
   Short-lived signed URLs authorize only specific confirmed results; no secrets or user sessions in the page. */
import {seasonPublic} from './nexo-season-v105-server.js';
const ORIGIN='https://nexo-historicos-novo.nexopro.workers.dev';
const PATH='/historicos.html', WINDOW=1800, TTL=90;
const now=()=>Math.floor(Date.now()/1000);
const keys={'blitz-double':'nexo-v1/games/blitz-double/latest.json','brabet-double':'nexo-cloud-v5/games/brabet-double/history.json'};
const okRow=r=>r&&Number.isSafeInteger(r.seq)&&r.seq>0&&Number.isSafeInteger(r.minute_epoch)&&r.minute_epoch>1600000000&&Number.isInteger(r.number)&&r.number>=0&&r.number<=14&&r.color===(r.number===0?'white':r.number<=7?'red':'black');
const tuple=r=>[r.seq,r.number,r.minute_epoch];
const encoder=new TextEncoder();
const bytesHex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function signingKey(env){
 if(typeof env.NEXO_V1_INGEST_TOKEN!=='string'||!env.NEXO_V1_INGEST_TOKEN)throw Error('Credencial interna de captura indisponível');
 return crypto.subtle.importKey('raw',encoder.encode('nexo-capture-v188:'+env.NEXO_V1_INGEST_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
function validExpected(game,rows){
 return Object.hasOwn(keys,game)&&Array.isArray(rows)&&[1,3].includes(rows.length)&&rows.every(okRow)&&rows.every((r,i)=>!i||(r.seq===rows[i-1].seq+1&&r.minute_epoch>=rows[i-1].minute_epoch))&&rows.every(r=>r.minute_epoch>=now()-WINDOW-300&&r.minute_epoch<=now()+180);
}
async function select(env,game,rows){
 if(!validExpected(game,rows))throw Error('Rodadas inválidas ou fora da janela real');
 const obj=await env.R2.get(keys[game]);if(!obj)throw Error('Histórico R2 indisponível');
 const snap=await obj.json();if(!Array.isArray(snap?.items)||(snap.game_id&&snap.game_id!==game))throw Error('Histórico incompatível');
 return rows.map(w=>{
  const found=snap.items.filter(r=>r.seq===w.seq);
  if(found.length!==1||!okRow(found[0])||found[0].number!==w.number||found[0].minute_epoch!==w.minute_epoch||found[0].color!==w.color)throw Error('Aguardando confirmação exata no histórico NEXO');
  return found[0];
 });
}
function makePayload(game,rows,direction,exp){return JSON.stringify([game,rows.map(tuple),direction,exp]);}
export async function captureURL(env,game,rows,direction='right'){
 if(!['left','right'].includes(direction))throw Error('Direção inválida');
 await select(env,game,rows);
 const payload=makePayload(game,rows,direction,now()+TTL);
 const sig=bytesHex(await crypto.subtle.sign('HMAC',await signingKey(env),encoder.encode(payload)));
 const url=new URL(PATH,ORIGIN);url.searchParams.set('nx188capture',payload);url.searchParams.set('sig',sig);
 return url.toString();
}
const error=(code=503)=>new Response('Captura NEXO indisponível',{status:code,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
const allowedCSS=new Set(['nexo-v67.css','nexo-v12-historico.css','nexo-pro.css','nexo-pro-v14.css','nexo-pro-v14-2.css','nexo-pro-v15.css','nexo-space-v1.css','nexo-brabet-branco-v1.css','nexo-v130.css','nexo-v134-dark.css','nexo-v135-theme.css','nexo-v136-contrast.css','nexo-v137.css','nexo-v150-ui.css','nexo-v1619-layout.css','nexo-v1620-theme.css','nexo-season-v107/season.css','nexo-v109-polish.css','nexo-v174-ui.css','nexo-v1744-central.css','nexo-visual-v186.css','nexo-v2161-white.css','nexo-v217-visual.css']);
/* Read the actual published history's style links, preserving cascade order and asset versions. */
async function styles(env){
 let r=await env.ASSETS.fetch(new Request('https://nexo-assets.internal/historicos.html'));
 if(r.status>=300&&r.status<400)r=await env.ASSETS.fetch(new Request('https://nexo-assets.internal/historicos'));
 if(!r.ok)throw Error('Histórico visual indisponível');
 const html=await r.text(),links=[];
 for(const match of html.matchAll(/<link\s+rel="stylesheet"\s+href="(\/[^"]+)"/g)){
  const name=match[1].split('?')[0].slice(1);
  // Future local visual layers should follow the live history, not a frozen list.
  // Only local NEXO CSS assets; no remote stylesheet or untrusted path.
  const localVisual=/^nexo-[a-z0-9-]+(?:\/[a-z0-9-]+)*\.css$/i.test(name)&&!name.includes('..');
  if((allowedCSS.has(name)||localVisual)&&/^\/[a-z0-9_./-]+\.css(?:\?[a-z0-9_=&.%~-]+)?$/i.test(match[1]))links.push(match[1]);
 }
 const required=['nexo-v67.css','nexo-visual-v186.css','nexo-v2161-white.css','nexo-v217-visual.css'];
 if(required.some(name=>!links.some(x=>x.split('?')[0]==='/'+name)))throw Error('Estilo atualizado não encontrado');
 return links.map(h=>'<link rel="stylesheet" href="'+h.replace(/&/g,'&amp;')+'">').join('');
}
export async function liveCapturePage(req,env,url){
 if(url.pathname!==PATH||!url.searchParams.has('nx188capture'))return null;
 if(req.method!=='GET')return error(405);
 try{
  const raw=url.searchParams.get('nx188capture'),sig=url.searchParams.get('sig')||'';
  if(raw.length>600||!/^[a-f0-9]{64}$/.test(sig))return error(403);
  const signed=Uint8Array.from(sig.match(/../g),x=>parseInt(x,16));
  if(!await crypto.subtle.verify('HMAC',await signingKey(env),signed,encoder.encode(raw)))return error(403);
  const data=JSON.parse(raw);
  if(!Array.isArray(data)||data.length!==4)return error(400);
  const [game,ts,direction,exp]=data;
  if(!Number.isSafeInteger(exp)||exp<now()||exp>now()+TTL||!['left','right'].includes(direction)||!Array.isArray(ts)||![1,3].includes(ts.length)||ts.some(x=>!Array.isArray(x)||x.length!==3))return error(403);
  const expected=ts.map(([seq,number,minute_epoch])=>({seq,number,minute_epoch,color:number===0?'white':number<=7?'red':'black'}));
  let rows=await select(env,game,expected);if(direction==='left')rows.reverse();
  const seasonRes=await seasonPublic(req,env,new URL('/api/public/season-v105',ORIGIN));
  if(!seasonRes?.ok)throw Error('Tema atual indisponível');
  const {mode}=await seasonRes.json();if(!/^[a-z0-9-]+$/.test(mode))throw Error('Tema inválido');
  const link=await styles(env),model=JSON.stringify(rows.map(r=>({seq:r.seq,number:r.number,minute_epoch:r.minute_epoch})));
  const html='<!doctype html><html lang="pt-BR" data-nx107="'+mode+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>NEXO · Captura do histórico</title>'+link+
  '<link rel="stylesheet" href="/nexo-capture-v188.css?v=188"><script defer src="/nexo-stone-v188.js?v=188"></script><script defer src="/nexo-capture-v188.js?v=218"></script></head><body class="n67" data-nx174-page="history"><main id="n67-history" data-nexo-game="'+game+'"><section id="nx188-capture" class="n67-board" data-mode="'+(rows.length===1?'single':'triple')+'"><div id="nx6-grid" class="n67-grid"></div></section></main><script type="application/json" id="nx188-data">'+model+'</script></body></html>';
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, private','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; frame-ancestors 'none'"}});
 }catch{return error();}
}
export async function captureLive(env,game,rows,direction='right'){
 if(typeof env.NEXO_COLORS_BROWSER?.quickAction!=='function')throw Error('Browser Run indisponível');
 const url=await captureURL(env,game,rows,direction);
 const selector='#nx188-capture[data-ready="1"]';
 const res=await env.NEXO_COLORS_BROWSER.quickAction('screenshot',{url,selector,waitForSelector:{selector,visible:true,timeout:12000},viewport:{width:720,height:600,deviceScaleFactor:2},screenshotOptions:{type:'png'}});
 if(!res.ok)throw Error('Browser Run HTTP '+res.status);
 const bytes=new Uint8Array(await res.arrayBuffer());
 if(bytes.length<100||bytes.length>4000000||bytes[0]!==137||bytes[1]!==80||bytes[2]!==78||bytes[3]!==71)throw Error('Captura não retornou PNG');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(16)<360||d.getUint32(20)<180)throw Error('Dimensões inválidas');
 return bytes;
}

