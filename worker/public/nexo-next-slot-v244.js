// A visual cell only: never marks a result, never contributes to counts.
const key=h=>h?[h.seq,h.number,h.minute_epoch].join(':'):'';
const names=['Laranja','Preto','Branco'];
export function createSlot244(doc){
 const cell=doc.createElement('div'),tile=doc.createElement('div'),arrow=doc.createElement('span'),label=doc.createElement('small');
 cell.className='nx243-future-cell';cell.id='nx243-future-cell';cell.setAttribute('role','status');
 tile.className='nx243-future-tile';arrow.className='nx243-future-arrow';arrow.textContent='→';arrow.setAttribute('aria-hidden','true');label.className='nx243-future-label';tile.append(arrow);cell.append(tile,label);
 let grid=null,head=null,forecast=null,eligible=false;
 function paint(){
  const current=forecast&&key(forecast.head)===key(head)?forecast:null,target=Number.isInteger(current?.target)&&current.target>=0&&current.target<=2?current.target:null;
  const state=target===null?'waiting':current.window?'window':current.validated?'validated':'descriptive';
  cell.dataset.state=state;cell.dataset.color=target===null?'':String(target);
  arrow.textContent=current?.window?(grid?.classList?.contains('npro-reverse')?'0 →':'← 0'):'→';
  label.textContent=target===null?'Próxima':current.window?'Branco '+current.house+'/3':current.validated?names[target]:'Ref. '+names[target];
  const t=target===null?'Próxima casa · aguardando análise':current.window?'Branco · observação da '+current.house+'ª de até 3 rodadas, não indica resultado certo da próxima':names[target]+(current.validated?' · estimativa validada retrospectivamente':' · referência descritiva');
  cell.setAttribute('aria-label',t);cell.title=t;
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
  update(h,v){forecast={head:h,target:v?.target??null,validated:v?.validated===true,window:v?.window===true,house:v?.house};if(eligible)paint();},
  clear(){forecast=null;if(eligible)paint();}
 };
}
