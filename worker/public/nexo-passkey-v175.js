// NEXO V175 native platform credentials; the browser/OS alone performs local verification.
const STORAGE='nexo-passkey-v175:last';
const read=()=>{try{return localStorage.getItem(STORAGE)||'';}catch{return '';}};
const remember=id=>{try{if(id)localStorage.setItem(STORAGE,id);else localStorage.removeItem(STORAGE);}catch{}};
const supported=()=>window.isSecureContext&&typeof PublicKeyCredential!=='undefined'&&!!navigator.credentials?.get&&!!navigator.credentials?.create;
const toBuf=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const to64=a=>a==null?null:btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function options(o,create){
 const fn=create?'parseCreationOptionsFromJSON':'parseRequestOptionsFromJSON';
 if(typeof PublicKeyCredential[fn]==='function')return PublicKeyCredential[fn](o);
 const x={...o,challenge:toBuf(o.challenge)};
 if(create){x.user={...o.user,id:toBuf(o.user.id)};x.excludeCredentials=(o.excludeCredentials||[]).map(c=>({...c,id:toBuf(c.id)}));}
 else x.allowCredentials=(o.allowCredentials||[]).map(c=>({...c,id:toBuf(c.id)}));
 return x;
}
function serialize(c,create){
 if(!c)throw Error('Desbloqueio cancelado.');
 if(typeof c.toJSON==='function')return c.toJSON();
 const a=c.response,r={clientDataJSON:to64(a.clientDataJSON)};
 if(create){r.attestationObject=to64(a.attestationObject);r.transports=a.getTransports?.()||[];}
 else {r.authenticatorData=to64(a.authenticatorData);r.signature=to64(a.signature);r.userHandle=to64(a.userHandle);}
 return {id:c.id,rawId:to64(c.rawId),type:c.type,authenticatorAttachment:c.authenticatorAttachment,response:r,clientExtensionResults:c.getClientExtensionResults()};
}
const msg=e=>e?.name==='NotAllowedError'?'Desbloqueio cancelado ou não disponível. Você pode entrar com Google ou senha NEXO.':e?.name==='InvalidStateError'?'Já existe uma chave neste gerenciador. Use o desbloqueio ou remova as chaves antigas.':e?.message||'Não foi possível desbloquear.';
const endpoint=(call,action,b)=>call('/passkey-v175/'+action,b);
export function setupPasskey175({call,run,text,finish}){
 const btn=document.getElementById('nx175-device'),other=document.getElementById('nx175-other'),manage=document.getElementById('nx175-manage');
 let manageRequested=false,loginMode=true;
 function refresh(isLogin=loginMode){loginMode=isLogin;const active=!!supported()&&isLogin;btn.hidden=!active;other.hidden=!active||!read();manage.hidden=!active;btn.textContent=read()?'Continuar com o desbloqueio do aparelho':'Entrar com o desbloqueio do aparelho';}
 btn.onclick=()=>run(async()=>{
  text('');
  try{
   const init=await endpoint(call,'login-options',{hint:read()||null});
   const credential=await navigator.credentials.get({publicKey:options(init.options,false)});
   const result=await endpoint(call,'login-verify',{flow:init.flow,credential:serialize(credential,false)});
   remember(result.credentialId);finish();
  }catch(e){text(msg(e));}
 });
 other.onclick=()=>{remember('');refresh();text('Escolha sua chave de acesso ou entre com outra conta.');};
 manage.onclick=()=>{manageRequested=true;text('Entre primeiro com Google ou sua senha NEXO para gerenciar as chaves.');};
 async function offer(token){
  if(!supported())return;
  let state;try{state=await endpoint(call,'status',{hint:read()||null});}catch{return;}
  if(!manageRequested&&state.registeredHere)return;
  if(!state.registeredHere)remember('');
  if(!manageRequested&&typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable==='function'){
   try{if(!await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())return;}catch{}
  }
  manageRequested=false;
  await new Promise(resolve=>{
   const panel=document.createElement('dialog');panel.id='nx175-enroll';panel.setAttribute('aria-labelledby','nx175-heading');
   panel.innerHTML='<h2 id="nx175-heading">Acesso pelo seu aparelho</h2><p>Use o reconhecimento facial, a digital ou o bloqueio que seu aparelho oferecer. O NEXO não recebe sua senha nem seus dados biométricos.</p><p class="nx175-note">Chaves podem ser sincronizadas pelo gerenciador do aparelho.</p><button type="button" class="primary" data-action="enable">Ativar desbloqueio</button><button type="button" class="secondary" data-action="skip">Continuar para o NEXO</button><button type="button" class="secondary nx175-revoke" data-action="revoke">Remover todas as minhas chaves</button><p role="status" aria-live="polite" class="nx175-status"></p>';
   document.body.append(panel);
   const status=panel.querySelector('.nx175-status'),enable=panel.querySelector('[data-action=enable]'),skip=panel.querySelector('[data-action=skip]'),revoke=panel.querySelector('[data-action=revoke]');
   revoke.hidden=!state.count;
   let working=false,closed=false,confirm=false;
   function done(){if(closed)return;closed=true;panel.remove();resolve();}
   function lock(on){working=on;for(const b of panel.querySelectorAll('button'))b.disabled=on;}
   panel.addEventListener('cancel',e=>{e.preventDefault();if(!working)done();});
   skip.onclick=done;
   enable.onclick=async()=>{
    if(working)return;lock(true);status.textContent='Confirme o desbloqueio na janela do aparelho.';
    try{
     const init=await endpoint(call,'register-options',{token});
     const c=await navigator.credentials.create({publicKey:options(init.options,true)});
     const result=await endpoint(call,'register-verify',{flow:init.flow,credential:serialize(c,true)});
     remember(result.credentialId);done();
    }catch(e){status.textContent=msg(e);lock(false);}
   };
   revoke.onclick=async()=>{
    if(working)return;
    if(!confirm){confirm=true;status.textContent='Isso remove suas chaves deste endereço do NEXO e encerra suas demais sessões. Pressione novamente para confirmar.';revoke.textContent='Confirmar remoção';return;}
    lock(true);try{await endpoint(call,'revoke',{token,confirm:true});remember('');revoke.hidden=true;status.textContent='Chaves removidas. Você pode cadastrar outra ou continuar.';}catch(e){status.textContent=msg(e);}finally{confirm=false;revoke.textContent='Remover todas as minhas chaves';lock(false);}
   };
   try{panel.showModal();}catch{panel.setAttribute('open','');}
  });
 }
 refresh();
 return {refresh,offer};
}
