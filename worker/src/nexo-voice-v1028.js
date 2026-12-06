// NEXO V102.8.3: verified TTS transport, authenticated caller, bounded quota.
export const MODEL='gemini-3.8-flash-lite-tts';
export const API_MODE='interactions';
export const ENDPOINT='https://generativelanguage.googleapis.com/v1beta/'+(API_MODE==='interactions'?'interactions':'models/'+MODEL+':generateContent');
export const VOICES=Object.freeze(['Kore','Achernar','Sulafat','Despina','Algieba','Achird','Umbriel']);
export const STYLE='Native Brazilian Portuguese (pt-BR), warm and conversational, natural moderate pace, clear pronunciation, gentle intonation.';
export const LIMIT_SQL=`INSERT INTO nx_voice_v1028(day,uid,n) SELECT ?,?,1 WHERE (SELECT COALESCE(SUM(n),0) FROM nx_voice_v1028 WHERE day=?) < 30 ON CONFLICT(day,uid) DO UPDATE SET n=nx_voice_v1028.n+1 WHERE nx_voice_v1028.n<10`;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const error=(status,message)=>new Response(JSON.stringify({ok:false,error:message}),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
export function requestBody(text,voice){
 if(API_MODE==='interactions')return {model:MODEL,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:STYLE}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice}]},store:false};
 return {contents:[{parts:[{text,speech_metadata:{style:STYLE}}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}}}};
}
export function readWav(j){
 const blocks=API_MODE==='interactions'?(Array.isArray(j?.steps)?j.steps.filter(x=>x?.type==='model_output').flatMap(x=>Array.isArray(x.content)?x.content:[]).filter(x=>x?.type==='audio'):[]):(Array.isArray(j?.candidates)?j.candidates.flatMap(x=>x?.content?.parts||[]).map(x=>x?.inlineData||x?.inline_data).filter(x=>/^audio\//i.test(x?.mimeType||x?.mime_type||'')):[]);
 const b64=blocks.at(-1)?.data;if(typeof b64!=='string'||b64.length>8000000)return null;
 try{const raw=atob(b64);if(raw.length<=44||raw.slice(0,4)!=='RIFF'||raw.slice(8,12)!=='WAVE')return null;const a=Uint8Array.from(raw,c=>c.charCodeAt(0));const d=new DataView(a.buffer);if(d.getUint32(4,true)+8>a.length)return null;let fmt=false,pcm=false;for(let i=12;i+8<=a.length;){const tag=raw.slice(i,i+4),n=d.getUint32(i+4,true);if(i+8+n>a.length)return null;if(tag==='fmt '&&n>=16)fmt=d.getUint16(i+8,true)===1&&d.getUint16(i+10,true)===1&&d.getUint32(i+12,true)===24000&&d.getUint16(i+22,true)===16;if(tag==='data'&&n>=2&&n%2===0)pcm=true;i+=8+n+(n%2);}return fmt&&pcm?a:null;}catch{return null;}
}
export function upstreamError(status,j){
 const e=j?.error||{};const reasons=Array.isArray(e.details)?e.details.map(d=>d?.reason):[];const msg=typeof e.message==='string'?e.message:'';
 if(status===429)return error(429,'Cota Gemini atingida. Tente mais tarde.');
 if(reasons.some(x=>['API_KEY_INVALID','API_KEY_EXPIRED','API_KEY_SERVICE_BLOCKED'].includes(x))||/api key (?:not valid|is invalid|expired)|api_key_invalid/i.test(msg))return error(503,'Gemini: chave inválida, expirada ou bloqueada. ADM: conferir NEXO_GEMINI_TTS_KEY.');
 if(status===401||status===403)return error(503,'Gemini: acesso negado. ADM: verificar permissões e plano da chave.');
 if(status===404)return error(502,'Gemini: modelo indisponível para esta chave (HTTP 404).');
 if(status===400)return error(502,'Gemini recusou a solicitação de áudio (HTTP 400). ADM: executar diagnóstico V102.8.3.');
 return error(502,'Gemini TTS retornou HTTP '+status+'.');
}
export async function voiceV1028(env,uid,body,fetcher=fetch){
 if(!uid)return error(401,'Entre novamente.');
 const text=typeof body?.text==='string'?body.text.trim().replace(/https?:\/\/\S+/g,'').replace(/[*_`#]/g,'').trim():'';
 const voice=body?.voice;
 if(!text||text.length>1500||!VOICES.includes(voice)||/\b(?:api[_ -]?key|token|senha|password|bearer)\s*[:=]/i.test(text))return error(400,'Texto ou voz inválida.');
 const secret=typeof env.NEXO_GEMINI_TTS_KEY==='string'?env.NEXO_GEMINI_TTS_KEY.trim():'';
 if(!secret||!env.NEXO_MEMBROS)return error(503,'Voz Gemini ainda não configurada pelo ADM.');
 if(/^cfut_/i.test(secret))return error(503,'ADM: o segredo da voz contém token Cloudflare, não chave Gemini.');
 try{
 const db=env.NEXO_MEMBROS,day=new Date().toISOString().slice(0,10);
 await db.prepare('CREATE TABLE IF NOT EXISTS nx_voice_v1028(day TEXT NOT NULL,uid TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,uid))').run();
 const quota=await db.prepare(LIMIT_SQL).bind(day,uid,day).run();if(quota?.meta?.changes!==1)return error(429,'Cota de voz diária atingida. A conversa por texto continua disponível.');
 const r=await fetcher(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':secret},body:JSON.stringify(requestBody(text,voice)),signal:AbortSignal.timeout(45000)});
 const j=await r.json().catch(()=>null);if(!r.ok)return upstreamError(r.status,j);
 const wav=readWav(j);if(!wav)return error(502,'Gemini não retornou áudio WAV PCM 24 kHz válido.');
 return new Response(wav,{headers:{...headers,'Content-Type':'audio/wav'}});
 }catch{return error(503,'Falha temporária na voz neural.');}
}
