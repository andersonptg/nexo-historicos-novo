import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../worker/'+p,import.meta.url),'utf8');
test('V10284: fixed local Dora, no Gemini request or selector in active interface',()=>{
 const s=read('public/nexo-ai-v1.js');assert.doesNotMatch(s,/ai-voice-v1028|nxVoiceChoice|nxVoiceOptions|window\.speechSynthesis/);
 const fn=s.match(/function professionalVoiceBytes\(text,signal,onProgress\)\{[^}]+\}/)?.[0];assert(fn);
 const bytes=new ArrayBuffer(48),sig={},progress=()=>{};let calls=0;
 const f=runInNewContext('('+fn+')',{localVoiceBytes(t,a,p){calls++;assert.equal(t,'Olá');assert.equal(a,sig);assert.equal(p,progress);return bytes;}});
 assert.equal(f('Olá',sig,progress),bytes);assert.equal(calls,1);
 assert.match(s,/voiceBox\.replaceChildren\(summary,voiceHint,testVoice,neuralToggle,voiceDiagnostic\)/);
 assert.match(s,/nxvoice10284-local-consent:/);assert.match(s,/audioCache\.get\(key\)/);
});
test('V10284: old authenticated Gemini speech route returns 410, no upstream calls',()=>{
 const s=read('src/nexo-users-v159.js');assert.match(s,/NEXO_VOICE_V10284_LOCAL_ONLY/);assert.doesNotMatch(s,/voiceV1028\(|from '\.\/nexo-voice-v1028\.js'/);
 const route=s.match(/\/\* NEXO_VOICE_V10284_LOCAL_ONLY \*\/[^\n]+/)?.[0];assert(route);assert.match(route,/await session\(req,env\)/);assert.match(route,/410/);
 const v=read('public/nexo-v101/voice.mjs');assert.match(v,/pf_dora\.bin/);assert.match(v,/brazilianPhonemizer/);assert.match(v,/kokoro_dora\.onnx/);
});
