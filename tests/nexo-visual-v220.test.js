import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8');
const src=read('nexo-analysis-v219.js');
function mount(){
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,innerHTML:'',textContent:'',classList:{toggle(){}},firstElementChild:{style:{}}});return nodes.get(id);};
 const list={},panel=get('nx219'),board={querySelector:()=>list};panel.nextElementSibling=list;
 Object.assign(get('n67-history'),{dataset:{nexoGame:'blitz-double'},querySelector:()=>board});
 let worker;
 const document={hidden:false,getElementById:get,addEventListener(){}};
 class Worker{constructor(){worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 vm.runInNewContext(src,{document,Worker,MutationObserver,Intl,Map,Math,Number,Array,Object});
 return {get,send:r=>worker.onmessage({data:{type:'analysis',result:r}}),error:()=>worker.onmessage({data:{type:'error',message:'Aguardando confirmação'}})};
}
const v=(first,hits,n=100)=>({n,days:12,first,hits});
const frequencies=(n=13,top=18,second=9)=>{const a=Array(15).fill(0);a[n]=top;a[4]=second;a[10]=8;return a;};
function sample({n=13,white=true,tie=false,none=false}={}){
 const f=frequencies(n);if(tie)f[4]=f[n];
 const data={method:'anchor',length:5,sequence:[12,4,1,13,12],all:v(f,[[35,52,13],[60,72,20],[75,85,27],[87,92,32]]),test:v(f,[[35,52,13],[60,72,20],[75,85,27],[87,92,32]]),target:1,validated:false,benchmark:.47};
 const w={...data,method:'color',target:2,validated:white,benchmark:.24};
 return {head:{number:12,minute:1798412760},rows:97319,days:40,tail:[2,4,12],color:none?null:data,white:w,exact:null,modes:[],from:'2026-11-18',to:'2026-12-27',split:'2026-12-20',limit:256};
}
test('V220 compact layout: sequence beside real historical number tile, graphs and optional details',()=>{
 const u=mount();u.send(sample());
 const h=u.get('nx219-color').innerHTML;
 assert.match(h,/a-formation-row/);assert.match(h,/a-feature-ring">13</);assert.match(h,/18,0%/);assert.match(h,/Próxima cor · histórico/);assert.match(h,/Próximos números · histórico/);assert.match(h,/Pedra 13/);assert.match(h,/Distribuição dos 15 números/);assert.match(h,/Sem vantagem preditiva validada/);
 assert.equal(u.get('nx219-white').hidden,false);
 const w=u.get('nx219-white-content').innerHTML;assert.match(w,/data-c="2"/);assert.match(w,/32,0%/);assert.match(w,/Até 4ª/);assert.match(w,/nexo-v216-blitz-white.png/);
});
test('V220 new rounds change the stone; unvalidated white disappears; stale data never shown',()=>{
 const u=mount();u.send(sample());u.send(sample({n:7,white:false}));
 assert.match(u.get('nx219-color').innerHTML,/a-feature-ring">7</);assert.doesNotMatch(u.get('nx219-color').innerHTML,/a-feature-ring">13</);
 assert.equal(u.get('nx219-white').hidden,true);u.error();assert.equal(u.get('nx219-body').hidden,true);assert.equal(u.get('nx219-white').hidden,true);
});
test('V220 ties appear explicitly; empty pattern produces no suggested number',()=>{
 const u=mount();u.send(sample({tie:true,white:false}));
 assert.match(u.get('nx219-color').innerHTML,/Números empatados/);
 assert.match(u.get('nx219-color').innerHTML,/Empate: 4 · 13/);
 u.send(sample({none:true,white:false}));assert.doesNotMatch(u.get('nx219-color').innerHTML,/a-feature-stone/);
});
test('V220 styles responsive, no animation if prefers reduced motion, versioned assets',()=>{
 const css=read('nexo-analysis-v219.css'),html=read('../../tests/fixtures/historicos-v234.html');
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) minmax\(94px,130px\)/);
 assert.match(css,/@keyframes nx220Grow/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(html,/nexo-analysis-v219.css\?v=220/);assert.match(html,/nexo-analysis-v219.js\?v=220/);
 assert.match(html,/<details><summary>Últimas pedras confirmadas<\/summary><div id="nx219-tail"/);
 assert.match(html,/id="n67-latest-tile"/);
});
