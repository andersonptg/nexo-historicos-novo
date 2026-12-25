// NEXO V207: exact repetitions and reversed sequences, by number and colour.
// A Z-function computes every suffix length in linear time per method; no
// registered strategies, quadratic suffix enumeration, or arbitrary length cap.
export const GAP207=255;
const DELIM=254,CHUNK=8192;
export const MIN_MATCH207=10;
const names=['red','black','white'];
export const methodLabels207={number:'Repetição · números',numberMirror:'Espelhamento · números',color:'Repetição · cores',colorMirror:'Espelhamento · cores'};
const toColor=n=>n===GAP207?GAP207:n===0?2:n<=7?0:1;
const cache=new WeakMap();
const key=(generation,i)=>'nexo-v207-stat/corpus/'+generation+'/'+String(i).padStart(8,'0');
const emptyBytes=()=>new Uint8Array(CHUNK);
export function newCorpus207(){return {generation:crypto.randomUUID(),corpusLength:0,runLength:0,corpus:emptyBytes(),savedLength:0};}
export function append207(s,n,breakBefore=false){
 const extra=(breakBefore&&s.corpusLength&&s.corpus[s.corpusLength-1]!==GAP207)?2:1;
 const required=s.corpusLength+extra;
 if(required>s.corpus.length){const next=new Uint8Array(Math.max(required,s.corpus.length*2));next.set(s.corpus);s.corpus=next;}
 if(breakBefore){if(extra===2)s.corpus[s.corpusLength++]=GAP207;s.runLength=0;}
 s.corpus[s.corpusLength++]=n;s.runLength++;
}
export async function hydrate207(storage,meta){
 const found=cache.get(storage);
 if(found&&found.generation===meta.generation&&found.corpusLength===meta.corpusLength){
  return {...meta,corpus:found.corpus,savedLength:meta.corpusLength};
 }
 const n=meta.corpusLength;
 if(!Number.isSafeInteger(n)||n<0||!meta.generation)throw Error('Índice de sequências inválido; reindexação necessária.');
 let capacity=CHUNK;while(capacity<n)capacity*=2;
 const corpus=new Uint8Array(capacity);
 const chunks=Math.ceil(n/CHUNK);
 for(let at=0;at<chunks;at+=16){
  const data=await Promise.all(Array.from({length:Math.min(16,chunks-at)},(_,j)=>storage.get(key(meta.generation,at+j))));
  data.forEach((part,j)=>{const i=at+j,expected=Math.min(CHUNK,n-i*CHUNK);
   if(!(part instanceof Uint8Array)||part.length!==expected)throw Error('Parte do índice ausente; reindexação necessária.');
   corpus.set(part,i*CHUNK);
  });
 }
 cache.set(storage,{generation:meta.generation,corpusLength:n,corpus});
 return {...meta,corpus,savedLength:n};
}
export async function persist207(storage,metaKey,s){
 const {corpus,savedLength,...meta}=s;
 const start=Math.floor(savedLength/CHUNK),end=Math.ceil(s.corpusLength/CHUNK);
 // Both payload and metadata are committed in one DO transaction; only the
 // partially filled last chunk and newly appended chunks need writing.
 const write=async tx=>{
  if(s.corpusLength!==savedLength)for(let i=start;i<end;i++)await tx.put(key(s.generation,i),corpus.slice(i*CHUNK,Math.min(s.corpusLength,(i+1)*CHUNK)));
  await tx.put(metaKey,meta);
 };
 if(typeof storage.transaction==='function')await storage.transaction(write);else await write(storage);
 s.savedLength=s.corpusLength;
 cache.set(storage,{generation:s.generation,corpusLength:s.corpusLength,corpus});
}
function zFunction(a){
 const z=new Uint32Array(a.length);let left=0,right=0;
 for(let i=1;i<a.length;i++){
  let k=i<right?Math.min(right-i,z[i-left]):0;
  while(i+k<a.length&&a[k]===a[i+k])k++;
  z[i]=k;if(i+k>right){left=i;right=i+k;}
 }
 return z;
}
const getColors=counts=>{const total=counts[0]+counts[1]+counts[2];return names.map((color,i)=>({color,count:counts[i],percentage:total?100*counts[i]/total:null}));};
// Wilson lower bound is only a heuristic for comparing observed proportions,
// not a validated win probability. Overlapping patterns can be correlated.
function lowerBound(k,n){
 if(!n)return 0;const z=1.96,p=k/n,z2=z*z;
 return (p+z2/(2*n)-z*Math.sqrt((p*(1-p)+z2/(4*n))/n))/(1+z2/n);
}
function summarize(counts,length,min){
 const total=counts[0]+counts[1]+counts[2];
 const rank=[0,1,2].sort((a,b)=>counts[b]-counts[a]);
 const leader=total&&counts[rank[0]]>counts[rank[1]]?names[rank[0]]:null;
 return {length,total,colors:getColors(counts),leader,target:total>=min?leader:null,score:leader?lowerBound(counts[rank[0]],total):0};
}
// Counts all length-k suffixes ending at the most recent confirmed stone.
// Forward: from an older matching occurrence, take its immediately following
// stone. Mirror: from an older reversed occurrence, take its preceding stone.
// In either case, the historical occurrence must finish BEFORE current head;
// exclude gaps, self matches, and missing outcomes.
export function method207(corpus,n,m,kind,mirror,min=MIN_MATCH207,minLength=2,maxEligibleLength=Infinity){
 if(n<3||m<2)return {method:kind+(mirror?'Mirror':''),observed:null,eligible:null};
 const project=kind==='color'?toColor:v=>v;
 const a=new Uint8Array(m+1+n);for(let k=0;k<m;k++)a[k]=project(corpus[n-1-k]);
 a[m]=DELIM;
 for(let k=0;k<n;k++)a[m+1+k]=project(corpus[mirror?k:n-1-k]);
 const z=zFunction(a),hist=new Uint32Array((m+1)*3);let longest=0;
 for(let k=0;k<n;k++){
  const j=mirror?k:n-1-k;
  if(mirror?j===0:j===n-1)continue;
  const following=corpus[mirror?j-1:j+1];
  if(following===GAP207)continue;
  // A mirrored occurrence ending on the current head is not historical.
  const len=Math.min(m,z[m+1+k],mirror?n-1-j:m);
  if(len<2)continue;
  hist[len*3+toColor(following)]++;
  if(len>longest)longest=len;
 }
 let observed=null,eligible=null;const totals=[0,0,0];
 for(let len=longest;len>=2;len--){
  for(let c=0;c<3;c++)totals[c]+=hist[len*3+c];
  if(!observed)observed=summarize(totals,len,min);
  if(len>=minLength&&len<=maxEligibleLength&&totals[0]+totals[1]+totals[2]>=min){
   const t=summarize(totals,len,min);
   if(t.target){eligible=t;break;}
  }
 }
 return {method:kind+(mirror?'Mirror':''),observed,eligible};
}
function preview(corpus,n,length,kind){
 // Matching uses the ENTIRE suffix. Preview length is capped for panel and
 // bounded persisted metadata; never truncate the calculation itself.
 const max=32,start=n-length,out=[];
 const color=kind.startsWith('color');
 const encode=v=>color?names[toColor(v)]:v;
 if(length<=max){for(let i=start;i<n;i++)out.push(encode(corpus[i]));}
 else{for(let i=start;i<start+16;i++)out.push(encode(corpus[i]));out.push('…');for(let i=n-16;i<n;i++)out.push(encode(corpus[i]));}
 return out;
}
export function forecast207(s,min=MIN_MATCH207,minLength=2,maxEligibleLength=Infinity){
 const n=s.corpusLength,m=Math.min(s.runLength,Math.max(0,n-1));
 if(!s.corpus||m<2)return null;
 const methods=[method207(s.corpus,n,m,'number',false,min,minLength,maxEligibleLength),method207(s.corpus,n,m,'number',true,min,minLength,maxEligibleLength),method207(s.corpus,n,m,'color',false,min,minLength,maxEligibleLength),method207(s.corpus,n,m,'color',true,min,minLength,maxEligibleLength)];
 const candidates=methods.filter(v=>v.eligible).map(v=>({method:v.method,...v.eligible}));
 candidates.sort((a,b)=>b.score-a.score||b.length-a.length||b.total-a.total||a.method.localeCompare(b.method));
 const ranked=methods.filter(v=>v.observed).map(v=>({method:v.method,...v.observed})).sort((a,b)=>b.length-a.length||b.total-a.total||a.method.localeCompare(b.method));
 const best=candidates[0],fallback=ranked[0],chosen=best||fallback||{method:'number',length:2,total:0,colors:getColors([0,0,0]),target:null};
 const conflict=!!best&&candidates.some(c=>c.target!==best.target&&Math.abs(c.score-best.score)<1e-9);
 return {seq:s.lastSeq,sequence:preview(s.corpus,n,chosen.length,chosen.method),length:chosen.length,total:chosen.total,colors:chosen.colors,target:best&&!conflict?best.target:null,
  method:chosen.method,minimum:min,conflict,methods:methods.map(v=>({method:v.method,observedLength:v.observed?.length||0,observedTotal:v.observed?.total||0,eligibleLength:v.eligible?.length||0,total:v.eligible?.total||0,target:v.eligible?.target||null,colors:v.eligible?.colors||v.observed?.colors||null}))};
}
