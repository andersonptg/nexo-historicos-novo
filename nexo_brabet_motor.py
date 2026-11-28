# NEXO_V12_GREEN_HISTORICO
#!/usr/bin/env python3
"""NEXO BRANCO VIP: isolated Termux motor; does not send games to Worker.
The historical patterns below are NOT predictions of random outcomes.
"""
from __future__ import annotations
import argparse,base64,datetime as dt,fcntl,json,os,sqlite3,sys,time,uuid,urllib.request,urllib.error,urllib.parse
from contextlib import closing
from pathlib import Path
from zoneinfo import ZoneInfo
from nexo_brabet_feed import prepare_cycle as cloud_prepare_cycle
from nexo_brabet_capture import create_image, telegram_send_photo
HOME=Path.home();DATA=HOME/'nexo_v1_dados';APP=HOME/'.config/nexo_brabet_branco';LEGACY=HOME/'.config/nexo_v1'
ORIGINAL=DATA/'brabet_branco_history.sqlite3';DB=DATA/'nexo_brabet_branco.sqlite3';LOCK=DATA/'nexo-brabet-branco.lock';LOG=DATA/'nexo-brabet-branco.log';SITEFILE=LEGACY/'site_url';TOKENFILE=LEGACY/'ingest_token';TZ=ZoneInfo('America/Sao_Paulo')

def stamp():return int(time.time())
def log(s):
 DATA.mkdir(parents=True,exist_ok=True)
 import re
 with LOG.open('a') as f:f.write(dt.datetime.now(TZ).strftime('[%d/%m %H:%M:%S] ')+re.sub(r'\d{5,15}:[A-Za-z0-9_-]{20,}','[TOKEN OCULTO]',str(s))[:350]+'\n')
def atomic(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False));tmp.chmod(0o600);tmp.replace(path)
def saved():
 try:return json.loads((APP/'state.json').read_text())
 except (FileNotFoundError,ValueError):return {}
def site():
 u=SITEFILE.read_text().strip().rstrip('/');p=urllib.parse.urlsplit(u)
 if p.scheme!='https' or not p.hostname or p.username or p.password or p.query or p.fragment:raise ValueError('site_url deve usar HTTPS sem credenciais')
 return u

def remote(path,payload=None,raw=None,headers=None):
 token=TOKENFILE.read_text().strip()
 if len(token)<32:raise RuntimeError('Token de ingest invalido')
 data=json.dumps(payload,ensure_ascii=False).encode() if payload is not None else raw
 h={'Authorization':'Bearer '+token,'User-Agent':'NEXO-Branco-Termux/1.0','Accept':'application/json'}
 if payload is not None:h['Content-Type']='application/json'
 if headers:h.update(headers)
 request=urllib.request.Request(site()+path,data=data,headers=h,method='POST' if data is not None else 'GET')
 with urllib.request.urlopen(request,timeout=18) as res:
  result=json.load(res)
 if result.get('ok') is not True:raise RuntimeError('Worker recusou operacao')
 return result

def tg(token,method,body=None):
 if not token:raise RuntimeError('Configure primeiro o bot no ADM')
 data=json.dumps(body or {},ensure_ascii=False).encode()
 req=urllib.request.Request('https://api.telegram.org/bot'+token+'/'+method,data=data,headers={'Content-Type':'application/json','User-Agent':'NEXO-Branco-Termux/1.0'})
 with urllib.request.urlopen(req,timeout=22) as res:r=json.load(res)
 if not r.get('ok'):raise RuntimeError('Telegram: '+str(r.get('description','Erro'))[:120])
 return r['result']

def connect():
 db=sqlite3.connect(DB,timeout=12);db.row_factory=sqlite3.Row;db.execute('PRAGMA journal_mode=WAL')
 db.executescript('''CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY,value TEXT);
 CREATE TABLE IF NOT EXISTS windows (id TEXT PRIMARY KEY,strategy TEXT,target INTEGER,ref INTEGER,origin INTEGER,kind TEXT,
  attention INTEGER DEFAULT 0,entered INTEGER DEFAULT 0,entered_at INTEGER DEFAULT 0,settled TEXT DEFAULT '',created INTEGER);
 CREATE TABLE IF NOT EXISTS delivery(event TEXT,chat TEXT,state TEXT,updated INTEGER,PRIMARY KEY(event,chat));
 CREATE TABLE IF NOT EXISTS scores(day TEXT,strategy TEXT,entries INTEGER DEFAULT 0,green INTEGER DEFAULT 0,red INTEGER DEFAULT 0,PRIMARY KEY(day,strategy));
 CREATE TABLE IF NOT EXISTS attention_messages(window_id TEXT,chat TEXT,message_id INTEGER,PRIMARY KEY(window_id,chat));
  CREATE TABLE IF NOT EXISTS white_hits(window_id TEXT,seq INTEGER,minute_epoch INTEGER,observed_at INTEGER,PRIMARY KEY(window_id,seq));''')
 db.execute('CREATE TABLE IF NOT EXISTS protection_only_windows(window_id TEXT PRIMARY KEY)')
 db.executescript('''
 CREATE TABLE IF NOT EXISTS v11_debts (strategy TEXT, number INTEGER, reference_seq INTEGER, created INTEGER, triggered INTEGER DEFAULT 0, PRIMARY KEY(strategy,reference_seq));
 CREATE TABLE IF NOT EXISTS v11_queue (window_id TEXT PRIMARY KEY, target INTEGER, origin INTEGER, added INTEGER);
 CREATE TABLE IF NOT EXISTS v11_entry_messages (window_id TEXT,chat TEXT,message_id INTEGER,PRIMARY KEY(window_id,chat));
 CREATE TABLE IF NOT EXISTS v11_house_messages (window_id TEXT,chat TEXT,message_id INTEGER,PRIMARY KEY(window_id,chat,message_id));
 ''')

 return db

