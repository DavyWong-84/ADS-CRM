# the standing 头家 (choose page), their faces (cards, avatar), and the clay buttons -> assets/who, assets/ui
import os; from PIL import Image
K='/tmp/claude-0/s/131350770848/scratchpad/key/fin/'; A='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/'; os.makedirs(A+'who',exist_ok=True); os.makedirs(A+'ui',exist_ok=True); tot=0
def save(im,f,q): 
    global tot; im.save(A+f,quality=q,method=6); tot+=os.path.getsize(A+f)
for w in ('chen','lin','mei','hui'):
    im=Image.open(K+f'hero-{w}-stand.png').convert('RGBA'); print(w,im.size,im.getbbox()); save(im,f'who/{w}.webp',84)
    s=im.size[0]/760; box=[int(v*s) for v in ((224,84,536,396) if w=='chen' else (200,60,560,420))]; save(im.crop(box).resize((200,200),Image.LANCZOS),f'who/{w}-face.webp',84)
if os.path.isdir(K+'icons'):
    for f in sorted(set(os.listdir(K+'icons'))-{'baskets.png','podium.png'}):
        im=Image.open(K+'icons/'+f).convert('RGBA'); b=im.getbbox(); side=max(b[2]-b[0],b[3]-b[1])+8; c=Image.new('RGBA',(side,side)); c.paste(im.crop(b),((side-b[2]+b[0])//2,(side-b[3]+b[1])//2)); save(c.resize((144,144),Image.LANCZOS),'ui/'+f[:-4]+'.webp',86)
print(tot//1024,'KB')
