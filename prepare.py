import json, re, pathlib, shutil
from PIL import Image, ImageFilter
ROOT=pathlib.Path('/mnt/data/NEFUTBOL_PRO')
html=pathlib.Path('/mnt/data/NEfutbol_2026-27.html').read_text(encoding='utf-8')
anchor='const DEFAULT_STATE = '
start=html.index(anchor)+len(anchor)
data,pos=json.JSONDecoder().raw_decode(html[start:])
# Old seed fixes: user predictions and no fake actuals
for lg in ('epl','upl','ucl'):
 print(lg, len(data['tables'][lg]['teams']), len(data['tables'][lg]['predictions']['artur']), len(data['tables'][lg]['predictions']['vova']))
# all league match rounds visible 1-8, even when results / forecasts unknown
# keep all fixtures from 8th round, format from prior
for f in data['fixtures']:
 f['round']=str(f.get('round') or '8')
 f['status']='scheduled'
 f['date']=''
# set season reference labels
src=pathlib.Path('/mnt/data/C2F829D8-DDD5-44B7-87CF-F54303D1DC74.jpeg')
im=Image.open(src).convert('RGB')
im.save(ROOT/'public/assets/hosts.jpg', quality=90, optimize=True)
# Logo crops from authentic emblems in the uploaded screenshot (no generated emblems)
images=[('239CDAD7-0879-40DB-8BCE-93FFEDA3BE09.jpeg',0,8,77,93.1,104),('862F4BEC-3E3D-4FA7-9566-458F4B01734B.jpeg',8,8,80,92.8,103),('77CABBA8-9281-428A-A230-FEFB13A0BC26.jpeg',16,10,27,96.0,100),('253C9597-E85B-499E-B4ED-965793A43838.jpeg',26,10,45,94.7,110)]
ucl=data['tables']['ucl']['predictions']['vova']
manifest={}
import unicodedata
for path,offset,count,initial,step,x in images:
 im=Image.open('/mnt/data/'+path).convert('RGBA')
 for j in range(count):
  y=round(initial+j*step)
  crop=im.crop((x-32,y-32,x+32,y+32))
  # gradual alpha on surrounding square edge, preserve crest interior
  alpha=Image.new('L',(64,64),0)
  from PIL import ImageDraw
  m=ImageDraw.Draw(alpha);m.ellipse((1,1,62,62),fill=255)
  alpha=alpha.filter(ImageFilter.GaussianBlur(1.4))
  crop.putalpha(alpha)
  team=ucl[offset+j]
  p=f'ucl-{offset+j+1:02}.png'
  crop= crop.resize((128,128), Image.Resampling.LANCZOS)
  crop.save(ROOT/'public/assets/clubs'/p,optimize=True)
  manifest[team]='/assets/clubs/'+p
# generate seed.js as JS literal
(ROOT/'public/seed.js').write_text('window.NEF_SEED = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nwindow.NEF_FALLBACK_LOGOS = '+json.dumps(manifest,ensure_ascii=False)+';', encoding='utf-8')
(ROOT/'public/assets/logos.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2), encoding='utf-8')
print('emblems',len(manifest),'photo',src.stat().st_size)
