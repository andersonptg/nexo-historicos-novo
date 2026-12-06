import {synthesize} from './voice.mjs?v=10285';
let busy=false;
self.onmessage=async({data})=>{const {id,text}=data;if(busy){self.postMessage({id,type:'error',message:'Voz ocupada'});return;}busy=true;try{const bytes=await synthesize(text,message=>self.postMessage({id,type:'progress',message}));self.postMessage({id,type:'audio',bytes},[bytes]);}catch(e){self.postMessage({id,type:'error',message:'NEXO1027: '+String(e?.message||e).slice(0,180)});}finally{busy=false;}};
