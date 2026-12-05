/* NEXO V97 — Azure Speech F0 only. Fixed neural voice, no automatic paid tier. */
export const VOICE='pt-BR-FranciscaNeural';
export const CAP=450000;
export const reserveSQL=`INSERT INTO nx_voice97_budget(k,n) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET n=nx_voice97_budget.n+excluded.n WHERE nx_voice97_budget.n+excluded.n<=?`;
export function cleanSpeech(value){if(typeof value!=='string'||value.length>1500)return null;const s=value.replace(/https?:\/\/\S+/g,'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim();if(!s||/\b[^\s@]+@[^\s@]+\.[^\s@]+\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b(?:api[_ -]?key|token|senha|password|bearer)\s*[:=]/i.test(s))return null;return s;}
export function makeSSML(s){const escaped=s.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR"><voice name="${VOICE}">${escaped}</voice></speak>`;}
export function reservationCost(s){return 2*s.length+200;}
async function reserve(db,key,cost,cap){if(cost>cap)return false;const r=await db.prepare(reserveSQL).bind(key,cost,cap).run();return r?.meta?.changes===1;}
const fail=(status,error)=>({status,error});
export async function voiceV97(env,uid,text,{request=fetch,now=new Date()}={}){
 const s=cleanSpeech(text);if(!s||!uid)return fail(400,'Texto inválido ou contém informação privada.');
 if(env.NEXO_AZURE_F0!=='1'||!env.NEXO_AZURE_SPEECH_KEY||env.NEXO_AZURE_REGION!=='brazilsouth'||!env.NEXO_MEMBROS)return fail(503,'Francisca neural ainda não configurada pelo ADM.');
 try{const db=env.NEXO_MEMBROS,stamp=now.toISOString(),cost=reservationCost(s);
 await db.prepare('CREATE TABLE IF NOT EXISTS nx_voice97_budget(k TEXT PRIMARY KEY,n INTEGER NOT NULL CHECK(n>=0))').run();
 // Independent atomic reservations; on rejection or provider error do not refund, to fail conservatively.
 if(!await reserve(db,'minute:'+stamp.slice(0,16),1,15))return fail(429,'Voz ocupada. Tente novamente em instantes.');
 if(!await reserve(db,'member:'+stamp.slice(0,10)+':'+uid,cost,16000))return fail(429,'Cota diária de voz desta conta encerrada.');
 if(!await reserve(db,'month:'+stamp.slice(0,7),cost,CAP))return fail(429,'Cota gratuita mensal de voz encerrada.');
 const r=await request('https://brazilsouth.tts.speech.microsoft.com/cognitiveservices/v1',{method:'POST',headers:{'Ocp-Apim-Subscription-Key':env.NEXO_AZURE_SPEECH_KEY,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'riff-24khz-16bit-mono-pcm','User-Agent':'NEXO-Voice97'},body:makeSSML(s),redirect:'error',signal:AbortSignal.timeout(25000)});
 if(!r.ok)return fail(r.status===429?429:503,r.status===429?'Limite do serviço de voz atingido.':'Voz Francisca indisponível no provedor.');
 const len=Number(r.headers.get('Content-Length')||0);if(len>8640044)return fail(502,'Áudio acima do limite.');
 const data=await r.arrayBuffer();if(data.byteLength<44||data.byteLength>8640044)return fail(502,'Áudio inválido.');const a=new Uint8Array(data);if(String.fromCharCode(...a.slice(0,4))!=='RIFF'||String.fromCharCode(...a.slice(8,12))!=='WAVE')return fail(502,'Áudio inválido.');
 return {status:200,data};
 }catch{return fail(503,'Voz neural temporariamente indisponível.');}
}
