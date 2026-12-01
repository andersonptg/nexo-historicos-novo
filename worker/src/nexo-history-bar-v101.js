// NEXO V102: real, observed results as ordinary text. No inline buttons.
export function historyTextV102(stones,game){
 if(!['blitz-double','brabet-double'].includes(game)||!Array.isArray(stones)||!stones.length||stones.length>30)throw Error('Historico invalido');
 return stones.map(s=>{
  const n=s.number,c=s.color;
  if(!Number.isInteger(n)||n<0||n>14||c!==(n===0?'white':n<=7?'red':'black'))throw Error('Pedra invalida');
  return (c==='white'?'⚪':c==='black'?'⚫':game==='blitz-double'?'🟠':'🔴')+n;
 }).join(' | ');
}
// Same message ID throughout; no deletion before a confirmed replacement, no stale duplicates.
export async function updateHistoryBarV101({read,write,call,chat,seq,text,replyEntryId}){
 if(!Number.isSafeInteger(seq)||seq<1||typeof text!=='string'||!text.trim())throw Error('Historico invalido');
 const prev=await read();
 if(prev?.seq>=seq||prev?.state==='uncertain')return false;
 if(prev?.messageId){
  const body={chat_id:chat,message_id:prev.messageId,text,disable_web_page_preview:true};
  // A pre-V102 inline keyboard must be explicitly removed once. New text messages have none.
  if(prev.format!=='text-v102')body.reply_markup={inline_keyboard:[]};
  try{await call('editMessageText',body);}
  catch(e){if(!String(e.message||e).toLowerCase().includes('message is not modified'))throw e;}
  await write({state:'sent',messageId:prev.messageId,seq,format:'text-v102'});return true;
 }
 await write({state:'uncertain',seq,format:'text-v102'});
 const body={chat_id:chat,text,disable_web_page_preview:true};
 if(Number.isSafeInteger(replyEntryId)&&replyEntryId>0)body.reply_parameters={message_id:replyEntryId,allow_sending_without_reply:true};
 const sent=await call('sendMessage',body);
 if(!Number.isSafeInteger(sent?.message_id)||sent.message_id<=0)throw Error('ID da mensagem nao confirmado');
 await write({state:'sent',messageId:sent.message_id,seq,format:'text-v102'});return true;
}
