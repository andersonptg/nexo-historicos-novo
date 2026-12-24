#!/usr/bin/env python3
"""Somente para um NOVO bot, exclusivo de acesso. Nunca use tokens dos robôs de sinais."""
import argparse,getpass,json,urllib.request,urllib.parse
p=argparse.ArgumentParser()
p.add_argument('--listar-grupos',action='store_true')
p.add_argument('--ativar-webhook',action='store_true')
a=p.parse_args()
if a.listar_grupos==a.ativar_webhook:raise SystemExit('Escolha apenas --listar-grupos ou --ativar-webhook.')
token=getpass.getpass('Token do NOVO bot dedicado (não será exibido): ').strip()
if not token or ':' not in token:raise SystemExit('Token inválido.')
def call(method,data=None):
    req=urllib.request.Request('https://api.telegram.org/bot'+token+'/'+method,data=json.dumps(data or {}).encode(),headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=15) as r:out=json.load(r)
    except Exception:raise SystemExit('Falha na comunicação Telegram; nenhum token foi exibido.')
    if not out.get('ok'):raise SystemExit('Telegram recusou a operação.')
    return out['result']
bot=call('getMe');print('Bot:',bot.get('username'),'ID:',bot['id'])
current=call('getWebhookInfo')
if a.listar_grupos:
    if current.get('url'):raise SystemExit('Já há webhook; não use polling neste bot.')
    seen={}
    for v in call('getUpdates',{'timeout':0,'allowed_updates':['my_chat_member','message','channel_post']}):
        for key in ('my_chat_member','message','channel_post'):
            c=v.get(key,{}).get('chat',{})
            if c.get('type') in ('supergroup','channel'):seen[c['id']]=c.get('title','')
    for id,name in seen.items():print(id,name)
    if not seen:print('Adicione o bot ao grupo privado como ADM e rode novamente.')
else:
    base=input('URL HTTPS exclusiva do NEXO Vendas: ').strip().rstrip('/')
    u=urllib.parse.urlsplit(base)
    if u.scheme!='https' or not u.hostname or u.netloc!=u.hostname or u.path or u.query or u.fragment or 'nexo-historicos-novo' in u.hostname:raise SystemExit('URL inválida.')
    dest=base+'/api/webhooks/telegram'
    if current.get('url') and current['url']!=dest:raise SystemExit('Bot já possui outro webhook. Não foi modificado.')
    secret=getpass.getpass('Mesmo TG_WEBHOOK_SECRET do novo Worker: ').strip()
    if len(secret)<24 or len(secret)>256 or not all(c.isalnum() or c in '-_' for c in secret):raise SystemExit('Segredo inválido; use caracteres ASCII alfanuméricos, hífen e sublinhado.')
    if input('Digite NOVO_BOT para confirmar: ')!='NOVO_BOT':raise SystemExit('Cancelado.')
    call('setWebhook',{'url':dest,'secret_token':secret,'allowed_updates':['chat_join_request','chat_member','my_chat_member'],'drop_pending_updates':False})
    print('Webhook configurado. Confirme o funcionamento com grupo de teste. Não altera os robôs NEXO.')
