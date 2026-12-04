/* NEXO Space V1: visual only, no network or history changes. */
(()=>{'use strict';
 const KEY='nexo:space:v1', CLS='nexo-space-on';
 function init(){
  const history=document.getElementById('n67-history');
  if(!history)return;
  let toolbar,button,theme,canvas,ctx,raf=0,last=0,w=0,h=0,stars=[];
  let wanted=false;try{wanted=localStorage.getItem(KEY)==='1'}catch{}
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const rand=(a,b)=>a+Math.random()*(b-a);
  function save(v){wanted=v;try{localStorage.setItem(KEY,v?'1':'0')}catch{}}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
  function resize(){if(!canvas||!ctx)return;w=innerWidth;h=innerHeight;
   const dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);
   stars=Array.from({length:Math.min(220,Math.max(85,Math.floor(w*h/3500)))},()=>({x:rand(0,w),y:rand(0,h),r:rand(.55,1.8),v:rand(4,30),phase:rand(0,6.28),tint:Math.random()<.22}));
  }
  function paint(t,dt){if(!ctx)return;ctx.clearRect(0,0,w,h);
   for(const s of stars){s.y+=s.v*dt;s.x+=s.v*.17*dt;if(s.y>h+4){s.y=-4;s.x=rand(0,w)}if(s.x>w+4)s.x=-4;
    const alpha=.38+.5*(.5+.5*Math.sin(t*.001+s.phase));ctx.fillStyle=s.tint?`rgba(121,226,255,${alpha})`:`rgba(238,246,255,${alpha})`;
    ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();
    if(s.r>1.55){ctx.fillStyle='rgba(175,214,255,.20)';ctx.fillRect(s.x-.35,s.y-3,.7,6);ctx.fillRect(s.x-3,s.y-.35,6,.7);}
   }
  }
  function frame(t){raf=0;if(!active()||document.hidden||motion.matches)return;
   if(!last||t-last>=32){paint(t,last?Math.min((t-last)/1000,.1):0);last=t;}raf=requestAnimationFrame(frame);
  }
  function active(){return wanted&&!history.hidden&&!!button;}
  function sync(){const on=active();document.body.classList.toggle(CLS,on);
   if(button)button.setAttribute('aria-pressed',String(wanted));
   if(!on){stop();if(canvas)canvas.hidden=true;return;}
   if(!canvas){canvas=document.createElement('canvas');canvas.id='nexo-space-sky';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas);ctx=canvas.getContext('2d');resize();}
   canvas.hidden=false; if(document.hidden||motion.matches||!ctx){stop();paint(0,0);return;}if(!raf){paint(0,0);raf=requestAnimationFrame(frame);}
  }
  function turnDark(){if(document.body.classList.contains('npro-light')&&theme)theme.click();}
  function attach(){const next=document.getElementById('npro-toolbar');if(!next||next===toolbar)return;toolbar=next;
   theme=document.getElementById('nx1620-theme')||toolbar.querySelector('[data-nx130-icon="theme"]');
   button=document.createElement('button');button.type='button';button.id='nexo-space-toggle';button.textContent='✦ Modo espaço';button.title='Ativar ou desativar estrelas em movimento';
   const direction=toolbar.querySelector('[data-nx130-icon="direction"]');if(direction)direction.after(button);else toolbar.append(button);
   theme?.addEventListener('click',()=>{if(wanted){save(false);sync();}},true);
   button.addEventListener('click',()=>{if(wanted){save(false)}else{turnDark();save(true)}sync()});
   if(wanted) {turnDark();save(true);}sync();
  }
  new MutationObserver(()=>{attach();sync()}).observe(history,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',sync);window.addEventListener('resize',()=>{if(active()){resize();paint(0,0);}});
  if(motion.addEventListener)motion.addEventListener('change',sync);else motion.addListener(sync);
  attach();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
