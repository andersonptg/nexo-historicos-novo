(()=>{'use strict';
const root=document.documentElement, choices=['red','green','white'],key='nx193-theme-'+(root.dataset.area==='admin'?'admin':'member');
const themeColor={red:'#131217',green:'#101914',white:'#f5f6f8'};
function apply(value){
 const theme=choices.includes(value)?value:'red';
 root.dataset.theme=theme;
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',themeColor[theme]);
 for(const b of document.querySelectorAll('[data-theme-choice]'))b.setAttribute('aria-pressed',String(b.dataset.themeChoice===theme));
 try{localStorage.setItem(key,theme)}catch{}
}
let initial='red';try{initial=localStorage.getItem(key)||'red'}catch{}
apply(initial);
document.addEventListener('click',e=>{const b=e.target.closest('button[data-theme-choice]');if(b)apply(b.dataset.themeChoice)});
})();
