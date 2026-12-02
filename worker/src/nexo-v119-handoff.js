// Handoff only for a fresh, final confirmed round, not for old batches.
export function handoffTime(r,last,deadline,now=Date.now()){
 const age=now/1000-Number(r?.minute_epoch);
 return !!r&&r.seq===last?.seq&&Number.isFinite(age)&&age>=0&&age<=75&&Number.isSafeInteger(deadline)&&deadline-now>=6000;
}
export function handoffCandidate(strategies,states,owner,r,match,last,deadline,now=Date.now()){
 if(!owner||!handoffTime(r,last,deadline,now))return null;
 const current=strategies.find(s=>s.id===owner);
 if(!current||!states.get(owner)?.active||!(r.color==='white'||r.color===current.target))return null;
 return strategies.find(s=>s.id!==owner&&states.has(s.id)&&r.seq>Number(states.get(s.id).lastSeq||0)&&match(states.get(s.id),s))||null;
}
