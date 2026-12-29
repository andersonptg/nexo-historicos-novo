// V233: observed conditional white frequencies and transparent chronology.
// No arithmetic signature is interpreted as a rule of the game's RNG.
const color=n=>n===0?2:n<=7?0:1;
const mod=(a,b)=>((a%b)+b)%b;
const gcd=(a,b)=>b?gcd(b,a%b):a;
const ratio=(a,b)=>b?(a/gcd(a,b))*16+b/gcd(a,b):NaN;
const bucket=n=>n<=4?n:n<=8?5:n<=16?6:n<=32?7:n<=64?8:9;
const defs=[];
function add(id,label,group,k,fn,rev=false){defs.push({id,label,group,k,fn,rev});}
const encode=(a,i,k,base=15,reverse=false)=>{
 if(i+1<k)return NaN;let v=0;
 for(let j=0;j<k;j++){const n=a[i-(reverse?j:k-1-j)];v=v*base+(base===3?color(n):n);}return v;
};
const sum=(a,i,k)=>{if(i+1<k)return NaN;let v=0;for(let j=0;j<k;j++)v+=a[i-j];return v;};
// Fixed order by specificity, not by whichever sample happened to win.
for(const k of [3,2]){
 add('clock-num-'+k,'Mesmo HH:MM + '+k+' números','Horário',k,(a,m,i)=>m[i]*15**k+encode(a,i,k));
 add('clock-color-'+k,'Mesmo HH:MM + '+k+' cores','Horário',k,(a,m,i)=>m[i]*3**k+encode(a,i,k,3));
}
for(const k of [8,7,6,5,4,3,2]){
 add('num-'+k,k+' números idênticos','Sequência',k,(a,m,i,w,r)=>encode(a,i,k,15,r));
 add('num-mirror-'+k,k+' números em ordem inversa','Espelhamento',k,(a,m,i,w,r)=>encode(a,i,k,15,r),true);
 add('color-'+k,k+' cores idênticas','Sequência',k,(a,m,i,w,r)=>encode(a,i,k,3,r));
 add('color-mirror-'+k,k+' cores em ordem inversa','Espelhamento',k,(a,m,i,w,r)=>encode(a,i,k,3,r),true);
}
add('clock-last','Mesmo HH:MM e última pedra','Horário',1,(a,m,i)=>m[i]*15+a[i]);
add('minute-last2','Mesmo minuto da hora e dois números','Horário',2,(a,m,i)=>m[i]%60*225+encode(a,i,2));
add('minute-last','Mesmo minuto da hora e última pedra','Horário',1,(a,m,i)=>m[i]%60*15+a[i]);
for(const k of [2,3,4]){
 add('sum-'+k,'Soma de '+k+' pedras','Cálculo',k,(a,m,i)=>sum(a,i,k));
 add('mod-'+k,'Soma módulo 15 de '+k+' pedras','Cálculo',k,(a,m,i)=>mod(sum(a,i,k),15));
 add('minute-sum-'+k,'Minuto + soma de '+k+' pedras (módulo 60)','Cálculo',k,(a,m,i)=>mod(m[i]+sum(a,i,k),60));
}
add('diff','Diferença entre últimas duas pedras','Cálculo',2,(a,m,i)=>a[i]-a[i-1]);
add('abs','Diferença absoluta entre últimas duas pedras','Cálculo',2,(a,m,i)=>Math.abs(a[i]-a[i-1]));
add('ratio','Fração reduzida entre últimas duas pedras','Cálculo',2,(a,m,i)=>ratio(a[i],a[i-1]));
add('remainder','Resto da divisão entre últimas duas pedras','Cálculo',2,(a,m,i)=>a[i-1]?a[i]%a[i-1]:NaN);
add('product','Produto das últimas duas pedras','Cálculo',2,(a,m,i)=>a[i]*a[i-1]);
add('minute-stone','Minuto + número (módulo 60)','Cálculo',1,(a,m,i)=>mod(m[i]+a[i],60));
add('minute-reverse','Minuto invertido + número','Horário',1,(a,m,i,w,r)=>{const t=m[i]%60;return (r?(t%10)*10+Math.floor(t/10):t)*15+a[i];},true);
add('rhythm','Mesmo número e ritmo dos minutos','Horário',3,(a,m,i)=>a[i]*4+2*+(m[i]!==m[i-1])+ +(m[i-1]!==m[i-2]));
add('white-distance','Distância desde o branco anterior','Branco anterior',1,(a,m,i,w)=>w<0?NaN:bucket(i-w));
add('white-stone','Distância do branco + número atual','Branco anterior',1,(a,m,i,w)=>w<0?NaN:bucket(i-w)*15+a[i]);
add('white-color','Distância do branco + cor atual','Branco anterior',1,(a,m,i,w)=>w<0?NaN:bucket(i-w)*3+color(a[i]));
add('white-timegap','Minutos desde o branco anterior','Branco anterior',1,(a,m,i,w)=>w<0?NaN:bucket(m[i]-m[w]));
add('white-min-sum','Soma do minuto do branco e minuto atual (módulo 60)','Branco anterior',1,(a,m,i,w)=>w<0?NaN:mod(m[i]+m[w],60));
add('white-min-stone','Minuto do branco + número atual (módulo 60)','Branco anterior',1,(a,m,i,w)=>w<0?NaN:mod(m[w]+a[i],60));
add('white-predecessor','Pedra antes do branco anterior + pedra atual','Branco anterior',1,(a,m,i,w)=>w<1?NaN:a[w-1]*15+a[i]);
add('white-after','Pedra após branco anterior + pedra atual','Branco anterior',1,(a,m,i,w)=>w<0||w>=i?NaN:a[w+1]*15+a[i]);
add('clock','Mesmo HH:MM','Horário',1,(a,m,i)=>m[i]);
add('last','Última pedra idêntica','Sequência',1,(a,m,i)=>a[i]);
add('last-color','Última cor idêntica','Sequência',1,(a,m,i)=>color(a[i]));
export const METHODS233=defs.length;
const stat=()=>({n:0,days:0,lastDay:'',end:-1,first:Array(15).fill(0),colors:[0,0,0],white:[0,0,0,0]});
const sample=()=>({all:stat(),blocks:[stat(),stat(),stat()],whiteExample:null});
function bump(x,day,next,hit){x.n++;x.first[next]++;x.colors[color(next)]++;if(hit)for(let h=hit-1;h<4;h++)x.white[h]++;if(x.lastDay!==day){x.days++;x.lastDay=day;}}
const plain=x=>({n:x.n,days:x.days,first:x.first,colors:x.colors,white:x.white});
const uniq=a=>{const k=Math.max(...a),i=a.indexOf(k);return k>0&&a.lastIndexOf(k)===i?i:null;};
function summary(def,s){
 const ex=s.exampleSeg,i=s.exampleI,h=s.exampleHit;if(ex)s.whiteExample={day:ex.day,anchor:ex.times[i],sequence:Array.from(ex.a.slice(i-(def.k||1)+1,i+1)),after:Array.from(ex.a.slice(i+1,i+h+1)),whiteTime:ex.times[i+h]};
 const tr=s.blocks[0],c=uniq(tr.colors),num=c===null?null:uniq(tr.first.map((x,n)=>color(n)===c?x:-1));
 return {id:def.id,label:def.label,group:def.group,length:def.k||1,whiteExample:s.whiteExample,all:plain(s.all),blocks:s.blocks.map(plain),trainColor:c,trainNumber:num};
}
function observedMinutes(segs,day,minute){
 const times=[1,2,3,4].map(x=>minute+x).filter(x=>x<1440),map=new Map();
 for(const s of segs){if(s.day>=day||!s.a.length)continue;let per=map.get(s.day);if(!per)map.set(s.day,per=times.map(()=>({ok:false,bad:false,hit:false})));
  const lo=s.minutes[0],hi=s.minutes.at(-1);
  for(let j=0;j<times.length;j++){const t=times[j],p=per[j];if(t===lo||t===hi)p.bad=true;if(t<=lo||t>=hi)continue;
   for(let i=0;i<s.a.length;i++){if(s.minutes[i]===t){p.ok=true;if(s.a[i]===0)p.hit=true;}else if(s.minutes[i]>t)break;}
  }
 }
 return times.map((minute,i)=>{let n=0,k=0;for(const per of map.values()){const x=per[i];if(x.ok&&!x.bad){n++;k+=+x.hit;}}return {minute,n,k};});
}
export function whiteAudit233(segs){
 const live=segs.at(-1);if(!live?.a.length)return null;
 const li=live.a.length-1,day=live.day,dates=[...new Set(segs.filter(s=>s.day<day).map(s=>s.day))].sort(),cuts=[dates[Math.max(1,Math.floor(dates.length*.7))]||'9999',dates[Math.max(2,Math.floor(dates.length*.85))]||'9999'];
 let lw=-1;for(let i=li;i>=0;i--)if(live.a[i]===0){lw=i;break;}
 const targets=defs.map(d=>li+1>=d.k?d.fn(live.a,live.minutes,li,lw,d.rev):NaN);
 const active=defs.map((d,i)=>({d,t:targets[i],s:sample()})).filter(x=>Number.isFinite(x.t));
 const overall=sample(),lags=Array.from({length:4},()=>Array.from({length:15},()=>({n:0,k:0})));
 for(const s of segs){if(s.day>=day)continue;const a=s.a,m=s.minutes,block=s.day<cuts[0]?0:s.day<cuts[1]?1:2;let w=-1;
  for(let i=0;i<a.length-1;i++){
   if(a[i]===0)w=i;
   const next=a[i+1];
   for(let h=0;h<4&&h<=i;h++){const v=lags[h][a[i-h]];v.n++;v.k+=+(next===0);}
   if(i+4>=a.length)continue; // all denominators require four real successors
   let hit=0;for(let h=1;h<=4;h++)if(a[i+h]===0){hit=h;break;}
   bump(overall.all,s.day,next,hit);
   const base=overall.blocks[block];if(s.seq+i>base.end){bump(base,s.day,next,hit);base.end=s.seq+i+4;}
   for(const x of active){const d=x.d;if(i+1<d.k||d.fn(a,m,i,w,false)!==x.t)continue;
    bump(x.s.all,s.day,next,hit);
    if(hit){x.s.exampleSeg=s;x.s.exampleI=i;x.s.exampleHit=hit;}
    const b=x.s.blocks[block],start=(d.group==='Branco anterior'?Math.max(0,w-1):i-d.k+1)+s.seq;
    if(start>b.end){bump(b,s.day,next,hit);b.end=s.seq+i+4;}
   }
  }
 }
 const all=summary({id:'all',label:'Referência geral',group:'Histórico'},overall);
 const results=active.filter(x=>x.s.all.n).map(x=>summary(x.d,x.s));
 // Only sample coverage selects the displayed cohort. High white percentages
 // cannot win this selection; reserved chronology is never used to tune it.
 const qualified=x=>x.blocks[0].n>=30&&x.blocks[0].days>=8;
 const selected=results.find(qualified)||all;
 const groups=[...new Set(results.map(x=>x.group))].map(g=>results.find(x=>x.group===g&&qualified(x))||results.find(x=>x.group===g));
 const predecessors=lags.map((a,i)=>({distance:i+1,counts:a.map((v,n)=>({number:n,...v})).sort((x,y)=>y.k-x.k||x.number-y.number)}));
 return {selected,baseline:all,groups,comparisons:results,predecessors,minutes:observedMinutes(segs,day,live.minutes[li]),families:defs.length,configurations:active.length,days:dates.length,cuts,day,seq:live.seq+li};
}
