/* NEXO V129: historical analysis only; no signal delivery. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NexoDay129Core=api;})(globalThis,()=>{
'use strict';
const color=n=>n===0?'w':n<=7?'o':'b';
const match=(p,n)=>Number.isInteger(p)?p===n:p==='a'||typeof p==='string'&&p.includes(color(n));
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
const dayOf=t=>{const p=dayFmt.formatToParts(new Date(t*1000));const f=k=>p.find(x=>x.type===k).value;return `${f('year')}-${f('month')}-${f('day')}`;};
const minuteOf=t=>fmt.format(new Date(t*1000));
const id=r=>String(r.id||'');
function consecutive(a,b){return Number.isSafeInteger(a.seq)&&Number.isSafeInteger(b.seq)&&b.seq===a.seq+1&&b.minute_epoch>=a.minute_epoch&&b.minute_epoch-a.minute_epoch<=60;}
function simulate(newest,pattern,target,mode,count){
 if(!Array.isArray(pattern)||!pattern.length||pattern.length>800||!pattern.every(p=>Number.isInteger(p)&&p>=0&&p<=14||['a','w','o','b'].includes(p))||!['w','o','b','bw','ow'].includes(target)||!['h','g'].includes(mode)||!Number.isInteger(count)||count<(mode==='h'?1:0)||count>30)throw Error('Configuração inválida');
 const rows=newest.slice().reverse(),limit=mode==='g'?count+1:count,marks=new Map(),occurrences=[];let green=0,red=0,white=0,colored=0,incomplete=0,p=0;
 while(p+pattern.length<=rows.length){
  let ok=true;for(let j=0;j<pattern.length;j++){if(!match(pattern[j],rows[p+j].number)||(j>0&&!consecutive(rows[p+j-1],rows[p+j]))){ok=false;break;}}
  if(!ok){p++;continue;}
  const start=p+pattern.length;let end=start-1,hit=-1,gap=false;
  for(let j=0;j<limit;j++){const k=start+j;if(k>=rows.length||!consecutive(rows[k-1],rows[k])){gap=true;break;}end=k;if(match(target,rows[k].number)){hit=j;break;}}
  if(hit<0&&(gap||end<start+limit-1)){incomplete++;p++;continue;}
  const result={id:occurrences.length+1,ok:hit>=0,label:hit<0?'RED':mode==='g'?'G'+hit:(hit+1)+'ª',end:id(rows[end]),start:id(rows[p])};
  occurrences.push(result);for(let k=p;k<=end;k++)marks.set(id(rows[k]),result);
  if(result.ok){green++;if(rows[end].number===0)white++;else colored++;}else red++;
  p=end+1;
 }
 return {marks,occurrences,green,red,white,colored,incomplete};
}
return {simulate,minuteOf,dayOf,id,match,consecutive};
});
