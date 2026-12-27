import {whiteMode2143} from './nexo-ao-vivo-v2143.js';
// NEXO_INDEPENDENTE_V176
import {isolated176,mainHistory176} from './nexo-independencia-v176.js';
import {defaultHistory168,validHistory168,historyPayload168} from './nexo-history-link-v168.js'; // NEXO_V168_LINKS
import {readReactions} from './nexo-reactions-v125.js'; // NEXO_REACTIONS_V125
// NEXO_V90_CAPTURE_CHRONO
// NEXO_BRANCOS_V84
// NEXO_V83_TELEGRAM_CAPTURA
// NEXO_BLITZ_DESTINOS_V79
// NEXO_PRIVATE_V76
import {sameMedia,cleanMedia,usedAssets} from './nexo-media-own.js'; // NEXO_V64_OWN_MEDIA
import {whitePhoto,whitePhotoPreview} from './nexo-white-photo-v63.js'; // NEXO_PHOTO_V63
// NEXO_BRANCO_V11_UNIFICADO
// NEXO BRANCO VIP V1 — isolated R2 namespace, standalone Telegram bot.
const ROOT='nexo-branco-vip/v1/';
const KEY={cfg:ROOT+'config.json',token:ROOT+'bot-aes.json',groups:ROOT+'groups.json',media:ROOT+'media.json',owner:'nexo-v3/telegram/owner.json'};
const events=['attention','entry','green','red'];
// NEXO_WHITE_V126
const legacyDefs=[
 {id:'branco-r1',name:'Pedra 4 → próxima dezena',description:'Depois da pedra 4, use o minuto da pedra seguinte e calcule a próxima dezena.'},
 {id:'branco-r2',name:'Pedra 11 → minuto final 4',description:'Pedra 11: um minuto anterior como referência; próximo minuto terminado em 4.'},
 {id:'branco-r3',name:'Branco + vizinhos',description:'Padrão: vizinhos do branco. Ao confirmar, sinal imediato no minuto atual com proteção +4.'},
 {id:'branco-r4',name:'Branco no minuto 0',description:'Padrão do branco no minuto 00/10/20/30/40/50; sinal no minuto em que fechar e proteção +4.'},
 {id:'branco-r5',name:'Pedra devedora após 4',description:'Número imediatamente depois da pedra 4: branco nas próximas N rodadas.'},
 {id:'branco-r6',name:'Pedra devedora antes do 11',description:'Número imediatamente antes da pedra 11: branco nas próximas N rodadas.'}
 ,{id:'branco-r7',name:'Formação de minutos',description:'Duas coloridas entre pretas: concatenação dos dígitos. Apenas minuto futuro; proteção +4.'},
 {id:'branco-r8',name:'Preta + minuto do branco',description:'Preta imediatamente antes de branco no mesmo minuto: somar número e minuto. Apenas horário futuro; proteção +4.'},
 {id:'branco-r9',name:'Soma em duas etapas',description:'Duas pretas e branco no mesmo minuto da última preta: somar a preta ao minuto; aguardar o minuto calculado fechar e somar suas coloridas. Apenas horário futuro; proteção +4.'}
 ,{id:'branco-r10',name:'Duplo Branco — Minuto',description:'Diferença positiva de 1 a 9 entre vizinhos de dois brancos no mesmo minuto; próximo final igual à diferença e proteção +4.'},
 {id:'branco-r11',name:'Duplo Branco — Devedora',description:'Diferença positiva entre vizinhos de dois brancos no mesmo minuto; aguardar repetição da pedra e observar até 4 casas.'},
 {id:'branco-r12',name:'4 seguido de Branco',description:'4 e branco consecutivos no mesmo minuto: +10 minutos; proteção +4.'},
 {id:'branco-r13',name:'Branco seguido de 11',description:'Branco e 11 consecutivos no mesmo minuto ou minuto seguinte: minuto do branco +10, primeira casa; proteção +4.'},
 {id:'branco-r14',name:'Minuto com rodada isolada',description:'Sequência 2–1–2 em três minutos consecutivos, sem salto de sequência: minuto central +10; proteção +4.'}
 ,{id:'branco-r15',name:'Branco casado com 00',description:'Branco no minuto 00, confirmacao dos vizinhos: +10 minutos; protecao +4.'}
 ,{id:'branco-r16',name:'Pedra casada + branco',description:'Segunda pedra igual ao minuto; branco na segunda rodada do minuto seguinte: referencia +10; protecao +4.'}
 ,{id:'branco-r17',name:'Duas laranjas entre pretos',description:'Duas laranjas no mesmo minuto, entre pretas: concatenacao de minuto futuro; protecao +4.'}
];
// NEXO_V153_STRATEGIES
const defs=[{id:'branco-subtracao-casas',name:'Subtração de Casas',description:'Duas pedras consecutivas iguais entre duas pedras externas; diferença e referência de minuto.',isNew:true},{"id":"branco-cerco","name":"Cerco do Branco","description":"4 → X → 11; quatro casas após a confirmação.","isNew":true},{"id":"branco-sucessora-4","name":"Sucessora do 4","description":"4 → X; quatro casas após a confirmação.","isNew":true},{"id":"branco-antecessora-11","name":"Antecessora do 11","description":"X → 11; quatro casas após a confirmação.","isNew":true}];
/* NEXO_V165_SOMAS: separate from fixed four-rule historical analyzer. */
const sumDefs165=[{id:'branco-soma-mesmo-minuto',name:'Soma do mesmo minuto',description:'Três horários dinâmicos com margem de um minuto antes e depois.',isNew:true},{id:'branco-soma-tres-pedras',name:'Soma das 3 pedras',description:'Vizinhos do branco, soma dinâmica e proteção +4; margem de um minuto antes e depois.',isNew:true}];
/* NEXO_V170_FORMACAO */
const formationDef170={id:'branco-formacao-minutos-v170',name:'Formação de minutos (0 a 9)',description:'Duas pedras consecutivas de qualquer cor, dígitos 0 a 9. Minuto válido e futuro; proteção +4.',isNew:true};
const catalogDefs165=[...defs,...sumDefs165,formationDef170];
async function formationReady170(env){const h=await get(env,ROOT+'heartbeat.json',null),age=Date.now()/1000-Number(h?.at||0);return h?.nx170Motor===true&&h?.nx165Motor===true&&age>=-5&&age<100;}
const sumsEnabled165=cfg=>sumDefs165.some(d=>cfg.strategies?.some(s=>s.id===d.id&&s.enabled===true));
async function sumReady165(env){const h=await get(env,ROOT+'heartbeat.json',null),age=Date.now()/1000-Number(h?.at||0);return h?.nx165Motor===true&&age>=-5&&age<100;}
const scoreDefs=[...legacyDefs,...catalogDefs165];
// NEXO_V166_SELECTION — retain requested selection; readiness only affects dispatch.
export function dispatchStrategies166(strategies,sumReady){return strategies.map(s=>({...s,enabled:s.enabled===true&&(!['branco-soma-mesmo-minuto','branco-soma-tres-pedras'].includes(s.id)||sumReady===true)}));}

