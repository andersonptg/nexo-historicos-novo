/* NEXO V17 pattern mining (historical only). Browser and Node VM compatible. */
(function(root){
 'use strict';
 const VALID=new Set(['red','black','white']);
 const patternName=t=>t.startsWith('n:')?({red:'🔴',black:'⚫',white:'⚪'}[colorOf(Number(t.slice(2)))]+t.slice(2)):({red:'🔴',black:'⚫',white:'⚪'}[t]||'?');
 function colorOf(n){return n===0?'white':n>=1&&n<=7?'red':'black'}
 function normalize(raw){const arr=[],seen=new Set();for(const v of raw){const n=Number(v.number),ts=Number(v.minute_epoch),seq=Number(v.seq);if(!Number.isInteger(n)||n<0||n>14||!Number.isSafeInteger(ts)||ts<1)continue;const c=colorOf(n);if(v.color!==c)continue;const key=String(v.id||'')||`${seq}:${ts}:${n}`;if(seen.has(key))continue;seen.add(key);arr.push({number:n,color:c,minute_epoch:ts,seq:Number.isSafeInteger(seq)&&seq>0?seq:null,id:key});}
  arr.sort((a,b)=>a.minute_epoch-b.minute_epoch||(a.seq||0)-(b.seq||0));return arr}
 function consecutive(a,b){if(!a||!b||b.minute_epoch<a.minute_epoch||b.minute_epoch-a.minute_epoch>180)return false;if(a.seq&&b.seq&&b.seq!==a.seq+1)return false;return true}
 function variants(rows){const base=rows.map(r=>r.color),out=[base];out.push(rows.map(r=>'n:'+r.number));for(let j=0;j<base.length;j++){const mix=base.slice();mix[j]='n:'+rows[j].number;out.push(mix)}return out}
 function mine(raw,{minHits=5,maxLength=7,minLength=2,maxRecords=120000}={}){
  if(!Number.isInteger(minHits)||minHits<1||minHits>100000)throw Error('Número de acertos inválido');
  maxLength=Math.max(2,Math.min(7,Number(maxLength)||7));minLength=Math.max(2,Math.min(maxLength,Number(minLength)||2));
  const all=normalize(raw),truncated=all.length>maxRecords,rows=truncated?all.slice(-maxRecords):all;
  const hits=new Map(),lenTotal=rows.length;
  for(let i=0;i<lenTotal-minLength-1;i++){
   let contiguous=true;
   for(let L=minLength;L<=maxLength&&i+L+1<lenTotal;L++){
    for(let j=(L===minLength?1:L+1);j<=L+1;j++)if(!consecutive(rows[i+j-1],rows[i+j]))contiguous=false;
    if(!contiguous)break;
    const seqRows=rows.slice(i,i+L);const a=rows[i+L],b=rows[i+L+1];
    if(!a||!b)continue;
    const patterns=variants(seqRows);const keys=new Set();
    for(const tokens of patterns){const key=tokens.join(',');if(keys.has(key))continue;keys.add(key);
     for(const target of VALID){const k=key+'|'+target;let st=hits.get(k);if(!st){st={tokens,target,total:0,first:0,second:0,fail:0,lastAt:0};hits.set(k,st)}
      st.total++;if(a.color===target)st.first++;else if(b.color===target)st.second++;else st.fail++;
      st.lastAt=Math.max(st.lastAt,rows[i+L-1].minute_epoch);
     }
    }
   }
  }
  const items=[...hits.values()].filter(x=>x.first+x.second>=minHits&&x.fail===0).map(x=>({...x,accuracy:(x.first+x.second)/x.total,pattern:x.tokens.map(patternName).join(' → '),hits:x.first+x.second}));
  items.sort((a,b)=>b.hits-a.hits||a.tokens.length-b.tokens.length||a.pattern.localeCompare(b.pattern));
  return {items,records:rows.length,available:all.length,truncated,candidates:hits.size,notes:'100% significa somente ausência de falhas nas ocorrências observadas; não prevê a próxima rodada.'};
 }
 root.NEXO_V17_PATTERN={mine,normalize,colorOf};
})(typeof window!=='undefined'?window:globalThis);

