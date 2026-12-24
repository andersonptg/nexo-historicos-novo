import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync('worker/public/entrar.html','utf8');
const css=html.match(/<style id="nx200-login-viewport">([\s\S]*?)<\/style>/)?.[1];
const js=html.match(/<script id="nx200-login-viewport-sync">([\s\S]*?)<\/script>/)?.[1];
test('V200 fills the root surface and retains seasonal backgrounds and accessible viewport',()=>{
 assert.ok(css&&js);
 assert.match(html,/<html lang="pt-BR" data-nx200-login="1">/);
 assert.match(html,/width=device-width,initial-scale=1,viewport-fit=cover/);
 assert.doesNotMatch(html,/user-scalable=no|maximum-scale=1/);
 assert.match(css,/min-width:max\(100%,var\(--nx200-visible-width,0px\)\)/);
 assert.match(css,/min-height:max\(100dvh,var\(--nx200-visible-height,0px\)\)/);
 assert.match(css,/\[data-nx200-login="1"\]:is\(:not\(\[data-nx107\]\),\[data-nx107="none"\]\)\s*\{[^}]*radial-gradient/);
 assert.match(css,/body\[data-nx174-page="login"\]\s*\{[^}]*background:transparent!important/);
 assert.match(css,/safe-area-inset-left/);assert.match(css,/safe-area-inset-bottom/);
 assert.doesNotMatch(css,/zoom\s*:|transform\s*:|overflow\s*:\s*hidden/);
});
function fixture({width=864,height=1328,vw=960,vh=1480,hasViewport=true}={}){
 const values=new Map(),event=new Map(),resize=new Map();
 const vv=hasViewport?{width:vw,height:vh,addEventListener:(e,f)=>event.set(e,f)}:undefined;
 const window={innerWidth:width,innerHeight:height,visualViewport:vv,addEventListener:(e,f)=>resize.set(e,f)};
 runInNewContext(js,{window,document:{documentElement:{style:{setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)}}}});
 return {values,vv,window,update:()=>event.get('resize')?.(),windowUpdate:()=>resize.get('resize')?.()};
}
test('V200 extends the login canvas when Android reports a larger visible viewport (right and bottom gap)',()=>{
 const f=fixture();assert.equal(f.values.get('--nx200-visible-width'),'960px');assert.equal(f.values.get('--nx200-visible-height'),'1480px');
 f.vv.width=864;f.vv.height=1328;f.update();assert.equal(f.values.size,0);
});
test('V200 no artificial expansion for keyboard, pinch-in, normal screen, rotation or absent VisualViewport',()=>{
 const f=fixture({width:420,height:840,vw:420,vh:470});assert.equal(f.values.size,0);
 f.vv.width=200;f.vv.height=300;f.update();assert.equal(f.values.size,0);
 f.window.innerWidth=840;f.window.innerHeight=420;f.vv.width=840;f.vv.height=420;f.windowUpdate();assert.equal(f.values.size,0);
 assert.equal(fixture({hasViewport:false}).values.size,0);
});
test('V200 leaves original login actions, passkeys, theme system and splash retirement present',()=>{
 for(const id of ['form','fields','submit','google','nx175-device','nx175-other','nx175-manage','signup','forgot','status'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/nexo-login-v159\.js\?v=175/);
 assert.match(html,/id="nx184-login-natal"/);
 assert.match(html,/nexo-season-v107\/season\.js\?v=109/);
 assert.match(html,/id="nx187-critical"/);
 assert.doesNotMatch(js,/fetch\(|localStorage|sessionStorage|screen\.width|screen\.height/);
});
