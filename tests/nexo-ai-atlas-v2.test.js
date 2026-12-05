import test from 'node:test';
import assert from 'node:assert/strict';
import {askNexoAtlas,cleanQuestion} from '../worker/src/nexo-ai-atlas-v2.js';
function mock(changes=1){const calls=[];return {calls,env:{NEXO_MEMBROS:{prepare(sql){return {bind(...args){calls.push(args);return this;},async run(){return {meta:{changes}};}};}},NEXO_ATLAS_SUPPORT:{async answer(...args){calls.push(args);return 'Resposta de suporte';}}}};}
test('RPC recebe apenas pergunta, sem UID nem dados privados',async()=>{const {calls,env}=mock();assert.equal(await askNexoAtlas(env,'uid-privado','Como abrir o manual?'),'Resposta de suporte');assert.deepEqual(calls.at(-1),['Como abrir o manual?']);});
test('sem cota não consulta ATLAS',async()=>{const {calls,env}=mock(0);assert.equal(await askNexoAtlas(env,'uid','Como abrir o manual?'),null);assert.equal(calls.length,1);});
test('dados pessoais e credenciais explícitas recusados',async()=>{for(const x of ['email pessoa@exemplo.com','senha: segredo','123.456.789-00','a'.repeat(401)])assert.equal(cleanQuestion(x),null);});
test('sem motor ou falha volta ao atendimento local',async()=>{assert.equal(await askNexoAtlas({},'uid','ajuda'),null);const {env}=mock();env.NEXO_ATLAS_SUPPORT.answer=async()=>{throw Error('falha');};assert.equal(await askNexoAtlas(env,'uid','ajuda'),null);});
