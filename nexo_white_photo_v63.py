"""Confirmed GREEN photo queue. No synthetic images, no replay, no signals."""
import base64,hashlib,sqlite3,time,os,fcntl,sys,argparse,subprocess,tempfile,socket,urllib.error,json
from pathlib import Path
from contextlib import closing
MAX_AGE=300
WAIT_AGE=1800 # NEXO_CAPTURE_V98: bounded recovery for already confirmed results
LAST_REPORT={}
def report(game,seq,msg):
 k=(game,seq,msg); t=now()
 if t-LAST_REPORT.get(k,0)>=30:
  print(game,"captura",seq,msg,flush=True);LAST_REPORT[k]=t
 if len(LAST_REPORT)>500:
  for key in list(LAST_REPORT)[:250]:LAST_REPORT.pop(key,None)
def error_label(e):
 if hasattr(e,"code"):return "HTTP "+str(e.code)
 return type(e).__name__
DATA=Path.home()/'nexo_v1_dados'
HEARTBEAT={}
def now():return int(time.time())
def schema(db):
 db.execute('CREATE TABLE IF NOT EXISTS photo_v63(seq INTEGER,chat TEXT,minute INTEGER,created INTEGER,entry_created INTEGER,reply INTEGER,bot TEXT,state TEXT,PRIMARY KEY(seq,chat))')
 db.execute('CREATE TABLE IF NOT EXISTS photo_v98_cache(seq INTEGER,chat TEXT,png BLOB,retry_at INTEGER DEFAULT 0,PRIMARY KEY(seq,chat))')
 if 'visual_version' not in [r[1] for r in db.execute('PRAGMA table_info(photo_v98_cache)')]:
  try:db.execute('ALTER TABLE photo_v98_cache ADD COLUMN visual_version INTEGER NOT NULL DEFAULT 0')
  except sqlite3.OperationalError:
   if 'visual_version' not in [r[1] for r in db.execute('PRAGMA table_info(photo_v98_cache)')]:raise
def identity(cfg):return hashlib.sha256(str(cfg.get('botToken') or '').encode()).hexdigest()
def enqueue(db,cfg,w,white,chat):
 if not cfg.get('config',{}).get('captureEnabled') or not white or int(white.get('number',-1))!=0:return
 seq,minute=int(white['seq']),int(white['minute_epoch'])
 if not 0<=now()-minute<=MAX_AGE:return
 with db:
  schema(db)
  if db.execute('SELECT 1 FROM delivery WHERE event=? AND chat=?',('capture:'+str(seq),chat)).fetchone():return
  reply=db.execute('SELECT message_id FROM v11_entry_messages WHERE window_id=? AND chat=?',(w['id'],chat)).fetchone()
  db.execute('INSERT OR IGNORE INTO photo_v63 VALUES(?,?,?,?,?,?,?,?)',(seq,str(chat),minute,now(),int(w['created']),int(reply[0]) if reply else 0,identity(cfg),'waiting'))
def triplet(path,game,seq,minute):
 if not path.is_file():return None
 with closing(sqlite3.connect('file:'+str(path)+'?mode=ro',uri=True,timeout=5)) as con:
  con.row_factory=sqlite3.Row
  rows=[dict(r) for r in con.execute('SELECT seq,number,minute_epoch,color FROM rounds WHERE game_id=? AND seq BETWEEN ? AND ? ORDER BY seq',(game,seq-1,seq+1))]
 if len(rows)!=3 or [x['seq'] for x in rows]!=[seq-1,seq,seq+1] or rows[1]['number']!=0 or rows[1]['minute_epoch']!=minute:return None
 if any(not 0<=r['number']<=14 or r['color']!=('white' if r['number']==0 else 'red' if r['number']<=7 else 'black') for r in rows):return None
 if any(b['minute_epoch']<a['minute_epoch'] for a,b in zip(rows,rows[1:])):return None
 return rows
