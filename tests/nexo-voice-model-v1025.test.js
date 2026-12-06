import test from 'node:test';
import assert from 'node:assert/strict';
import {voiceModelV1025} from '../worker/src/nexo-voice-model-v1025.js';
const root='https://nexo.example/api/nexo-voice-model-v1026/';
function call(path, fn, options={}) {const req=new Request(root+path,options);return voiceModelV1025(req,new URL(req.url),fn);}
test('V102.6: only fixed public assets, GET/HEAD, no credentials forwarded',async()=>{
 let seen=0; const mock=async(url,opts)=>{seen++;assert.match(url,/^https:\/\/huggingface\.co\/mdreader-supertonic\/supertonic-int8\/resolve\/c6e3fb1b5a455763b6fffb3d403551d3d7f10508\//);assert.equal(new Headers(opts.headers).has('authorization'),false);assert.equal(new Headers(opts.headers).has('cookie'),false);return new Response(opts.method==='HEAD'?null:'abc',{headers:{'Content-Type':'application/octet-stream','Content-Length':'3'}});};
 for(const f of ['onnx/tts.json','onnx/unicode_indexer.json','onnx/duration_predictor.onnx','onnx/text_encoder.onnx','onnx/vector_estimator.onnx','onnx/vocoder.onnx','voice_styles/F1.json']){const res=await call(f,mock,{headers:{Authorization:'Bearer test',Cookie:'private=1'}});assert.equal(res.status,200);assert.equal(await res.text(),'abc');}
 assert.equal((await call('onnx/vector_estimator.onnx',mock,{method:'HEAD'})).status,200);
 assert.equal((await call('other.onnx',mock)).status,404);assert.equal((await call('onnx/tts.json?url=x',mock)).status,404);assert.equal((await call('onnx/tts.json',mock,{method:'POST'})).status,405);assert.equal(seen,8);
});
test('V102.6: streaming and error status',async()=>{
 let upstream;const res=await call('onnx/vector_estimator.onnx',async()=>{upstream=new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([1,2,3]));c.close();}}));return upstream;});assert.equal(upstream.bodyUsed,false);assert.deepEqual(Array.from(new Uint8Array(await res.arrayBuffer())),[1,2,3]);
 assert.equal((await call('onnx/tts.json',async()=>new Response('no',{status:403}))).status,502);
 assert.equal((await call('onnx/tts.json',async()=>{throw Error('network');})).status,502);
 assert.equal((await call('onnx/tts.json',async()=>new Response('<html>',{headers:{'Content-Type':'text/html'}}))).status,502);
});
