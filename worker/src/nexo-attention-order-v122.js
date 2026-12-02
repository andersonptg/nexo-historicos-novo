// Cancel superseded warnings before dispatch, regardless of strategy ordering.
// The caller supplies the existing authenticated cancellation function.
export async function cancelBeforeEntryV122(strategies,states,round,preferred,cancel){
 if(!preferred)return [];
 const cleared=[];
 for(const strategy of strategies){
  const state=states.get(strategy.id);
  if(!state?.attentionEventId||round.seq<=Number(state.lastSeq||0))continue;
  // Do not clear local state if cancellation fails before it can be persisted.
  await cancel(strategy.id,state.attentionEventId);
  state.attentionEventId=null;
  cleared.push(strategy.id);
 }
 return cleared;
}
