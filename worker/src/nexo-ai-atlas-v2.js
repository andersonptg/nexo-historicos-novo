// NEXO_ATLAS_SUPPORT_V2 — apenas cota e chamada RPC, sem segredos.
export const quotaSQL=`INSERT INTO nx_ai_quota_v2(day,uid,n)
SELECT ?,?,1 WHERE (SELECT COALESCE(SUM(n),0) FROM nx_ai_quota_v2 WHERE day=?) < 20
ON CONFLICT(day,uid) DO UPDATE SET n=nx_ai_quota_v2.n+1 WHERE nx_ai_quota_v2.n < 3`;
export function cleanQuestion(value){
 if(typeof value!=='string')return null;
 const q=value.trim();
 if(!q||q.length>400||/\b[^\s@]+@[^\s@]+\.[^\s@]+\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b(?:api[_ -]?key|token|senha|password|bearer)\s*[:=]/i.test(q))return null;
 return q;
}
export async function askNexoAtlas(env,uid,question){
 const q=cleanQuestion(question);
 if(!q||!uid||!env.NEXO_ATLAS_SUPPORT||!env.NEXO_MEMBROS)return null;
 try {
  const d=env.NEXO_MEMBROS,day=new Date().toISOString().slice(0,10);
  await d.prepare('CREATE TABLE IF NOT EXISTS nx_ai_quota_v2(day TEXT NOT NULL,uid TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,uid))').run();
  const r=await d.prepare(quotaSQL).bind(day,uid,day).run();
  if(r?.meta?.changes!==1)return null;
  const answer=await env.NEXO_ATLAS_SUPPORT.answer(q);
  return typeof answer==='string'&&answer.trim()?answer.trim().slice(0,1200):null;
 } catch{return null;}
}
