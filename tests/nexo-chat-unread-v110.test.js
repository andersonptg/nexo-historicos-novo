import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../worker/public/nexo-chat-v1.js',import.meta.url),'utf8');
const a=src.indexOf('function nx110UnreadDelta('),b=src.indexOf('async function nx110Api(',a);assert.ok(a>=0&&b>a);const f=vm.runInNewContext(src.slice(a,b)+';nx110UnreadDelta');
const m=(id,uid='other')=>({id,uid});
test('unread: initial history ignored, close counts new messages, no own or duplicate, open marks read',()=>{const state={floor:null,seen:new Set()};assert.equal(f(state,[m('b'),m('c')],'me',false),0);assert.equal(f(state,[m('b'),m('c'),m('e'),m('f','me')],'me',false),1);assert.equal(f(state,[m('a'),m('b'),m('c'),m('d'),m('e'),m('f','me')],'me',false),1);assert.equal(f(state,[m('d'),m('e'),m('f','me')],'me',false),0);assert.equal(f(state,[m('g')],'me',true),0);assert.equal(f(state,[m('g'),m('h')],'me',false),1);});
test('unread: first empty snapshot counts subsequent new messages',()=>{const state={floor:null,seen:new Set()};assert.equal(f(state,[],'me',false),0);assert.equal(f(state,[m('a'),m('b')],'me',false),2);});