// NEXO_V89_BRANCOS
// NEXO_V88_BRANCOS
// NEXO_V62_BRANCOS
const defaults=()=>({version:1,privateOnly:false,captureDirection:'right',enabled:false,revision:0,protection:true,offset:4,houses4:4,houses11:4,captureEnabled:false,captureCaption:'',redNotifications:true,historyLink168:defaultHistory168(),entryLinkEnabled:false,entryLinkReply:false,entryLinkName:'Entre aqui',entryLinkUrl:'',replyToEntry:true,debtPriority:true,debtEnterNow:true,debtHouseMessages:true,deleteHouseMessages:true,templates:{attention:{text:'⚠️ ATENÇÃO · BRANCO',type:'text',assetId:''},entry:{text:'BLITZ PRO BRANCO\n     ▫️{hora}:{minuto}▫️{numero}',type:'text',assetId:''},green:{text:'✅ GREEN BRANCO',type:'text',assetId:''},red:{text:'🔴 RED BRANCO',type:'text',assetId:''}},strategies:catalogDefs165.map(x=>({...x,enabled:false})),catalogV153:true,updatedAt:0});
const normalizeCfg=x=>({...defaults(),...x,catalogV153:true,enabled:x?.catalogV155===true&&x?.enabled===true,smartV126:false,historyPrivateV107:false,captureDirection:'right',captureEnabled:x?.captureEnabled===true,redNotifications:x?.redNotifications!==false,replyToEntry:x?.replyToEntry!==false,debtPriority:x?.debtPriority!==false,debtEnterNow:x?.debtEnterNow!==false,debtHouseMessages:x?.debtHouseMessages!==false,deleteHouseMessages:x?.deleteHouseMessages!==false,protection:true,offset:4,strategies:catalogDefs165.map(d=>({...d,enabled:x?.catalogV153===true&&x?.strategies?.find(s=>s.id===d.id)?.enabled===true})),houses4:Number.isInteger(x?.houses4)?x.houses4:4,houses11:Number.isInteger(x?.houses11)?x.houses11:4});
const j=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(e,status=400)=>j({ok:false,error:e},status);
const get=async(env,k,d)=>{const r=await env.R2.get(k);if(!r)return structuredClone(d);try{return await r.json()}catch{throw Error('JSON corrompido em '+k)}};
const put=(env,k,o)=>env.R2.put(k,JSON.stringify(o),{httpMetadata:{contentType:'application/json'}});
const utf=new TextEncoder();
const secret=env=>env.NEXO_BOT_ENCRYPTION_KEY || env.NEXO_BRANCO_KEY || '';
async function cryptoKey(env){if(secret(env).length<32)throw Error('Configure o secret NEXO_BOT_ENCRYPTION_KEY ou NEXO_BRANCO_KEY (minimo 32 caracteres).');const digest=await crypto.subtle.digest('SHA-256',utf.encode(secret(env)));return crypto.subtle.importKey('raw',digest,{name:'AES-GCM'},false,['encrypt','decrypt'])}
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function saveToken(env,token){const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode('NEXO-BRANCO-VIP-1')},await cryptoKey(env),utf.encode(token));await put(env,KEY.token,{v:1,iv:b64(iv),cipher:b64(cipher)})}
export async function openToken(env){const stored=await get(env,KEY.token,null);if(!stored)return null;const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(stored.iv),additionalData:utf.encode('NEXO-BRANCO-VIP-1')},await cryptoKey(env),un64(stored.cipher));return new TextDecoder().decode(raw)}
async function stats(env){return get(env,ROOT+'scores.json',{})}
// NEXO_V156_WHITE — readiness != delivery/running. Only authenticated motor sync can report readiness.
async function motorReadyV155(env){const now=Math.floor(Date.now()/1000);const fresh=h=>{const age=now-Number(h?.at||0);return age>=-5&&age<100;};const h=await get(env,ROOT+'heartbeat.json',null);if(h?.motorV155===true&&fresh(h))return true;const r=await get(env,ROOT+'motor-ready-v156.json',null);return r?.version===156&&fresh(r);}
async function persistConfigV153(env,next){
  const rawBefore=await get(env,KEY.cfg,null);
  if(rawBefore&&rawBefore.catalogV153!==true){await put(env,ROOT+'backup-catalog-v153-'+crypto.randomUUID()+'.json',rawBefore);next.runEpoch=(Number(rawBefore.runEpoch)||0)+1;}
  delete next.catalogV152;next.catalogV153=true;next.catalogV155=true;next.smartV126=false;
  await put(env,KEY.cfg,next);
}
export function validCfg(b,prev,motorReady=false){ // NEXO_WHITE_V75
 if(!b||typeof b!=='object')throw Error('JSON invalido');
 const cfg={...prev};
 // New rule can be selected, but cannot authorize live sends until the motor supports it.
 if(b.enabled===true&&!motorReady)throw Error("Motor V155 ainda não confirmou a inicialização."); // NEXO_V155_WHITE
 if(b.smartV126===true)throw Error("Regras anteriores removidas do catalogo ativo.");
 if(b.smartV126!==undefined){if(typeof b.smartV126!=='boolean')throw Error('BOT INTELIGENTE invalido');cfg.smartV126=b.smartV126;} // NEXO_WHITE_HISTORY_V107
 cfg.historyPrivateV107=false; // NEXO_HISTORICO_UNICO_V108
 if(b.historyCountV107!==undefined){if(![50,100].includes(b.historyCountV107))throw Error('Escolha 50 ou 100 pedras');cfg.historyCountV107=b.historyCountV107;}
 // NEXO_V89: isolated per-rule save; the normal strategy switch remains independent.
 if(b.exactNotice!==undefined){const n=b.exactNotice;if(!n||!defs.some(d=>d.id===n.id)||typeof n.enabled!=='boolean'||typeof n.message!=='string'||n.message.trim().length>900)throw Error('Aviso invalido');cfg.exactNotices={...(prev.exactNotices||{}),[n.id]:{enabled:n.enabled,message:n.message.trim()}};}
 // NEXO_V6_PRIVADO
 if(b.privateOnly!==undefined){if(typeof b.privateOnly!=="boolean")throw Error("Modo privado invalido");cfg.privateOnly=b.privateOnly;}
 if(typeof b.enabled==='boolean')cfg.enabled=b.enabled;
 // Changing destinations never authorizes a running motor to send to new chats.
 if(b.privateOnly!==undefined&&b.privateOnly!==(prev.privateOnly===true))cfg.enabled=false;
 if(b.captureDirection!==undefined){if(!['left','right'].includes(b.captureDirection))throw Error('Direcao da captura invalida');cfg.captureDirection='right';}
 if(b.captureCaption!==undefined){if(typeof b.captureCaption!=='string'||b.captureCaption.length>900)throw Error('Legenda excede 900 caracteres');cfg.captureCaption=b.captureCaption;}
 if(b.captureEnabled!==undefined){if(typeof b.captureEnabled!=='boolean')throw Error('Captura deve ser verdadeiro ou falso');cfg.captureEnabled=b.captureEnabled;}
 if(b.historyLink168!==undefined)cfg.historyLink168=validHistory168(b.historyLink168);
 if(b.entryLinkReply!==undefined){if(typeof b.entryLinkReply!=='boolean')throw Error('Marcacao do link invalida');cfg.entryLinkReply=b.entryLinkReply;}
 if(b.entryLinkEnabled!==undefined){if(typeof b.entryLinkEnabled!=='boolean')throw Error('Link ativo invalido');cfg.entryLinkEnabled=b.entryLinkEnabled}
 if(b.entryLinkName!==undefined){if(typeof b.entryLinkName!=='string'||b.entryLinkName.trim().length>70)throw Error('Nome do link muito longo');cfg.entryLinkName=b.entryLinkName.trim()}
 if(b.entryLinkUrl!==undefined){if(typeof b.entryLinkUrl!=='string'||b.entryLinkUrl.trim().length>600)throw Error('URL de entrada excede 600 caracteres');const s=b.entryLinkUrl.trim();if(s){let u;try{u=new URL(s)}catch{throw Error('URL de entrada invalida')}if(u.protocol!=='https:'||u.username||u.password||!u.hostname||u.hostname==='localhost')throw Error('Use link externo HTTPS');cfg.entryLinkUrl=u.href}else cfg.entryLinkUrl=''}
 if(cfg.entryLinkEnabled&&(!cfg.entryLinkUrl||!cfg.entryLinkName))throw Error('Informe nome e link antes de habilitar');

 for(const key of ['redNotifications','replyToEntry','debtPriority','debtEnterNow','debtHouseMessages','deleteHouseMessages']){if(b[key]!==undefined){if(typeof b[key]!=='boolean')throw Error('Opcao '+key+' deve ser booleana');cfg[key]=b[key]}}
 cfg.protection=true;
 cfg.offset=4;
 for(const field of ['houses4','houses11']){if(b[field]!==undefined){if(!Number.isInteger(b[field])||b[field]<1||b[field]>30)throw Error('Casas devem ficar de 1 a 30');cfg[field]=b[field]}}
 if(b.strategies!==undefined){const list=b.strategies;const expected=Array.isArray(list)&&list.length===catalogDefs165.length?catalogDefs165:Array.isArray(list)&&list.length===defs.length+sumDefs165.length?[...defs,...sumDefs165]:defs;if(!Array.isArray(list)||list.length!==expected.length||expected.some((d,i)=>list[i]?.id!==d.id||typeof list[i].enabled!=='boolean'))throw Error('Catalogo atualizado. Recarregue a pagina.');cfg.strategies=catalogDefs165.map(d=>({...d,enabled:(list.find(x=>x.id===d.id)||prev.strategies?.find(x=>x.id===d.id))?.enabled===true}));}
 if(b.templates!==undefined){if(!b.templates||typeof b.templates!=='object')throw Error('Modelos invalidos');const all=cfg.templates={...cfg.templates};for(const e of events){if(!b.templates[e])continue;const x=b.templates[e],type=x.type||'text';if(!['text','sticker','gif'].includes(type)||typeof x.text!=='string'||x.text.length>1500)throw Error('Modelo invalido em '+e);all[e]={type,text:type==='text'?x.text:'',assetId:type==='text'?'':String(x.assetId||'')}; /* NEXO_BIBLIOTECA_CENTRAL_V7 */}}
 // NEXO_V97: changes to master enable survive brief off/on between polls.
 if(cfg.enabled!==prev.enabled)cfg.runEpoch=(Number(prev.runEpoch)||0)+1;
 cfg.revision=(Number(prev.revision)||0)+1;cfg.updatedAt=Math.floor(Date.now()/1000);return cfg;
}
// Called from routeAdmin AFTER cookie authorization.
// NEXO_V157_ANALISADOR — separate historical statistics, no Telegram or live configuration writes.
const nx157ids=['branco-subtracao-casas','branco-cerco','branco-sucessora-4','branco-antecessora-11'];
const nx157key=ROOT+'analisador-v157-config.json',nx157result=ROOT+'analisador-v157-result.json';
async function nx157config(env){return get(env,nx157key,{enabled:false,generation:'initial'});}
function nx157valid(s){
 const integer=(n,max=100000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 if(!s||s.version!==157||!['start','end','first','last'].every(k=>integer(s[k],4102444800))||s.end-s.start!==86400||Math.abs(Date.now()/1000-s.end)>300||!integer(s.rounds,50000)||!integer(s.gaps,s.rounds)||typeof s.complete!=='boolean'||!Array.isArray(s.results)||s.results.length!==4)return false;
 if(s.rounds?(s.first<s.start||s.last>s.end||s.first>s.last):(s.first!==0||s.last!==0||s.complete))return false;
 if(s.complete&&(s.gaps!==0||s.first>s.start+120||s.last<s.end-120))return false;
 return s.results.every((r,i)=>r.id===nx157ids[i]&&['entries','green','red','pending','incomplete','whiteRounds'].every(k=>integer(r[k],s.rounds))&&r.entries===r.green+r.red+r.pending+r.incomplete);
}
async function nx157admin(req,env){
 let c=await nx157config(env);
 if(req.method==='POST'){
  const b=await req.json().catch(()=>null);if(typeof b?.enabled!=='boolean')return fail('Estado inválido');
  if(c.enabled!==b.enabled){c={enabled:b.enabled,generation:crypto.randomUUID()};await put(env,nx157key,c);}
 }else if(req.method!=='GET')return fail('Método inválido',405);
 const r=await get(env,nx157result,null);
 return j({ok:true,version:157,enabled:c.enabled,generation:c.generation,snapshot:r?.generation===c.generation?r.snapshot:null});
}
async function nx157ingest(req,env){
 const c=await nx157config(env);
 if(req.method==='GET')return j({ok:true,version:157,...c});
 if(req.method!=='POST')return fail('Método inválido',405);
 const text=await req.text();if(text.length>12000)return fail('Resultado excede limite',413);
 let b;try{b=JSON.parse(text)}catch{return fail('JSON inválido');}
 if(!c.enabled||b.generation!==c.generation)return fail('Analisador desativado ou configuração alterada',409);
 if(!nx157valid(b.snapshot))return fail('Resultado inválido');
 await put(env,nx157result,{generation:c.generation,snapshot:b.snapshot});return j({ok:true,version:157});
}

// NEXO_V164_REPETICAO
// NEXO_V159_INTELIGENTE
const nx159Key=ROOT+'inteligente-v159-config.json',nx159Result=ROOT+'inteligente-v159-result.json';
async function nx159Ready(env){const h=await get(env,ROOT+'heartbeat.json',null),age=Date.now()/1000-Number(h?.at||0);return h?.nx159Motor===true&&h?.nx164Motor===true&&age>=-5&&age<100;}
async function nx159Cfg(env){const c=await get(env,nx159Key,{enabled:false,generation:'initial'});return c.ruleVersion===164&&Number.isInteger(c.houses)&&c.houses>=0&&c.houses<=4?c:{...c,ruleVersion:164,houses:4,generation:'v164-'+String(c.generation||'initial')};}
async function nx164Houses(req,env){
 let c=await nx159Cfg(env);
 if(req.method==='POST'){
  const b=await req.json().catch(()=>null);if(!Number.isInteger(b?.houses)||b.houses<0||b.houses>4)return fail('Escolha de 0 a 4 casas.');
  const cfg=normalizeCfg(await get(env,KEY.cfg,defaults()));if(cfg.enabled)return fail('Pause o motor Branco antes de alterar as casas.',409);
  if(c.houses!==b.houses){c={...c,houses:b.houses,generation:crypto.randomUUID()};await put(env,nx159Key,c);}
 }else if(req.method!=='GET')return fail('Método inválido',405);
 return j({ok:true,version:164,houses:c.houses,ready:await nx159Ready(env)});
}
function nx159Valid(s){
 const integer=(v,max=4102444800)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 if(!s||s.version!==159||s.ruleVersion!==164||!Number.isInteger(s.houses)||s.houses<0||s.houses>4||!['start','end','first','last'].every(k=>integer(s[k]))||Math.abs(Date.now()/1000-s.end)>300||s.end<s.start||s.end-s.start>86400||!integer(s.rounds,50000)||!integer(s.gaps,s.rounds)||typeof s.complete!=='boolean'||!Array.isArray(s.results)||s.results.length!==defs.length)return false;
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});if(day.format(new Date(s.start*1000))!==day.format(new Date(s.end*1000)))return false;
 const hour=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});if(hour.format(new Date(s.start*1000))!=='00:00:00')return false;
 if(s.rounds?(s.first<s.start||s.last>s.end||s.first>s.last):(s.first!==0||s.last!==0||s.complete))return false;
 const count=r=>r&&['entries','green','red','pending','incomplete'].every(k=>integer(r[k],s.rounds))&&r.entries===r.green+r.red+r.pending+r.incomplete;
 return s.results.every((r,i)=>r.id===defs[i].id&&count(r)&&Array.isArray(r.byNumber)&&r.byNumber.length<=15&&r.byNumber.every(x=>count(x)&&integer(x.number,14))&&new Set(r.byNumber.map(x=>x.number)).size===r.byNumber.length&&(i===0?r.byNumber.length===0:['entries','green','red','pending','incomplete'].every(k=>r.byNumber.reduce((a,x)=>a+x[k],0)===r[k])));
}
async function nx159Admin(req,env){
 let c=await nx159Cfg(env);
 if(req.method==='POST'){const b=await req.json().catch(()=>null);if(typeof b?.enabled!=='boolean')return fail('Estado inválido');if(c.enabled!==b.enabled){c={...c,enabled:b.enabled,generation:crypto.randomUUID()};await put(env,nx159Key,c);}}
 else if(req.method!=='GET')return fail('Método inválido',405);
 const r=await get(env,nx159Result,null);return j({ok:true,version:159,...c,snapshot:c.enabled&&r?.generation===c.generation&&r.snapshot?.ruleVersion===164&&r.snapshot?.houses===c.houses?r.snapshot:null});
}
async function nx159Ingest(req,env){
 const c=await nx159Cfg(env);if(req.method==='GET')return j({ok:true,version:159,...c});if(req.method!=='POST')return fail('Método inválido',405);
 const raw=await req.text();if(raw.length>25000)return fail('Resultado excede limite',413);let b;try{b=JSON.parse(raw)}catch{return fail('JSON inválido');}
 if(!c.enabled||b.generation!==c.generation)return fail('Análise desativada ou configuração alterada',409);if(!nx159Valid(b.snapshot)||b.snapshot.houses!==c.houses)return fail('Resultado inválido');
 const last=await get(env,nx159Result,null);if(last?.generation===c.generation&&last.snapshot?.end>b.snapshot.end)return fail('Resultado anterior',409);
 await put(env,nx159Result,{generation:c.generation,snapshot:b.snapshot});return j({ok:true,version:159});
}

