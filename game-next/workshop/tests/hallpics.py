# the pictures of the food hall: key/fin/{hall,tower,chest,chest-open}.png -> assets/court
import os; from PIL import Image
F='/tmp/claude-0/s/131350770848/scratchpad/key/fin/'; T='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/court/'
for n,w in (('hall',1100),('tower',1000),('chest',260),('chest-open',300)):
    p=F+n+'.png'
    if not os.path.exists(p): print('not yet',n); continue
    im=Image.open(p).convert('RGBA'); im=im.crop(im.getchannel('A').point(lambda a:255*(a>6)).getbbox()); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); im.save(T+n+'.webp',quality=84,method=6); print(n,im.size,os.path.getsize(T+n+'.webp'))
