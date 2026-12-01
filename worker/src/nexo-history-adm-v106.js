
const robots=['blitz-cores','blitz-branco','brabet-cores','brabet-branco'];
const key=r=>'nexo-history-adm-v1/'+r+'.json';
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export async function historyPrefs(req,env){
 if(req.method==='GET'){
  const prefs={};for(const r of robots){const o=await env.R2.get(key(r));if(o)prefs[r]=await o.json();}
  return json({ok:true,prefs});
 }
 if(req.method!=='POST')return json({ok:false},405);
 if(req.headers.get('Origin')!==new URL(req.url).origin||!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({ok:false},403);
 try{const raw=await req.text();if(raw.length>12000)return json({ok:false},400);const b=JSON.parse(raw);
 if(!robots.includes(b.robot)||typeof b.enabled!=='boolean'||!Array.isArray(b.groups)||b.groups.length>100||!b.groups.every(x=>typeof x==='string'&&/^-\d{5,20}$/.test(x)))return json({ok:false},400);
 const p={enabled:b.enabled,groups:[...new Set(b.groups)]};await env.R2.put(key(b.robot),JSON.stringify(p));return json({ok:true,pref:p});
 }catch{return json({ok:false},400);}
}
