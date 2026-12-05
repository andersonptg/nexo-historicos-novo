import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../worker/public/nexo-chat-v1.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../worker/public/nexo-chat-v1.css',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function chatBounds()'),source.indexOf('function paint()'));
function setup({owner=true,adm=true,width=360,height=640}={}){
 const state={},events={},saved={};
 const panel={style:{setProperty(k,v){state[k]=v;}},getBoundingClientRect(){return {width:300,height:400,left:parseFloat(this.style.left)||10,top:parseFloat(this.style.top)||10};}};
 const handle={addEventListener(k,fn){events[k]=fn;},setPointerCapture(){},hasPointerCapture(){return true;},releasePointerCapture(){}};
 const admin={hidden:false,getBoundingClientRect(){return {width:80,height:42,top:height-50,bottom:height-8};}};
 const ctx=vm.createContext({window:{visualViewport:{width,height,offsetLeft:0,offsetTop:0}},innerWidth:width,innerHeight:height,document:{getElementById:()=>adm?admin:null},getComputedStyle:()=>({visibility:'visible'}),identity:{owner},panel,localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v}});
 vm.runInContext(code+';globalThis.layout={clamp,drag,restore};',ctx);
 return {panel,handle,events,saved,layout:ctx.layout,state};
}
test('chat stays above ADM, within viewport and can move left and right',()=>{const {panel,layout,state}=setup();layout.clamp(panel,999,999);assert.equal(panel.style.left,'56px');assert.equal(panel.style.top,'182px');assert.equal(state['--nxc1-fit-height'],'578px');layout.clamp(panel,-90,-10);assert.equal(panel.style.left,'4px');assert.equal(panel.style.top,'4px');});
test('touch drags header, saves position and restores it',()=>{const {panel,layout,handle,events,saved}=setup();layout.drag(handle,panel,'pos');const e={pointerId:1,pointerType:'touch',button:-1,isPrimary:true,target:{closest:()=>null},preventDefault(){}};events.pointerdown({...e,clientX:10,clientY:10});events.pointermove({...e,clientX:30,clientY:110});events.pointerup(e);assert.equal(panel.style.left,'30px');assert.equal(panel.style.top,'110px');assert.equal(saved.pos,'[30,110]');layout.clamp(panel,4,4);layout.restore(panel,'pos');assert.equal(panel.style.top,'110px');});
test('header controls do not initiate drag',()=>{const {panel,layout,handle,events}=setup();layout.drag(handle,panel,'pos');const e={pointerId:1,pointerType:'touch',target:{closest:()=>({})},preventDefault(){}};events.pointerdown({...e,clientX:0,clientY:0});events.pointermove({...e,clientX:30,clientY:100});assert.equal(panel.style.left,undefined);});
test('ordinary members can use bottom of viewport and ADM uses lower position',()=>{const {panel,layout}=setup({owner:false,adm:false});layout.clamp(panel,999,999);assert.equal(panel.style.top,'236px');assert.match(css,/bottom:calc\(8px \+ env\(safe-area-inset-bottom,0px\)\)!important/);});