def eligible(cfg,job,m):
 c=cfg.get('config',{})
 targets=m.recipients(cfg)
 if hasattr(m,'v62'):targets=m.v62.destinations(cfg,targets,job['entry_created'])
 return c.get('enabled') is True and c.get('captureEnabled') is True and identity(cfg)==job['bot'] and job['chat'] in targets
def setstate(db,j,s):
 with db:db.execute('UPDATE photo_v63 SET state=? WHERE seq=? AND chat=?',(s,j['seq'],j['chat']))
def retry_delay(exc):
 # Only failures proving no delivery: DNS lookup or explicit Telegram 429.
 if isinstance(exc,urllib.error.URLError) and isinstance(exc.reason,socket.gaierror):return 5
 if isinstance(exc,urllib.error.HTTPError) and exc.code==429:
  try:
   data=json.load(exc)
   if data.get('ok') is False and data.get('error_code')==429:return max(5,min(1800,int(data.get('parameters',{}).get('retry_after',10))))
  except Exception:pass
 return None
def cycle(m,game,api):
 if not m.DB.is_file():return
 with closing(sqlite3.connect(m.DB,timeout=8)) as db:
  db.row_factory=sqlite3.Row
  with db:
   schema(db)
   expired=db.execute("SELECT seq FROM photo_v63 WHERE state='waiting' AND (created<? OR minute<?)",(now()-WAIT_AGE,now()-WAIT_AGE)).fetchall()
   for old in expired:report(game,old['seq'],'prazo encerrado; sem reenvio')
   db.execute("UPDATE photo_v63 SET state='expired' WHERE state='waiting' AND (created<? OR minute<?)",(now()-WAIT_AGE,now()-WAIT_AGE))
  with db:db.execute("DELETE FROM photo_v98_cache WHERE NOT EXISTS (SELECT 1 FROM photo_v63 j WHERE j.seq=photo_v98_cache.seq AND j.chat=photo_v98_cache.chat AND j.state='waiting')")
  jobs=db.execute("SELECT j.* FROM photo_v63 j LEFT JOIN photo_v98_cache c ON c.seq=j.seq AND c.chat=j.chat WHERE j.state='waiting' AND COALESCE(c.retry_at,0)<=? ORDER BY j.created LIMIT 6",(now(),)).fetchall()
  if not jobs and now()-HEARTBEAT.get(game,0)>=60:
   HEARTBEAT[game]=now()
   try:
    m.remote(api+'/capture-status',{'running':True,'last':'Observador V63: aguardando tripla real' if jobs else 'Observador V63: aguardando GREEN confirmado'})
   except Exception:pass
  if not jobs:return
  cfg=m.remote(api+'/sync')
  for j in jobs:
   if not eligible(cfg,j,m):report(game,j['seq'],'destino ou captura nao autorizado');setstate(db,j,'cancelled');continue
   cached=db.execute('SELECT png FROM photo_v98_cache WHERE seq=? AND chat=? AND visual_version=188',(j['seq'],j['chat'])).fetchone()
   render_started=time.monotonic()
   try:
    if cached and cached['png'] is not None:image=bytes(cached['png'])
    else:
     rows=triplet(m.ORIGINAL,game,j['seq'],j['minute'])
     if not rows:report(game,j['seq'],'aguardando exatamente a proxima pedra');continue
     result=m.remote(api+'/photo-v63',{'seq':j['seq'],'minute':j['minute'],'rows':rows})
     if result.get('seq')!=j['seq'] or result.get('visualVersion')!=188:raise ValueError('captura V188 ainda nao publicada')
     image=base64.b64decode(result['photo'],validate=True)
     if not image.startswith(b'\x89PNG\r\n\x1a\n') or len(image)>4000000:raise ValueError('PNG')
     with db:db.execute('INSERT OR REPLACE INTO photo_v98_cache(seq,chat,png,retry_at,visual_version) VALUES(?,?,?,0,188)',(j['seq'],j['chat'],image))
   except Exception as e:
    report(game,j['seq'],'renderizador/fonte: '+error_label(e));continue
   rendered_s=time.monotonic()-render_started
   sync_started=time.monotonic()
   fresh=m.remote(api+'/sync')
   sync_s=time.monotonic()-sync_started
   if now()-j['created']>WAIT_AGE or now()-j['minute']>WAIT_AGE or not eligible(fresh,j,m):report(game,j['seq'],'prazo ou destino mudou antes do envio');setstate(db,j,'cancelled');continue
   # At most one send attempt per round/chat, including uncertain delivery.
   with db:
    won=db.execute("UPDATE photo_v63 SET state='inflight' WHERE seq=? AND chat=? AND state='waiting'",(j['seq'],j['chat'])).rowcount
   if not won:continue
   try:
    send_started=time.monotonic()
    from nexo_brabet_capture import telegram_send_photo
    with tempfile.TemporaryDirectory() as td:
     p=Path(td)/'historico.png';p.write_bytes(image)
     c=fresh['config'];ok=telegram_send_photo(fresh['botToken'],j['chat'],p,str(c.get('captureCaption') or ('GREEN BRABET · histórico confirmado' if game=='brabet-double' else ''))[:900],j['reply'] if c.get('replyToEntry') else None)
    setstate(db,j,'sent' if ok else 'uncertain')
    print(game,'captura',j['seq'],'entregue' if ok else 'incerta','| fila_s',max(0,now()-j['created']),'| render_s',round(rendered_s,2),'| sync_s',round(sync_s,2),'| telegram_s',round(time.monotonic()-send_started,2),flush=True)
    try:m.remote(api+'/capture-status',{'running':True,'last':'Captura real enviada' if ok else 'Entrega incerta'})
    except Exception:pass
   except Exception as e:
    delay=retry_delay(e)
    if delay is not None:
     with db:
      db.execute('UPDATE photo_v98_cache SET retry_at=? WHERE seq=? AND chat=?',(now()+delay,j['seq'],j['chat']))
      db.execute("UPDATE photo_v63 SET state='waiting' WHERE seq=? AND chat=? AND state='inflight'",(j['seq'],j['chat']))
     report(game,j['seq'],'falha confirmada sem entrega; nova tentativa')
    else:setstate(db,j,'uncertain');print(game,'entrega incerta:',type(e).__name__,flush=True)
