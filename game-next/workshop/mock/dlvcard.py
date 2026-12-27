from PIL import Image, ImageDraw, ImageFont
import sys,os
S='/tmp/claude-0/s/131350770848/scratchpad/hap/'; F='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
shots=[('① 急单、顺路单',S+'k4/k-7-pair-zh-412x725.png'),('② 饭点到，单子一次涌进来',S+'k6/k-7-rush-zh-412x725.png'),('③ 6 个神速，换一张金单',S+'k4/k-7-gold-zh-412x725.png'),('④ 账单多了快送奖金',S+'k4/k-7-zbill-zh-412x725.png')]
W,H,g=824,1450,48; out=Image.new('RGB',(W*4+g*5,H+170),'#F4EEE3'); d=ImageDraw.Draw(out); f=ImageFont.truetype(F,46)
for i,(t,p) in enumerate(shots):
    x=g+i*(W+g); im=Image.open(p).convert('RGB').resize((W,H)); m=Image.new('L',(W,H),0); ImageDraw.Draw(m).rounded_rectangle((0,0,W-1,H-1),44,fill=255); out.paste(im,(x,120),m); w=d.textlength(t,font=f); d.text((x+(W-w)/2,40),t,font=f,fill='#8C2F4E')
out.save(sys.argv[1],quality=90)
