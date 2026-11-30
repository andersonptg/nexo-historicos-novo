// NEXO V101: display actual observed results only, never predict or modify the original outcome.
export function historyMarkupV101(stones,game){
 if(!['blitz-double','brabet-double'].includes(game)||!Array.isArray(stones)||!stones.length||stones.length>30)throw Error('Historico invalido');
 const labels=stones.map(s=>{
  const n=s.number,c=s.color;
  if(!Number.isInteger(n)||n<0||n>14||c!==(n===0?'white':n<=7?'red':'black'))throw Error('Pedra invalida');
  return (c==='white'?'⚪':c==='black'?'⚫':game==='blitz-double'?'🟠':'🔴')+n;
 });
 const inline_keyboard=[];
 for(let i=0;i<labels.length;i+=4){const text=labels.slice(i,i+4).join(' │ ');inline_keyboard.push([{text,copy_text:{text}}]);}
 return {inline_keyboard};
}
// One message per confirmed entry/chat/bot/session. Edits are idempotent; never resend an ambiguous first delivery.
export async function updateHistoryBarV101({read,write,call,chat,seq,markup}){
 if(!Number.isSafeInteger(seq)||seq<1)throw Error('Seq invalida');
 const prev=await read();
 if(prev?.seq>=seq||prev?.state==='uncertain')return false;
 if(prev?.messageId){
  try{await call('editMessageReplyMarkup',{chat_id:chat,message_id:prev.messageId,reply_markup:markup});}
  catch(e){if(!String(e.message||e).toLowerCase().includes('message is not modified'))throw e;}
  await write({state:'sent',messageId:prev.messageId,seq});return true;
 }
 // Persist uncertainty before the network call. No retry unless the existing message ID is known.
 await write({state:'uncertain',seq});
 const sent=await call('sendMessage',{chat_id:chat,text:'▫️',reply_markup:markup,disable_web_page_preview:true});
 if(!Number.isSafeInteger(sent?.message_id)||sent.message_id<=0)throw Error('ID da barra nao confirmado');
 await write({state:'sent',messageId:sent.message_id,seq});return true;
}
