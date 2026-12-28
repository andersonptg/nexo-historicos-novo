// Optional persistent cache for PUBLIC, revisioned closed-day archives only.
// Never used for the current day or for bot credentials. A failure is a miss.
const NAME='nexo-analysis-v232-public-archive';
const route='/api/analytics-v221/day?day=';
function within(p,ms=400){
 let timer;return Promise.race([Promise.resolve(p),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ms);})]).catch(()=>null).finally(()=>clearTimeout(timer));
}
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
export function validDay232(d,day,rev){
 return d?.day===day&&d.revision===rev&&typeof rev==='string'&&rev.length>0&&Number.isSafeInteger(d.total)&&Array.isArray(d.runs)&&d.runs.every(r=>Number.isSafeInteger(r.seq)&&Number.isSafeInteger(r.first)&&Number.isSafeInteger(r.last)&&typeof r.n==='string'&&/^[0-9a-e]+$/.test(r.n)&&typeof r.t==='string'&&r.t.length===r.n.length&&r.t[0]==='0')&&d.runs.reduce((n,r)=>n+r.n.length,0)===d.total;
}
export function makePublicCache232(storage=globalThis.caches){
 let pending=null;
 const open=()=>pending??=within(Promise.resolve().then(()=>storage?.open(NAME)));
 return {
  async read(day,rev){
   if(!date(day)||typeof rev!=='string'||!rev)return null;
   try{const c=await open();if(!c)return null;const response=await within(c.match(route+day));if(!response?.ok)return null;
    const d=await within(response.json());return validDay232(d,day,rev)?d:null;
   }catch{return null;}
  },
  async write(doc){
   if(!date(doc?.day)||!validDay232(doc,doc.day,doc.revision))return;
   try{const c=await open();if(c)await within(c.put(route+doc.day,new Response(JSON.stringify(doc),{headers:{'Content-Type':'application/json'}})));}catch{}
  },
  async clear(){try{await within(storage?.delete(NAME));}catch{}pending=null;}
 };
}