def meta(db,key,default='0'):
 x=db.execute('SELECT value FROM meta WHERE key=?',(key,)).fetchone();return x['value'] if x else default

def setmeta(db,key,value):db.execute('INSERT INTO meta(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',(key,str(value)))

def source_rows(cursor):
 if not ORIGINAL.exists():return []
 with closing(sqlite3.connect('file:'+str(ORIGINAL)+'?mode=ro',uri=True,timeout=8)) as src:
  src.row_factory=sqlite3.Row
  return [dict(x) for x in src.execute('SELECT seq,first_seen,minute_epoch,number,color FROM rounds WHERE game_id=? AND seq>? ORDER BY seq LIMIT 120',('brabet-double',cursor))]

def minute(ts):return dt.datetime.fromtimestamp(int(ts),TZ).replace(second=0,microsecond=0)
def epoch(x):return int(x.timestamp())
def slot(ts):return minute(ts).strftime('%H:%M')
def targets(history):
 """Minute rules plus two debtor-stone rules, triggered only on newest confirmed round."""
 if len(history)<2:return []
 a,b=history[-2:];ans=[];anchor=minute(b['minute_epoch'])
 if a['number']==4:
  step=10-anchor.minute%10
  ans.append(('branco-r1',epoch(anchor+dt.timedelta(minutes=step)),anchor.minute))
 if b['number']==11:
  reference=minute(a['minute_epoch'])
  delta=(4-reference.minute)%10
  if delta==0 or reference+dt.timedelta(minutes=delta)<=anchor:delta+=10
  ans.append(('branco-r2',epoch(reference+dt.timedelta(minutes=delta)),reference.minute))
 if len(history)>=3 and a['number']==0:
  before,white,after=history[-3:];base=minute(white['minute_epoch'])
  if all(0<=int(x['number'])<=14 for x in (before,after)):
   target=epoch(base+dt.timedelta(minutes=int(before['number'])+int(after['number'])))
   ans.append(('branco-r3',target,base.minute))
   if base.minute%10==0:ans.append(('branco-r4',target,base.minute))
 if a['number']==4 and int(b['number'])!=4:
  ans.append(('branco-r5',stamp(),int(b['number'])))
 if b['number']==11 and int(a['number'])!=11:
  ans.append(('branco-r6',stamp(),int(a['number'])))
 # Align calendar target to observed grid; never use a non-existent minute.
 base=int(b['minute_epoch']);return [(k,base+max(1,(t-base+179)//180)*180,ref) if k not in ('branco-r5','branco-r6') and t>base else (k,t,ref) for k,t,ref in ans]


def interpolate(template,window,white=None):
 target=dt.datetime.fromtimestamp(int(window['target']),TZ)
 before=target-dt.timedelta(minutes=3);after=target+dt.timedelta(minutes=3)
 actual=dt.datetime.fromtimestamp(int(white['minute_epoch']),TZ) if white else None
 table={'hora':target.strftime('%H'),'minuto':target.strftime('%M'),'numero':f"{window['ref']:02d}",
 'janela':before.strftime('%H:%M')+' / '+target.strftime('%H:%M')+' / '+after.strftime('%H:%M'),
 'estrategia':{'branco-r1':'Pedra 4','branco-r2':'Pedra 11','branco-r3':'Branco + vizinhos','branco-r4':'Branco minuto 0','branco-r5':'Devedora apos 4','branco-r6':'Devedora antes do 11'}.get(window['strategy'],'Branco'),
 'hora_branco':actual.strftime('%H:%M') if actual else '--:--'}
 if white is not None:
  table['hora']=actual.strftime('%H')
  table['minuto']=actual.strftime('%M')
 import re
 return re.sub(r'\{(hora|minuto|numero|janela|estrategia|hora_branco)\}',lambda m:table[m.group(1)],template or '')


# NEXO_BRANCO_TEMPO_V9 — entrada antecipada e GREEN por pedra, sem sinais retroativos.
# NEXO_BRANCO_V10_PROTECAO
def entry_message(window,sent_at=None):
 target=minute(window['target']);now=int(sent_at if sent_at is not None else stamp());slots=[target+dt.timedelta(minutes=i) for i in (-3,0,3)]
 return 'BRABET PRO BRANCO\n'+' / '.join(t.strftime('%H:%M') for t in slots if epoch(t)>now)
def inside_white_window(confirmed_minute,target_epoch):
 return int(confirmed_minute)-int(target_epoch) in (-180,0,180)

def recipients(cfg):
 result=[str(g['id']) for g in cfg.get('groups',[]) if g.get('selected') and g.get('admin')]
 owner=str(cfg.get('ownerId') or '')
 if cfg.get('config',{}).get('sendPrivate') and owner and owner not in result:result.append(owner)
 return result

def missing_message(exc):
 import urllib.error
 if isinstance(exc,urllib.error.HTTPError) and exc.code==400:
  try:return 'message to delete not found' in exc.read().decode(errors='replace').lower()
  except Exception:return False
 return 'message to delete not found' in str(exc).lower()

def erase_attention(db,cfg,w):
 """Best-effort Telegram deletion of previously issued attention messages."""
 token=cfg.get('botToken')
 rows=db.execute('SELECT chat,message_id FROM attention_messages WHERE window_id=?',(w['id'],)).fetchall()
 for row in rows:
  try:
   tg(token,'deleteMessage',{'chat_id':row['chat'],'message_id':int(row['message_id'])})
  except Exception as ex:
   if not missing_message(ex):log('Aviso antigo nao apagado: '+str(ex)[:85])
  with db:db.execute('DELETE FROM attention_messages WHERE window_id=? AND chat=?',(w['id'],row['chat']))

# NEXO_BIBLIOTECA_CENTRAL_V7: text OR media; GREEN timestamp from the actual white round.
def signal(db,cfg,w,event,white=None,override=None,house=False):
 """Idempotente, com respostas opcionais a cada entrada confirmada no Telegram."""
 bot=cfg.get('botToken');options=cfg.get('config',{})
 tm=options.get('templates',{}).get(event,{})
 mode='text' if override is not None else tm.get('type','text')
 if mode not in ('text','sticker','gif'):mode='text'
 if override is not None:message=override
 elif mode=='text':
  if event=='entry' and w['strategy'] in ('branco-r5','branco-r6'):
   houses=max(1,min(30,int(options.get('houses4' if w['strategy']=='branco-r5' else 'houses11',4))))
   message='Pedra '+str(int(w['ref']))+' puxa o próximo branco em até '+str(houses)+' casas 🏡⚪'
  elif event=='entry':
   message=interpolate(tm.get('text') or 'BRABET PRO BRANCO\n{janela}',w)
   if '{janela}' in (tm.get('text') or ''):message=message.replace(interpolate('{janela}',w),entry_message(w).split('\n',1)[1])
  elif event=='green':
   # NEXO V12: horario da pedra branca confirmada, nunca horario do alvo.
   raw=tm.get('text') or 'GREEN ✅✅✅✅ {hora_branco}'
   if white is not None:
    # Editor antigo guardava hora fixa; normalizar uma hora literal no FINAL do texto.
    if not any(p in raw for p in ('{hora_branco}','{hora}','{minuto}')):
     import re as _re
     raw=_re.sub(r'(?<!\d)(?:[01]\d|2[0-3]):[0-5]\d\s*$', '{hora_branco}',raw)
     if '{hora_branco}' not in raw:raw=raw.rstrip()+' {hora_branco}'
   message=interpolate(raw,w,white)
  else:message=interpolate(tm.get('text',''),w,white)
 else:message=''
 media=None
 if mode in ('sticker','gif'):
  media=next((x for x in cfg.get('media',[]) if x.get('id')==tm.get('assetId') and x.get('kind')==mode),None)
  if not media or not media.get('fileId'):
   log('V11 midia ausente para '+event);return 0
 if event=='entry':erase_attention(db,cfg,w)
 unique=':seq:'+str(white['seq']) if white is not None and event=='green' else ''
 if override is not None:unique+=':extra:'+str(override)
 key=w['id']+':'+event+unique
 delivered=0
 for chat in recipients(cfg):
  if event in ('green','red','extra','house'):
   confirmed=db.execute('SELECT state FROM delivery WHERE event=? AND chat=?',(w['id']+':entry',chat)).fetchone()
   if not confirmed or confirmed['state']!='sent':continue
  if db.execute('SELECT 1 FROM delivery WHERE event=? AND chat=?',(key,chat)).fetchone():continue
  with db:db.execute('INSERT INTO delivery VALUES(?,?,?,?)',(key,chat,'pending',stamp()))
  try:
   args={'chat_id':chat}
   if options.get('replyToEntry',False) and event!='entry':
    orig=db.execute('SELECT message_id FROM v11_entry_messages WHERE window_id=? AND chat=?',(w['id'],chat)).fetchone()
    if orig:args['reply_parameters']={'message_id':int(orig['message_id']),'allow_sending_without_reply':True}
   if mode=='text':
    if not message:raise RuntimeError('Texto vazio no evento '+event)
    args.update(text=message,disable_web_page_preview=True)
    result=tg(bot,'sendMessage',args)
   else:
    field='sticker' if mode=='sticker' else 'animation'
    args[field]=media['fileId']
    result=tg(bot,'sendSticker' if mode=='sticker' else 'sendAnimation',args)
   if event=='entry' and result.get('message_id'):
    with db:db.execute('INSERT OR REPLACE INTO v11_entry_messages VALUES(?,?,?)',(w['id'],chat,int(result['message_id'])))
   if event=='attention' and result.get('message_id'):
    with db:db.execute('INSERT OR REPLACE INTO attention_messages VALUES(?,?,?)',(w['id'],chat,int(result['message_id'])))
   if house and result.get('message_id'):
    with db:db.execute('INSERT OR IGNORE INTO v11_house_messages VALUES(?,?,?)',(w['id'],chat,int(result['message_id'])))
   with db:db.execute('UPDATE delivery SET state=?,updated=? WHERE event=? AND chat=?',('sent',stamp(),key,chat))
   delivered+=1
   if event=='green' and white is not None and options.get('captureEnabled'):
    capture_green(db,cfg,w,white,chat)
  except Exception as e:
   with db:db.execute('UPDATE delivery SET state=?,updated=? WHERE event=? AND chat=?',('uncertain',stamp(),key,chat))
   log('Entrega incerta '+event+' '+str(e)[:115])
 return delivered

def capture_green(db,cfg,w,white,chat):
 key='capture:'+str(white['seq'])
 if db.execute('SELECT 1 FROM delivery WHERE event=? AND chat=?',(key,chat)).fetchone():return
 try:
  with closing(sqlite3.connect(ORIGINAL)) as con:
   con.row_factory=sqlite3.Row;rows=[dict(r) for r in con.execute('SELECT * FROM rounds WHERE seq<=? ORDER BY seq DESC LIMIT 3',(int(white['seq']),))][::-1]
  if len(rows)!=3 or rows[-1]['number']!=0 or any(b['seq']-a['seq']!=1 or b['minute_epoch']-a['minute_epoch']!=180 for a,b in zip(rows,rows[1:])):raise ValueError('Historico consecutivo insuficiente')
  folder=DATA/'brabet_capture';folder.mkdir(exist_ok=True);file=folder/('branco_'+str(white['seq'])+'.png');create_image(rows,file)
  with db:db.execute('INSERT INTO delivery VALUES(?,?,?,?)',(key,chat,'pending',stamp()))
  reply=db.execute('SELECT message_id FROM v11_entry_messages WHERE window_id=? AND chat=?',(w['id'],chat)).fetchone()
  ok=telegram_send_photo(cfg['botToken'],chat,file,'GREEN BRABET · histórico confirmado',reply['message_id'] if reply and cfg['config'].get('replyToEntry') else None)
  with db:db.execute('UPDATE delivery SET state=?,updated=? WHERE event=? AND chat=?',('sent' if ok else 'uncertain',stamp(),key,chat))
  try:remote('/api/brabet-branco/capture-status',{'running':True,'last':'Captura enviada' if ok else 'Entrega incerta'})
  except Exception:pass
 except Exception as e:log('Captura BRABET falhou: '+type(e).__name__)

# NEXO_PRO_V13: optional second message, per destination and idempotent.
def npro_entry_link(db,cfg,w,sent):
 if not sent:return
 c=cfg.get('config',{})
 if not c.get('entryLinkEnabled'):return
 import urllib.parse as _up
 name=str(c.get('entryLinkName','Entre aqui')).strip()[:70]
 link=str(c.get('entryLinkUrl','')).strip()[:600]
 u=_up.urlsplit(link)
 if not name or u.scheme!='https' or not u.netloc or u.username or u.password:return
 signal(db,cfg,w,'extra',override=name+'\n'+link)

def v11_clear_houses(db,cfg,w,force=False):
 if not force and not cfg.get('config',{}).get('deleteHouseMessages',True):return
 rows=db.execute('SELECT chat,message_id FROM v11_house_messages WHERE window_id=?',(w['id'],)).fetchall()
 for r in rows:
  try:
   tg(cfg.get('botToken'),'deleteMessage',{'chat_id':r['chat'],'message_id':int(r['message_id'])})
   with db:db.execute('DELETE FROM v11_house_messages WHERE window_id=? AND chat=? AND message_id=?',(w['id'],r['chat'],r['message_id']))
  except Exception as e:
   if missing_message(e):
    with db:db.execute('DELETE FROM v11_house_messages WHERE window_id=? AND chat=? AND message_id=?',(w['id'],r['chat'],r['message_id']))
   else:log('V11 casa nao apagada: '+str(e)[:80])


def store_window(db,strategy,target,ref,seq,kind='main'):
 # If window start already passed, do not generate old entries from delayed collection.
 now=stamp()
 if target-now<65 or target-now>86400:return
 id=f'{strategy}:{target}:{kind}'
 with db:db.execute('INSERT OR IGNORE INTO windows(id,strategy,target,ref,origin,kind,created) VALUES(?,?,?,?,?,?,?)',(id,strategy,target,ref,seq,kind,stamp()))

def v11_queue_send(db,cfg):
 """Seleciona o alvo mais proximo e nao disputa com janelas de minuto ativas."""
 now=stamp()
 active=db.execute("SELECT 1 FROM windows WHERE settled='' AND entered=1 AND kind='main' LIMIT 1").fetchone()
 if active:return
 if cfg['config'].get('debtPriority',True) and db.execute("SELECT 1 FROM windows WHERE kind='debt' AND settled='' AND entered=1 LIMIT 1").fetchone():return
 rows=db.execute("SELECT q.window_id,w.* FROM v11_queue q JOIN windows w ON w.id=q.window_id WHERE w.settled='' ORDER BY q.target,q.origin LIMIT 60").fetchall()
 for row in rows:
  w=dict(row);target=int(w['target']);wid=w['id']
  if now<target-360:return
  if now>=target+180:
   with db:
    db.execute("UPDATE windows SET settled='expired' WHERE id=?",(wid,));db.execute('DELETE FROM v11_queue WHERE window_id=?',(wid,))
   continue
  w['protection_only']=False
  sent=signal(db,cfg,w,'entry')
  npro_entry_link(db,cfg,w,sent)
  with db:
   db.execute('UPDATE windows SET entered=?,entered_at=? WHERE id=?',(1 if sent else 2,now,wid))
   db.execute('DELETE FROM v11_queue WHERE window_id=?',(wid,))
   if sent:
    day=dt.datetime.fromtimestamp(now,TZ).strftime('%Y-%m-%d')
    db.execute('INSERT INTO scores(day,strategy,entries) VALUES (?,?,1) ON CONFLICT(day,strategy) DO UPDATE SET entries=entries+1',(day,w['strategy']))
  log('V11 fila '+w['strategy']+' alvo '+slot(target)+' '+('protecao' if w['protection_only'] else 'principal')+' | '+('entrega confirmada' if sent else 'entrega incerta'))
  return

def v11_register_debt(db,strategy,number,seq):
 if not 1<=int(number)<=14:return
 with db:db.execute('INSERT OR IGNORE INTO v11_debts(strategy,number,reference_seq,created) VALUES(?,?,?,?)',(strategy,int(number),int(seq),stamp()))

def v11_trigger_debts(db,cfg,r,enabled):
 """O numero so dispara em uma rodada POSTERIOR a sua referencia."""
 num=int(r['number']);seq=int(r['seq']);now=stamp()
 if num==0:return
 rows=db.execute('SELECT * FROM v11_debts WHERE number=? AND triggered=0 AND reference_seq<? ORDER BY reference_seq',(num,seq)).fetchall()
 for row in rows:
  strategy=row['strategy']
  if strategy not in enabled:continue
  # Uma ativacao por numero e tipo; referencias anteriores do mesmo numero sao consumidas.
  active=db.execute("SELECT 1 FROM windows WHERE kind='debt' AND settled='' AND strategy=? LIMIT 1",(strategy,)).fetchone()
  if active:continue
  if not cfg['config'].get('debtPriority',True) and db.execute("SELECT 1 FROM windows WHERE settled='' AND entered=1 AND kind='main' LIMIT 1").fetchone():continue
  wid=f'{strategy}:repeat:{seq}:debt'
  with db:
   db.execute('UPDATE v11_debts SET triggered=1 WHERE strategy=? AND number=? AND reference_seq<=?',(strategy,num,seq))
   db.execute('INSERT OR IGNORE INTO windows(id,strategy,target,ref,origin,kind,created) VALUES(?,?,?,?,?,?,?)',(wid,strategy,now,num,seq,'debt',now))
  wrow=db.execute('SELECT * FROM windows WHERE id=?',(wid,)).fetchone()
  if not wrow:continue
  w=dict(wrow);sent=signal(db,cfg,w,'entry')
  npro_entry_link(db,cfg,w,sent)
  with db:
   db.execute('UPDATE windows SET entered=?,entered_at=? WHERE id=?',(1 if sent else 2,now,wid))
   if sent:
    day=dt.datetime.fromtimestamp(now,TZ).strftime('%Y-%m-%d')
    db.execute('INSERT INTO scores(day,strategy,entries) VALUES (?,?,1) ON CONFLICT(day,strategy) DO UPDATE SET entries=entries+1',(day,strategy))
  if sent and cfg['config'].get('debtEnterNow',False):signal(db,cfg,w,'extra',override='Entrar agora 🚀')
  log('V11 devedora '+str(num)+' repetiu seq '+str(seq)+' | '+('entrada confirmada' if sent else 'entrega incerta'))
  return

def process_new(db,cfg):
 current=int(meta(db,'seq','0'));items=source_rows(current)
 if not items:
  if cfg['config'].get('enabled'):v11_queue_send(db,cfg)
  return
 if current==0:
  with db:setmeta(db,'seq',max(x['seq'] for x in items));setmeta(db,'history','[]')
  log('Baseline: rodadas antigas ignoradas');return
 if len(items)>4 or items[0]['seq']>current+1 or stamp()-int(items[-1]['minute_epoch'])>300 or any(stamp()-int(x['minute_epoch'])>300 for x in items):
  with db:setmeta(db,'seq',max(x['seq'] for x in items));setmeta(db,'history','[]');db.execute('DELETE FROM v11_debts WHERE triggered=0')
  log('Descontinuidade: rodadas antigas ignoradas, sem sinais');return
 recent=json.loads(meta(db,'history','[]'))
 enabled={s['id'] for s in cfg['config'].get('strategies',[]) if s.get('enabled')}
 for r in items:
  recent.append(r);recent=recent[-8:]
  settle(db,cfg,now=stamp())
  if cfg['config'].get('enabled'):
   # Repeticoes antigas antes da nova referencia; referencia criada nesta rodada NAO conta.
   v11_trigger_debts(db,cfg,r,enabled)
   if len(recent)>=2:
    a,b=recent[-2:]
    if int(a['number'])==4 and 'branco-r5' in enabled and int(b['number']) not in (0,4):v11_register_debt(db,'branco-r5',b['number'],b['seq'])
    if int(b['number'])==11 and 'branco-r6' in enabled and int(a['number']) not in (0,11):v11_register_debt(db,'branco-r6',a['number'],b['seq'])
   if stamp()-int(r['minute_epoch'])<=300:
    for strategy,target,ref in targets(recent):
     if strategy not in enabled or strategy in ('branco-r5','branco-r6'):continue
     if target-stamp()<=0 or target-stamp()>86400:continue
     wid=f'{strategy}:seq:{r["seq"]}:main'
     with db:
      db.execute('INSERT OR IGNORE INTO windows(id,strategy,target,ref,origin,kind,created) VALUES(?,?,?,?,?,?,?)',(wid,strategy,int(target),int(ref),int(r['seq']),'main',stamp()))
      db.execute('INSERT OR IGNORE INTO v11_queue VALUES(?,?,?,?)',(wid,int(target),int(r['seq']),stamp()))
   v11_queue_send(db,cfg)
  with db:
   setmeta(db,'seq',r['seq']);setmeta(db,'history',json.dumps(recent,separators=(',',':')))
 if cfg['config'].get('enabled'):v11_queue_send(db,cfg)


def settle(db,cfg,now=None,sync_only=False):
 """Mantem a janela principal e a protecao ate o ultimo giro.
 Um GREEN por pedra branca confirmada (seq), sem duplicacoes.
 RED somente quando as duas janelas terminarem e NENHUM branco tiver ocorrido.
 """
 now=int(now if now is not None else stamp())
 if not cfg['config'].get('enabled'):return
 rows=[dict(x) for x in db.execute("SELECT * FROM windows WHERE settled='' AND kind IN ('main','debt') ORDER BY created,origin,id")]
 for w in rows:
  target=int(w['target']);kind=w['kind'];strategy=w['strategy'];result=None
  if int(w['entered'])==2:
   # Entrega incerta: nao contar GREEN/RED de sinal nao confirmado.
   if now-int(w['created'])>86400:
    with db:db.execute("UPDATE windows SET settled='unconfirmed-delivery' WHERE id=?",(w['id'],))
   continue
  if not w['entered']:continue
  if kind=='debt':
   field='houses4' if strategy=='branco-r5' else 'houses11'
   houses=max(1,min(30,int(cfg['config'].get(field,4))))
   with closing(sqlite3.connect('file:'+str(ORIGINAL)+'?mode=ro',uri=True,timeout=8)) as src:
    src.row_factory=sqlite3.Row
    readings=[dict(x) for x in src.execute('SELECT seq,number,first_seen,minute_epoch FROM rounds WHERE game_id=? AND seq>? ORDER BY seq LIMIT ?',('brabet-double',int(w['origin']),houses))]
   if any(int(x['seq'])!=int(w['origin'])+i for i,x in enumerate(readings,1)):
    with db:db.execute("UPDATE windows SET settled='incomplete-gap' WHERE id=?",(w['id'],))
    continue
   green_found=False
   for idx,stone in enumerate(readings,1):
    if int(stone['minute_epoch'])<=int(w['entered_at']):continue
    existed=db.execute('SELECT 1 FROM white_hits WHERE window_id=? AND seq=?',(w['id'],int(stone['seq']))).fetchone()
    if existed:continue
    with db:db.execute('INSERT OR IGNORE INTO white_hits VALUES(?,?,?,?)',(w['id'],int(stone['seq']),int(stone['minute_epoch']),stamp()))
    if int(stone['number'])==0:
     v11_clear_houses(db,cfg,w)
     d=signal(db,cfg,w,'green',white=stone)
     with db:
      day=dt.datetime.fromtimestamp(int(w['entered_at']),TZ).strftime('%Y-%m-%d')
      if db.execute('SELECT COUNT(*) FROM white_hits WHERE window_id=? AND seq IN (SELECT seq FROM white_hits WHERE window_id=?)',(w['id'],w['id'])).fetchone()[0]>=1 and not meta(db,'green-counted:'+w['id'],''):
       db.execute('UPDATE scores SET green=green+1 WHERE day=? AND strategy=?',(day,strategy));setmeta(db,'green-counted:'+w['id'],'1')
     log('V11 devedora GREEN seq '+str(stone['seq'])+' entregas '+str(d))
    elif cfg['config'].get('debtHouseMessages',True):
     # Avisos temporarios ate um GREEN; cada casa e idempotente.
     if not any(int(a['number'])==0 for a in readings[:idx]):
      signal(db,cfg,w,'house',override=str(idx)+'° CASA 🏡',house=True)
   if len(readings)>=houses:
    result='green' if any(int(a['number'])==0 for a in readings) else 'completed-no-white'
    # Devedoras nunca enviam RED. Apenas limpam os avisos das casas.
    v11_clear_houses(db,cfg,w,force=(result=='completed-no-white'))
   elif now-int(w['created'])>houses*180+600:result='incomplete'
  else:
   # Count only scheduled rounds strictly after the actual entry minute.
   times=[t for t in (target-180,target,target+180) if t>int(w['entered_at'])]
   protect_end=target+240
   intervals=tuple((t,t+60) for t in times)
   readings=[];counts=[]
   with closing(sqlite3.connect('file:'+str(ORIGINAL)+'?mode=ro',uri=True,timeout=8)) as src:
    src.row_factory=sqlite3.Row
    for lo,hi in intervals:
     rr=[dict(x) for x in src.execute('SELECT seq,minute_epoch,number,first_seen FROM rounds WHERE game_id=? AND minute_epoch>=? AND minute_epoch<? ORDER BY seq LIMIT 500',('brabet-double',lo,hi))]
     counts.append(len(rr));readings.extend(rr)
   unique={int(x['seq']):x for x in readings}
   candidates=[x for x in sorted(unique.values(),key=lambda x:x['seq']) if int(x['number'])==0 and int(x['first_seen'])>=int(w['entered_at']) and int(x['seq'])>int(w['origin'])]
   ambiguous=any(int(x['minute_epoch'])<int(w['entered_at'])<=int(x['minute_epoch'])+59 for x in candidates)
   valid=[x for x in candidates if int(x['minute_epoch'])>=int(w['entered_at'])]
   # Grave cada observacao ANTES do envio; reinicios nao repetem figurinhas.
   for white in valid:
    with db:
     inserted=db.execute('INSERT OR IGNORE INTO white_hits(window_id,seq,minute_epoch,observed_at) VALUES(?,?,?,?)',(w['id'],int(white['seq']),int(white['minute_epoch']),stamp())).rowcount
    if not inserted:continue
    delivered=signal(db,cfg,w,'green',white=white)
    day=dt.datetime.fromtimestamp(int(w['entered_at']),TZ).strftime('%Y-%m-%d')
    with db:
     if not meta(db,'green-counted:'+w['id'],''):
      db.execute('UPDATE scores SET green=green+1 WHERE day=? AND strategy=?',(day,strategy));setmeta(db,'green-counted:'+w['id'],'1')
    log('GREEN branco seq '+str(white['seq'])+' | horario '+slot(white['minute_epoch'])+' | envios confirmados '+str(delivered))
   def latest_round_at_or_after(limit):
    with closing(sqlite3.connect('file:'+str(ORIGINAL)+'?mode=ro',uri=True,timeout=8)) as check:
     last=check.execute('SELECT MAX(minute_epoch) FROM rounds WHERE game_id=?',('brabet-double',)).fetchone()[0]
    return last is not None and int(last)>=int(limit)
   if now<protect_end:continue
   hits=db.execute('SELECT COUNT(*) FROM white_hits WHERE window_id=?',(w['id'],)).fetchone()[0]
   if hits:
    result='green'
   elif ambiguous:result='incomplete-cloud-minute'
   elif counts and all(n==1 for n in counts) and latest_round_at_or_after(protect_end):
    # RED quando ha rodadas em ambas as janelas e a fonte ja passou do ultimo minuto.
    if cfg['config'].get('redNotifications',True):signal(db,cfg,w,'red')
    result='red'
   elif now>=protect_end+180:result='incomplete'
   else:continue
  if result is None:continue
  erase_attention(db,cfg,w)
  with db:
   db.execute('UPDATE windows SET settled=? WHERE id=?',(result,w['id']))
   if result=='red':
    day=dt.datetime.fromtimestamp(int(w['entered_at']),TZ).strftime('%Y-%m-%d')
    db.execute('UPDATE scores SET red=red+1 WHERE day=? AND strategy=?',(day,strategy))

  log('Sinal '+w['id']+' finalizado: '+result+' | proxima estrategia liberada')

def score_snapshot(db):
 day=dt.datetime.now(TZ).strftime('%Y-%m-%d')
 rows={r['strategy']:dict(r) for r in db.execute('SELECT * FROM scores WHERE day=?',(day,))}
 ids=('branco-r1','branco-r2','branco-r3','branco-r4','branco-r5','branco-r6')
 return {'day':day,'seq':int(meta(db,'seq')),'scores':[{'id':id,'entries':int(rows.get(id,{}).get('entries',0)),'green':int(rows.get(id,{}).get('green',0)),'red':int(rows.get(id,{}).get('red',0))} for id in ids]}


# NEXO_BRANCO_PUXAR_V6: status seguro da captura (nao expor tokens nem mensagens).
def capture_status(db, status, detail='', received=None):
 try:
  n=int(meta(db,'captured_total','0'))
  remote('/api/brabet-branco/pull-report',{'status':status,'detail':str(detail)[:95],
         'captured':n,'at':stamp(),'offset':int(meta(db,'telegram_offset','0'))})
 except Exception as e:log('CAPTURA: falha em informar status: '+str(e)[:95])

def get_updates(db,cfg):
 """Captura privada autorizada; somente confirma update depois de persistir a midia.
 Nunca registra token nem bytes de midia nos logs.
 """
 token=cfg.get('botToken');owner=str(cfg.get('ownerId') or '').strip()
 if not token:return
 off=int(meta(db,'telegram_offset','0'))
 try:
  updates=tg(token,'getUpdates',{'offset':off,'timeout':1,'limit':30,'allowed_updates':['message','my_chat_member','channel_post']})
 except Exception as e:
  msg=str(e)
  if '409' in msg:log('Telegram 409: outro getUpdates ou webhook disputando o bot Branco')
  else:log('Consulta Telegram falhou: '+msg[:130])
  return
 for update in updates:
  nextoff=int(update['update_id'])+1
  try:
   msg=update.get('message') or update.get('channel_post') or {}
   chat=msg.get('chat') or (update.get('my_chat_member') or {}).get('chat') or {}
   chat_id=str(chat.get('id') or '');typ=chat.get('type')
   if typ in ('group','supergroup','channel') and chat_id:
    me=tg(token,'getMe')
    status=tg(token,'getChatMember',{'chat_id':chat_id,'user_id':me['id']})
    adm=status.get('status') in ('administrator','creator')
    remote('/api/brabet-branco/groups',{'id':chat_id,'name':chat.get('title') or 'Grupo Telegram','admin':adm})
   if typ=='private':
    sender=str(msg.get('from',{}).get('id') or '')
    sticker=msg.get('sticker');animation=msg.get('animation');document=msg.get('document')
    item=sticker or animation or (document if document and document.get('mime_type') in ('image/gif','video/mp4') else None)
    if item:
     if not owner or sender!=owner or chat_id!=owner:
      log('STICKER: remetente nao autorizado; final do Telegram='+sender[-4:]+', proprietario configurado='+('sim' if owner else 'nao'))
      # Nunca permitir vinculacao automatica: requer identidade autorizada no ADM.
      try:tg(token,'sendMessage',{'chat_id':chat_id,'text':'⚠️ Figurinha não cadastrada. Esta conta não é o proprietário autorizado do NEXO Branco. Verifique a vinculação do ID no ADM.'})
      except Exception:pass
     else:
      kind='sticker' if sticker else 'gif'
      thumb=item.get('thumbnail') or item.get('thumb')
      candidates=[thumb,item] if thumb else [item]
      payload=None
      for src in candidates:
       if not src or not src.get('file_id'):continue
       info=tg(token,'getFile',{'file_id':src['file_id']})
       path=str(info.get('file_path') or '')
       if not path or int(info.get('file_size') or 0)>5*1024*1024:continue
       url='https://api.telegram.org/file/bot'+token+'/'+path
       with urllib.request.urlopen(url,timeout=16) as resp:raw=resp.read(5*1024*1024+1)
       if len(raw)>5*1024*1024 or len(raw)<30:continue
       ext=path.lower().rsplit('.',1)[-1]
       mime={'webp':'image/webp','jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','gif':'image/gif','mp4':'video/mp4'}.get(ext,'')
       if raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':mime='image/webp'
       elif raw.startswith(b'\xff\xd8\xff'):mime='image/jpeg'
       elif raw.startswith(b'\x89PNG\r\n\x1a\n'):mime='image/png'
       elif raw.startswith((b'GIF87a',b'GIF89a')):mime='image/gif'
       elif raw[4:8]==b'ftyp':mime='video/mp4'
       if mime not in ('image/webp','image/jpeg','image/png','image/gif','video/mp4'):continue
       payload=(raw,mime);break
      if payload is None:
       log('STICKER: sem previa em formato compatível (WebP/JPG/PNG/GIF/MP4)')
       try:tg(token,'sendMessage',{'chat_id':chat_id,'text':'⚠️ Não consegui obter uma prévia compatível. Tente uma figurinha estática ou GIF menor.'})
       except Exception:pass
      else:
       raw,mime=payload
       stable=str(item.get('file_unique_id') or item.get('file_id'))
       key='b'+uuid.uuid5(uuid.NAMESPACE_URL,'nexo-branco-vip/media/'+stable).hex
       remote('/api/brabet-branco/media',{'media':{'id':key,'fileId':item['file_id'],'kind':kind,'mime':mime,'name':('STICKER' if kind=='sticker' else 'GIF')+' · '+dt.datetime.now(TZ).strftime('%d/%m %H:%M')},'data':base64.b64encode(raw).decode('ascii')})
       with db:setmeta(db,'captured_total',int(meta(db,'captured_total','0'))+1)
       log('STICKER: midia '+kind+' confirmada no R2 e disponivel no ADM')
       try:tg(token,'sendMessage',{'chat_id':chat_id,'text':'✅ Figurinha/GIF cadastrado no NEXO Branco. Atualize a biblioteca no ADM.'})
       except Exception:pass
  except Exception as e:
   # Nao consumir a mensagem em falha de upload: na proxima tentativa pode persistir.
   # O identificador estavel evita duplicar a mesma media no R2.
   log('STICKER: falha ao processar atualizacao; sera tentada novamente: '+str(e)[:130])
   break
  else:
   with db:setmeta(db,'telegram_offset',nextoff)

# NEXO_BRANCO_V11_UNIFICADO
def run():
 DATA.mkdir(parents=True,exist_ok=True);APP.mkdir(parents=True,exist_ok=True);APP.chmod(0o700)
 with LOCK.open('a+') as lock:
  try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
  except BlockingIOError:print('Robô Branco já está ativo');return
  with closing(connect()) as db:
   log('Robô Branco V1 iniciado; sem alterar motor de cores')
   config=saved() or None
   last_fetch=last_score=last_status=last_capture_status=0
   while True:
    try:
     if stamp()-last_fetch>=15:
      data=remote('/api/brabet-branco/sync')
      if not data.get('botToken'):config=None
      if data.get('botToken'):
       old_blitz=remote('/api/branco-vip/sync').get('botToken')
       if old_blitz and old_blitz.split(':')[0]==data['botToken'].split(':')[0]:raise RuntimeError('Bot BRABET deve ser exclusivo')
       old=saved()
       if old.get('botToken')!=data['botToken']:
        with db:
         setmeta(db,'telegram_offset',0);db.execute("UPDATE windows SET settled='token-changed' WHERE settled=''")
        log('Bot Branco atualizado: reiniciado cursor de mensagens')
       state={**data,'media':old.get('media',[]),'fetchedAt':stamp()}
       # Separate media catalog is delivered in /api/adm/branco-vip; sync preview catalog via additional endpoint.
       if 'media' in data:state['media']=data['media']
       atomic(APP/'state.json',state);config=state
      last_fetch=stamp()
     if config:
      if stamp()-int(config.get('fetchedAt',0))>90:raise RuntimeError('Configuracao Branco desatualizada')
      get_updates(db,config)
      cloud_prepare_cycle(remote,db,meta,setmeta,log)
      if stamp()-last_capture_status>=15:
       capture_status(db,'consultando','Bot Branco consultado; confira log se houver falha Telegram')
       last_capture_status=stamp()
      if config['config'].get('enabled'):process_new(db,config);settle(db,config)
      else:
       # Paused: move baseline forward with no backfill.
       with db:
        db.execute("UPDATE windows SET settled='paused-v4' WHERE settled=''");db.execute('DELETE FROM v11_debts WHERE triggered=0')
       items=source_rows(int(meta(db,'seq')))
       if items:
        with db:setmeta(db,'seq',max(x['seq'] for x in items));setmeta(db,'history','[]')
      if stamp()-last_score>=30:remote('/api/brabet-branco/scores',score_snapshot(db));last_score=stamp()
      if stamp()-last_status>=30:remote('/api/brabet-branco/status',{'seq':int(meta(db,'seq')),'running':bool(config['config']['enabled'])});last_status=stamp()
    except Exception as e:log('Falha de ciclo: '+str(e)[:170])
    time.sleep(2)

def teste_v2():
 def row(n,hh,mm,seq):return {'number':n,'minute_epoch':epoch(dt.datetime(2026,11,25,hh,mm,tzinfo=TZ)),'seq':seq}
 out=targets([row(4,16,27,1),row(7,16,30,2)])
 assert ('branco-r1',epoch(dt.datetime(2026,11,25,16,42,tzinfo=TZ)),30) in out
 assert inside_white_window(180,360) and inside_white_window(540,360) and not inside_white_window(480,360)
 print('OK: grade 180s e janela de tres rodadas')

def diagnosticar():
 print('=== ROBÔ BRANCO · DIAGNÓSTICO ===')
 print('Motor SQLite:', ORIGINAL.exists())
 print('Token de sincronizacao local:', TOKENFILE.exists())
 try:
  cfg=remote('/api/brabet-branco/sync')
  token=cfg.get('botToken')
  print('Worker Branco:', 'respondeu')
  print('Token Branco:', 'cadastrado' if token else 'ausente')
  print('Grupos detectados:',len(cfg.get('groups',[])))
  print('Biblioteca de midias:',len(cfg.get('media',[])))
  print('Motor habilitado no ADM:',bool(cfg.get('config',{}).get('enabled')))
  if token:
   me=tg(token,'getMe');print('Bot Telegram:', '@'+str(me.get('username','sem_nome')))
   info=tg(token,'getWebhookInfo')
   print('Webhook no bot Branco:', 'ATIVO (impede getUpdates)' if info.get('url') else 'desligado')
   if info.get('url'):print('Para migrar este bot exclusivo ao Termux, execute: python nexo_brabet_motor.py habilitar-polling')
 except Exception as e:print('Erro:',str(e)[:240])
 print('Processos (verifique também): pgrep -af nexo_brabet_motor.py')
 print('Log: tail -n 25 ~/nexo_v1_dados/nexo-brabet-branco.log')

def habilitar_polling():
 print('Nenhum webhook foi alterado. Use um bot novo e exclusivo da BRABET.')

def main():
 p=argparse.ArgumentParser();p.add_argument('action',choices=['rodar','conferir','teste','teste-v2','iniciar','parar','diagnosticar','habilitar-polling']);a=p.parse_args()
 if a.action=='teste-v2':teste_v2();return
 if a.action=='diagnosticar':diagnosticar();return
 if a.action=='habilitar-polling':habilitar_polling();return
 if a.action=='teste':teste_v2();return
 if a.action=='conferir':
  print('Fonte SQLite:',ORIGINAL.exists());print('Credenciais de sync:',SITEFILE.exists() and TOKENFILE.exists());print('Estado configurado:',(APP/'state.json').exists());return
 if a.action=='parar':
  print('Para parar com seguranca: use o controle DESLIGAR no site (pausa sinais) ou encerre o processo pelo Termux.');return
 if a.action=='iniciar':
  import subprocess
  import fcntl as _fcntl
  DATA.mkdir(parents=True,exist_ok=True)
  with LOG.open('ab') as out:
   proc=subprocess.Popen([sys.executable,str(Path(__file__).resolve()),'rodar'],stdin=subprocess.DEVNULL,stdout=out,stderr=subprocess.STDOUT,start_new_session=True)
  print('Motor Branco iniciado PID:',proc.pid);return
 run()
if __name__=='__main__':main()
