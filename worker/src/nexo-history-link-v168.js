// Separate optional history link, not a replacement for registration.
export const defaultHistory168=()=>({enabled:false,label:'HISTÓRICO 📊',url:'',reply:false});
export function validHistory168(x){
 if(!x||typeof x!=='object'||typeof x.enabled!=='boolean'||typeof x.reply!=='boolean'||typeof x.label!=='string'||typeof x.url!=='string')throw Error('Configuração do histórico inválida');
 const label=x.label.trim(),url=x.url.trim();if(!label||label.length>80||url.length>600||/[\u0000-\u001f\u007f]/.test(label)||/[\s\\]/.test(url))throw Error('Nome ou URL do histórico inválido');
 if(url||x.enabled){let u;try{u=new URL(url)}catch{throw Error('Informe a URL HTTPS do histórico')};if(u.protocol!=='https:'||u.username||u.password||!u.hostname||u.hostname==='localhost')throw Error('Use HTTPS sem credenciais');}
 return {enabled:x.enabled,label,url,reply:x.reply};
}
export function historyPayload168(evt,progress,chat){
 if(!['entry_black','entry_red','entry_white'].includes(evt?.type)||!evt.historyLink168?.enabled)return null;
 const original=progress?.confirmed?.text?.messageId||progress?.confirmed?.media?.messageId;
 if(!original)return null;
 let x;try{x=validHistory168(evt.historyLink168)}catch{return null;}
 return {chat_id:chat,text:x.label,entities:[{type:'text_link',offset:0,length:x.label.length,url:x.url}],disable_web_page_preview:true,...(x.reply?{reply_parameters:{message_id:original,allow_sending_without_reply:true}}:{})};
}
