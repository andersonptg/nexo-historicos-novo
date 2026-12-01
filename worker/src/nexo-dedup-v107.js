// NEXO V107: identity of a rule, not its display name or message.
export function ruleKey(s){
 const joker=s.jokerWhite===true;
 const tokens=(s.pattern||[]).map(t=>t==='n:0'?'white':t);
 // joker makes white match every position, but does not change other tokens.
 return JSON.stringify([s.gameId||'',tokens,s.target,Number(s.maxGale),joker]);
}
export function duplicateOf(all,s,exclude=s.id){return all.find(x=>!x.archived&&x.id!==exclude&&ruleKey(x)===ruleKey(s));}
export function groupsOf(all){const m=new Map();for(const s of all.filter(x=>!x.archived)){const k=ruleKey(s);if(!m.has(k))m.set(k,[]);m.get(k).push(s)}return [...m.values()].filter(a=>a.length>1);}
export function activeCollision(all){return groupsOf(all.filter(x=>x.enabled)).find(x=>x.length>1);}
