import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const read=p=>readFileSync('worker/public/'+p,'utf8');
const history=read('historicos.html'),login=read('entrar.html'),css=read('nexo-visual-v186.css');
const controller=read('nexo-clean-v187.js');
test('V187: legacy splash and script remain inert; history readiness node remains live',()=>{
 for(const p of [history,login]){
  const start=p.indexOf('<template id="nx187-retired-splashes">'),end=p.indexOf('</template>',start);
  assert.ok(start>=0&&end>start);
  assert.ok(p.indexOf('<div id="nx1742-splash">')>start&&p.indexOf('<div id="nx1742-splash">')<end);
  assert.ok(p.indexOf('<script id="nx1742-controller">')>start&&p.indexOf('<script id="nx1742-controller">')<end);
  assert.ok(p.indexOf('id="nx187-critical"')<start);
  assert.match(p,/data-nx187-clean="1"/);
 }
 assert.ok(history.indexOf('<div id="n67-splash" hidden')>history.indexOf('</template>',history.indexOf('<template id="nx187-retired-splashes">')));
 assert.ok(login.indexOf('<main class="auth"')>login.indexOf('</template>',login.indexOf('<template id="nx187-retired-splashes">')));
});
test('V187 direct game route suppresses home flash only until real readiness or fallback',()=>{
 assert.match(history,/URLSearchParams\(location.search\)\.get\('jogo'\)/);
 assert.match(history,/window.addEventListener\('nexo:splash-ready',done,\{once:true\}\)/);
 assert.match(history,/setTimeout\(done,12000\)/);
 assert.match(history,/data-nx187-route-pending="1"[^{}]+#n67-start\{display:none!important/);
});
test('V187 existing controls stay present, compact options are opt-in',()=>{
 assert.match(history,/id="n67-history"[^>]*data-nx187-filters="closed"/);
 assert.match(history,/id="nx187-options"[^>]*aria-expanded="false"[^>]*aria-controls="nx187-filter-controls"/);
 for(const id of ['nx6-game','nx6-filter','n67-number','n67-date','nx6-reset','nx137-auto','nx137-pause','nx6-grid','nx6-clock','nx150-columns']){
  assert.ok(history.includes('id="'+id+'"'),id);
 }
 assert.match(css,/#n67-history\[data-nx187-filters="closed"\][^{}]*\.n67-controls[^{}]*\{ display:none!important; \}/s);
 assert.match(controller,/button.addEventListener\('click',\(\)=>toggle\(history,button\)\)/);
});
test('V187 toggle opens and closes without changing selected filters or history',()=>{
 const a={dataset:{nx187Filters:'closed',nexoGame:'blitz-double'}};
 const b={setAttribute(k,v){this[k]=v},textContent:''};
 // Source is CommonJS-compatible when imported into the local test runner.
 const make=new Function('module',controller+'\nreturn module.exports;');
 const ui=make({exports:{}});
 assert.equal(ui.toggle(a,b),true);
 assert.equal(a.dataset.nx187Filters,'open');
 assert.equal(b['aria-expanded'],'true');
 assert.equal(ui.toggle(a,b),false);
 assert.equal(a.dataset.nx187Filters,'closed');
 assert.equal(a.dataset.nexoGame,'blitz-double');
 assert.equal(b['aria-expanded'],'false');
 assert.equal(ui.toggle(null,b),false);
});
test('V187 header, clock, and stone labels: transparent with light and dark ink',()=>{
 assert.match(css,/--nx187-time:#e7eef8/);
 assert.match(css,/--nx187-time:#30233f/);
 assert.match(css,/--nx187-logo:url\('\/nexo-v187-logo-light\.png\?v=187'\)/);
 assert.match(css,/#nx6-clock\.n67-clock\s*\{[^}]*background:transparent!important[^}]*color:var\(--nx187-time\)!important/s);
 assert.match(css,/#n67-brand,.n67-brand\) img.nexo-brand-full[^{}]*\{[^}]*background:transparent!important/s);
 assert.equal(readFileSync('worker/public/nexo-v187-logo-light.png')[25],6);
});
test('V187 all previous visual pages request the fresh version; no data APIs introduced',()=>{
 let count=0;
 for(const p of readdirSync('worker/public').filter(p=>p.endsWith('.html'))){
  const h=read(p);if(!h.includes('/nexo-visual-v186.css?v=186'))continue;
  assert.equal((h.match(/nexo-visual-v186\.css\?v=186&rev=b&nx187=1/g)||[]).length,1,p);count++;
 }
 assert.ok(count>=21);
 assert.doesNotMatch(controller,/fetch\(|\/api\/|localStorage|sessionStorage|setInterval/);
});
