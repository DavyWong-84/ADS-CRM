# python3 layers2.py : cuts the layers of the first page (t2/fin) to size -> assets/title/*.webp and src/ui/titlelayers.js
import os,json; from PIL import Image, ImageFilter
K='/tmp/claude-0/s/131350770848/scratchpad/key/t2/fin/'; G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'; T=G+'assets/title/'; os.makedirs(T,exist_ok=True)
VEN=['hawker','kopitiam','daichow','restaurant']; WHO=['chen','lin','mei','hui']; out={}
for n in ['bg-'+v for v in VEN]+['cart-'+v for v in VEN]+['hero-'+w for w in WHO]+['wok','fire','fly','guest1','guest2','cat','tail','blossom']:
    if not os.path.exists(K+n+'.png'): print('missing',n); continue
    im=Image.open(K+n+'.png').convert('RGBA'); W,H=im.size
    if n.startswith('bg'):
        im.convert('RGB').save(T+n+'.webp',quality=80,method=6)
        if n=='bg-hawker': im.convert('RGB').crop((0,0,W,int(H*.45))).resize((225,220)).filter(ImageFilter.GaussianBlur(9)).save(T+'far.webp',quality=60)
        continue
    b=im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox(); b=(max(0,b[0]-4),max(0,b[1]-4),min(W,b[2]+4),min(H,b[3]+4))
    im.crop(b).save(T+n+'.webp',quality=86,method=6); out[n]=[round(100*b[0]/W,3),round(100*b[1]/H,3),round(100*(b[2]-b[0])/W,3),round(100*(b[3]-b[1])/H,3)]
bulbs=json.load(open(K+'bulbs.json')) if os.path.exists(K+'bulbs.json') else []
bulbs=[b for b in bulbs if b[0]>14 or b[1]>30][::3]
j=lambda o: json.dumps(o).replace('"',"'")
open(G+'src/ui/titlelayers.js','w').write('// Where each layer of the first page lies in its picture, in percent: left, top, width, height. Written by the picture tool.\nexport const TITLE_LAYERS = {\n'+''.join(f"  {j(k)}: {j(v)},\n" for k,v in out.items())+'};\n\n// Some of the bulbs on the strings, for their twinkling: left, top.\nexport const TITLE_BULBS = '+j(bulbs)+';\n')
logo={}
for l in ('zh','th'):
    w=Image.open(f'{K}logo-{l}-word.png').convert('RGBA'); f=Image.open(f'{K}logo-{l}-fire.png').convert('RGBA'); box=lambda i: i.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox()
    both=w.copy(); both.alpha_composite(f); B=box(both); w.crop(B).save(T+f'logo-{l}.webp',quality=88,method=6); F=box(f); f.crop(F).save(T+f'logofire-{l}.webp',quality=86,method=6)
    WW,HH=B[2]-B[0],B[3]-B[1]; logo[l]=[round(100*(F[0]-B[0])/WW,2),round(100*(F[1]-B[1])/HH,2),round(100*(F[2]-F[0])/WW,2),round(100*(F[3]-F[1])/HH,2)]; print(l,WW,HH)
open(G+'src/ui/titlelayers.js','a').write('\n// The flame behind the name of the game.\nexport const LOGO_FIRE = '+j(logo)+';\n')
r=Image.open(K+'ride.png').convert('RGBA'); b=r.getchannel('A').getbbox(); r.crop(b).save(T+'ride.webp',quality=86,method=6)
print(len(out),'layers',sum(os.path.getsize(T+f) for f in os.listdir(T))//1024,'KB')
