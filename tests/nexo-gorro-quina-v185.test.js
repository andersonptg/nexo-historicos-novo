import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=p=>readFileSync('worker/public/'+p,'utf8');
const css=read('nexo-visual-v186.css'),season=read('nexo-season-v107/season.css');
const faces=['.n67-stone-tile.n67-stone-white','.n67-latest-tile.n67-stone-white','.nexo-blitz-v5-white','.v6-stone.white','.v12-ball.white','.v17-stone.white','.v11-stone-box.white','.wh14-chip.white','.wh14-whiteball','.nx153-stone.white','.nxr-tile.nxr-white','.nx5-white .nx5-circle','.nx151-stone[aria-label^="Pedra 0,"]','.ball.white'];
test('V186 unifies known white faces across history, recent previews, ADM and editors',()=>{
 for(const s of faces)assert.ok(css.includes(s),s);
 assert.match(css,/background:#fcfcfc var\(--nx186-branco\) center\/67% auto no-repeat!important/);
 assert.match(css,/border:1px solid var\(--nx186-outline\)!important/);
 assert.match(css,/border-radius:12%!important/);
 assert.match(css,/::after\s*\{ content:none!important; display:none!important; \}/);
 assert.doesNotMatch(css,/\.n67-stone-black|\.n67-stone-orange|\.v6-stone\.red|\.v6-stone\.black/);
 assert.match(css,/\.balls \.stone\.white > \.circle/);
 assert.doesNotMatch(css,/\.stone-time\s*\{/);
});
test('V186 seasonal adornment is physically separate at the top corner, only for active modes',()=>{
 assert.match(css,/--nx186-corner: none/);
 assert.match(css,/html\[data-nx107\]:not\(\[data-nx107="none"\]\)/);
 assert.match(css,/--nx186-corner: var\(--nx107-ornament,none\)/);
 assert.match(css,/html\[data-nx107="natal"\][^{]*\{[^}]*natal-v182-gorro\.png[^}]*--nx186-corner-top: -16%/);
 assert.match(css,/top:var\(--nx186-corner-top,-14%\)!important;left:-2%!important/);
 assert.match(css,/background:var\(--nx186-corner\) center\/contain no-repeat!important/);
 assert.match(css,/z-index:5!important;pointer-events:none!important/);
 assert.doesNotMatch(season,/\.n67-stone-white[^{}]*::after/);
 assert.match(season,/--nx182-gorro/);
});
test('V186 only visible image references and visual Splash adornment are affected',()=>{
 for(const filename of ['nexo-v135-logo.png','nexo-brand-v1-logo.png','nexo-v130-logo.png','nexo-v135-icon-192.png','nexo-brand-v1-192.png'])assert.ok(css.includes(filename));
 assert.match(css,/content:var\(--nx186-logo\)/);
 assert.match(css,/animation:nx186-mist 10s/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 for(const name of ['nexo-v186-logo.png','nexo-v186-white.png']){
  const f=readFileSync('worker/public/'+name);
  assert.equal(f.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(f[25],6,'PNG RGBA com fundo transparente: '+name);
 }
 for(const p of ['entrar.html','historicos.html']){
  const h=read(p);
  assert.equal((h.match(/class="nx186-splash-logo"/g)||[]).length,1);
  assert.match(h,/class="nx1742-orb"/);
  assert.match(h,/class="nx1742-track"/);
  assert.match(h,/nexo-cinema-v1742\.webp/);
 }
});
test('V186 is linked once on each original NEXO page',()=>{
 let count=0;
 for(const p of readdirSync('worker/public').filter(p=>p.endsWith('.html'))){
  const h=read(p);
  if(!h.includes('/nexo-season-v107/season.css?'))continue;
  count++;
  assert.equal((h.match(/\/nexo-visual-v186\.css\?v=186/g)||[]).length,1,p);
  assert.equal((h.match(/\/nexo-season-v107\/season\.css\?v=109&nx182=1&nx186=1/g)||[]).length,1,p);
 }
 assert.ok(count>=21);
});
