import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../worker/'+p,import.meta.url),'utf8');
const s=read('public/nexo-ai-v1.js');
const chunkSrc=s.slice(s.indexOf('function nxFastChunks(text){'),s.indexOf('\n function professionalVoiceBytes',s.indexOf('function nxFastChunks(text){'))).trim();
test('V10285: short first phrase, no missing words in ordinary text',()=>{
 const f=runInNewContext('('+chunkSrc+')');const str='Olá, Anderson! Eu sou a NEXO. Posso ajudar com o aplicativo e responder perguntas de conhecimento geral. Vamos conversar sobre o que você precisar.';
 const p=f(str);assert(p.length>1);assert(p[0].length<=42);assert(p.slice(1).every(x=>x.length<=72));assert.equal(p.join(' '),str);assert.equal(f('Olá!')[0],'Olá!');assert.equal(f('x'.repeat(150)).join(''),'x'.repeat(150));
});
test('V10285: progressive playback, bounded timeout and fixed voice without quota',()=>{
 assert.match(s,/next=i\+1<parts.length\?pending\(i\+1\):null;\s*await play\(r.bytes\)/);
 assert.match(s,/activeSpeechKey===clean/);assert.match(s,/audioCache.size>12/);assert.match(s,/\?25000:90000/);assert.match(s,/speak\('Olá! Eu sou a NEXO\.'\)/);
 assert.doesNotMatch(s,/ai-voice-v1028|window\.speechSynthesis|nxVoiceChoice/);
 const v=read('public/nexo-v101/voice.mjs');assert.match(v,/graphOptimizationLevel:'basic'/);assert.match(v,/crossOriginIsolated===true/);assert.match(v,/pf_dora\.bin/);
 assert.match(read('public/nexo-v101/worker.mjs'),/voice\.mjs\?v=10285/);
});
test('V10285: first phrase actually starts before next generation completes; duplicate clicks do not restart',async()=>{
 const playSrc=s.slice(s.indexOf(' async function playNeural(text){'),s.indexOf('\n function speak(text){'));
 const events=[],nodes=[];let second;const root={classList:{add(){},remove(){},contains(){return false;}}};
 const scope={root,voiceDiagnostic:{},voiceBox:{},activeSpeechKey:'',speaking:false,replay:null,neuralEpoch:0,restart:null,listening:true,micResume:false,neuralAbort:null,source:null,neuralAudio:null,neuralURL:'',audioCache:new Map(),AbortController,DOMException,setTimeout,clearTimeout,status(){},schedule(){events.push('ready');},pauseRecognition(){},nxAvatar:{play(){},stop(){}},nxHologram:{speaking(){}},audioCtx:{state:'running',currentTime:0,destination:{},async decodeAudioData(){return {};},createBufferSource(){const n={connect(){},disconnect(){},start(){events.push('play');},stop(){}};nodes.push(n);return n;}},
 professionalVoiceBytes(key){events.push('generate:'+key);if(events.filter(x=>x.startsWith('generate:')).length===1)return Promise.resolve(new ArrayBuffer(48));return new Promise(resolve=>{second=()=>resolve(new ArrayBuffer(48));});},
 stopSpeech(){scope.stopNeural();},stopNeural(){scope.neuralEpoch++;scope.activeSpeechKey='';scope.speaking=false;scope.neuralAbort?.abort();}}
 const f=runInNewContext(chunkSrc+'\n'+playSrc+'\nplayNeural',scope);const text='Olá, Anderson! Eu sou a NEXO. Posso ajudar com todas as suas dúvidas.';
 const running=f(text);await new Promise(r=>setImmediate(r));assert.equal(nodes.length,1);assert.equal(events.filter(x=>x==='play').length,1);assert.equal(typeof second,'function');
 await f(text);assert.equal(events.filter(x=>x.startsWith('generate:')).length,2);
 second();nodes[0].onended();await new Promise(r=>setImmediate(r));assert.equal(nodes.length,2);nodes[1].onended();await running;assert.equal(events.at(-1),'ready');
});

