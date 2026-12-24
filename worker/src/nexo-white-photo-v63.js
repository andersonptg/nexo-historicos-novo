import {captureLive} from './nexo-live-capture-v188.js';
// NEXO_V90_CAPTURE_CHRONO
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
function valid(x){return x&&Number.isSafeInteger(x.seq)&&x.seq>0&&Number.isSafeInteger(x.minute_epoch)&&x.minute_epoch>1600000000&&Number.isInteger(x.number)&&x.number>=0&&x.number<=14&&x.color===(x.number===0?'white':x.number<=7?'red':'black');}
export function triplet(items,seq,minute){const rows=[];for(const s of [seq-1,seq,seq+1]){const found=items.filter(x=>x.seq===s);if(found.length!==1||!valid(found[0]))return null;rows.push(found[0]);}if(rows[1].number!==0||rows[1].minute_epoch!==minute||rows.some((x,i)=>i&&x.minute_epoch<rows[i-1].minute_epoch))return null;return rows;}
function base64(b){let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);}
async function asset(env,p){const r=await env.ASSETS.fetch(new Request('https://nexo-assets.internal/'+p));if(!r.ok)throw Error('Arquivo visual indisponivel');return r;}
const fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
// NEXO_WHITE_V75: original chronological rows are validated before display; only visual order changes.
export function displayRows(rows,direction='right'){if(!['left','right'].includes(direction))throw Error('Direcao invalida');return direction==='left'?[...rows].reverse():[...rows];}
export function markup(rows,css,icon,game,direction='right'){if(rows.length!==3||!rows.every(valid)||rows[1].number!==0||rows[1].seq-rows[0].seq!==1||rows[2].seq-rows[1].seq!==1||rows[1].minute_epoch<rows[0].minute_epoch||rows[2].minute_epoch<rows[1].minute_epoch)throw Error('Tripla invalida');return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>${css}\n*{box-sizing:border-box}html,body{margin:0;background:#101f30;font-family:system-ui,sans-serif;color:white}#photo{width:600px;margin:0;padding:12px;display:flex;gap:12px;background:#101f30}#photo .n67-stone{flex:1 1 0;gap:10px}#photo .n67-stone-tile{width:100%;max-width:none;font-size:44px;border-radius:18px}#photo .n67-stone-time{font-size:23px;padding:4px 9px}#photo .n67-stone-tile .n67-circle{border-width:3px}#photo .n67-stone-tile.n67-stone-white::after{background-image:url('${icon}')}</style><body><div id="photo" class="nexo-recent-preview" data-game="${game}">${displayRows(rows,direction).map(x=>`<div class="n67-stone" data-seq="${x.seq}"><div class="n67-stone-tile n67-stone-double n67-stone-${x.number===0?'white':x.number<=7?'orange':'black'}"><span class="n67-circle">${x.number}</span></div><small class="n67-stone-time">${fmt.format(new Date(x.minute_epoch*1000))}</small></div>`).join('')}</div></body></html>`;}
export async function whitePhoto(req,env,game,direction='right'){try{const b=await req.json();if(!Number.isSafeInteger(b.seq)||b.seq<2||!Number.isSafeInteger(b.minute)||Date.now()/1000-b.minute>1800||b.minute>Date.now()/1000+30)return json({ok:false,error:'Rodada fora da janela'},400);const obj=await env.R2.get(game==='blitz-double'?'nexo-v1/games/blitz-double/latest.json':'nexo-cloud-v5/games/brabet-double/history.json');if(!obj)return json({ok:false,error:'Historico Cloud ausente'},409);const hist=await obj.json();const rows=triplet(hist.items||[],b.seq,b.minute);if(!rows)return json({ok:false,error:'Tripla consecutiva ainda nao confirmada'},409);if(!Array.isArray(b.rows)||b.rows.length!==3||rows.some((x,i)=>x.seq!==b.rows[i]?.seq||x.number!==b.rows[i]?.number||x.minute_epoch!==b.rows[i]?.minute_epoch))return json({ok:false,error:'Historicos local e Cloud divergem'},409);const bytes=await captureLive(env,game,rows,direction);return json({ok:true,seq:b.seq,photo:base64(bytes),visualVersion:188});}catch(e){return json({ok:false,error:'Captura real indisponivel: '+String(e.message).slice(0,100)},503);}}


// NEXO_BRANCOS_V851: preview only, no Telegram or configuration writes.
export async function whitePhotoPreview(env,game){
 try{
  if(!['blitz-double','brabet-double'].includes(game))return json({ok:false,error:'Plataforma inválida'},400);
  const key=game==='blitz-double'?'nexo-v1/games/blitz-double/latest.json':'nexo-cloud-v5/games/brabet-double/history.json';
  const obj=await env.R2.get(key);if(!obj)return json({ok:false,error:'Histórico Cloud ausente'},409);
  const hist=await obj.json();const items=Array.isArray(hist.items)?hist.items:[];
  const now=Math.floor(Date.now()/1000);
  const whites=items.filter(x=>valid(x)&&x.number===0&&x.minute_epoch>=now-600&&x.minute_epoch<=now+30).sort((a,b)=>b.seq-a.seq);
  for(const w of whites){const rows=triplet(items,w.seq,w.minute_epoch);if(!rows)continue;
   // Reuse the exact renderer and validation used by normal captures.
   const req=new Request('https://nexo.internal/white-preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seq:w.seq,minute:w.minute_epoch,rows})});
   return whitePhoto(req,env,game,'right');
  }
  return json({ok:false,error:'Nenhum branco recente com as duas pedras vizinhas confirmadas no histórico. Tente novamente após novas rodadas.'},409);
 }catch(e){return json({ok:false,error:'Prévia indisponível: '+String(e.message).slice(0,120)},503);}
}
