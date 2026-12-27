# the wide pictures of the staff pages -> game/assets/ui
from PIL import Image
import os
K='/tmp/claude-0/s/131350770848/scratchpad/key/fin/'; A='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/ui/'
for d,n in [('icons/','baskets'),('icons/','podium')]+[('','bar-'+v) for v in ('hawker','kopitiam','daichow','restaurant')]:
    if not os.path.exists(K+d+n+'.png'): print('missing',n); continue
    im=Image.open(K+d+n+'.png').convert('RGBA')
    if d: im=im.crop(im.getbbox())
    im.save(A+n+'.webp',quality=82,method=6); print(n,im.size,os.path.getsize(A+n+'.webp')//1024,'KB')
