import sqlite3,time
from pathlib import Path
from contextlib import closing
DB=Path.home()/'nexo_v1_dados/brabet_branco_history.sqlite3'
PATH='/api/cloud/history?game_id=brabet-double&limit=200'
def validate(data,now):
 if data.get('ok') is not True or data.get('game_id')!='brabet-double' or data.get('kind')!='double':raise ValueError('Fonte BRABET nao confirmada')
 rows=[]
 for x in data.get('items',[]):
  seq,at,num,seen=(x.get(k) for k in ('seq','minute_epoch','number','first_seen'))
  if any(type(v) is not int for v in (seq,at,num,seen)) or seq<1 or not 0<=num<=14 or at%60 or not at<=seen<=now+30 or x.get('color')!=('white' if num==0 else 'red' if num<=7 else 'black'):raise ValueError('Rodada invalida')
  rows.append((seq,at,num,x['color'],seen))
 rows.sort()
 if len(rows)<3 or not -30<=now-rows[-1][1]<=300:raise ValueError('Fonte sem rodadas recentes suficientes')
 # Only contiguous suffix; do not bridge missing results or irregular round timing.
 start=len(rows)-1
 while start and rows[start][0]-rows[start-1][0]==1 and rows[start][1]-rows[start-1][1]==180:start-=1
 rows=rows[start:]
 if len(rows)<3:raise ValueError('Cadencia de 180 segundos ainda nao confirmada')
 return rows
def prepare_cycle(fetch,db,meta,setmeta,log):
 rows=validate(fetch(PATH),int(time.time()))
 DB.parent.mkdir(parents=True,exist_ok=True)
 with closing(sqlite3.connect(DB,timeout=8)) as con,con:
  con.execute('CREATE TABLE IF NOT EXISTS rounds(seq INTEGER PRIMARY KEY,minute_epoch INTEGER,number INTEGER,color TEXT,first_seen INTEGER,game_id TEXT)')
  latest=con.execute('SELECT MAX(seq) FROM rounds').fetchone()[0]; current=int(meta(db,'seq'))
  if latest and (rows[-1][0]<latest or rows[0][0]>latest+1):raise ValueError('Descontinuidade na fonte; revisar antes de continuar')
  for seq,at,num,col,seen in rows:
   prior=con.execute('SELECT minute_epoch,number,color FROM rounds WHERE seq=?',(seq,)).fetchone()
   if prior and prior!=(at,num,col):raise ValueError('Historico divergiu; nenhuma substituicao automatica')
   con.execute('INSERT OR IGNORE INTO rounds VALUES(?,?,?,?,?,?)',(seq,at,num,col,seen,'brabet-double'))
 if not current:
  with db:setmeta(db,'seq',rows[-1][0]);setmeta(db,'history','[]')
  log('Baseline BRABET: sem sinais retroativos')
