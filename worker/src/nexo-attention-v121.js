// Independent Cores attention preference; no change to other events.
export const attentionPaused=(global,gameId)=>gameId==='blitz-double'&&global?.attentionPausedV121===true;
export const attentionReady=(last,now,interval=60000)=>!Number.isFinite(last)||last<=0||now-last>=interval;
