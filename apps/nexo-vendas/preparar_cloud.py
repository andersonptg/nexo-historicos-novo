#!/usr/bin/env python3
"""Provisiona somente D1 exclusivo de Vendas via API, em runner Linux."""
from pathlib import Path
from uuid import UUID
import json, os, re, sys, tomllib, urllib.request, urllib.error, urllib.parse
NAME='nexo-vendas-v191'
WORKER='nexo-vendas'
MARKER='NEXO_VENDAS_V191'
URL='https://nexo-vendas.nexopro.workers.dev'
ROOT=Path(__file__).resolve().parent
def out(ok=True):
    print('Configuração exclusiva de Vendas pronta.' if ok else 'Falha na preparação Cloudflare; nenhum banco original foi alterado.',flush=True)
def api(path, data=None, missing=False):
    aid=os.environ['CLOUDFLARE_ACCOUNT_ID']; token=os.environ['CLOUDFLARE_API_TOKEN']
    if not re.fullmatch(r'[0-9a-fA-F]{32}',aid):raise ValueError('Account ID inválido')
    req=urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/'+aid+path,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json','User-Agent':'NEXO-Vendas-V191'},data=json.dumps(data).encode() if data is not None else None)
    try:
        with urllib.request.urlopen(req,timeout=25) as f: result=json.load(f)
    except urllib.error.HTTPError as e:
        if missing and e.code==404:return None
        raise RuntimeError('Cloudflare HTTP '+str(e.code)) from None
    if not result.get('success'):raise RuntimeError('Cloudflare recusou a solicitação')
    return result
def prepare(client=api):
    template=(ROOT/'wrangler.example.toml').read_text()
    conf=tomllib.loads(template)
    if conf['name']!=WORKER or conf['vars']['NX_VENDAS_PROJECT']!=MARKER or conf['vars']['PUBLIC_URL']!=URL or len(conf['d1_databases'])!=1 or conf['d1_databases'][0]['database_name']!=NAME or conf['d1_databases'][0]['database_id']!='SUBSTITUIR_ID_D1':
        raise ValueError('Destino não reconhecido')
    current=client('/workers/scripts/'+WORKER+'/settings',missing=True)
    items=client('/d1/database?'+urllib.parse.urlencode({'name':NAME,'per_page':100}))['result']
    exact=[x for x in items if x.get('name')==NAME]
    if len(exact)>1:raise RuntimeError('Banco ambíguo')
    if current is not None:
        b=current['result'].get('bindings',[])
        marker=any(x.get('name')=='NX_VENDAS_PROJECT' and x.get('text')==MARKER for x in b)
        db=next((x for x in b if x.get('name')=='DB' and x.get('type')=='d1'),None)
        if not marker or not db or len(exact)!=1 or str(db.get('id'))!=str(exact[0].get('uuid')):
            raise RuntimeError('Worker existente não pertence a este módulo. Nenhuma sobrescrita.')
    if not exact:
        item=client('/d1/database',{'name':NAME})['result']
    else:
        item=exact[0]
        if current is None:
            # Retry of partial setup: refuse unrelated pre-existing tables.
            reply=client('/d1/database/'+str(UUID(item['uuid']))+'/query',{'sql':"SELECT name FROM sqlite_master WHERE type='table'"})
            rows=reply['result'][0]['results']
            allowed={'groups','products','orders','entitlements','invites','members','audit','results','limits','signal_links','owner_reference','manual_access','email_notices','group_cards','d1_migrations','sqlite_sequence','_cf_KV'}
            if any(x.get('name') not in allowed for x in rows):raise RuntimeError('Banco existente com tabelas não reconhecidas')
    if item.get('name')!=NAME:raise RuntimeError('Banco retornado não corresponde')
    dbid=str(UUID(item['uuid']))
    (ROOT/'wrangler.toml').write_text(template.replace('SUBSTITUIR_ID_D1',dbid))
    out()
if __name__=='__main__':
    try:prepare()
    except Exception as e:
        print('ERRO seguro:',str(e),file=sys.stderr);sys.exit(1)
