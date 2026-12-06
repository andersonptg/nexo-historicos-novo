// NEXO V102.6: Supertonic 2 INT8, fonte fixa; BigScience OpenRAIL-M. fixed public model assets; never forward client credentials.
const BASE = 'https://huggingface.co/mdreader-supertonic/supertonic-int8/resolve/c6e3fb1b5a455763b6fffb3d403551d3d7f10508/';
const PREFIX = '/api/nexo-voice-model-v1026/';
const ALLOWED = new Set(['onnx/tts.json','onnx/unicode_indexer.json','onnx/duration_predictor.onnx','onnx/text_encoder.onnx','onnx/vector_estimator.onnx','onnx/vocoder.onnx','voice_styles/F1.json','onnx/kokoro_dora.onnx']);
function failure(status, message) {
 return new Response(message,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
export async function voiceModelV1025(request, url, upstreamFetch = fetch) {
 if (!url.pathname.startsWith(PREFIX)) return null;
 if (!['GET','HEAD'].includes(request.method)) return failure(405,'Método não permitido');
 const name=url.pathname.slice(PREFIX.length);
 if (!ALLOWED.has(name) || url.search) return failure(404,'Modelo desconhecido');
 try {
  const modelUrl=name==='onnx/kokoro_dora.onnx'?'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/73d73390d733dc015140aae0ccd665e54088a30d/onnx/model_quantized.onnx':BASE+name;
  const upstream=await upstreamFetch(modelUrl,{method:request.method,redirect:'follow',headers:{'Accept':'*/*'}});
  if (upstream.status!==200) { if(upstream.body) await upstream.body.cancel(); return failure(502,'Origem do modelo: HTTP '+upstream.status); }
  const contentType=upstream.headers.get('content-type')||'';
  if (/text\/html/i.test(contentType)) { if(upstream.body) await upstream.body.cancel(); return failure(502,'Origem retornou HTML'); }
  const headers=new Headers({'Content-Type':name.endsWith('.json')?'application/json':'application/octet-stream','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'});
  // Preserve streaming; never buffer the 256 MB model in the Cloudflare Worker.
  if(upstream.headers.has('content-length')&&!upstream.headers.has('content-encoding')) headers.set('Content-Length',upstream.headers.get('content-length'));
  return new Response(request.method==='HEAD'?null:upstream.body,{status:200,headers});
 } catch { return failure(502,'Falha ao acessar origem do modelo'); }
}
