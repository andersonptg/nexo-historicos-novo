"""Integração local Blitz Branco. Nenhum envio fora do signal original."""
import json, sqlite3
from contextlib import closing
from nexo_branco_somas_v165 import IDS, SAME, THREE, FORMATION, calc_formation, calc_three, calc_reference, calc_same, margins, message, end_at, TZ
from datetime import datetime

def detect(history):
    if len(history)<2:return []
    out=[]
    try:
        # NEXO_V170_FORMACAO
        formed=calc_formation(*history[-2:])
        if formed:out.append((FORMATION,formed))
        ts=calc_three(*history[-3:]) if len(history)>=3 else None
        if ts:out.append((THREE,ts))
        # A última dupla confirma o minuto de referência calculado por uma dupla anterior.
        a,b=history[-2:];ref=b['minute_epoch']
        if a['minute_epoch']!=ref or a['seq']+1!=b['seq']:return out
        if len(history)>2 and history[-3]['minute_epoch']==ref:return out
        ts=calc_same(ref,[a,b])
        if not ts:return out
        for i in range(len(history)-3,-1,-1):
            x,y=history[i:i+2]
            if y['minute_epoch']<ref-14*60:break
            if x['minute_epoch']!=y['minute_epoch']:continue
            if i and history[i-1]['minute_epoch']==x['minute_epoch']:continue
            if i+2<len(history) and history[i+2]['minute_epoch']==y['minute_epoch']:continue
            if calc_reference([x,y])!=ref:continue
            span=history[i:]
            if any(v['seq']!=u['seq']+1 or not 0<=v['minute_epoch']-u['minute_epoch']<=60 for u,v in zip(span,span[1:])):continue
            out.append((SAME,ts));break
    except (KeyError,ValueError,TypeError,OverflowError):pass
    return out