export async function brancoVipAdmin(req,env,url){
 const p=url.pathname;if(!p.startsWith('/api/adm/branco-vip'))return null;
 if(!env.R2)return fail('R2 indisponivel',503);
 if(p==='/api/adm/branco-vip/casas-v164')return nx164Houses(req,env);
 if(p==='/api/adm/branco-vip/inteligente-v159')return nx159Admin(req,env);
 if(p==='/api/adm/branco-vip/analisador-v157')return nx157admin(req,env);
 const cfg=normalizeCfg(await get(env,KEY.cfg,defaults())),owner=await get(env,KEY.owner,null);
 const groups=await get(env,KEY.groups,[]),media=await get(env,KEY.media,[]);
 if(p==='/api/adm/branco-vip'&&req.method==='GET')return j({ok:true,...(isolated176(env)?{historyV176:await mainHistory176(env)}:{}),config:cfg,ownerIdConfigured:!!owner?.id,tokenConfigured:!!await get(env,KEY.token,null),groups,media,scores:await stats(env),heartbeat:await get(env,ROOT+'heartbeat.json',null),captureHeartbeat:await get(env,ROOT+'capture-heartbeat.json',null),supervisorV148:await get(env,ROOT+'supervisor-v148.json',null),motorReadyV155:await motorReadyV155(env),sumReady165:await sumReady165(env),formationReady170:await formationReady170(env),nx159Ready:await nx159Ready(env)});
 // NEXO_BRANCOS_V851: route inside authenticated admin handler.
 if(p==='/api/adm/branco-vip/capture-preview'&&req.method==='GET')return whitePhotoPreview(env,'blitz-double');
 if(p.startsWith('/api/adm/branco-vip/preview/')&&req.method==='GET'){
  const id=p.split('/').pop(),item=media.find(x=>x.id===id);if(!item)return fail('Midia nao encontrada',404);
  const file=await env.R2.get(ROOT+'preview/'+id);if(!file)return fail('Previa ainda nao enviada',404);
  return new Response(file.body,{headers:{'Content-Type':item.mime||'application/octet-stream','Cache-Control':'private,max-age=120','X-Content-Type-Options':'nosniff','Content-Disposition':'inline'}})
 }
 if(p==='/api/adm/branco-vip/token'&&req.method==='POST'){
  const b=await req.json().catch(()=>null),token=String(b?.token||'').trim();
  if(!/^\d{5,15}:[A-Za-z0-9_-]{20,}$/.test(token))return fail('Token de Telegram invalido');
  const reply=await fetch('https://api.telegram.org/bot'+token+'/getMe');const result=await reply.json().catch(()=>({}));
  if(!reply.ok||!result.ok)return fail('Telegram nao reconheceu o token',400);
  await saveToken(env,token);return j({ok:true,username:result.result.username||'',notice:'Token salvo criptografado; nao e retornado ao navegador.'})
 }
 if(p==='/api/adm/branco-vip/config'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);const ready=await motorReadyV155(env);if(b?.enabled===true&&!ready&&!isolated176(env))return fail('Motor V155 ainda não confirmou a inicialização no Android.',409);let next;try{next=validCfg(b,cfg,ready||isolated176(env))}catch(e){return fail(e.message)}
  // NEXO_V166: persist selection even offline. Sync gates unsupported rules, not the whole motor.
  if(Object.values(next.templates).some(x=>x.type!=='text'&&!media.some(m=>m.id===x.assetId&&m.kind===x.type)))return fail('Selecione uma midia existente para o evento');
  if(next.privateOnly===true&&!owner?.id)return fail('Vincule primeiro o privado do bot',409);
  if(next.enabled&&!await get(env,KEY.token,null))return fail('Cadastre um token antes de ligar o branco',409);
  if(next.enabled&&!(next.privateOnly===true?owner?.id:groups.some(x=>x.selected&&x.admin)))return fail('Vincule o privado ou selecione grupo autorizado conforme o modo',409);
  await persistConfigV153(env,next);return j({ok:true,config:next,sumReady165:await sumReady165(env),formationReady170:await formationReady170(env),nx159Ready:await nx159Ready(env)})
 }
 // NEXO_BRANCO_MEDIA_V5: isolated under nexo-branco-vip/v1/, never touches Crash or Cores.
 if(p==='/api/adm/branco-vip/media/dedup'&&req.method==='POST'){
   if(cfg.enabled)return fail('Pause o motor antes de limpar a biblioteca',409);
   const result=cleanMedia(media,usedAssets(cfg.templates));
   if(result.removed.length){await put(env,ROOT+'media-backup-v64-'+crypto.randomUUID()+'.json',media);await put(env,KEY.media,result.items)}
   return j({ok:true,removed:result.removed.length});
 }
 if(p==='/api/adm/branco-vip/media/import'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);
  if(!b||typeof b.data!=='string'||b.data.length>6800000||typeof b.mime!=='string'||typeof b.name!=='string')return fail('Arquivo invalido ou excede limite',400);
  if(!owner?.id)return fail('Vincule primeiro o ID privado do administrador',409);
  const mime=b.mime,kind=b.kind;
  if(!(kind==='sticker'&&['image/webp','image/png','application/x-tgsticker','video/webm'].includes(mime)||kind==='gif'&&['image/gif','video/mp4'].includes(mime)))return fail('Stickers: PNG/WEBP/TGS/WEBM; GIFs: GIF/MP4',400);
  if(!/^[A-Za-z0-9+/]*={0,2}$/.test(b.data))return fail('Arquivo codificado incorretamente',400);
  let raw;try{raw=Uint8Array.from(atob(b.data),c=>c.charCodeAt(0))}catch{return fail('Arquivo invalido',400)}
  if(raw.length<30||raw.length>4*1024*1024)return fail('Arquivo deve ter entre 30 bytes e 4 MB',413);
  const webp=raw.length>12&&String.fromCharCode(...raw.slice(0,4))==='RIFF'&&String.fromCharCode(...raw.slice(8,12))==='WEBP';
  const png=raw.length>8&&raw[0]===137&&raw[1]===80&&raw[2]===78&&raw[3]===71;
  const gif=raw.length>6&&String.fromCharCode(...raw.slice(0,3))==='GIF';
  const mp4=raw.length>8&&String.fromCharCode(...raw.slice(4,8))==='ftyp';
  const tgs=raw.length>10&&raw[0]===31&&raw[1]===139&&raw[2]===8;
  const webm=raw.length>10&&raw[0]===26&&raw[1]===69&&raw[2]===223&&raw[3]===163;
  if(!(mime==='image/webp'&&webp||mime==='image/png'&&png||mime==='image/gif'&&gif||mime==='video/mp4'&&mp4||mime==='application/x-tgsticker'&&tgs||mime==='video/webm'&&webm))return fail('Extensao e formato real do arquivo nao correspondem',400);
  if(media.length>=100)return fail('Biblioteca cheia (100). Exclua uma midia nao utilizada antes de importar',409);
  let token;try{token=await openToken(env)}catch{return fail('Chave do bot Branco indisponivel',503)}
  if(!token)return fail('Cadastre o bot Branco antes de importar',409);
  const method=kind==='sticker'?'sendSticker':'sendAnimation',field=kind==='sticker'?'sticker':'animation';
  const form=new FormData();form.append('chat_id',String(owner.id));form.append(field,new Blob([raw],{type:mime}),kind==='sticker'?'branco.'+(webp?'webp':png?'png':tgs?'tgs':'webm'):'branco.'+(gif?'gif':'mp4'));
  let telegramResp;
  try{const r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',body:form,signal:AbortSignal.timeout(25000)});telegramResp=await r.json();if(!r.ok||!telegramResp.ok)throw Error(String(telegramResp?.description||r.status).slice(0,120))}
  catch(e){return fail('Telegram recusou importar: '+String(e.message||e).slice(0,130),502)}
  const x=telegramResp.result?.sticker||telegramResp.result?.animation;
  if(!x?.file_id)return fail('Telegram aceitou mas nao informou file_id; revise o privado do bot',502);
   const duplicate=media.find(m=>sameMedia(m,{kind,fileId:x.file_id,fileUniqueId:x.file_unique_id}));if(duplicate)return j({ok:true,id:duplicate.id,name:duplicate.name,kind,duplicate:true});
  const id='b'+crypto.randomUUID().replaceAll('-',''),name=b.name.slice(0,60).trim()||('BRANCO '+kind);
  try{
   await env.R2.put(ROOT+'preview/'+id,raw,{httpMetadata:{contentType:mime}});
   await put(env,KEY.media,[...media,{id,kind,fileId:x.file_id,fileUniqueId:x.file_unique_id||null,mime,name,createdAt:Date.now(),origin:'admin-upload-branco'}].slice(-100));
  }catch(e){return fail('Telegram recebeu, mas R2 nao salvou. Nao repita sem conferir biblioteca: '+String(e.message||e).slice(0,90),502)}
  return j({ok:true,id,name,kind,notice:'Importado para a biblioteca Branco VIP e enviado ao privado do bot Branco.'});
 }
 if(p==='/api/adm/branco-vip/media/remove'&&req.method==='POST'){
  const b=await req.json().catch(()=>null),id=String(b?.id||'');
  if(!/^b[a-f0-9]{32}$/.test(id))return fail('ID invalido',400);
  const item=media.find(x=>x.id===id);if(!item)return fail('Midia nao encontrada',404);
  if(Object.values(cfg.templates||{}).some(t=>t.assetId===id))return fail('Midia esta sendo utilizada em uma mensagem: altere a mensagem primeiro',409);
  await put(env,KEY.media,media.filter(x=>x.id!==id));await env.R2.delete(ROOT+'preview/'+id);
  return j({ok:true,notice:'Removida somente da biblioteca do Branco VIP'});
 }
 if(p==='/api/adm/branco-vip/media/bot-status'&&req.method==='GET'){
  let token;try{token=await openToken(env)}catch{return fail('Chave do bot Branco indisponivel',503)}
  if(!token)return j({ok:true,configured:false});
  try{
   const [meReq,webReq]=await Promise.all([fetch('https://api.telegram.org/bot'+token+'/getMe',{signal:AbortSignal.timeout(9000)}),fetch('https://api.telegram.org/bot'+token+'/getWebhookInfo',{signal:AbortSignal.timeout(9000)})]);
   const me=await meReq.json(),web=await webReq.json();
   if(!me.ok||!web.ok)return fail('Telegram nao confirmou o bot ou webhook',502);
   return j({ok:true,configured:true,username:me.result.username||'',webhookActive:!!web.result?.url,ownerConfigured:!!owner?.id,mediaCount:media.length});
  }catch{return fail('Nao foi possivel consultar Telegram agora',502)}
 }

 // NEXO_BRANCO_PUXAR_V6: admin commands, authenticated by routeAdmin.
 if(p==='/api/adm/branco-vip/pull'&&req.method==='POST'){
  const current=await get(env,ROOT+'pull-request-v6.json',{revision:0});
  const desired={revision:(Number(current.revision)||0)+1,requestedAt:Date.now()};
  await put(env,ROOT+'pull-request-v6.json',desired);
  return j({ok:true,revision:desired.revision,notice:'Consulta solicitada. O Termux ja consulta o bot a cada ciclo. Mensagens antigas consumidas nao podem ser restauradas.'});
 }
 if(p==='/api/adm/branco-vip/pull'&&req.method==='GET'){
  const [desired,report]=await Promise.all([get(env,ROOT+'pull-request-v6.json',{revision:0}),get(env,ROOT+'pull-report-v6.json',null)]);
  return j({ok:true,requested:desired,report,mediaCount:media.length});
 }
 if(p==='/api/adm/branco-vip/groups'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);if(!Array.isArray(b?.selected))return fail('Lista invalida');const ids=new Set(b.selected.map(String));
  if([...ids].some(id=>!groups.some(g=>g.id===id&&g.admin)))return fail('Grupo nao autorizado',409);
  if(b.privateOnly!==undefined&&typeof b.privateOnly!=='boolean')return fail('Modo inválido');
  const privateOnly=b.privateOnly??(cfg.privateOnly===true);
  if(privateOnly&&!owner?.id)return fail('Vincule primeiro o privado',409);
  if(!privateOnly&&!ids.size)return fail('Selecione pelo menos um grupo autorizado',409);
  const changed=privateOnly!==(cfg.privateOnly===true);
  const next={...cfg,privateOnly,enabled:changed?false:cfg.enabled,revision:(Number(cfg.revision)||0)+(changed?1:0),updatedAt:Math.floor(Date.now()/1000)};
  if(changed)await persistConfigV153(env,next);
  await put(env,KEY.groups,groups.map(g=>({...g,selected:g.admin&&ids.has(g.id)})));return j({ok:true,config:next})
 }
 return fail('Rota desconhecida',404)
}
const mediaKind=x=>x==='sticker'||x==='gif';
// Called before routeAdmin, authenticated using the existing ingestion token.
export async function brancoVipSync(req,env,url,tokenOK){
 const p=url.pathname;if(!p.startsWith('/api/branco-vip/'))return null;
 if(!tokenOK(req,env))return fail('Nao autorizado',401);
 if(!env.R2)return fail('R2 indisponivel',503);
 if(p==='/api/branco-vip/dispatch-v176'&&req.method==='GET'){
  if(!isolated176(env))return fail('Controle não disponível',409);
  const c=normalizeCfg(await get(env,KEY.cfg,defaults())),h=await mainHistory176(env);
  return j({ok:true,enabled:c.enabled===true&&!await whiteMode2143(env),autoNext2143:await whiteMode2143(env),captureEnabled:c.captureEnabled===true,revision:c.revision,runEpoch:Number(c.runEpoch)||0,historyFresh:h.fresh});
 }
 if(p==='/api/branco-vip/inteligente-v159')return nx159Ingest(req,env);
 if(p==='/api/branco-vip/analisador-v157')return nx157ingest(req,env);
 const cfg=normalizeCfg(await get(env,KEY.cfg,defaults())),groups=await get(env,KEY.groups,[]),owner=await get(env,KEY.owner,null),media=await get(env,KEY.media,[]);
 // NEXO_BRANCO_ADM_V148: authenticated local process report, no secrets.
 if(p==='/api/branco-vip/supervisor-v148'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);
  if(!b||!['motor','guard','capture'].every(k=>typeof b[k]==='boolean'))return fail('Status invalido',400);
  /* NEXO_V173_BRANCO */ const v173=b.version===173;const revision=v173&&Number.isSafeInteger(b.appliedRevision)&&b.appliedRevision>=0?b.appliedRevision:null;
  await put(env,ROOT+'supervisor-v148.json',{motor:b.motor,guard:b.guard,capture:b.capture,version:v173?173:148,appliedRevision:revision,captureEnabled:v173&&b.captureEnabled===true,pollOK:v173&&b.motor===true&&revision!==null&&b.pollOK===true,at:Math.floor(Date.now()/1000)});return j({ok:true});
 }
 // NEXO_BRANCO_PUXAR_V6: ingest token required by brancoVipSync.
 if(p==='/api/branco-vip/pull-report'&&req.method==='POST'){
  const x=await req.json().catch(()=>null);
  if(!x||!['consultando','erro','capturado'].includes(x.status))return fail('Estado invalido',400);
  const report={status:x.status,detail:String(x.detail||'').slice(0,95),captured:Math.max(0,Number(x.captured)||0),at:Math.floor(Date.now()/1000)};
  await put(env,ROOT+'pull-report-v6.json',report);return j({ok:true});
 }
 // NEXO_PIN_BRANCO_V120: dedicated read-only endpoint under the existing ingest authentication.
 if(p==='/api/branco-vip/history-pin-v120'&&req.method==='GET'){
  let token=null;try{token=await openToken(env)}catch{return fail('Chave indisponivel',503)}
  const pref=await get(env,'nexo-history-adm-v1/blitz-branco.json',null);
  return j({ok:true,botToken:token,pref,groups:groups.filter(g=>g.admin===true).map(g=>({id:String(g.id),name:g.name,admin:true,selected:g.selected===true}))});
 }
 if(p==='/api/branco-vip/motor-ready-v156'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);if(b?.version!==156)return fail('Versao invalida',400);
  await put(env,ROOT+'motor-ready-v156.json',{version:156,at:Math.floor(Date.now()/1000)});return j({ok:true});
 }
 if(p==='/api/branco-vip/sync'&&req.method==='GET'){
  let token=null;try{token=await openToken(env)}catch(e){return fail('Chave de criptografia indisponivel',503)}
  const sumReady=await sumReady165(env);const ready170=await formationReady170(env);const heartbeat=await get(env,ROOT+'heartbeat.json',null);
  return j({ok:true,reactionsV125:await readReactions(env,'blitz-branco'),motorVersion:156,nx165Version:165,nx166Version:166,nx170Version:170,formationReady170:ready170,requestedEnabled166:cfg.enabled===true,sumReady165:sumReady,motorReport166:heartbeat?{at:heartbeat.at,running:heartbeat.running===true,nx165Motor:heartbeat.nx165Motor===true,nx159Motor:heartbeat.nx159Motor===true,nx164Motor:heartbeat.nx164Motor===true}:null,nx159Version:159,nx159Smart:await nx159Cfg(env),nx159Ready:await nx159Ready(env),motorReadyV155:await motorReadyV155(env),config:{...cfg,enabled:cfg.enabled&&!await whiteMode2143(env)&&await motorReadyV155(env)&&await nx159Ready(env),strategies:dispatchStrategies166(cfg.strategies,sumReady).map(s=>s.id===formationDef170.id?{...s,enabled:s.enabled===true&&sumReady&&ready170}:s),sendPrivate:cfg.privateOnly===true},groups:cfg.privateOnly===true?[]:groups,media,ownerId:String(owner?.id||''),botToken:token});
 }
 if(p==='/api/branco-vip/photo-v63'&&req.method==='POST'){if(!cfg.enabled||!cfg.captureEnabled)return fail('Captura pausada',409);return whitePhoto(req,env,'blitz-double','right');}
 if(p==='/api/branco-vip/capture-events'&&req.method==='GET'){
  const queue=await get(env,ROOT+'capture-queue.json',[]);
  const nowMs=Date.now();
  return j({ok:true,enabled:cfg.captureEnabled,items:[]});
 }
 if(p==='/api/branco-vip/capture-ack'&&req.method==='POST'){
  const body=await req.json().catch(()=>null),id=String(body?.id||'');
  if(!/^\d{4}-\d{2}-\d{2}-\d{1,12}$/.test(id))return fail('ID invalido');
  const queue=await get(env,ROOT+'capture-queue.json',[]);
  await put(env,ROOT+'capture-queue.json',queue.filter(x=>x.id!==id));
  return j({ok:true});
 }
 if(p==='/api/branco-vip/capture-status'&&req.method==='POST'){
  const body=await req.json().catch(()=>null);
  if(!body||typeof body.running!=='boolean'||typeof body.last!=='string')return fail('Status invalido');
  await put(env,ROOT+'capture-heartbeat.json',{running:body.running,last:body.last.slice(0,60),at:Math.floor(Date.now()/1000)});
  return j({ok:true});
 }
 if(p==='/api/branco-vip/status'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);if(!b||!Number.isSafeInteger(b.seq)||b.seq<0||typeof b.running!=='boolean')return fail('Status invalido');
  await put(env,ROOT+'heartbeat.json',{seq:b.seq,running:b.running,motorV155:b.motorV155===true,nx159Motor:b.nx159Motor===true,nx164Motor:b.nx164Motor===true,nx165Motor:b.nx165Motor===true,nx170Motor:b.nx170Motor===true,at:Math.floor(Date.now()/1000)});return j({ok:true})
 }
 if(p==='/api/branco-vip/groups'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);if(!b||!/^[-]?\d{5,20}$/.test(String(b.id))||typeof b.name!=='string'||typeof b.admin!=='boolean')return fail('Grupo invalido');
  const id=String(b.id),all=await get(env,KEY.groups,[]),prev=all.find(x=>x.id===id);
  await put(env,KEY.groups,[...all.filter(x=>x.id!==id),{id,name:b.name.slice(0,120),admin:b.admin,selected:b.admin&&!!prev?.selected,updatedAt:Date.now()}].slice(-100));return j({ok:true})
 }
 if(p==='/api/branco-vip/media'&&req.method==='POST'){
  const b=await req.json().catch(()=>null),m=b?.media;
  if(!m||!/^b[a-f0-9]{32}$/.test(m.id)||!mediaKind(m.kind)||typeof m.fileId!=='string'||m.fileId.length>350||!['image/webp','image/jpeg','image/png','image/gif','video/mp4'].includes(m.mime)||typeof b.data!=='string'||b.data.length>7_000_000)return fail('Midia invalida');
  if(!/^[-A-Za-z0-9_+/=]+$/.test(b.data))return fail('Base64 invalido');
  const raw=Uint8Array.from(atob(b.data),c=>c.charCodeAt(0));if(raw.length>5*1024*1024||raw.length<30)return fail('Previa excede 5MB ou esta vazia');
  const list=await get(env,KEY.media,[]);if(list.some(x=>x.id===m.id||sameMedia(x,m)))return j({ok:true,duplicate:true});
  await env.R2.put(ROOT+'preview/'+m.id,raw,{httpMetadata:{contentType:m.mime}});
  await put(env,KEY.media,[...list,{id:m.id,kind:m.kind,fileId:m.fileId,fileUniqueId:typeof m.fileUniqueId==='string'?m.fileUniqueId.slice(0,150):null,mime:m.mime,name:String(m.name||m.kind).slice(0,60),createdAt:Date.now()}].slice(-100));return j({ok:true})
 }
 if(p==='/api/branco-vip/scores'&&req.method==='POST'){
  const b=await req.json().catch(()=>null);if(!b||!Number.isSafeInteger(b.seq)||b.seq<0||!/^\d{4}-\d{2}-\d{2}$/.test(b.day)||!Array.isArray(b.scores)||![1,4,6,7,9,13,14,17,18,21].includes(b.scores.length))return fail('Placar invalido');
  const previous=await get(env,ROOT+'scores-checkpoint.json',null);
  if(previous&&previous.day===b.day&&b.seq<previous.seq)return fail('Snapshot anterior',409);
  const out={};for(const x of b.scores){if(!scoreDefs.some(d=>d.id===x.id)||out[x.id]||!['entries','green','red'].every(k=>Number.isSafeInteger(x[k])&&x[k]>=0&&x[k]<=1000000))return fail('Contador invalido');out[x.id]={day:b.day,entries:x.entries,green:x.green,red:x.red,accuracy:(x.green+x.red)?Math.round(x.green*1000/(x.green+x.red))/10:null}}
  {const prior=await stats(env);for(const d of scoreDefs){if(!out[d.id]&&prior[d.id]?.day===b.day)out[d.id]=prior[d.id];}}
  await put(env,ROOT+'scores.json',out);
  await put(env,ROOT+'scores-checkpoint.json',{day:b.day,seq:b.seq,updatedAt:Date.now()});
  // Captura V2: evento nasce somente de GREEN contabilizado pelo motor Branco.
  // Precisa ser branco exatamente na rodada informada, nunca so uma pedra aleatoria.
  if(false && cfg.captureEnabled && previous && previous.day===b.day && b.seq>previous.seq){
    const before=await get(env,ROOT+'capture-score-snapshot.json',null);
    const prior=before?.day===b.day?before.scores:{};
    const increased=Object.keys(out).some(id=>Number(out[id].green||0)>Number(prior[id]?.green||0));
    if(increased && before?.day===b.day){
      const hist=await get(env,'nexo-v1/games/blitz-double/latest.json',{items:[]});
      const white=(hist.items||[]).find(r=>Number(r.seq)===b.seq && (r.color==='white'||Number(r.number)===0));
      const fresh=white&&Math.abs(Math.floor(Date.now()/1000)-Number(white.minute_epoch||0))<=180;
      if(fresh){
        const q=await get(env,ROOT+'capture-queue.json',[]);
        const id=String(b.day)+'-'+b.seq;
        if(!q.some(x=>x.id===id))await put(env,ROOT+'capture-queue.json',[...q,{id,seq:b.seq,at:Date.now()}].slice(-25));
      }
    }
  }
  await put(env,ROOT+'capture-score-snapshot.json',{day:b.day,scores:out});
  return j({ok:true,updated:Object.keys(out).length})
 }
 return fail('Rota nao encontrada',404)
}
