// NEXO V102.5: fixed public model assets; never forward client credentials.
const BASE = 'https://huggingface.co/supertone-oss-archive/supertonic-3/resolve/aafc6e32416a594460b32413efc49d7fe4ce6d46/';
const PREFIX = '/api/nexo-voice-model-v1025/';
const ALLOWED = new Set(['onnx/tts.json','onnx/unicode_indexer.json','onnx/duration_predictor.onnx','onnx/text_encoder.onnx','onnx/vector_estimator.onnx','onnx/vocoder.onnx','voice_styles/F1.json']);
function failure(status, message) {
 return new Response(message,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
export async function voiceModelV1025(request, url, upstreamFetch = fetch) {
 if (!url.pathname.startsWith(PREFIX)) return null;
 if (!['GET','HEAD'].includes(request.method)) return failure(405,'Método não permitido');
 const name=url.pathname.slice(PREFIX.length);
 if (!ALLOWED.has(name) || url.search) return failure(404,'Modelo desconhecido');
 try {
  const upstream=await upstreamFetch(BASE+name,{method:request.method,redirect:'follow',headers:{'Accept':'*/*'}});
  if (upstream.status!==200) { if(upstream.body) await upstream.body.cancel(); return failure(502,'Origem do modelo: HTTP '+upstream.status); }
  const contentType=upstream.headers.get('content-type')||'';
  if (/text\/html/i.test(contentType)) { if(upstream.body) await upstream.body.cancel(); return failure(502,'Origem retornou HTML'); }
  const headers=new Headers({'Content-Type':name.endsWith('.json')?'application/json':'application/octet-stream','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'});
  // Preserve streaming; never buffer the 256 MB model in the Cloudflare Worker.
  if(upstream.headers.has('content-length')&&!upstream.headers.has('content-encoding')) headers.set('Content-Length',upstream.headers.get('content-length'));
  return new Response(request.method==='HEAD'?null:upstream.body,{status:200,headers});
 } catch { return failure(502,'Falha ao acessar origem do modelo'); }
}
