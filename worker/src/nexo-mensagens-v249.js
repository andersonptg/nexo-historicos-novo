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
 const main=get(original?'text':'gale-text249'),estimate=get('estimate249');
 if(!Number.isSafeInteger(main)||main<=0||!Number.isSafeInteger(estimate)||estimate<=0||main===estimate)return null;
 const temps=[...(original?[]:[main]),estimate];
 // Existing pending deletions originate only in this same confirmed chain.
 // Revalidate their provenance by preserving an explicit owner on each item.
 return {main,temps,carry:Array.isArray(progress.cleanupCarry249)?progress.cleanupCarry249.filter(x=>Number.isSafeInteger(x)&&x>0):[]};
}
