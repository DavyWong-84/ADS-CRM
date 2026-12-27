# python3 show4.py <render dir> <game dir> <out dir>: the four on their stones, and the two versions of the rider
import sys; from PIL import Image,ImageDraw,ImageFont,ImageFilter
sys.argv=[sys.argv[0]]+sys.argv[1:]; src,game,out=sys.argv[1:4]; F='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'; f=lambda s:ImageFont.truetype(F,s)
import runpy; sys_a=sys.argv; sys.argv=['x','/nonexistent','/nonexistent']
ns={}; code=open(__file__.replace('show4','herofin')).read().split("OUT={'own'")[0]; exec(code,ns); sys.argv=sys_a; shaded,FEET=ns['shaded'],ns['FEET']
stone=Image.open(src+'/stand.png').convert('RGBA'); W=720; H=1020
def one(file,feet,name,nick,tag=None):
    bg=Image.open(game+'/assets/home/street.webp').convert('RGB'); k=max(W/bg.width,H*1.15/bg.height); bg=bg.resize((round(bg.width*k),round(bg.height*k))); x=(bg.width-W)//2; bg=bg.crop((x,30,x+W,30+H)).filter(ImageFilter.GaussianBlur(12)); bg=Image.blend(bg,Image.new('RGB',bg.size,'#FFF6E2'),.34).convert('RGBA')
    im=shaded(Image.open(f'{src}/{file}-own.png').convert('RGBA'),FEET[feet]); w=620; im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); st=stone.resize((w,round(stone.height*w/stone.width)),Image.LANCZOS); x=(W-w)//2; y=120
    bg.alpha_composite(st,(x,round(y+w*1.012))); bg.alpha_composite(im,(x,y)); d=ImageDraw.Draw(bg); cy=round(y+w*1.012+st.height*.62)
    d.text((W/2,cy-14),name,font=f(52),fill='#5A3218',anchor='mm',stroke_width=1,stroke_fill='#5A3218'); d.text((W/2,cy+32),nick,font=f(28),fill='#8E6438',anchor='mm')
    if tag: d.rounded_rectangle([W/2-250,34,W/2+250,104],35,fill='#FFFFFF'); d.text((W/2,69),tag,font=f(36),fill='#C8401F',anchor='mm')
    return bg.convert('RGB')
def grid(cells,cols,name):
    g=14; rows=(len(cells)+cols-1)//cols; o=Image.new('RGB',(cols*W+(cols+1)*g,rows*H+(rows+1)*g),'#FFF6E6')
    for i,c in enumerate(cells): o.paste(c,(g+(i%cols)*(W+g),g+(i//cols)*(H+g)))
    o.save(f'{out}/{name}',quality=92); print(name,o.size)
grid([one('chen',('chen','own'),'光头叔','Uncle Botak'),one('lin',('lin','own'),'拉茶哥','Boss Ravi'),one('mei',('mei','own'),'大力婶','Aunty Power'),one('huicap',('hui','own'),'闪电姐','Kak Laju')],2,'新头家-四位.jpg')
grid([one('huicap',('hui','own'),'闪电姐','Kak Laju','A 骑手帽（我建议）'),one('hui',('hui','own'),'闪电姐','Kak Laju','B 头巾（跟你的图）')],2,'新头家-闪电姐两版.jpg')
