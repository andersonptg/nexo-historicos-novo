import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {compact219} from '../worker/src/nexo-public-analytics-v219.js';
import {analyze222} from '../worker/public/nexo-analysis-core-v222.js';
import {visibleWhite222,advanceWhite222} from '../worker/public/nexo-analysis-white-v222.js';
const date=i=>new Date(Date.UTC(2026,10,18+i)).toISOString().slice(0,10);
const ts=(d,m)=>Date.parse(d+'T03:00:00Z')/1000+m*60;
const row=(seq,number,minute_epoch)=>({seq,number,color:number===0?'white':number<=7?'red':'black',minute_epoch});
function fixture({mirror=false,collapseTest=false,cut=false}={}){
 const days=[],gaps=[];let seq=1;
 for(let d=0;d<40;d++){
  const day=date(d),items=[];
  for(let h=0;h<24;h++){
   const m=h*60+(mirror?23:32),match=h%3===0;
   const a=[8,13,...(match?[2,3,3,12]:[8,9,10,13]),match&&!(collapseTest&&d>=32)?0:9,9,8,13,9,7,8,9,6,5];
   const first=seq;
   for(let i=0;i<a.length;i++)items.push(row(seq++,a[i],ts(day,m-2+Math.floor(i/2))));
   if(cut)gaps.push(first+7); // after both results in the target minute, before its boundary
   seq+=5;
  }
  days.push(compact219({game_id:'blitz-double',day,items},day,true));
 }
 const day=date(40),items=[2,3,3,12].map((n,i)=>row(seq+i,n,ts(day,14*60+31+Math.floor(i/2))));
 days.push(compact219({game_id:'blitz-double',day,items},day,true));return {days,gaps};
}
test('V222 selects a joint formation, existing Branco context and clock minute on training, validates it on later days',()=>{
 const f=fixture(),r=analyze222(f.days,f.gaps);assert.equal(r.version,222);const w=r.jointWhite.candidate;
 assert.ok(w?.validated);assert.equal(w.h,1);assert.equal(w.start,ts(date(40),14*60+33));assert.equal(w.end,w.start+60);assert.ok(w.contexts.length);assert.ok(w.train.n>=30);assert.ok(w.test.n>=20);assert.ok(w.test.days>=4);assert.ok(w.test.k<=w.test.n);assert.equal(w.seq,r.head.seq);assert.ok(w.mode==='minute'||w.mode==='clock');assert.ok(r.jointWhite.matchedConfigurations>0);
});
test('V222 supports real minute-digit mirroring and only fully observed target windows',()=>{
 const f=fixture({mirror:true}),r=analyze222(f.days,f.gaps),w=r.jointWhite.candidate;
 assert.ok(w?.validated);assert.match(w.mode,/mirror/);assert.equal(w.start,ts(date(40),14*60+33));
 const bad=fixture({mirror:true,cut:true}),x=analyze222(bad.days,bad.gaps);assert.ok(!x.jointWhite.candidate?.validated);
});
test('V222 held-out failure never selects a replacement using later dates',()=>{
 let f=fixture(),a=analyze222(f.days,f.gaps).jointWhite.candidate;
 f=fixture({collapseTest:true});const b=analyze222(f.days,f.gaps).jointWhite.candidate;
 assert.ok(a?.validated);assert.ok(b);assert.equal(b.validated,false);assert.equal(a.method,b.method);assert.equal(a.mode,b.mode);assert.equal(a.length,b.length);assert.equal(a.h,b.h);assert.deepEqual(a.train,b.train);
});
test('V222 time visibility only from 30 sec before the selected minute, expires at end, hides stale or wrong sequence',()=>{
 const f=fixture(),r=analyze222(f.days,f.gaps),w=r.jointWhite.candidate;
 assert.equal(visibleWhite222(r,w.start-31),false);assert.equal(visibleWhite222(r,w.start-30),true);
 assert.equal(visibleWhite222(r,w.start),true);assert.equal(visibleWhite222(r,w.start+29),true);assert.equal(visibleWhite222(r,w.start+31),false);assert.equal(visibleWhite222({...r,head:{...r.head,minute:w.start}},w.end-1),true);assert.equal(visibleWhite222({...r,head:{...r.head,minute:w.start}},w.end),false);
 assert.equal(visibleWhite222({...r,head:{...r.head,seq:r.head.seq+1}},w.start),false);
 assert.equal(visibleWhite222({...r,head:{...r.head,minute:w.start-151}},w.start),false);
 assert.equal(visibleWhite222({...r,jointWhite:{candidate:{...w,validated:false}}},w.start),false);
});
test('V222 pending anchor survives continuous new stones, closes on a white, a gap, correction or expiry',()=>{
 const f=fixture(),r=analyze222(f.days,f.gaps),w=r.jointWhite.candidate,d=f.days.at(-1),first=d.runs[0].seq;
 const now=w.start-30,initial=advanceWhite222(null,r,d,[],now);assert.ok(initial);assert.equal(initial.verifiedSeq,r.head.seq);
 const add=n=>compact219({game_id:'blitz-double',day:d.day,items:[2,3,3,12,n].map((x,i)=>row(first+i,x,ts(d.day,14*60+31+Math.floor(i/2))))},d.day,true);
 const next={...r,head:{seq:r.head.seq+1,number:9,minute:w.start},jointWhite:{candidate:null}};
 const carried=advanceWhite222(initial,next,add(9),[],w.start);assert.ok(carried);assert.equal(carried.seq,r.head.seq);assert.equal(carried.verifiedSeq,next.head.seq);assert.equal(visibleWhite222({...next,activeWhite:carried},w.start),true);
 assert.equal(advanceWhite222(initial,{...next,head:{...next.head,number:0}},add(0),[],w.start),null);
 assert.equal(advanceWhite222(initial,next,add(9),[r.head.seq],w.start),null);
 assert.equal(advanceWhite222(initial,next,add(9),[],w.end),null);
 const corrected=compact219({game_id:'blitz-double',day:d.day,items:[2,3,9,12,9].map((x,i)=>row(first+i,x,ts(d.day,14*60+31+Math.floor(i/2))))},d.day,true);
 assert.equal(advanceWhite222(initial,next,corrected,[],w.start),null);
});
test('V222 synthetic random archive: 98.4k real-format stones and all V221 configurations, no forced white minute',()=>{
 let seed=321,seq=1;const days=[];
 for(let i=0;i<41;i++){const day=date(i),items=[];for(let j=0;j<2400;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;items.push(row(seq++,seed%15,ts(day,Math.floor(j/2))));}days.push(compact219({game_id:'blitz-double',day,items},day,true));}
 const r=analyze222(days);assert.equal(r.rows,98400);assert.equal(r.configurations,8381);assert.ok(r.jointWhite.matchedConfigurations>=0);assert.ok(!r.jointWhite.candidate?.validated);assert.ok(r.color);
});
test('V222 DOM: main color prominence, number within color, conditional white minute, expired and pending hidden',()=>{
 const read=p=>readFileSync(new URL('../worker/public/'+p,import.meta.url),'utf8'),nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,innerHTML:'',textContent:'',classList:{toggle(){}},firstElementChild:{style:{}}});return nodes.get(id);};
 const list={},panel=get('nx219'),board={querySelector:()=>list};panel.nextElementSibling=list;panel.dataset={analyticsVersion:'222'};
 Object.assign(get('n67-history'),{dataset:{nexoGame:'blitz-double'},querySelector:()=>board});
 let worker,tick,now=ts(date(40),14*60+32)*1000;
 class Worker{constructor(src){assert.match(src,/worker-v222/);worker=this;}postMessage(){}}
 class MutationObserver{observe(){}}
 class Clock extends Date{static now(){return now;}}
 vm.runInNewContext(read('nexo-analysis-v219.js'),{document:{hidden:false,getElementById:get,addEventListener(){}},Worker,MutationObserver,Intl,Map,Math,Number,Array,Object,Date:Clock,setInterval(fn){tick=fn;return 1;},clearInterval(){}});
 const v={n:100,days:12,first:[8,22,3,3,3,3,3,3,6,6,6,14,7,7,6],hits:[[40,52,8],[63,72,11],[78,87,20],[85,94,27]]};
 const s={method:'color',length:4,sequence:[12,4,6,13],all:v,train:v,test:v,evidence:{train:v,test:v},target:1,validated:true,benchmark:.5};
 const head={seq:4,number:13,minute:now/1000},w={method:'color',length:4,sequence:s.sequence,seq:4,start:head.minute+60,end:head.minute+120,showFrom:head.minute+30,validated:true,test:{k:7,n:30},baseTest:{k:8,n:100},all:{k:20,n:100},contexts:['Cerco 4–X–11'],timeLabel:'Mesmo minuto da hora'};
 const r={version:222,head,rows:1000,days:21,tail:s.sequence,color:s,white:s,exact:null,modes:[s],labels:{color:'Cores idênticas'},from:date(0),to:date(40),split:date(32),limit:256,configurations:8381,matched:499,jointWhite:{candidate:w,matchedConfigurations:500}};
 worker.onmessage({data:{type:'analysis',result:r}});
 const h=get('nx219-color').innerHTML;assert.match(h,/CRITÉRIO HISTÓRICO ATENDIDO/);assert.match(h,/Preto<\/strong><b>52,0%/);assert.match(h,/a-feature-ring">11</);assert.doesNotMatch(h,/a-feature-ring">1<\/span/);assert.equal(get('nx219-white').hidden,true);
 now=(w.start-30)*1000;tick();assert.equal(get('nx219-white').hidden,false);assert.match(get('nx219-white-content').innerHTML,/14:33/);
 now=w.end*1000;tick();assert.equal(get('nx219-white').hidden,true);assert.equal(get('nx219-white-content').innerHTML,'');
 now=w.start*1000;worker.onmessage({data:{type:'pending'}});tick();assert.equal(get('nx219-white').hidden,true);assert.equal(get('nx219-body').hidden,true);
 worker.onmessage({data:{type:'analysis',result:{...r,color:{...s,validated:false},jointWhite:{candidate:{...w,validated:false}}}}});assert.match(get('nx219-color').innerHTML,/AGUARDANDO FORMAÇÃO/);assert.equal(get('nx219-white').hidden,true);
});
