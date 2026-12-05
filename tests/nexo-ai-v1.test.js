import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';const m={exports:{}};vm.runInNewContext(fs.readFileSync(new URL('../worker/public/nexo-ai-v1.js',import.meta.url),'utf8'),{module:m});const {answer}=m.exports;
test('NEXO AI: pausa orienta sem parar coleta',()=>{assert.match(answer('Como pausar o histórico?').text,/não interrompe/);assert.equal(answer('pausar').target,'#nx137-pause');});
test('NEXO AI: dúvidas não conhecidas falham com segurança',()=>assert.match(answer('xyz123').text,/não tenho uma resposta segura/));
test('NEXO AI: não promete ganhos',()=>assert.match(answer('Como ganhar?').text,/não garantem ganhos/));
test('NEXO AI: instruções do manual e instalação',()=>{assert.equal(answer('baixar aplicativo').link,'/nexo-manual.html');assert.equal(answer('pedras por linha').target,'#nx150-columns');});

const {greeting,wakePhrase,sleepPhrase}=m.exports;
test('saudação usa usuário autenticado e apresenta criador',()=>{assert.match(greeting('lucas'),/Olá, lucas!.*Anderson Lopes/);assert.doesNotMatch(greeting('<script>'),/script/);});
test('chamada e despedida reconhecidas em português',()=>{assert.ok(wakePhrase('Olá, Nexo!'));assert.ok(!wakePhrase('Como usar Nexo?'));assert.ok(sleepPhrase('Nexo, pode sumir'));});
