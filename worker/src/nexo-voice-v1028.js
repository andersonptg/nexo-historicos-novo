// Gemini TTS: authenticated caller, fixed model/voices, bounded quota, secret only on server.
export const MODEL='gemini-3.8-flash-lite-tts';
export const VOICES=Object.freeze(['Kore','Achernar','Sulafat','Despina','Algieba','Achird','Umbriel']);
export const STYLE='Native Brazilian Portuguese (pt-BR), warm, gentle, spontaneous everyday conversation. Moderate natural pace, neither rushed nor slow. Natural phrasing, short pauses at punctuation, subtle expressiveness, clear Brazilian pronunciation. No announcer voice. Read only the transcript.';
export const LIMIT_SQL=`INSERT INTO nx_voice_v1028(day,uid,n) SELECT ?,?,1 WHERE (SELECT COALESCE(SUM(n),0) FROM nx_voice_v1028 WHERE day=?) < 30 ON CONFLICT(day,uid) DO UPDATE SET n=nx_voice_v1028.n+1 WHERE nx_voice_v1028.n<10`;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const error=(status,message)=>new Response(JSON.stringify({ok:false,error:message}),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
export function requestBody(text,voice){return {model:MODEL,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:STYLE}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice}]},store:false};}
export function readWav(j){
 const blocks=Array.isArray(j?.steps)?j.steps.filter(x=>x?.type==='model_output').flatMap(x=>Array.isArray(x.content)?x.content:[]).filter(x=>x?.type==='audio'):[];
 const b64=blocks.at(-1)?.data;if(typeof b64!=='string'||b64.length>8000000)return null;
 try{const raw=atob(b64);if(raw.length<44||raw.slice(0,4)!=='RIFF'||raw.slice(8,12)!=='WAVE')return null;return Uint8Array.from(raw,c=>c.charCodeAt(0));}catch{return null;}
}
export async function voiceV1028(env,uid,body,fetcher=fetch){
 if(!uid)return error(401,'Entre novamente.');
 const text=typeof body?.text==='string'?body.text.trim().replace(/https?:\/\/\S+/g,'').replace(/[*_`#]/g,'').trim():'';
 const voice=body?.voice;
 if(!text||text.length>1500||!VOICES.includes(voice)||/\b(?:api[_ -]?key|token|senha|password|bearer)\s*[:=]/i.test(text))return error(400,'Texto ou voz inválida.');
 if(!env.NEXO_GEMINI_TTS_KEY||!env.NEXO_MEMBROS)return error(503,'Voz Gemini ainda não configurada pelo ADM.');
 try{
 const db=env.NEXO_MEMBROS,day=new Date().toISOString().slice(0,10);
 await db.prepare('CREATE TABLE IF NOT EXISTS nx_voice_v1028(day TEXT NOT NULL,uid TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,uid))').run();
 const quota=await db.prepare(LIMIT_SQL).bind(day,uid,day).run();if(quota?.meta?.changes!==1)return error(429,'Cota de voz diária atingida. A conversa por texto continua disponível.');
 const r=await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.NEXO_GEMINI_TTS_KEY},body:JSON.stringify(requestBody(text,voice)),signal:AbortSignal.timeout(45000)});
 if(r.status===429)return error(429,'Cota Gemini atingida. Tente mais tarde.');
 if(r.status===401||r.status===403)return error(503,'Gemini recusou a chave ou o acesso ao modelo. Confira o plano gratuito no ADM.');
 if(!r.ok)return error(502,'Gemini TTS retornou HTTP '+r.status+'.');
 const wav=readWav(await r.json());if(!wav)return error(502,'Gemini não retornou áudio WAV válido.');
 return new Response(wav,{headers:{...headers,'Content-Type':'audio/wav'}});
 }catch{return error(503,'Falha temporária na voz neural.');}
}
