import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const file=name=>readFileSync(new URL('../worker/public/'+name,import.meta.url),'utf8');
const box={module:{exports:{}}};runInNewContext(file('nexo-adm-modulos-v190.js'),box);
const {route,modules,mainTabs,start}=box.module.exports;
const plain=x=>JSON.parse(JSON.stringify(x));
test('V190 routes each dock button to its own control center, home and media stay scoped',()=>{
 for(const path of Object.keys(modules)){
  assert.deepEqual(plain(route('Blitz Cores',path)),{path:'/adm.html',tab:'telegram'});
  assert.deepEqual(plain(route('Brabet Cores',path)),{path:'/brabet-cores.html',tab:'telegram'});
  assert.deepEqual(plain(route('Blitz Branco',path)),{path:'/branco-vip.html',tab:'strategies'});
  assert.deepEqual(plain(route('Brabet Branco',path)),{path:'/brabet-branco.html',tab:'strategies'});
  assert.deepEqual(plain(route('Início',path)),{path:'/adm.html',tab:'geral'});
  assert.equal(route('Mídias',path).path,modules[path].file);
  assert.equal(route('Mídias',path).tab,modules[path].type==='white'?'media':'midias');
  assert.equal(route('Padrões',path),null);assert.equal(route('Temas',path),null);
 }
 assert.ok(mainTabs.some(x=>x[0]==='estrategias'));assert.ok(mainTabs.some(x=>x[0]==='telegram'));
});
class E {
 constructor(tag='div',id='',cls=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.parentNode=null;this.dataset={};this.attrs={};this.hidden=false;this.handlers={};this.textContent='';const s=new Set(cls.split(' ').filter(Boolean));this.classList={add:(...v)=>v.forEach(k=>s.add(k)),contains:k=>s.has(k),toggle:(k,on)=>on?s.add(k):s.delete(k)};}
 get parentElement(){return this.parentNode}
 get lastElementChild(){return this.children.at(-1)}
 append(...nodes){for(const e of nodes){if(e.parentNode)e.parentNode.children.splice(e.parentNode.children.indexOf(e),1);e.parentNode=this;this.children.push(e);}}
 prepend(node){this.insertBefore(node,this.children[0]||null)}
 insertBefore(node,ref){if(node.parentNode)node.parentNode.children.splice(node.parentNode.children.indexOf(node),1);node.parentNode=this;this.children.splice(ref?this.children.indexOf(ref):this.children.length,0,node);}
 after(node){this.parentNode.insertBefore(node,this.parentNode.children[this.parentNode.children.indexOf(this)+1]||null)}
 before(node){this.parentNode.insertBefore(node,this)}
 replaceChildren(...nodes){for(const x of this.children)x.parentNode=null;this.children=[];this.append(...nodes)}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 hasAttribute(k){return k in this.attrs}
 removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,fn){this.handlers[k]=fn}
 click(){this.handlers.click?.({target:this,button:0,preventDefault(){},stopImmediatePropagation(){}})}
 list(){return this.children.flatMap(x=>[x,...x.list()])}
 matches(s){if(s.startsWith('.'))return this.classList.contains(s.slice(1));if(s.startsWith('#'))return this.id===s.slice(1);if(s==='h1'||s==='h2')return this.tagName===s.toUpperCase();if(s==='[data-nx190-page]')return 'nx190Page' in this.dataset;if(s.startsWith('a[href='))return this.tagName==='A'&&this.getAttribute('href')===s.split('"')[1];return false}
 querySelectorAll(s){return s===':scope > .two'?this.children.filter(x=>x.classList.contains('two')):this.list().filter(x=>x.matches(s))}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 closest(s){return this.matches(s)?this:this.parentNode?.closest(s)||null}
 contains(e){return this===e||this.list().includes(e)}
}
function fixture(path){
 const docEl=new E('html'),body=new E('body'),shell=new E('div','shell'),main=new E('main'),nav=new E('nav','nav'),dock=new E('nav','v5-dock'),menu=new E('section','nexo-cores-menu');
 docEl.append(body);body.append(shell);shell.append(nav,main,dock,menu);
 const pages={};for(const name of ['geral','telegram','estrategias','padroes','midias','mensagens','pedras','placares','configuracoes']){
  const p=new E('section','page-'+name,'page');p.hidden=name!=='geral';pages[name]=p;main.append(p);
  const b=new E('button');b.dataset.page=name;nav.append(b);b.addEventListener('click',()=>{for(const [k,p] of Object.entries(pages))p.hidden=k!==name;win.location.hash='#'+name;});
 }
 const cards=new E('div','','cards'),sum=new E('strong','sum-bot');cards.append(sum);pages.geral.append(cards);
 const heading=new E('div','','pagehead'),title=new E('h1');heading.append(title);
 const two=new E('div','','two'),control=new E('div','','panel'),groups=new E('div','','panel'),wizard=new E('div','','panel bot-wizard');
 const a=new E('button','bot-activate'),b=new E('button','bot-deactivate'),list=new E('div','group-list'),form=new E('form','bot-form');
 const counters={on:0,off:0};a.addEventListener('click',()=>counters.on++);b.addEventListener('click',()=>counters.off++);
 control.append(new E('h2'),a,b);groups.append(list);wizard.append(form);two.append(groups,control);
 pages.telegram.append(heading,wizard,two);
 for(const label of ['Início','BLITZ Cores','BLITZ Branco','BRABET Branco','BRABET Cores','Mídias','Padrões']){const d=new E('button','','v5-dock-item'),i=new E('span','','v5-dock-icon'),t=new E('span');t.textContent=label;d.append(i,t);dock.append(d);}
 const doc={documentElement:docEl,body,readyState:'complete',getElementById:id=>docEl.list().find(x=>x.id===id)||null,createElement:t=>new E(t),querySelectorAll:s=>s==='main section.page[id^="page-"]'?Object.values(pages):[],querySelector:s=>nav.children.find(x=>s==='#nav button[data-page="'+x.dataset.page+'"]')||null};
 const events={},location={pathname:path,hash:'#geral',assign(url){this.assigned=url;}};
 const win={location,MutationObserver:class{observe(){}},requestAnimationFrame(fn){fn();return 0;},addEventListener(k,fn){events[k]=fn;}};
 return {doc,win,events,menu,a,b,list,form,stats:cards,pages,counters,dock,control,groups,wizard,click(label){const x=dock.children.find(e=>e.lastElementChild.textContent===label);dock.handlers.click({target:x,button:0,preventDefault(){},stopImmediatePropagation(){}});}};
}
for(const [path,label] of [['/adm.html','BLITZ Cores'],['/brabet-cores.html','BRABET Cores']])test('V190 '+label+': same control nodes, direct access, persistent scoped tabs, idempotent',()=>{
 const f=fixture(path);start(f.doc,f.win);
 const stage=f.doc.getElementById('nx190-tg-top');
 assert.ok(stage);assert.equal(f.control.parentNode,stage);assert.equal(f.groups.parentNode,stage);assert.equal(f.wizard.parentNode,stage);assert.equal(f.stats.parentNode,stage);
 assert.equal(f.doc.getElementById('bot-activate'),f.a);assert.equal(f.doc.getElementById('group-list'),f.list);assert.equal(f.doc.getElementById('bot-form'),f.form);
 assert.deepEqual(f.counters,{on:0,off:0});
 f.click(label);assert.equal(f.win.location.hash,'#telegram');assert.equal(f.menu.hidden,false);
 assert.ok(f.menu.querySelectorAll('[data-nx190-page]').some(x=>x.dataset.nx190Page==='estrategias'));
 f.menu.querySelectorAll('[data-nx190-page]').find(x=>x.dataset.nx190Page==='estrategias').click();assert.equal(f.win.location.hash,'#estrategias');assert.equal(f.menu.hidden,false);
 f.events.pageshow();assert.equal(f.doc.getElementById('nx190-tg-top'),stage);assert.deepEqual(f.counters,{on:0,off:0});
 f.a.click();f.b.click();assert.deepEqual(f.counters,{on:1,off:1});
 f.click('BLITZ Branco');assert.equal(f.win.location.assigned,'/branco-vip.html#strategies');
});
test('V190 keeps original authenticated buttons, original scripts and the V189 analytics route; no write API in navigation',()=>{
 for(const name of ['adm','brabet-cores','branco-vip','brabet-branco']){
  const h=file(name+'.html');
  assert.equal((h.match(/nexo-adm-modulos-v190.js\?v=190/g)||[]).length,1);
  assert.match(h,/nexo-dock-v1693\.js\?v=1693&nx189=1/);
  for(const id of (name==='adm'||name==='brabet-cores'?['bot-activate','bot-deactivate','group-list','strategy-form','bot-form']:['tabs','groups','saveGroups','saveToken','enabled']))assert.equal((h.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
  if(name==='adm')assert.match(h,/nexo-week-pattern-v189-ui\.js\?v=189&rev=b/);
 }
 assert.doesNotMatch(file('nexo-adm-modulos-v190.js'),/\bfetch\s*\(/);
 assert.doesNotMatch(file('nexo-adm-modulos-v190.js'),/\/api\/adm\//);
});
test('V190 original four authenticated API namespaces remain separate',()=>{
 assert.match(file('adm.js'),/HOST='\/api\/adm\/'/);
 assert.match(file('brabet72-adm.js'),/HOST='\/api\/adm\/brabet-cores\/'/);
 assert.match(file('branco-vip.js'),/fetch\('\/api\/adm\/branco-vip'\+path/);
 assert.match(file('brabet-branco.js'),/fetch\('\/api\/adm\/brabet-branco'\+path/);
 for(const name of ['adm.js','brabet72-adm.js']){
  const s=file(name);assert.match(s,/api\('telegram\/activate'/);assert.match(s,/api\('telegram\/deactivate'/);assert.match(s,/api\('groups\/selection'/);
 }
});
