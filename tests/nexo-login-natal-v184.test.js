import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('worker/public/entrar.html','utf8');
const id='nx184-login-natal';
const match=html.match(/<style id="nx184-login-natal">([\s\S]*?)<\/style>/g);
assert.equal(match?.length,1);
const css=match[0].replace(/^<style[^>]+>|<\/style>$/g,'');
test('V184 login style is restricted to manually selected Christmas mode',()=>{
 const clean=css.replace(/\/\*[\s\S]*?\*\//g,'');
 for(const m of clean.matchAll(/(?:^|[{}])\s*([^{}]+)\{/g)){
   const q=m[1].trim();
   if(q.startsWith('@media'))continue;
   assert.ok(q.startsWith('html[data-nx107="natal"] body[data-nx174-page="login"]'),q);
 }
 assert.match(css,/main\.auth:not\(#n67-start,#n67-history\)\s*\{[^}]*background-color:/);
 assert.match(css,/background-color:\s*#121020\s*!important/);
 assert.match(css,/background-image:\s*linear-gradient\(155deg,/);
 assert.doesNotMatch(css,/url\(|@import|position:\s*fixed/);
});
test('V184 keeps the original authentication elements and optional buttons',()=>{
 for(const name of ['form','fields','submit','google','nx175-device','nx175-other','nx175-manage','signup','forgot','back','status']){
   assert.equal((html.match(new RegExp('id="'+name+'"','g'))||[]).length,1,name);
 }
 for(const name of ['nx175-device','nx175-other','nx175-manage','back'])assert.match(html,new RegExp('<button[^>]+id="'+name+'"[^>]*\\bhidden\\b'));
 assert.match(html,/<script type="module" src="\/nexo-login-v159\.js\?v=175"><\/script>/);
 assert.match(html,/role="status" aria-live="polite"/);
 assert.match(html,/<details><summary>Privacidade e acesso<\/summary>/);
 assert.match(css,/main\.auth \[hidden\]\s*\{\s*display: none !important;/);
 assert.match(css,/button:disabled/);
});
test('V184 lower access actions are full panel buttons and privacy is readable',()=>{
 assert.match(css,/#nx175-other,#nx175-manage\)\s*\{[^}]+width: 100%;[^}]+background: #211b36 !important;[^}]+border: 1px solid #83729e !important;[^}]+color: #f9f6ff !important;/);
 assert.match(css,/\.links > button:not\(\[hidden\]\)\s*\{[^}]+flex: 1 1 120px;[^}]+min-height: 44px !important;/);
 assert.match(css,/details > summary\s*\{[^}]+min-height: 44px;[^}]+color: #f1ecfb;/);
 assert.match(css,/:focus-visible/);
});
