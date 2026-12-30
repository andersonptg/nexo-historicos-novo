// NEXO V246: the color and its number are one inseparable reference.
// The probabilities are never inflated or renormalized for display.
const EPS=1e-10, sum=a=>a.reduce((a,b)=>a+b,0);
export const color246=n=>n===0?2:n<=7?0:1;
export function distribution246(d){
 if(!d||!Array.isArray(d.numbers)||d.numbers.length!==15||!d.numbers.every(p=>Number.isFinite(p)&&p>=0&&p<=1)||Math.abs(sum(d.numbers)-1)>1e-6||!Number.isSafeInteger(d.support)||d.support<1)return null;
 const p=d.numbers,cs=[sum(p.slice(1,8)),sum(p.slice(8)),p[0]];
 if(!Array.isArray(d.colors)||d.colors.length!==3||d.colors.some((x,i)=>!Number.isFinite(x)||Math.abs(x-cs[i])>1e-6))return null;
 return {numbers:p,colors:cs};
}
export function colorReference246(r){
 const l=r?.learner243,v=l?.color,d=distribution246(l?.distribution),h=r?.head;
 if(!v||![0,1].includes(v.target)||!d||!h||!Number.isInteger(h.number)||h.number<0||h.number>14)return null;
 const cs=d.colors;
 if(cs[v.target]<=cs[1-v.target]+EPS||cs[v.target]<=cs[2]+EPS||!Number.isFinite(v.estimate)||Math.abs(v.estimate-cs[v.target])>1e-6)return null;
 const seq=v.sequence;if(!Array.isArray(seq)||!seq.length||seq.length>64||seq.at(-1)!==h.number||seq.some(n=>!Number.isInteger(n)||n<0||n>14))return null;
 const ranked=d.numbers.map((estimate,number)=>({number,estimate})).filter(x=>color246(x.number)===v.target).sort((a,b)=>b.estimate-a.estimate);
 const nextNumber=ranked[0].estimate-ranked[1].estimate>EPS?ranked[0]:null;
 return {target:v.target,estimate:cs[v.target],number:nextNumber?.number??null,numberEstimate:nextNumber?.estimate??null,numberValidated:!!nextNumber&&l.number?.target===nextNumber.number&&l.number.validated===true,validated:v.validated===true,sequence:seq.slice(),method:v.method,model:v,window:false};
}
export function reference246(r,mode='auto'){
 if(mode==='color')return colorReference246(r);
 const l=r?.learner243,v=l?.white,w=r?.boundary244?.window;
 const window=!!w&&Number.isInteger(w.elapsed)&&w.elapsed>=0&&w.elapsed<3;
 if(mode==='white'||window||v?.validated===true){
  const d=distribution246(l?.distribution);
  if(!d||(!window&&(!v||v.target!==0)))return null;
  // The open white window is a separate observation, never its cumulative
  // rate substituted for the next-round rate. Both UI positions use this mode.
  return {target:2,estimate:d.colors[2],number:0,numberEstimate:d.numbers[0],numberValidated:!window&&v?.validated===true,validated:!window&&v?.validated===true,sequence:v?.sequence||r.tail||[],method:window?'Janela observada após o 11':v?.method,model:window?null:v,window,house:window?w.elapsed+1:null};
 }
 return colorReference246(r);
}
// Track actual selected Cores candidate, not the former globally leading number.
// Only count snapshots issued by this release, observed in an unbroken next round.
export function auditReference246(previous,result){
 const old=previous?.result?.audit246,blank=()=>({n:0,hit:0});
 const a={color:{...blank(),...old?.color},number:{...blank(),...old?.number},recent:Array.isArray(old?.recent)?old.recent.slice(-59):[],last:null};
 const p=previous?.result?.head,h=result?.head,t=result?.tracking?.parts?.at(-1);
 if(p&&h&&p.seq===h.seq)return old||a;
 if(previous?.referenceVersion!==246||!p||!h||h.seq!==p.seq+1||!Number.isFinite(p.minute_epoch)||!Number.isFinite(h.minute_epoch)||h.minute_epoch<p.minute_epoch||h.minute_epoch-p.minute_epoch>120||!t||!Array.isArray(t.a)||t.seq>p.seq||t.seq+t.a.length-1!==h.seq||t.a[p.seq-t.seq]!==p.number||t.a.at(-1)!==h.number)return a;
 const ref=colorReference246(previous.result);if(!ref)return a;
 const entry={source:p.seq,actual:h.number,expectedColor:ref.target,expectedNumber:ref.number,color:color246(h.number)===ref.target,number:ref.number===null?null:h.number===ref.number};
 a.color.n++;a.color.hit+=+entry.color;
 if(entry.number!==null){a.number.n++;a.number.hit+=+entry.number;}
 a.last=entry;a.recent.push(entry);return a;
}
