// Identificador fixo: somente rodadas sequenciais; não estima probabilidades futuras.
export const CASA_IDS={white:'ca5a1630000000000000000000000001',black:'ca5a1630000000000000000000000002',red:'ca5a1630000000000000000000000003'};
export const CASA_KEY='nexo-v3/admin/casas-v163.json';
export const CASA_DEFAULT={enabled:false,maxGale:0,generation:'initial',anchor:0,updatedAt:0,repeatEnabled:false};
export const CASA_WHITE_TEXT='BLITZ PRO 1.0 • DA NIKE ARROZAL\n\n⚪ ENTRADA NO BRANCO\n🏡 Janela: da 1ª até a 4ª casa seguinte.\nEncerre no primeiro branco ou ao completar 4 casas.\n\nMantenha o gerenciamento. Sem garantia de acerto.';
export function casaEntryText(target,maxGale=0){return target==='white'?CASA_WHITE_TEXT:`BLITZ PRO 1.0 • DA NIKE ARROZAL\n\n${target==='black'?'⚫ PRETO + ⚪ BRANCO':'🟠 LARANJA + ⚪ BRANCO'}\nCorrespondência de casas confirmada.\nJanela: ${maxGale+1} rodada(s).\nMantenha o gerenciamento. Sem garantia de acerto.`;}
export function casaRows(c){if(!c.enabled)return [];return ['white','black','red'].map(target=>({id:CASA_IDS[target],name:'Correspondência PRO · '+({white:'Branco',black:'Preto + Branco',red:'Laranja + Branco'})[target],gameId:'blitz-double',enabled:true,archived:false,target,pattern:['*'],maxGale:target==='white'?3:c.maxGale,nxCasa:target,revision:c.generation,updatedAt:c.updatedAt,jokerWhite:false,showStoneBeforeMedia:false,showStoneAfter:true,showAfterPattern:target!=='white',showNumbers:true,messages:{},media:{}}));}
// NEXO V163.2: n casas incluindo extremos; 1 exige duas rodadas consecutivas.
export function casaRepeat(tail){
 const n=tail.at(-1);if(!Number.isInteger(n)||n<1||n>14)return null;
 const length=Math.max(2,n);
 return tail.length>=length&&tail.at(-length)===n?(n<=7?'black':'red'):null;
}
export function casaAdvance(previous,r,c){
 if(!c.enabled||!Number.isSafeInteger(r.seq)||!Number.isInteger(r.number)||r.number<0||r.number>14)return {state:previous||null,hit:null};
 let s=previous&&previous.generation===c.generation?previous:{generation:c.generation,lastSeq:c.anchor||0,house:0,tail:[]};
 if(r.seq<=s.lastSeq)return {state:s,hit:null};
 const gap=s.lastSeq>0&&r.seq!==s.lastSeq+1;
 const house=((gap?0:s.house)+1)%15;
 const tail=[...(gap?[]:s.tail),r.number].slice(-14);
 s={generation:c.generation,lastSeq:r.seq,house,tail};
 const white=tail.length===14&&r.number===14&&tail.every(n=>n>=1&&n<=14)&&new Set(tail).size===14;
 const color=house===r.number&&r.number!==0?(r.number<=7?'black':'red'):null;
 const repeat=c.repeatEnabled===true||c.mode==='repeat'?casaRepeat(tail):null;
 const hit=c.mode==='repeat'?repeat:white?'white':color||repeat;
 return {state:s,hit,gap,repeat,source:hit?(c.mode==='repeat'?'repeat':white?'white':color?'house':'repeat'):null};
}
export function casaReset(s){return s?{...s,house:0}:s;}
export const casaMatch=(s,hit,almost=false)=>!almost&&s.nxCasa===hit;
export function casaReplay(rows,maxGale=0,mode="original"){
 const cfg={enabled:true,generation:'replay',anchor:0,repeatEnabled:mode==='combined',mode};let state=null,active=null,gaps=0;
 const results=Object.fromEntries(['white','black','red'].map(k=>[k,{entries:0,green:0,white:0,red:0,incomplete:0,pending:0}]));
 for(const r of [...rows].filter(x=>Number.isSafeInteger(x.seq)&&Number.isInteger(x.number)&&x.number>=0&&x.number<=14).sort((a,b)=>a.seq-b.seq)){
  if(state&&r.seq<=state.lastSeq)continue;
  if(state&&r.seq!==state.lastSeq+1){gaps++;if(active){results[active.target].incomplete++;active=null;}}
  const a=casaAdvance(state,r,cfg);state=a.state;
  if(active){const score=results[active.target];active.step++;
   if(r.number===0){score.white++;state=casaReset(state);active=null;}
   else if((active.target==='black'&&r.number>=8)||(active.target==='red'&&r.number<=7)){score.green++;state=casaReset(state);active=null;}
   else if(active.step>=(active.target==='white'?4:maxGale+1)){score.red++;active=null;}
  }else if(a.hit){results[a.hit].entries++;active={target:a.hit,step:0};}
 }
 if(active)results[active.target].pending++;
 return {rounds:state?new Set(rows.filter(x=>Number.isSafeInteger(x.seq)&&Number.isInteger(x.number)&&x.number>=0&&x.number<=14).map(x=>x.seq)).size:0,gaps,results};
}
