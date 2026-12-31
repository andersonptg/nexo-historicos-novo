// New cycles have a separate Gale message. Only confirmed actual stones
// are shown as settled; a later forecast cannot retroactively win an old one.
import {short247} from './nexo-adaptativo-v247.js';
const emoji={red:'🟠',black:'⚫',white:'⚪'},names={red:'LARANJA',black:'PRETO'};
const color=n=>n===0?'white':n<=7?'red':'black';
const winning=t=>['win_red','win_black','win_white'].includes(t);
const stepLabel=f=>f.step?'Gale '+f.step:'Entrada direta';
const seq=(f,type,pending=false)=>[...(f.records247||[]).map((x,i,a)=>emoji[color(x.actual)]+(!pending&&i===a.length-1&&winning(type)?'✅':'')),...(pending?['⏳']:[])].join(' | ');
const referenceTrace=f=>(f.records247||[]).map(x=>emoji[x.expectedColor]+(x.expectedNumber??'')+'→'+emoji[color(x.actual)]+x.actual+(x.color?' cor✓'+(x.number?' nº✓':''):x.actual===0?' (branco)':'×')).join(' | ');
export function galeText248(f,o){
 return ['GALE '+f.step+' · '+names[f.target]+' '+emoji[f.target]+' E BRANCO ⚪',seq(f,null,true),o?.showNextNumber?short247(f,o):null].filter(Boolean).join('\n');
}
export function finishGale248(f,type){
 return ['GALE '+f.step,seq(f,type),f.cancelled247?'Interrompido · sem referência atual':type==='red'?'RED':null].filter(Boolean).join('\n');
}
export function finishMain248(original,f,type){
 const result=f.cancelled247?'CICLO INTERROMPIDO':type==='win_white'?'BRANCO':type==='red'?'RED':'GREEN';
 // Keep the original forecast unmodified and append an actual result.
 // Earlier failed calls remain visible even if the old Gale balloon is removed.
 return [String(original||'').trim(),result+' · '+stepLabel(f),seq(f,type),referenceTrace(f)?'Conferidas (ref.→saiu): '+referenceTrace(f):null].filter(Boolean).join('\n\n');
}
export function confirmedGale248({event,progress,entryId,chatId,botId,session,step}){
 const id=Number(progress?.confirmed?.['gale-text248']?.messageId);
 return event?.panel248===true&&event?.stat207EntryId===entryId&&event?.runSession===session&&event?.type==='gale'+step&&progress?.eventId===event.id&&String(progress.chatId)===String(chatId)&&progress.galeBot248===String(botId)&&progress.completed===true&&Number.isSafeInteger(id)&&id>0?id:null;
}
