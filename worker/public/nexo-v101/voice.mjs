import * as ort from './ort.wasm.min.mjs';
import {loadOnnx} from './helper.mjs?v=1026';
import {brazilianPhonemizer,doraSpeech} from './dora-core-v1027.mjs';
const MODEL=new URL('/api/nexo-voice-model-v1026/onnx/kokoro_dora.onnx',import.meta.url).href;
const PHONE='https://cdn.jsdelivr.net/npm/@spelling-creator/spellophone@0.2.1/dist/browser.js';
const STYLE=new URL('/voices/pf_dora.bin',import.meta.url).href;
const SHA='3da7b5b2d91847ebf5646f57631af6ececae3c29a89cd300f06edf9aa6cfe9ee';
ort.env.wasm.numThreads=globalThis.crossOriginIsolated===true?Math.max(1,Math.min(4,globalThis.navigator?.hardwareConcurrency||1)):1;ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href;
let ready;
async function load(progress){
 progress('Carregando pronúncia brasileira…');
 let phonemize;try{const phone=await import(PHONE);phonemize=await brazilianPhonemizer(phone.createEspeak);}catch(e){throw Error('Pronúncia PT-BR: '+String(e?.message||e));}
 progress('Carregando perfil feminino Dora…');
 const res=await fetch(STYLE,{cache:'force-cache',credentials:'same-origin'});
 if(!res.ok)throw Error('Perfil Dora: HTTP '+res.status);
 const b=await res.arrayBuffer();if(b.byteLength!==510*256*4)throw Error('Perfil Dora: tamanho inválido');
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==SHA)throw Error('Perfil Dora: integridade inválida');
 progress('Carregando modelo Dora…');
 const session=await loadOnnx(MODEL,{executionProviders:['wasm'],graphOptimizationLevel:'basic',enableCpuMemArena:false,enableMemPattern:true},s=>progress('Carregando Dora · '+s));
 try{for(const n of ['input_ids','style','speed'])if(!session.inputNames.includes(n))throw Error('Modelo Dora: entrada ausente '+n);return {session,phonemize,style:new Float32Array(b),Tensor:ort.Tensor};}catch(e){await session.release();throw e;}
}
export async function synthesize(text,progress=()=>{}){
 if(!ready)ready=load(progress).catch(e=>{ready=null;throw e;});
 return doraSpeech(String(text).slice(0,1500),await ready,progress);
}
