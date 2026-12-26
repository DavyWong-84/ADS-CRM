# python3 layers.py : cuts the rendered layers to size -> assets/title/*.webp and src/ui/titlelayers.js
import sys; from PIL import Image, ImageFilter
K='/tmp/claude-0/s/131350770848/scratchpad/key/lay/'; G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'; import os; os.makedirs(G+'assets/title',exist_ok=True)
out={}
for n in ['bg','hero-chen','hero-lin','hero-mei','hero-hui','wok','fire','fly']:
    if not os.path.exists(K+n+'.png'): print('missing',n); continue
    im=Image.open(K+n+'.png').convert('RGBA'); W,H=im.size
    if n=='bg': b=(0,0,W,H); im=im.convert('RGB')
    else: b=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox(); b=(max(0,b[0]-4),max(0,b[1]-4),min(W,b[2]+4),min(H,b[3]+4)); im=im.crop(b)
    im.save(G+f'assets/title/{n}.webp',quality=80 if n=='bg' else 86,method=6); out[n]=[round(100*b[0]/W,3),round(100*b[1]/H,3),round(100*(b[2]-b[0])/W,3),round(100*(b[3]-b[1])/H,3)]
    if n=='bg': im.crop((0,0,W,int(H*.45))).resize((225,220)).filter(ImageFilter.GaussianBlur(9)).save(G+'assets/title/far.webp',quality=60)
for l in ('zh','th'):
    if os.path.exists(K+f'sign-{l}.png'): im=Image.open(K+f'sign-{l}.png'); im.save(G+f'assets/title/sign-{l}.webp',quality=88,method=6)
    else: print('missing sign',l)
open(G+'src/ui/titlelayers.js','w').write('// Where each layer of the first page lies in its picture, in percent: left, top, width, height. Written by the picture tool.\nexport const TITLE_LAYERS = '+__import__('json').dumps(out,indent=1).replace('"',"'")+';\n'); print(out)
