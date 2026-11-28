import json, urllib.request
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
def font(size,bold=False):
    from PIL import ImageFont
    names=['/system/fonts/Roboto-Bold.ttf' if bold else '/system/fonts/Roboto-Regular.ttf',
           '/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf' if bold else '/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans.ttf',
           '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']
    for n in names:
        try:return ImageFont.truetype(n,size)
        except OSError:pass
    return ImageFont.load_default()


def create_image(rows,dest):
    from PIL import Image,ImageDraw
    w,h=1080,580
    im=Image.new('RGB',(w,h),(7,17,32));d=ImageDraw.Draw(im)
    d.rounded_rectangle((20,20,1060,560),radius=32,fill=(18,33,52),outline=(53,75,100),width=3)
    d.text((48,42),'BRABET PRO  |  BRANCO CONFIRMADO',font=font(42,True),fill='#ffffff')
    d.text((48,103),'Captura automatica do historico  -  branco e duas pedras anteriores',font=font(24),fill='#a4bad4')
    for i,row in enumerate(rows):
        x=46+i*344
        bg='#d43b35' if row['color']=='red' else ('#f1f4f7' if row['color']=='white' else '#283342')
        num=int(row['number'])
        # Literal source number, no fabricated game result.
        d.rounded_rectangle((x,155,x+300,444),radius=32,fill=(28,48,72),outline=(76,100,124),width=3)
        d.rounded_rectangle((x+23,180,x+277,365),radius=34,fill=bg,outline='#ffffff',width=5)
        label='BRANCO' if row['color']=='white' else str(num)
        f=font(45 if len(label)>2 else 85,True)
        bounds=d.textbbox((0,0),label,font=f)
        d.text((x+150-(bounds[2]-bounds[0])/2,272-(bounds[3]-bounds[1])/2-bounds[1]),label,font=f,fill='#12233c' if row['color']=='white' else '#ffffff')
        epoch=int(row['minute_epoch'])
        stamp=datetime.fromtimestamp(epoch,ZoneInfo("America/Sao_Paulo")).strftime('%H:%M')
        tf=font(36,True);bounds=d.textbbox((0,0),stamp,font=tf)
        d.text((x+150-(bounds[2]-bounds[0])/2,388),stamp,font=tf,fill='#f4f7ff')
    d.text((48,484),'NEXO BRANCO VIP  •  resultado real do BRABET Double',font=font(24),fill='#b0c4d9')
    im.save(dest,'PNG');return dest


def telegram_send_photo(token,chat_id,photo,caption,reply=None):
    # Never output token, Telegram URL or chat ID to logs.
    boundary='----NEXOWHITEPHOTOBOUNDARY'
    fields={'chat_id':str(chat_id),'caption':caption}
    if reply:fields['reply_parameters']=json.dumps({'message_id':int(reply),'allow_sending_without_reply':True})
    data=[]
    for name,value in fields.items():
        data.extend([('--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"\r\n\r\n'+value+'\r\n').encode()])
    data.extend([('--'+boundary+'\r\nContent-Disposition: form-data; name="photo"; filename="white-green.png"\r\nContent-Type: image/png\r\n\r\n').encode(),Path(photo).read_bytes(),('\r\n--'+boundary+'--\r\n').encode()])
    req=urllib.request.Request('https://api.telegram.org/bot'+token+'/sendPhoto',data=b''.join(data),headers={'Content-Type':'multipart/form-data; boundary='+boundary},method='POST')
    with urllib.request.urlopen(req,timeout=45) as resp:return json.load(resp).get('ok',False)