def loop():
 import nexo_branco_motor as blitz,nexo_brabet_motor as brabet
 DATA.mkdir(parents=True,exist_ok=True)
 with (DATA/'white-photo-v63.lock').open('a') as f:
  try:fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
  except BlockingIOError:print('Capturador V63 ja ativo');return
  # NEXO_V86_NAV_CAPTURE: each platform retains its own queue and serial delivery.
  import threading
  def worker(m,g,a):
   while True:
    started=time.monotonic()
    try:cycle(m,g,a)
    except Exception as e:print(g,'ciclo de captura:',type(e).__name__,flush=True)
    elapsed=time.monotonic()-started
    if elapsed>=3:print(g,'tempo ciclo captura',round(elapsed,2),'s',flush=True)
    time.sleep(1)
  threads=[threading.Thread(target=worker,args=(m,g,a),name=g,daemon=True) for m,g,a in ((blitz,'blitz-double','/api/branco-vip'),(brabet,'brabet-double','/api/brabet-branco'))]
  for th in threads:th.start()
  for th in threads:th.join()
def main():
 p=argparse.ArgumentParser();p.add_argument('action',choices=['rodar','iniciar']);a=p.parse_args()
 if a.action=='rodar':loop();return
 DATA.mkdir(parents=True,exist_ok=True)
 with (DATA/'white-photo-v63.log').open('ab') as f:
  proc=subprocess.Popen([sys.executable,str(Path(__file__).resolve()),'rodar'],stdout=f,stderr=f,stdin=subprocess.DEVNULL,start_new_session=True)
 print('Capturador V63 solicitado PID:',proc.pid)
if __name__=='__main__':main()
