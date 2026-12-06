import test from 'node:test';import assert from 'node:assert/strict';
import {doraSpeech,brazilianPhonemizer,SPEED} from '../worker/public/nexo-v101/dora-core-v1027.mjs';
import {voiceModelV1025} from '../worker/src/nexo-voice-model-v1025.js';
test('Dora: fixa pronuncia PT-BR e produz WAV com velocidade suave',async()=>{
 let voice='',calls=0;
 const phonemize=await brazilianPhonemizer(async()=>({async loadVoice(v){voice=v;},phonemes(){return 'olˈa';}}));
 assert.equal(voice,'pt-br');await assert.rejects(()=>phonemize('hello','en-us'));
 class Tensor{constructor(type,data,dims){Object.assign(this,{type,data,dims});}}
 const engine={Tensor,phonemize,style:new Float32Array(510*256),session:{outputNames:['waveform'],async run(inputs){calls++;assert.equal(inputs.input_ids.data[0],0n);assert.equal(inputs.input_ids.data.at(-1),0n);assert.deepEqual(inputs.style.dims,[1,256]);assert.equal(inputs.speed.data[0],SPEED);return {waveform:{data:new Float32Array(2400).fill(0.1)}};}}};
 const bytes=await doraSpeech('Olá, tudo bem?',engine);assert.equal(calls,1);assert.equal(new TextDecoder().decode(bytes.slice(0,4)),'RIFF');assert.equal(new DataView(bytes).getUint32(24,true),24000);
 engine.session.run=async()=>({waveform:{data:new Float32Array(2400)}});await assert.rejects(()=>doraSpeech('Olá!',engine),/silencioso/);
});
test('Dora: proxy fixo sem credenciais, preservando rota anterior',async()=>{
 const req=new Request('https://nexo.example/api/nexo-voice-model-v1026/onnx/kokoro_dora.onnx',{headers:{Cookie:'secret',Authorization:'Bearer test'}});
 const res=await voiceModelV1025(req,new URL(req.url),async(url,opts)=>{assert.equal(url,'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/73d73390d733dc015140aae0ccd665e54088a30d/onnx/model_quantized.onnx');assert.equal(new Headers(opts.headers).has('cookie'),false);assert.equal(new Headers(opts.headers).has('authorization'),false);return new Response('abc');});assert.equal(await res.text(),'abc');
});
