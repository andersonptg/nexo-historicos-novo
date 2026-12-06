/* NEXO V104 — validate the exact simulated rule; no automatic activation. */
export function exportRule104(b){
 if(!b||b.gameId!=='blitz-double'||b.mode!=='g'||!Number.isInteger(b.count)||b.count<0||b.count>2)throw Error('Use Gales de 0 a 2 no Double Blitz.');
 const targets={bw:'black',ow:'red',w:'white'};
 if(!Object.hasOwn(targets,b.target))throw Error('O alvo deve incluir branco ou ser somente branco.');
 if(!Array.isArray(b.pattern)||b.pattern.length<1||b.pattern.length>256)throw Error('O motor aceita de 1 a 256 pedras.');
 const map={a:'*',w:'white',o:'red',b:'black'};
 const pattern=b.pattern.map(v=>{if(Number.isInteger(v)&&v>=0&&v<=14)return 'n:'+v;if(typeof v==='string'&&Object.hasOwn(map,v))return map[v];throw Error('Pedra inválida.');});
 if(typeof b.name!=='string'||b.name.trim().length<2||b.name.trim().length>70)throw Error('Informe um nome de 2 a 70 caracteres.');
 return {name:b.name.trim(),target:targets[b.target],pattern,maxGale:b.count,enabled:false,jokerWhite:false,showNumbers:true,showStoneAfter:true,showAfterPattern:true};
}
