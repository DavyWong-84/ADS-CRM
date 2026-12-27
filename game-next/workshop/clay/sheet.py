import sys
from PIL import Image, ImageDraw
d,faces,grades,S=sys.argv[1],sys.argv[2].split(','),sys.argv[3].split(','),int(sys.argv[4]) if len(sys.argv)>4 else 300
BG=['#F1EDE4','#86DBB2','#8CC0F4','#B99BEA','#F2A100']
def bust(f):
    im=Image.open(f).convert('RGBA'); W,H=im.size; u=W/4.2; low=int(H*.5+u*1.66); im=im.crop((0,0,W,min(H,low))); x0,y0,x1,y1=im.getchannel('A').getbbox(); size=max(low-y0+int(.06*u),x1-x0+int(.1*u),int(2.7*u)); cx=(x0+x1)//2 if x1-x0>2.6*u else W//2
    o=Image.new('RGBA',(size,size)); o.paste(im,(size//2-cx,size-low)); return o
def card(g,s):
    c=Image.new('RGB',(s,s),BG[g])
    if g==4:
        q=ImageDraw.Draw(c)
        for a in range(0,360,24): q.pieslice((-s,-s,2*s,2*s),a,a+12,fill='#FFD869')
    return c
if __name__=='__main__':
    o=Image.new('RGB',(len(grades)*(S+8),len(faces)*(S+8)),'#1B1535')
    for r,f in enumerate(faces):
        for k,g in enumerate(grades):
            c=card(int(g),S)
            try: im=bust(f'{d}/{f}-{g}.png').resize((S,S),Image.LANCZOS); c.paste(im,(0,0),im)
            except FileNotFoundError: pass
            o.paste(c,(k*(S+8)+4,r*(S+8)+4))
    o.save(f'{d}/sheet.jpg',quality=92)
