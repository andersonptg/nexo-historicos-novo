/* NEXO V98 — local Dora, speed 0.94, pinned original runtime. */
/* NEXO V9.1 - local synthesis only. Kokoro-82M, female Brazilian Portuguese pf_dora.
   Model license Apache-2.0; runtime: Transformers.js and phonemizer.js / eSpeak NG.
   Text stays in this worker; network is used only for static model/runtime assets. */
const MODEL='onnx-community/Kokoro-82M-v1.0-ONNX';
const REV='73d73390d733dc015140aae0ccd665e54088a30d';
const STYLE_URL=new URL("/voices/pf_dora.bin",typeof self!=="undefined"&&self.location?self.location.href:"https://nexo.invalid/").href; // NEXO_DORA_LOCAL_V94
const STYLE_SHA='3da7b5b2d91847ebf5646f57631af6ececae3c29a89cd300f06edf9aa6cfe9ee';
const RATE=24000, MAX_SAMPLES=RATE*180;
export function chunks(text){
 const clean=String(text||'').split('\nFontes:')[0].replace(/https?:\/\/\S+/g,'').replace(/[*_`#]/g,'').replace(/\s+/g,' ').trim();
 if(!clean||clean.length>1600)throw Error('Texto para voz inválido');
 const result=[];let left=clean;
 while(left.length>180){let part=left.slice(0,181);let i=Math.max(part.lastIndexOf('. '),part.lastIndexOf('! '),part.lastIndexOf('? '),part.lastIndexOf('; '));if(i<75)i=part.lastIndexOf(' ')-1;if(i<1)i=179;result.push(left.slice(0,i+1).trim());left=left.slice(i+1).trim();}if(left)result.push(left);return result;
}
export function pcmWav(parts){const gap=3600;const n=parts.reduce((s,p)=>s+p.length,0)+Math.max(0,parts.length-1)*gap;if(!n||n>MAX_SAMPLES)throw Error('Áudio local excedeu o limite de tamanho');const b=new ArrayBuffer(44+2*n),v=new DataView(b);for(const [p,s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i));v.setUint32(4,b.byteLength-8,true);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);v.setUint32(40,2*n,true);let i=44;for(const p of parts){for(const s of p){if(!Number.isFinite(s))throw Error('Áudio inválido');const x=Math.max(-1,Math.min(1,s));v.setInt16(i,Math.round(x*(x<0?32768:32767)),true);i+=2;}i+=gap*2;}return b;}
export function styleFor(style,n){if(!Number.isInteger(n)||n<3||n>512||style.length!==510*256)throw Error('Entrada de voz inválida');const offset=Math.min(n-2,509)*256;return style.slice(offset,offset+256);}
async function phonemesFor(text,phonemize){const parts=text.split(/([.!?,;:…]+)/u);const result=[];for(let i=0;i<parts.length;i++){const p=parts[i].trim();if(!p)continue;if(i%2){result.push(p);continue;}const phones=await phonemize(p,'pt-br');if(!Array.isArray(phones)||!phones.length)throw Error('Fonemização indisponível');result.push(phones.join(' ').trim());}return result.join(' ').replace(/ +([.!?,;:…])/g,'$1');}
export {phonemesFor};
/* V9.2: Portuguese dictionary explicitly loaded before downloading the model. */
export async function brazilianPhonemizer(createEspeak){
 const engine=await createEspeak({cdn:'jsdelivr'});
 await engine.loadVoice('pt-br');
 const probe=engine.phonemes('Olá, tudo bem?',{ipa:true});
 if(typeof probe!=='string'||!probe.trim())throw Error('PT-BR não inicializado');
 return async(text,lang)=>{if(lang!=='pt-br')throw Error('Idioma inválido');const ipa=engine.phonemes(text,{ipa:true});if(typeof ipa!=='string'||!ipa.trim())throw Error('Pronúncia vazia');return [ipa.replace(/\s+/g,' ').trim()];};
}
export async function stage(code,work){try{return await work();}catch(e){throw Object.assign(new Error(code),{code,detail:/^DORA_(?:SIZE|HASH|NETWORK|HTTP_[0-9]{3})$/.test(e?.message||'')?e.message:''});}}
/* NEXO_DORA_TOKENIZER_V99: pinned Kokoro model vocabulary, character mapping and boundary tokens.
Source: https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/blob/73d73390d733dc015140aae0ccd665e54088a30d/tokenizer.json (Apache-2.0 model). */
const DORA_VOCAB=Object.freeze({"$":0,";":1,":":2,",":3,".":4,"!":5,"?":6,"\u2014":9,"\u2026":10,"\"":11,"(":12,")":13,"\u201c":14,"\u201d":15," ":16,"\u0303":17,"\u02a3":18,"\u02a5":19,"\u02a6":20,"\u02a8":21,"\u1d5d":22,"\uab67":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"\u1d4a":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"\u0251":69,"\u0250":70,"\u0252":71,"\u00e6":72,"\u03b2":75,"\u0254":76,"\u0255":77,"\u00e7":78,"\u0256":80,"\u00f0":81,"\u02a4":82,"\u0259":83,"\u025a":85,"\u025b":86,"\u025c":87,"\u025f":90,"\u0261":92,"\u0265":99,"\u0268":101,"\u026a":102,"\u029d":103,"\u026f":110,"\u0270":111,"\u014b":112,"\u0273":113,"\u0272":114,"\u0274":115,"\u00f8":116,"\u0278":118,"\u03b8":119,"\u0153":120,"\u0279":123,"\u027e":125,"\u027b":126,"\u0281":128,"\u027d":129,"\u0282":130,"\u0283":131,"\u0288":132,"\u02a7":133,"\u028a":135,"\u028b":136,"\u028c":138,"\u0263":139,"\u0264":140,"\u03c7":142,"\u028e":143,"\u0292":147,"\u0294":148,"\u02c8":156,"\u02cc":157,"\u02d0":158,"\u02b0":162,"\u02b2":164,"\u2193":169,"\u2192":171,"\u2197":172,"\u2198":173,"\u1d7b":177});
export function doraIds(ipa){
 const chars=Array.from(String(ipa||''));const ids=[0];
 for(const c of chars){if(Object.hasOwn(DORA_VOCAB,c))ids.push(DORA_VOCAB[c]);}
 if(ids.length===1||ids.length>511)throw Error('DORA_TOKEN_LENGTH');
 ids.push(0);return ids;
}
export function doraTokenizer(Tensor){return ipa=>{const ids=doraIds(ipa);return {input_ids:new Tensor('int64',BigInt64Array.from(ids,x=>BigInt(x)),[1,ids.length])};};}

const PHONE_MODULE="https://cdn.jsdelivr.net/npm/@spelling-creator/spellophone@0.2.1/dist/browser.js";
let initialized=null;
export async function validateStyle(bytes,digest=crypto.subtle.digest.bind(crypto.subtle)){if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==510*256*4)throw Error('DORA_SIZE');const hash=Array.from(new Uint8Array(await digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==STYLE_SHA)throw Error('DORA_HASH');return new Float32Array(bytes);}
async function loadStyle(){let r;try{r=await fetch(STYLE_URL,{credentials:'same-origin',cache:'no-store'});}catch{throw Error('DORA_NETWORK');}if(!r.ok)throw Error('DORA_HTTP_'+r.status);return validateStyle(await r.arrayBuffer());}
async function load(notify){if(initialized)return initialized;initialized=(async()=>{
 notify('Preparando pronúncia brasileira…');
 const phone=await stage('V92-P1',()=>import(PHONE_MODULE));
 const phonemize=await stage('V92-P2',()=>brazilianPhonemizer(phone.createEspeak));
 notify('Carregando motor neural…');
 const lib=await stage('V92-M1',()=>import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js'));
 lib.env.allowLocalModels=false;lib.env.useBrowserCache=true;lib.env.backends.onnx.wasm.numThreads=1;lib.env.backends.onnx.wasm.proxy=false;
 let last=-1;const progress_callback=p=>{if(p?.status==='progress'&&Number.isFinite(p.progress)&&p.file?.endsWith('.onnx')){const pct=Math.floor(p.progress/5)*5;if(pct!==last){last=pct;notify('Baixando voz local · '+pct+'%');}}};
 const options={revision:REV,progress_callback};
 notify('Verificando voz Dora…');const style=await stage('V92-D1',loadStyle);
 const tokenizer=await stage('V99-T2',()=>{const fn=doraTokenizer(lib.Tensor);fn('olˈa');return fn;});
 notify('Carregando modelo neural Dora…');const model=await stage('V92-M2',()=>lib.StyleTextToSpeech2Model.from_pretrained(MODEL,{...options,dtype:'q8',device:'wasm'}));
 return {model,tokenizer,style,Tensor:lib.Tensor,phonemize};})();try{return await initialized;}catch(e){initialized=null;throw e;}}
export async function synthesize(text,engine,notify=()=>{}){const parts=chunks(text),out=[];let total=0;for(let i=0;i<parts.length;i++){notify('Preparando voz local · '+(i+1)+'/'+parts.length);const ipa=await phonemesFor(parts[i],engine.phonemize);const {input_ids}=engine.tokenizer(ipa,{add_special_tokens:true,truncation:false});const n=input_ids.dims.at(-1);const style=styleFor(engine.style,n);const result=await engine.model({input_ids,style:new engine.Tensor('float32',style,[1,256]),speed:new engine.Tensor('float32',[0.94],[1])});const samples=result.waveform?.data;if(!samples?.length)throw Error('Motor local não gerou áudio');total+=samples.length+3600;if(total>MAX_SAMPLES)throw Error('Áudio local excedeu o limite de tamanho');out.push(Float32Array.from(samples));}return pcmWav(out);}
if(typeof self!=='undefined'&&typeof self.postMessage==='function'&&typeof document==='undefined'){let busy=false;self.onmessage=async({data})=>{const id=data?.id;if(!Number.isSafeInteger(id)||busy||typeof data.text!=='string')return;busy=true;const notify=message=>self.postMessage({id,type:'progress',message});try{const engine=await load(notify);const bytes=await stage('V92-S1',()=>synthesize(data.text,engine,notify));self.postMessage({id,type:'audio',bytes},[bytes]);}catch(e){self.postMessage({id,type:'error',message:'Falha na voz Dora · '+(  /^V(?:92|99)-[A-Z][0-9]$/.test(e?.code||'')?e.code:'V92-X0')+(e?.detail?' · '+e.detail:'')+'. Toque em Ouvir novamente para tentar.'});}finally{busy=false;}};}
