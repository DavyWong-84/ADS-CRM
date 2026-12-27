from PIL import Image
G='../next/game/assets/'
Image.open('fin/dl/map.png').convert('RGB').save(G+'delivery/map.webp',quality=80,method=6)
Image.open('fin/dl/shift.png').convert('RGB').save(G+'delivery/shift.webp',quality=84,method=6)
c=Image.open('fin/dl/cheer.png').convert('RGBA'); c=c.crop(c.getbbox()); c.thumbnail((640,640),Image.LANCZOS); print(c.size); c.save(G+'delivery/cheer.webp',quality=86,method=6)
w=Image.open('fin/dl/go-red-right.png').size[0]; s=Image.new('RGBA',(w*4,w*4))
for r,k in enumerate(('red','yellow','blue','green')):
    for d,q in enumerate(('right','left','up','down')): s.paste(Image.open(f'fin/dl/go-{k}-{q}.png').convert('RGBA'),(d*w,r*w))
s.save(G+'delivery/riders.webp',quality=86,method=6); print(s.size)
C=150; s=Image.new('RGBA',(C*5,C*2))
for i,n in enumerate(('bag','ticket','helmet','sun','drizzle','storm','ads','rank','ride','deal')): s.paste(Image.open(f'fin/dl/i-{n}.png').convert('RGBA').resize((C,C),Image.LANCZOS),(i%5*C,i//5*C))
s.save(G+'delivery/signs.webp',quality=88,method=6)
i=Image.open('fin/dl/icon.png').convert('RGBA'); i.resize((160,160),Image.LANCZOS).save(G+'ui/delivery.webp',quality=88,method=6)
