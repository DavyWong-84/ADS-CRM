# The wide field for the game: assets/guard/{bg,runes,shop,pillars}.webp from altar/w, and place.webp (the altar near by, still, for the lobby) from the older pictures. Prints SHOP and PILLARS for ui/guardview.js.
import json,math,sys
from PIL import Image
S='/tmp/claude-0/s/131350770848/scratchpad/'; W=S+'altar/w/'; O=S+'next/game/assets/guard/'; OLD=S+'tsent/assets/guard/'
import os
def save(im,n,q): im.save(O+n+'.webp',quality=q,method=6,alpha_quality=88); print('//',n,im.size,os.path.getsize(O+n+'.webp')//1024,'KB')
op=lambda p:Image.open(p).convert('RGBA')
if os.path.exists(W+'bg.png'): save(Image.open(W+'bg.png').convert('RGB'),'bg',80)
save(op(W+'runes.png').resize((450,975),Image.LANCZOS),'runes',74)
# the shop: rendered twice as large, a piece of the picture that begins at x .385, y 1-.612
K=2; x0,y0=.385*900,(1-.612)*1950; ims=[op(W+f'shop{i}.png') for i in range(4)]; bb=None
for im in ims: b=im.getbbox(); bb=b if bb is None else (min(bb[0],b[0]),min(bb[1],b[1]),max(bb[2],b[2]),max(bb[3],b[3]))
w,h=bb[2]-bb[0],bb[3]-bb[1]; sh=Image.new('RGBA',(w*2,h*2))
for i,im in enumerate(ims): sh.paste(im.crop(bb),((i%2)*w,(i//2)*h))
save(sh,'shop',86); print('const SHOP =',json.dumps({'x':round(x0+bb[0]/K,1),'y':round(y0+bb[1]/K,1),'w':w/K,'h':h/K}).replace('"',''),end=';\n')
# pillars: where each picture begins has to be worked out like altar2.py does it
Z=2.2; EL=math.radians(48); D=54*Z; F=54/36.8; AT=(0,-4.2*Z,0)
def scr(x,y,z):
    a=y-(AT[1]-D*math.cos(EL)); b=z-D*math.sin(EL); d=a*math.cos(EL)-b*math.sin(EL); u=a*math.sin(EL)+b*math.cos(EL); k=F*1950/d; return 450+x*k,975-u*k
P=[]; pics=[]; X=0
for i in range(8):
    a=math.radians(45*i); pts=[scr(5.95*math.cos(a)+dx,5.95*math.sin(a)+dy,z) for dx in(-1.2,1.2) for dy in(-1.2,1.2) for z in(-.2,8.2 if i not in(5,6,7) else 5.2)]; bx,by=min(p[0] for p in pts),min(p[1] for p in pts); im=op(W+f'pillar{i}.png'); b=im.getbbox()
    ex=(max(p[0] for p in pts)-bx)*K; print('//',i,im.size,round(ex),b); im=im.crop(b); P.append([round(bx+b[0]/K,1),round(by+b[1]/K,1),im.width,im.height,X]); pics.append(im); X+=im.width+2
sh=Image.new('RGBA',(X,max(p.height for p in pics)))
for p,im in zip(P,pics): sh.paste(im,(p[4],0))
save(sh,'pillars',86); print('const PILLARS =',json.dumps(P),end=';\n')
# the lobby: near by, as it was
bg=Image.open(OLD+'bg.webp').convert('RGBA'); sp=op(OLD+'shop.webp'); pl=op(OLD+'pillars.webp')
OP=[[688,613,114,239,0],[607,436,102,269,116],[412,380,72,261,220],[191,436,102,268,294],[98,613,114,228,398],[165,735,111,274,514],[406,959,89,114,627],[624,735,111,274,718]]
def put(i): x,y,w,h,sx=OP[i]; bg.alpha_composite(pl.crop((sx,0,sx+w,h)),(x,y))
bg=Image.alpha_composite(bg,Image.new('RGBA',bg.size,(38,16,86,31)))
for i in range(5): put(i)
bg.alpha_composite(sp.crop((0,0,380,292)),(263,585))
for i in(5,6,7): put(i)
save(bg.crop((0,392,900,392+560)).convert('RGB'),'place',80)
