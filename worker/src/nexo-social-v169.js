/* V169: public profile configuration, never credentials. */
export const SOCIAL_KEY='nexo-pro/v169/social.json';
export const defaultSocial=()=>({enabled:false,name:'',url:'',voiceEnabled:false});
export function validateSocial169(b){
 if(!b||typeof b.enabled!=='boolean'||typeof b.voiceEnabled!=='boolean'||typeof b.name!=='string'||typeof b.url!=='string')throw Error('Dados inválidos');
 const name=b.name.trim(),raw=b.url.trim();if(name.length>48||raw.length>300)throw Error('Nome ou link muito longo');let url='';
 if(raw){let u;try{u=new URL(raw)}catch{throw Error('Informe o perfil do Instagram em HTTPS')}
 if(u.protocol!=='https:'||!['instagram.com','www.instagram.com'].includes(u.hostname)||u.username||u.password||u.port||!/^\/[A-Za-z0-9._]{1,30}\/?$/.test(u.pathname)||/^(?:\/)(?:p|reel|reels|stories|explore|accounts|direct)\/?$/i.test(u.pathname))throw Error('Use o endereço HTTPS do perfil do Instagram');
 url='https://www.instagram.com/'+u.pathname.split('/')[1]+'/';}
 if(b.enabled&&(!name||!url))throw Error('Informe o nome e perfil');return {enabled:b.enabled,name,url,voiceEnabled:b.voiceEnabled};
}
export function publicSocial169(c){return {enabled:c?.enabled===true,name:c?.enabled===true?String(c.name||''):'',url:c?.enabled===true?String(c.url||''):'',voiceEnabled:c?.voiceEnabled===true};}