class Integration:
    def __init__(self,ns):
        self.ns=ns;self.old={k:ns[k] for k in ('targets','v11_queue_send','v11_trigger_debts','settle','remote','score_snapshot')};self.pending=[];self.ready=False;self.formation_ready=False
    def init(self,db):
        db.execute('CREATE TABLE IF NOT EXISTS nx165_times (window_id TEXT PRIMARY KEY, targets TEXT NOT NULL, first INTEGER NOT NULL, finish INTEGER NOT NULL, epoch TEXT NOT NULL)')
        db.execute('CREATE TABLE IF NOT EXISTS nx165_lock (singleton INTEGER PRIMARY KEY CHECK(singleton=1), window_id TEXT NOT NULL, until_epoch INTEGER NOT NULL)')
        db.commit()
    def enabled(self,cfg):
        return {s['id'] for s in cfg.get('config',{}).get('strategies',[]) if s.get('enabled')}
    def blocked(self,db,now):
        self.init(db)
        return bool(db.execute('SELECT 1 FROM nx165_lock WHERE until_epoch>?',(now,)).fetchone() or db.execute("SELECT 1 FROM windows WHERE settled='' AND entered IN (1,2) LIMIT 1").fetchone())
    def targets(self,history):
        result=self.old['targets'](history)
        self.pending=[(k,history[-1],ts) for k,ts in detect(history) if k!=FORMATION or self.formation_ready] if self.ready else []
        return result
    def discard_debt(self):
        obj=getattr(self.old['v11_queue_send'],'__self__',None)
        if obj is not None and hasattr(obj,'candidate'):obj.candidate=None
    def legacy_debt(self,db,cfg,r,enabled):
        if not self.blocked(db,self.ns['stamp']()):return self.old['v11_trigger_debts'](db,cfg,r,enabled)
    def queue(self,db,cfg):
        self.init(db);now=self.ns['stamp']();c=cfg.get('config',{});enabled=self.enabled(cfg);generation=str(c.get('runEpoch',0));pending=self.pending;self.pending=[]
        if not c.get('enabled'):self.discard_debt();return
        with db:
            for rule,r,ts in pending:
                if not self.ready or rule not in enabled or now>=ts[0]-60 or not 0<=now-int(r['first_seen'])<=45:continue
                wid='nx165:'+','.join(map(str,ts))
                made=db.execute("INSERT OR IGNORE INTO windows(id,strategy,target,ref,origin,kind,created) VALUES(?,?,?,?,?,'sum165',?)",(wid,rule,ts[0],0,r['seq'],now)).rowcount
                if made:db.execute('INSERT INTO nx165_times VALUES(?,?,?,?,?)',(wid,json.dumps(ts),ts[0],end_at(ts),generation))
            for row in db.execute("SELECT w.id,w.strategy,t.first,t.epoch FROM windows w JOIN nx165_times t ON t.window_id=w.id WHERE w.settled='' AND w.entered=0").fetchall():
                if row[1] not in enabled or row[2]-60<=now or row[3]!=generation or not self.ready:db.execute("UPDATE windows SET settled='expired-v165' WHERE id=?",(row[0],))
        if self.blocked(db,now):self.discard_debt();return
        w=db.execute("SELECT w.*,t.targets,t.finish FROM windows w JOIN nx165_times t ON t.window_id=w.id WHERE w.settled='' AND w.entered=0 ORDER BY t.first,w.origin,w.id LIMIT 1").fetchone()
        if not w or now<int(w['target'])-120:return self.old['v11_queue_send'](db,cfg)
        # Existing timed entries win an earlier target; ties are ordered by origin.
        legacy=next((x for x in db.execute("SELECT w.target,w.origin,w.strategy FROM v11_queue q JOIN windows w ON w.id=q.window_id WHERE w.settled='' ORDER BY q.target,q.origin") if x['strategy'] in enabled and now-120<x['target']<=now+120),None)
        if legacy and (legacy['target'],legacy['origin'])<=(w['target'],w['origin']):
            self.discard_debt();obj=getattr(self.old['v11_queue_send'],'__self__',None)
            return obj.old['v11_queue_send'](db,cfg) if obj is not None else self.old['v11_queue_send'](db,cfg)
        self.discard_debt()
        # Latest confirmed source must still be current; never send late or from a catch-up.
        try:
            with closing(sqlite3.connect(self.ns['ORIGINAL'].resolve().as_uri()+'?mode=ro',uri=True,timeout=4)) as src:
                last=src.execute("SELECT minute_epoch,first_seen FROM rounds WHERE game_id='blitz-double' ORDER BY seq DESC LIMIT 1").fetchone()
            if not last or not 0<=now-int(last[1])<=45 or not 0<=now-int(last[0])<=100:return
        except (sqlite3.Error,OSError,ValueError):return
        w=dict(w);w['nx165_times']=json.loads(w['targets'])
        now=self.ns['stamp']()
        if now>=w['target']-60:return
        # Reserve BEFORE Telegram. Even ambiguous delivery, crash or pause cannot release early.
        db.execute('BEGIN IMMEDIATE')
        try:
            if db.execute('SELECT 1 FROM nx165_lock WHERE until_epoch>?',(now,)).fetchone():db.rollback();return
            db.execute('INSERT OR REPLACE INTO nx165_lock VALUES(1,?,?)',(w['id'],w['finish']))
            db.execute('UPDATE windows SET entered=2,entered_at=? WHERE id=?',(now,w['id']));db.commit()
        except BaseException:db.rollback();raise
        sent=self.ns['signal'](db,cfg,w,'entry')
        confirmed=self.ns['stamp']()
        with db:
            db.execute('UPDATE windows SET entered=?,entered_at=? WHERE id=?',(1 if sent else 2,confirmed,w['id']))
            if sent:db.execute('INSERT INTO scores(day,strategy,entries) VALUES (?,?,1) ON CONFLICT(day,strategy) DO UPDATE SET entries=entries+1',(datetime.fromtimestamp(confirmed,TZ).strftime('%Y-%m-%d'),w['strategy']))
        # NEXO_V168_LINKS: optional separate links after confirmed entry and saved reservation.
        if sent and 'nx168_optional_link' in self.ns:self.ns['nx168_optional_link'](db,cfg,w,sent,registration=True)
        self.ns['log']('V165 reserva até '+datetime.fromtimestamp(w['finish'],TZ).strftime('%H:%M')+' | entrega '+('confirmada' if sent else 'incerta'))
    def settle(self,db,cfg,now=None,sync_only=False):
        self.old['settle'](db,cfg,now=now,sync_only=sync_only)
        if not cfg.get('config',{}).get('enabled'):return
        self.init(db);now=int(now if now is not None else self.ns['stamp']())
        for w in [dict(x) for x in db.execute("SELECT w.*,t.targets,t.finish FROM windows w JOIN nx165_times t ON t.window_id=w.id WHERE w.settled='' AND w.entered IN (1,2) ORDER BY w.origin")]:
            if w['entered']==2:
                if now>=w['finish']:
                    with db:db.execute("UPDATE windows SET settled='unconfirmed-delivery' WHERE id=?",(w['id'],))
                continue
            intervals=margins(json.loads(w['targets']));start=intervals[0][0];finish=w['finish'];day=datetime.fromtimestamp(w['entered_at'],TZ).strftime('%Y-%m-%d')
            with closing(sqlite3.connect(self.ns['ORIGINAL'].resolve().as_uri()+'?mode=ro',uri=True,timeout=4)) as src:
                src.row_factory=sqlite3.Row
                rr=[dict(x) for x in src.execute("SELECT seq,minute_epoch,number,first_seen FROM rounds WHERE game_id='blitz-double' AND minute_epoch>=? AND minute_epoch<? ORDER BY seq",(start,finish+60))]
                latest=src.execute("SELECT MAX(minute_epoch) FROM rounds WHERE game_id='blitz-double'").fetchone()[0]
            eligible=[r for r in rr if any(lo<=r['minute_epoch']<hi for lo,hi in intervals) and r['seq']>w['origin'] and r['minute_epoch']>=w['entered_at'] and r['first_seen']>=w['entered_at']]
            for r in eligible:
                if r['number']!=0:continue
                with db:
                    new=db.execute('INSERT OR IGNORE INTO white_hits VALUES(?,?,?,?)',(w['id'],r['seq'],r['minute_epoch'],now)).rowcount
                    if new and db.execute('SELECT COUNT(*) FROM white_hits WHERE window_id=?',(w['id'],)).fetchone()[0]==1:db.execute('UPDATE scores SET green=green+1 WHERE day=? AND strategy=?',(day,w['strategy']))
                if new:self.ns['signal'](db,cfg,w,'green',white=r)
            if now<finish or ((latest is None or latest<finish) and now<finish+180):continue
            hits=db.execute('SELECT COUNT(*) FROM white_hits WHERE window_id=?',(w['id'],)).fetchone()[0]
            # Full observed span, including boundary minute, required before RED.
            covered={r['minute_epoch'] for r in rr};complete=bool(latest is not None and latest>=finish and all(m in covered for m in range(start,finish+1,60)) and all(b['seq']==a['seq']+1 for a,b in zip(rr,rr[1:])) and w['entered_at']<=start and all(r['seq']>w['origin'] and r['first_seen']>=w['entered_at'] for r in rr))
            result='green' if hits else 'red' if complete else 'incomplete'
            with db:
                db.execute('UPDATE windows SET settled=? WHERE id=?',(result,w['id']))
                if result=='red':db.execute('UPDATE scores SET red=red+1 WHERE day=? AND strategy=?',(day,w['strategy']))
            if result=='red' and cfg.get('config',{}).get('redNotifications',True):self.ns['signal'](db,cfg,w,'red')
    def remote(self,path,payload=None,raw=None,headers=None):
        if path=='/api/branco-vip/status' and isinstance(payload,dict):payload={**payload,'nx165Motor':bool(self.ready),'nx170Motor':bool(self.formation_ready)}
        result=self.old['remote'](path,payload,raw,headers)
        if path=='/api/branco-vip/sync':
            self.ready=result.get('nx165Version')==165
            self.formation_ready=self.ready and result.get('nx170Version')==170
        return result
    def scores(self,db):
        s=self.old['score_snapshot'](db)
        if not self.ready:return s
        for k in IDS:
            if k==FORMATION and not self.formation_ready:continue
            row=db.execute('SELECT entries,green,red FROM scores WHERE day=? AND strategy=?',(s['day'],k)).fetchone();s['scores'].append(dict(id=k,entries=row[0] if row else 0,green=row[1] if row else 0,red=row[2] if row else 0))
        return s

def install(ns):
    obj=Integration(ns)
    ns.update(targets=obj.targets,v11_queue_send=obj.queue,v11_trigger_debts=obj.legacy_debt,settle=obj.settle,remote=obj.remote,score_snapshot=obj.scores)
    return obj
