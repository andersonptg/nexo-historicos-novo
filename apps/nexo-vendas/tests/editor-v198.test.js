import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const file=readFileSync(new URL('../public/adm/adm.js',import.meta.url),'utf8');
test('V198 formulário único exibe foto, preço, promoção e publicação de grupo e plano',()=>{
 let html='';const ctx={adm:{products:[{id:'p',title:'Mensal',regular:8999,promo:5000,promo_on:true,days:30,provider:'mp',enabled:true,group_ids:'["g"]'}]},esc:x=>String(x??''),field:(label,k,v)=>'<input name="'+k+'" value="'+v+'">',ck:(label,k,v)=>'<input type="checkbox" name="'+k+'" '+(v?'checked':'')+'>',dialog:(title,body)=>{html=body}};
 vm.createContext(ctx);vm.runInContext(file.slice(file.indexOf('function singlePlans('),file.indexOf('function readCover(')),ctx);
 ctx.editCover({id:'g',name:'VIP',listed:true,has_photo:false,card_description:'Teste'});
 for(const f of ['group_name','photo','description','listed','regular','promo','days','promo_on','provider','plan_enabled'])assert.ok(html.includes('name="'+f+'"'),f);
 assert.match(html,/value="89.99"/);assert.match(html,/value="50.00"/);assert.match(html,/Salvar VIP/);
 const nav=readFileSync(new URL('../public/adm/index.html',import.meta.url),'utf8');assert.doesNotMatch(nav,/data-id="ofertas"/);assert.match(nav,/Grupos, capas e preços/);
});
test('V198 compressão de imagem escolhe JPEG e preserva a composição',async()=>{
 const fake='data:image/jpeg;base64,AAAA',draw=[];
 class FileReader {readAsDataURL(){this.result='data:image/png;base64,AAAA';this.onload()}}
 class Image {set src(v){this.naturalWidth=1000;this.naturalHeight=1000;this.onload()}}
 const ctx={FileReader,Image,document:{createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},drawImage(...args){draw.push(args)}}),toDataURL:type=>{assert.equal(type,'image/jpeg');return fake}})}};
 vm.createContext(ctx);vm.runInContext(file.slice(file.indexOf('function readCover('),file.indexOf('let coverPending=')),ctx);
 assert.equal(await ctx.compressCover({name:'grupo.png',type:'image/png',size:1000}),fake);assert.equal(draw[0][3],450);assert.equal(draw[0][4],450);
});
