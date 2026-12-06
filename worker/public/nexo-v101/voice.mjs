import * as ort from './ort.wasm.min.mjs';
import {loadTextToSpeech,loadVoiceStyle,writeWavFile} from './helper.mjs?v=1024';
const MODEL='https://huggingface.co/supertone-oss-archive/supertonic-3/resolve/aafc6e32416a594460b32413efc49d7fe4ce6d46';
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href;
let ready;
export async function synthesize(text,progress=()=>{}){
 if(!ready)ready=(async()=>{const {textToSpeech}=await loadTextToSpeech(MODEL+'/onnx',{executionProviders:['wasm'],graphOptimizationLevel:'disabled',enableCpuMemArena:false,enableMemPattern:false},(name,i,n,done=false)=>progress(`${done?'Modelo pronto':'Carregando voz'} ${i}/${n}: ${name}`));progress('Carregando perfil feminino F1…');const style=await loadVoiceStyle([MODEL+'/voice_styles/F1.json']);return {textToSpeech,style};})().catch(e=>{ready=null;throw e;});
 const {textToSpeech,style}=await ready;progress('Gerando voz feminina…');const {wav,duration}=await textToSpeech.call(String(text).slice(0,1200),'pt',style,8,0.98,0.25);const count=Math.min(wav.length,Math.round(duration[0]*textToSpeech.sampleRate));const pcm=wav.slice(0,count);let peak=0;for(const x of pcm){if(!Number.isFinite(x))throw Error('NEXO101: amostras inválidas');peak=Math.max(peak,Math.abs(x));}if(pcm.length<2000||peak<.001)throw Error('NEXO101: áudio vazio');return writeWavFile(pcm,textToSpeech.sampleRate);
}
