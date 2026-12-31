const emoji=n=>n===0?'⚪':n<=7?'🟠':'⚫';
const marks={red:'🟠',black:'⚫',white:'⚪'},names={red:'LARANJA',black:'PRETO',white:'BRANCO'};
const percent=(x,digits=1)=>Number.isFinite(x)?x.toFixed(digits).replace('.',',')+'%':'—';
export function estimateText249(f){
 const digits=f.descriptive250&&Number.isFinite(f.marginColor251)?2:1;
 const p=(f.colors||[]).map(c=>marks[c.color]+' '+percent(c.percentage,digits)).join(' | ');
 const n=f.nextNumber;
 return ['📊 Estimativa · próxima rodada',p,n?'🎯 Número: '+emoji(n.number)+' '+n.number+' · '+percent(n.estimate*100,digits)+(f.numberReady249?'':' (sem vantagem validada)'):'🎯 Número: sem líder único',f.descriptive250&&Number.isFinite(f.marginColor251)?'Diferença de cores: '+(f.marginColor251*100).toFixed(2).replace('.',',')+' p.p.'+(f.weakColor251?' · próximas':''):null].filter(Boolean).join('\n');
}
export function galeText249(f){
 const seq=(f.records247||[]).map(x=>emoji(x.actual)+' '+x.actual).join(' | ');
 return ['GALE '+f.step+' · '+names[f.target]+' '+marks[f.target]+(f.descriptive250?' · estimativa sem vantagem validada':' E BRANCO ⚪'),seq].filter(Boolean).join('\n');
}
export function finalText249(f,type){
 const records=f.records247||[],last=records.at(-1),result=f.cancelled247?'CICLO INTERROMPIDO':type==='win_white'?'BRANCO':type==='red'?'RED':'GREEN';
 const step=last?.step??f.step??0;
 const line=records.map(x=>emoji(x.actual)+' '+x.actual).join(' | ');
 const expected=last?.expectedNumber;
 return [result+' · '+(step?'Gale '+step:'Entrada direta')+(f.descriptive250?' · conferência estatística':''),line,last?'Cor estimada: '+marks[last.expectedColor]+' '+names[last.expectedColor]+(last.color?' ✅':' ❌'):null,last?'🎯 Número estimado: '+(Number.isInteger(expected)?emoji(expected)+' '+expected:'sem líder único'):null,last?'🎲 Pedra sorteada: '+emoji(last.actual)+' '+last.actual:null,Number.isInteger(expected)?'Número exato: '+(last.number?'✅':'❌'):null,f.cancelled247?'Sem nova referência atual.':null].filter(Boolean).join('\n');
}
export function validStage249({event,progress,entryId,eventId,chatId,botId,session,step}){
 const original=step===0,expectedType=original?['entry_red','entry_black']:['gale'+step];
 if(!event||event.panel249!==true||event.id!==eventId||event.runSession!==session||!expectedType.includes(event.type)||(!original&&event.stat207EntryId!==entryId)||(original&&eventId!==entryId)||progress?.eventId!==eventId||String(progress.chatId)!==String(chatId)||progress.completed!==true||progress.tempBot249!==botId)return null;
 const get=k=>Number(progress.confirmed?.[k]?.messageId);
 const main=get(original?'text':'gale-text249'),estimate=get('estimate249'),compact=event.panel254===true;
 if(!Number.isSafeInteger(main)||main<=0)return null;
 // Only explicitly versioned compact cycles may complete without an estimate.
 if(compact){if(event.panel252!==true||progress.confirmed?.estimate249)return null;}
 else if(!Number.isSafeInteger(estimate)||estimate<=0||main===estimate)return null;
 const temps=[...(original?[]:[main]),...(compact?[]:[estimate])];
 // Existing pending deletions originate only in this same confirmed chain.
 // Revalidate their provenance by preserving an explicit owner on each item.
 return {main,temps,carry:Array.isArray(progress.cleanupCarry249)?progress.cleanupCarry249.filter(x=>Number.isSafeInteger(x)&&x>0):[]};
}


// V252 format applies only to cycles opened after the update. A statistical
// observation is still an observation, not a validated entry.
export function mainText252(f,maxGale){
 const max=[0,1,2].includes(maxGale)?maxGale:0;
 const target=names[f.target]+' '+marks[f.target];
 const label=f.descriptive250?'ANÁLISE AO VIVO: '+target:'ENTRAR: '+target+' E BRANCO ⚪️';
 const limit=f.descriptive250?(max?'- - - ATÉ GALE '+max+' · CONFERÊNCIA - - -':'- - - CONFERÊNCIA DIRETA - - -'):(max?'- - - ATÉ '+max+' MARTINGALE - - -':'- - - SEM GALE - - -');
 return [label,limit,'🧮 BLAZE PRO VIP 🧮',f.descriptive250?'Estimativa sem vantagem validada':null].filter(Boolean).join('\n\n');
}
export function estimateText252(f){
 const n=f.nextNumber,valid=n&&Number.isInteger(n.number)&&n.number>=1&&n.number<=14&&(n.number<=7?'red':'black')===f.target&&Number.isFinite(n.estimate)&&n.estimate>=0&&n.estimate<=1;
 return ['🎯 Possível pedra: '+(valid?emoji(n.number)+' '+n.number+' · '+percent(n.estimate*100,2):'sem líder único'),f.numberReady249&&valid?'Estimativa para a próxima rodada':'Estimativa sem vantagem validada'].join('\n');
}
function sequence252(f,terminal,success){
 const records=f.records247||[],parts=records.map(x=>emoji(x.actual));
 if(terminal){if(parts.length)parts[parts.length-1]+=success?'✅':'❌';}
 else{
  const max=[0,1,2].includes(f.options?.maxGale)?f.options.maxGale:2;
  while(parts.length<max+1)parts.push('⌛');
 }
 return parts.join('|');
}
export function galeText252(f){
 return ['GALE '+f.step+' · '+names[f.target]+' '+marks[f.target],sequence252(f,false,false),f.descriptive250?'Estimativa sem vantagem validada':null].filter(Boolean).join('\n');
}
export function finalText252(f,type){
 const lines=finalText249(f,type).split('\n');
 if((f.records247||[]).length)lines[1]=sequence252(f,true,['win_black','win_red','win_white'].includes(type)&&!f.cancelled247);
 return lines.join('\n');
}


// V254: the Telegram group gets the outcome of the color cycle and the actual
// stone only. The exact-number successes AND misses stay in the audit.
export function finalText254(f,type){
 return finalText252(f,type).split('\n').filter(line=>!line.startsWith('Cor estimada:')&&!line.startsWith('🎯 Número estimado:')&&!line.startsWith('Número exato:')).join('\n');
}
