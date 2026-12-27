# renders of key/scenes.py -> assets/scenes
import os,sys
from PIL import Image
K='/tmp/claude-0/s/131350770848/scratchpad/key/'; G='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/scenes/'; os.makedirs(G,exist_ok=True); test=[]
for n in [f'hero-{w}-{p}' for w in ('chen','lin','mei','hui') for p in ('point','good','try')]+['stall-1','stall-2','stall-3','stall-kopitiam','stall-daichow','stall-restaurant']:
    f=next((p for p in (f'{K}fin/{n}.png',f'{K}s1/{n}.png') if os.path.exists(p)),None)
    if not f:
        f=K+'s1/'+{'point':'hero-chen-point','good':'hero-chen-good','try':'hero-lin-try'}[n.split('-')[2]]+'.png'
    if '/fin/' not in f: test.append(n)
    im=Image.open(f); w=720 if n[0]=='s' else 620
    if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(G+n+'.webp','WEBP',quality=84,method=6,alpha_quality=90)
print('still test:',*test); print(sum(os.path.getsize(G+f) for f in os.listdir(G))//1024,'KB')
