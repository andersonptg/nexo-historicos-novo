// A visual cell only: never marks a result, never contributes to counts.
const key=h=>h?[h.seq,h.number,h.minute_epoch].join(':'):'';
const names=['Laranja','Preto','Branco'];
export function createSlot246(doc){
 const cell=doc.createElement('div'),tile=doc.createElement('div'),arrow=doc.createElement('span'),label=doc.createElement('small'),number=doc.createElement('span');
 cell.className='nx243-future-cell';cell.id='nx243-future-cell';cell.setAttribute('role','status');
 tile.className='nx243-future-tile';arrow.className='nx243-future-arrow';arrow.textContent='→';arrow.setAttribute('aria-hidden','true');label.className='nx243-future-label';number.className='nx246-slot-number';number.hidden=true;tile.append(arrow,number);cell.append(tile,label);
 let grid=null,head=null,forecast=null,eligible=false;
 function paint(){
  const current=forecast&&key(forecast.head)===key(head)?forecast:null,target=Number.isInteger(current?.target)&&current.target>=0&&current.target<=2?current.target:null;
  const state=target===null?'waiting':current.window?'window':current.validated?'validated':'descriptive';
  cell.dataset.state=state;cell.dataset.color=target===null?'':String(target);
  const n=target!==null&&Number.isInteger(current?.number)&&current.number>=0&&current.number<=14&&(current.number===0?2:current.number<=7?0:1)===target?current.number:null;
  number.hidden=n===null||current?.window===true;number.textContent=n===null?'':String(n);cell.dataset.number=number.hidden?'':String(n);
  arrow.textContent=current?.window?(grid?.classList?.contains('npro-reverse')?'0 →':'← 0'):'→';
  label.textContent=target===null?'Próxima':current.window?'Branco '+current.house+'/3':current.validated?names[target]:'Ref. '+names[target];
  const t=target===null?'Próxima casa · aguardando análise':current.window?'Branco · observação da '+current.house+'ª de até 3 rodadas, não indica resultado certo da próxima':names[target]+(current.validated?' · estimativa validada retrospectivamente':' · referência descritiva');
  const labelText=t+(n!==null&&!current.window?' · número de referência '+n:'');cell.setAttribute('aria-label',labelText);cell.title=labelText;
 }
 return {
  place(host,h,on){
   grid=host;eligible=!!on&&!!h&&Number.isSafeInteger(h.seq);
   head=eligible?h:null;
   if(!eligible){if(cell.parentNode)cell.remove();return;}
   // First DOM item is visually the rightmost on the reverse history grid.
   // It has no .n67-stone and no nx180Key, so no record can be opened or counted.
   if(cell.parentNode!==grid||grid.firstElementChild!==cell)grid.insertBefore(cell,grid.firstElementChild||null);
   paint();
  },
  update(h,v){forecast={head:h,target:v?.target??null,number:v?.number??null,validated:v?.validated===true,window:v?.window===true,house:v?.house};if(eligible)paint();},
  clear(){forecast=null;if(eligible)paint();}
 };
}
