# python3 compare.py <out.png> <title> [label:file ...] : pictures of a phone side by side, each with its label
import sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter
import glob
F=['/root/.fonts/NotoSansSC_500Medium.ttf']
out,title,*rest=sys.argv[1:]; ims=[(r.split(':',1)[0],Image.open(r.split(':',1)[1]).convert('RGB')) for r in rest]; H=1688; pad=56; top=190
ims=[(l,i.resize((round(i.width*H/i.height),H),Image.LANCZOS)) for l,i in ims]; W=sum(i.width for _,i in ims)+pad*(len(ims)+1)
c=Image.new('RGB',(W,H+top+60),'#2A1F47'); d=ImageDraw.Draw(c); f=ImageFont.truetype(F[0],58); g=ImageFont.truetype(F[0],38); d.text((W/2,26),title,font=f,fill='#FFF4DC',anchor='ma'); x=pad
for l,i in ims:
    m=Image.new('L',i.size,0); ImageDraw.Draw(m).rounded_rectangle((0,0,*i.size),34,fill=255); c.paste(i,(x,top),m); w=d.textlength(l,font=g)+44; new=l.startswith('新') or l.startswith('改后'); d.rounded_rectangle((x+i.width/2-w/2,112,x+i.width/2+w/2,170),29,fill='#E5342B' if new else '#57497E'); d.text((x+i.width/2,141),l,font=g,fill='#FFF4DC',anchor='mm'); x+=i.width+pad
c.save(out); print(out,c.size)
