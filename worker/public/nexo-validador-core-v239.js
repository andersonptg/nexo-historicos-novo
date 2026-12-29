// Consultas do arquivo confirmado. Sem previsão, sem sinal e sem alteração do histórico.
const ALPH='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const color239=n=>n===0?2:n<=7?0:1;
export const horizon239=gale=>[0,1,2].includes(Number(gale))?Number(gale)+1:1;
export function decodeDay239(doc,gaps=[]){
 const cut=new Set(gaps),parts=[];let prevSeq=0;
 if(!doc||!Array.isArray(doc.runs)||!/^\d{4}-\d{2}-\d{2}$/.test(doc.day))throw Error('Arquivo inválido');
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const timeParts=t=>Object.fromEntries(fmt.formatToParts(new Date(t*1000)).map(x=>[x.type,x.value]));
 for(const r of doc.runs){
  if(!Number.isSafeInteger(r.seq)||r.seq<=prevSeq||!Number.isSafeInteger(r.first)||!Number.isSafeInteger(r.last)||!/^\w+$/.test(r.t)||r.t.length!==r.n?.length||r.t[0]!=='0'||!/^[0-9a-e]+$/.test(r.n))throw Error('Trecho inválido');
  let t=r.first,part=[],oldMinute=null,local=null;
  for(let i=0;i<r.n.length;i++){
   const dt=ALPH.indexOf(r.t[i]);if(dt<0||dt>60)throw Error('Intervalo inválido');t+=dt;
   if(Math.floor(t/60)!==oldMinute){local=timeParts(t);oldMinute=Math.floor(t/60);}
   if(`${local.year}-${local.month}-${local.day}`!==doc.day)throw Error('Dia incompatível');
   const seq=r.seq+i;part.push({n:parseInt(r.n[i],16),m:Number(local.hour)*60+Number(local.minute),seq});
   if(cut.has(seq)||i===r.n.length-1){parts.push(part);part=[];}
  }
  if(t!==r.last)throw Error('Fim do trecho incompatível');prevSeq=r.seq+r.n.length-1;
 }
 return parts;
}
export function range239(parts,from,to){return parts.map(p=>p.filter(x=>x.m>=from&&x.m<=to)).filter(p=>p.length);}
export function patterns239(parts,{kind='number',length=3,gale=0}={}){
 const h=horizon239(gale),isColor=kind.includes('color'),mirror=kind.includes('mirror'),map=new Map(),lens=length===0?[2,3,4,5,6,7,8]:[length];
 for(const part of parts)for(const len of lens){if(!Number.isInteger(len)||len<1||len>8)continue;for(let i=len-1;i<part.length;i++){
  const actual=part.slice(i-len+1,i+1),vals=actual.map(x=>isColor?color239(x.n):x.n),f=vals.join(','),rev=vals.slice().reverse().join(','),back=mirror&&rev<f,key=len+':'+(back?rev:f);let v=map.get(key);
  if(!v){v={key,vals:back?vals.slice().reverse():vals,len,isColor,orient:[0,0],occ:[],next:[0,0,0],num:Array(15).fill(0),eligible:0,eligible3:0,white:Array(h).fill(0),h};map.set(key,v);}
  v.orient[back?1:0]++;const next=part.slice(i+1,i+1+h);v.occ.push({actual,next,end:part[i].m});
  // Só uma janela completa entra no denominador: não cruza dias, limites nem lacunas.
  if(next.length===h){v.eligible++;v.eligible3++;let w=false;const cs=new Set(),ns=new Set();next.forEach((x,j)=>{cs.add(color239(x.n));ns.add(x.n);w||=x.n===0;v.white[j]+=+w;});for(const c of cs)v.next[c]++;for(const n of ns)v.num[n]++;}
 }}
 return [...map.values()].filter(v=>v.occ.length>=2&&(!mirror||(v.orient[0]&&v.orient[1]))).sort((a,b)=>b.occ.length-a.occ.length||b.len-a.len||a.key.localeCompare(b.key));
}
export function stoneStats239(days,number,from=0,to=1439){
 if(!Number.isInteger(number)||number<0||number>14)throw Error('Número inválido');const range=()=>({total:0,hits:0});const hours=Array.from({length:24},range),minutes=Array.from({length:60},range),clock=Array.from({length:1440},range),dates=[],occ=[];let total=0,hits=0;
 for(const {day,parts} of days){let d={day,total:0,hits:0};for(const p of parts)for(const x of p){if(x.m<from||x.m>to)continue;const ok=x.n===number;d.total++;total++;for(const q of [hours[Math.floor(x.m/60)],minutes[x.m%60],clock[x.m]]){q.total++;q.hits+=+ok;}if(ok){hits++;d.hits++;occ.push({day,...x});}}dates.push(d);}
 return {number,total,hits,hours,minutes,clock,dates,occ};
}
export function cycles239(parts,gale,target=0){const h=horizon239(gale),hits=Array(h).fill(0);let total=0;for(const part of parts)for(let i=0;i+h<=part.length;i+=h){total++;let ok=false;for(let j=0;j<h;j++){ok||=part[i+j].n===target;hits[j]+=+ok;}}return {h,total,hits};}