/* NEXO V189 — weekly recurrence extension of the existing V17 analyzer.
   Exact repeats use compressed suffix-array intervals, with no fixed length limit.
   Mixed variants are closed occurrence groups, equivalent masks grouped once. */
(function(root){
'use strict';
const core=root.NEXO_V17_PATTERN;
const color=n=>n===0?'white':n<=7?'red':'black';
const code=n=>n===0?0:n<=7?1:2;
const codeColor=['white','red','black'];
const nextToken=t=>t.startsWith('n:')?Number(t.slice(2)):t;
function stream(raw,kind){
 const vals=[],refs=[],rows=[];let previous=null,separator=16;
 for(const r of raw){
  if(!Array.isArray(r)||r.length<3||!Number.isSafeInteger(r[0])||r[0]<1||!Number.isInteger(r[1])||r[1]<0||r[1]>14||!Number.isSafeInteger(r[2]))throw Error('Registro semanal inválido');
  if(previous&&(r[0]<=previous[0]))throw Error('Ordem semanal inválida');
  if(previous&&(r[3]||r[0]!==previous[0]+1||r[2]<previous[2])){vals.push(separator++);refs.push(-1);}
  refs.push(rows.length);rows.push(r);vals.push(kind==='numbers'?r[1]:code(r[1]));previous=r;
 }
 return {kind,vals:Int32Array.from(vals),refs:Int32Array.from(refs),rows};
}
function suffixArray(vals){
 const n=vals.length,sa=Int32Array.from({length:n},(_,i)=>i);let rank=Int32Array.from(vals),next=new Int32Array(n);
 for(let k=1;k<n;k*=2){
  sa.sort((a,b)=>rank[a]-rank[b]||(a+k<n?rank[a+k]:-1)-(b+k<n?rank[b+k]:-1));
  next[sa[0]]=0;
  for(let i=1;i<n;i++){const a=sa[i-1],b=sa[i];next[b]=next[a]+(rank[a]!==rank[b]||(a+k<n?rank[a+k]:-1)!==(b+k<n?rank[b+k]:-1)?1:0);}
  [rank,next]=[next,rank];if(rank[sa[n-1]]===n-1)break;
 }
 return sa;
}
function lcpArray(vals,sa){
 const n=sa.length,rank=new Int32Array(n),out=new Int32Array(n);
 for(let i=0;i<n;i++)rank[sa[i]]=i;
 let h=0;
 for(let pos=0;pos<n;pos++){
  const k=rank[pos];if(!k){h=0;continue;}
  const p=sa[k-1];while(pos+h<n&&p+h<n&&vals[pos+h]===vals[p+h])h++;
  out[k]=h;if(h)h--;
 }
 return out;
}
function build(raw,kind){
 const s=stream(raw,kind);s.sa=suffixArray(s.vals);const lcp=lcpArray(s.vals,s.sa),stack=[],families=[];
 for(let i=1;i<=s.sa.length;i++){
  const h=i<s.sa.length?lcp[i]:0;let left=i-1;
  while(stack.length&&stack.at(-1).depth>h){
   const a=stack.pop(),parent=Math.max(h,stack.at(-1)?.depth||0);
   families.push({kind,index:families.length,lo:parent+1,hi:a.depth,left:a.left,right:i-1,count:i-a.left});
   left=a.left;
  }
  if(h>(stack.at(-1)?.depth||0))stack.push({depth:h,left});
 }
 s.families=families;return s;
}
function positions(index,family){return family.starts||index.sa.subarray(family.left,family.right+1);}
function numeric(index,pos){const r=index.refs[pos];return r>=0?index.rows[r][1]:null;}
function tokensAt(index,family,len,offset=0,limit=len){
 if(family.tokens)return family.tokens.slice(offset,offset+limit);
 const start=index.sa[family.left],out=[];
 for(let j=offset;j<Math.min(len,offset+limit);j++)out.push(family.kind==='numbers'?'n:'+index.vals[start+j]:codeColor[index.vals[start+j]]);
 return out;
}
// V189B: retain the concrete historical stones, not invented numbers for color masks.
function realNumbers(index,pos,len,offset=0,limit=100){
 const out=[];
 for(let j=offset;j<Math.min(len,offset+limit);j++)out.push(numeric(index,pos+j));
 return out;
}
function earliest(index,family){
 let first=Infinity;
 for(const p of positions(index,family))if(p<first)first=p;
 return first;
}
function detailCounts(index,family,len){
 const byNumber=Array(15).fill(0);let missing=0;
 for(const pos of positions(index,family)){
  const v=numeric(index,pos+len);
  if(v===null||v===undefined)missing++;else byNumber[v]++;
 }
 const confirmed=family.count-missing;
 return {confirmed,missing,byNumber,byColor:{white:byNumber[0],red:byNumber.slice(1,8).reduce((a,b)=>a+b,0),black:byNumber.slice(8).reduce((a,b)=>a+b,0)}};
}
function mixedScan(colors,min,lenFilter,{budget=14000000,maxGroups=50000,onProgress=()=>{}}={}){
 const result=[];let work=0,visited=0,partial=false;
 const families=[...colors.families].filter(f=>f.count>=min).sort((a,b)=>b.count-a.count||a.lo-b.lo);
 outer:for(const family of families){
  const lo=lenFilter||family.lo,hi=lenFilter||family.hi;if(lo<family.lo||hi>family.hi)continue;
  for(let len=lo;len<=hi;len++){
   if(len<2)continue;
   const initial=Array.from(positions(colors,family)).sort((a,b)=>a-b);
   const todo=[initial],seen=new Set([initial.join(',')]);
   while(todo.length){
    const group=todo.pop();visited++;
    work+=group.length*len;
    if(work>budget||visited>maxGroups){partial=true;break outer;}
    const tokens=[],subsets=[];let exact=0,variable=0;
    for(let j=0;j<len;j++){
     const groups=new Map();
     for(const pos of group){const n=numeric(colors,pos+j);let sub=groups.get(n);if(!sub){sub=[];groups.set(n,sub);}sub.push(pos);}
     if(groups.size===1){const n=groups.keys().next().value;if(n===0){tokens.push('white');}else{tokens.push('n:'+n);exact++;}}
     else{
      variable++;tokens.push(color(numeric(colors,group[0]+j)));
      for(const subset of groups.values())if(subset.length>=min)subsets.push(subset);
     }
    }
    // Pure color and pure number patterns already have their own exact index.
    if(exact&&variable){result.push({kind:'mixed',index:result.length,lo:len,hi:len,count:group.length,tokens,starts:group});}
    for(const sub of subsets){const key=sub.join(',');if(!seen.has(key)){seen.add(key);todo.push(sub);}}
    if(visited%1000===0)onProgress({visited,mixed:result.length});
   }
  }
 }
 return {items:result,partial,visited};
}
function parseTokens(str){
 const terms=String(str||'').trim().split(/[\s,;→]+/).filter(Boolean);
 const names={l:'red',laranja:'red',vermelho:'red',red:'red',p:'black',preto:'black',black:'black',b:'white',branco:'white',white:'white'};
 if(!terms.length)throw Error('Informe uma sequência.');
 return terms.map(s=>{let t=s.toLowerCase();if(/^(?:n:)?(?:[0-9]|1[0-4])$/.test(t))return 'n:'+Number(t.replace('n:',''));if(Object.hasOwn(names,t))return names[t];throw Error('Pedra inválida: '+s.slice(0,30));});
}
class Weekly189{
 constructor(rows){this.rows=rows;this.numberIndex=build(rows,'numbers');this.colorIndex=build(rows,'colors');this.current=[];this.lookup=new Map();this.total=0;this.partial=false;}
 indexFor(f){return f.kind==='numbers'||f.kind==='custom'?this.numberIndex:this.colorIndex;}
 search({type='all',length=0,min=2,custom='',budget,maxGroups,onProgress}={}){
  if(!['all','numbers','colors','mixed'].includes(type)||!Number.isSafeInteger(length)||length<0||!Number.isSafeInteger(min)||min<2)throw Error('Filtro inválido');
  this.current=[];this.lookup=new Map();this.partial=false;this.mixedVisited=0;
  const add=(f)=>{const lo=length||f.lo,hi=length||f.hi;if(f.count<min||lo<f.lo||hi>f.hi)return;this.current.push({...f,lo,hi});};
  if(custom.trim()){
   const tokens=parseTokens(custom),starts=[],idx=this.numberIndex;
   for(let p=0;p+tokens.length<=idx.refs.length;p++){
    if(idx.refs[p]<0||idx.refs[p+tokens.length-1]<0)continue;
    let ok=true;for(let j=0;j<tokens.length;j++){const n=numeric(idx,p+j),t=nextToken(tokens[j]);if(n===null||(typeof t==='number'?t!==n:t!==color(n))){ok=false;break;}}
    if(ok)starts.push(p);
   }
   if(starts.length>=min)this.current.push({kind:'custom',index:0,count:starts.length,lo:tokens.length,hi:tokens.length,tokens,starts});
  }else{
   if(type==='all'||type==='numbers')for(const f of this.numberIndex.families)add(f);
   if(type==='all'||type==='colors')for(const f of this.colorIndex.families)add(f);
   if(type==='all'||type==='mixed'){
    const mixed=mixedScan(this.colorIndex,min,length,{budget,maxGroups,onProgress});
    for(const f of mixed.items)add(f);this.partial=mixed.partial;this.mixedVisited=mixed.visited;
   }
  }
  this.current.sort((a,b)=>b.count-a.count||a.lo-b.lo||a.kind.localeCompare(b.kind)||a.index-b.index);
  this.total=0;
  for(const f of this.current){const key=f.kind+':'+f.index;this.lookup.set(key,f);this.total+=f.hi-f.lo+1;}
  return {total:this.total,mixedPartial:this.partial,mixedVisited:this.mixedVisited};
 }
 resolve(id){
  const str=String(id),j=str.lastIndexOf(':'),f=this.lookup.get(str.slice(0,j)),len=Number(str.slice(j+1));
  if(!f||!Number.isSafeInteger(len)||len<f.lo||len>f.hi)throw Error('Padrão indisponível');return {f,len,index:this.indexFor(f)};
 }
 row(f,len){
  const idx=this.indexFor(f),id=f.kind+':'+f.index+':'+len,tokens=tokensAt(idx,f,len,0,Math.min(18,len));
  const firstPos=earliest(idx,f),sample=realNumbers(idx,firstPos,len),sampleRules=tokensAt(idx,f,len,0,100);
  return {id,kind:f.kind,length:len,tokens,count:f.count,moreTokens:len>18,sample,sampleRules,sampleDate:idx.rows[idx.refs[firstPos]][2],...detailCounts(idx,f,len)};
 }
 page(offset=0,limit=12){
  offset=Math.max(0,Math.floor(offset));limit=Math.min(30,Math.max(1,Math.floor(limit)));const items=[];let skip=offset;
  for(const f of this.current){const qty=f.hi-f.lo+1;if(skip>=qty){skip-=qty;continue;}
   for(let len=f.lo+skip;len<=f.hi&&items.length<limit;len++)items.push(this.row(f,len));
   skip=0;if(items.length>=limit)break;
  }
  return {items,total:this.total,offset,limit,mixedPartial:this.partial,mixedVisited:this.mixedVisited};
 }
 detail(id,offset=0,limit=20,tokenOffset=0){
  const {f,len,index}=this.resolve(id),starts=Array.from(positions(index,f)).sort((a,b)=>a-b);
  offset=Math.max(0,Math.floor(offset));limit=Math.min(50,Math.max(1,Math.floor(limit)));tokenOffset=Math.max(0,Math.floor(tokenOffset));
  const entries=starts.slice(offset,offset+limit).map(pos=>{
   const first=index.rows[index.refs[pos]],last=index.rows[index.refs[pos+len-1]],nr=index.refs[pos+len],next=nr>=0?index.rows[nr]:null;
   return {firstSeq:first[0],lastSeq:last[0],start:first[2],end:last[2],numbers:realNumbers(index,pos,len,tokenOffset),next:next?{seq:next[0],number:next[1],minute_epoch:next[2]}:null};
  });
  return {...this.row(f,len),tokenOffset,tokenChunk:tokensAt(index,f,len,tokenOffset,100),sampleChunk:realNumbers(index,starts[0],len,tokenOffset),offset,limit,entries};
 }
}
core.Weekly189=Weekly189;core.parseWeeklyTokens=parseTokens;core.weeklySuffix=suffixArray;
})(typeof window!=='undefined'?window:globalThis);
