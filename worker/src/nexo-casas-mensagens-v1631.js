export const MSG_KEY='nexo-v3/admin/casas-v163-mensagens.json';
export const MSG_EVENTS=['entry_black','entry_red','entry_white','green','white','red'];
export const WHITE_DEFAULT='BLITZ PRO 1.0 • DA NIKE ARROZAL\n\nENTRAR BRANCO ⚪\n\n--- ATÉ 4 CASAS ---\n\nMANTENHA O GERENCIAMENTO';
const text=(value)=>({text:value,type:'text',assetId:''});
export function casaMessage(key,overrides,global,limit,fallback){
 if(!MSG_EVENTS.includes(key))return null;
 const own=overrides?.[key];if(own?.saved===true)return own;
 if(key==='entry_white')return text(WHITE_DEFAULT);
 const common=global?.templates?.[key];if(common?.saved===true)return common;
 if(key==='entry_black'||key==='entry_red')return text(`ENTRAR: ${key==='entry_black'?'PRETO ⚫':'LARANJA 🟠'} E BRANCO ⚪\n\n--- ${limit>0?'ATÉ '+limit+' GALE':'SEM GALE'} ---\n\n🎰 BLAZE PRO VIP 🎰`);
 return text(fallback(key));
}
