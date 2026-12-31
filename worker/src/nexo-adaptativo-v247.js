// V247: short, explicitly uncertain reference; every evaluation uses the
// preceding published reference, never the just-observed result as input.
const emoji={red:'🟠',black:'⚫',white:'⚪'};
const color=n=>n===0?'white':n<=7?'red':'black';
const pct=n=>(n*100).toFixed(1).replace('.',',')+'%';
export const originalTarget247=p=>p.entryTarget247||p.target;
export function short247(f,o){
 if(!o?.showNextNumber)return 'Estimativa histórica, sem garantia.';
 const n=f.nextNumber;
 return n&&Number.isInteger(n.number)&&n.number>0&&n.number<=14&&color(n.number)===f.target&&Number.isFinite(n.estimate)&&n.estimate>=0&&n.estimate<=1
  ?'🎯 Possível pedra: '+emoji[f.target]+' '+n.number+' · '+pct(n.estimate)+' (estimativa)'
  :'🎯 Possível pedra: sem líder único (estimativa).';
}
const reviewed=f=>(f.records247||[]).map(x=>emoji[x.expectedColor]+(x.expectedNumber??'')+' → '+emoji[color(x.actual)]+x.actual+(x.color?' ✓':' ×')).join(' | ');
export function format247(base,f,o,step){
 const prior=step?reviewed(f):'';
 return [step?'GALE '+step:null,String(base||'').trim(),short247(f,o),prior?'Conferidas: '+prior:null].filter(Boolean).join('\n\n');
}
export function close247(f,r,type){
 const result=f.cancelled247?'CICLO INTERROMPIDO · sem referência atual':type==='win_white'?'BRANCO':type==='red'?'RED':'GREEN';
 return result+' · '+(f.cancelled247?'sem nova entrada':f.step?'Gale '+f.step:'Entrada')+'\nPedra observada: '+emoji[r.color]+' '+r.number+(reviewed(f)?'\nConferidas: '+reviewed(f):'');
}
export function feedback247(s,p,r){
 const ledger=p.descriptive250?s.observation250:s;
 if(!ledger)return null;
 const a=ledger.audit247||(ledger.audit247={color:{n:0,hit:0},number:{n:0,hit:0},recent:[],last:null});
 const source=p.referenceSeq247??p.seq;
 if(!Number.isSafeInteger(source)||source+1!==r.seq||a.last?.actualSeq>=r.seq)return null;
 const n=p.nextNumber?.number;
 const x={source,actualSeq:r.seq,actual:r.number,expectedColor:p.target,expectedNumber:Number.isInteger(n)?n:null,step:p.step||0,method:p.methodLabel||'',color:p.target===r.color,number:Number.isInteger(n)?n===r.number:null};
 a.color.n++;a.color.hit+=+x.color;
 if(x.number!==null){a.number.n++;a.number.hit+=+x.number;}
 if(p.cores249===true&&!p.descriptive250){
  const sent=s.audit249Sent||(s.audit249Sent={steps:Array.from({length:3},()=>({n:0,colorHit:0,white:0,numberN:0,numberHit:0}))});
  const q=sent.steps[x.step];if(q){q.n++;q.colorHit+=+x.color;q.white+=+(r.number===0);if(x.number!==null){q.numberN++;q.numberHit+=+x.number;}}
 }
 a.last=x;a.recent=[...a.recent.slice(-59),x];p.records247=[...(p.records247||[]).slice(-2),x];return x;
}
