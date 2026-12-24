/* NEXO V188: the same Double stone DOM is used by the real history and its capture mode. */
(function(root){
 'use strict';
 const fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
 function make(row,doc=root.document){
  const n=Number(row.number),cell=doc.createElement('div');cell.className='n67-stone';
  const tile=doc.createElement('div');tile.className='n67-stone-tile n67-stone-'+(n===0?'white':n<=7?'orange':'black')+' n67-stone-double';
  const circle=doc.createElement('span');circle.className='n67-circle';
  if(n===0){const b=doc.createElement('span');b.className='n67-white-bolt';b.textContent='⚡';circle.append(b);}else circle.textContent=String(n);
  tile.append(circle);const t=doc.createElement('small');t.className='n67-stone-time';t.textContent=fmt.format(new Date(Number(row.minute_epoch)*1000));
  cell.append(tile,t);return cell;
 }
 root.NexoStone188={make};
})(globalThis);
