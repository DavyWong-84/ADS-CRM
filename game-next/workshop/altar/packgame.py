# The pictures of 外卖守店 for the game, few files: assets/guard/{bg,shop,pillars,runes,foes,bosses,food,ticket}.webp + the numbers for ui/guardview.js
import json,os,sys
from PIL import Image
A='/tmp/claude-0/s/131350770848/scratchpad/altar/play/a/';G='/tmp/claude-0/s/131350770848/scratchpad/altar/g/';O='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/guard/'
os.makedirs(O,exist_ok=True);M=json.load(open(A+'meta.json'));K=M['kinds'];op=lambda p:Image.open(p).convert('RGBA')
def save(im,n,q): im.save(O+n+'.webp',quality=q,method=6,alpha_quality=85); print(n,im.size,os.path.getsize(O+n+'.webp')//1024,'KB')
Image.open(A+'bg.webp').convert('RGB').save(O+'bg.webp',quality=80,method=6)
save(op(A+'shop.webp'),'shop',84); save(op(A+'pillars.webp'),'pillars',84); save(op(A+'runes.webp').resize((450,975),Image.LANCZOS),'runes',70)
# the five small bodies beside each other
x=0; rows=[]; H=max(op(A+k+'.webp').height for k in ('box','cup','bag','tiffin','hurry')); W=sum(op(A+k+'.webp').width for k in ('box','cup','bag','tiffin','hurry')); foes=Image.new('RGBA',(W,H)); F={}
for k in ('box','cup','bag','tiffin','hurry'):
    s=op(A+k+'.webp'); foes.paste(s,(x,0)); F[k]={'x':x,**K[k]}; x+=s.width
save(foes,'foes',86)
# the five bodies of the bosses, four steps each, seen from the front
c=(300,343); B=Image.new('RGBA',(c[0]*4,c[1]*5)); foot={}
king=op(A+'king.webp').crop((0,0,1200,343)); B.paste(king,(0,0)); foot['king']={'y':0,'cx':152.5,'foot':335}
for r,k in enumerate(('bag','cup','box','hurry'),1):
    ims=[op(G+f'{k}-front-{i}.png') for i in range(4)]; bb=None
    for im in ims: b=im.getbbox(); bb=b if bb is None else (min(bb[0],b[0]),min(bb[1],b[1]),max(bb[2],b[2]),max(bb[3],b[3]))
    w,h=bb[2]-bb[0],bb[3]-bb[1]; f=min(1,c[0]/w,c[1]/h); print(k,ims[0].size,bb,'scale',round(f,3))
    for i,im in enumerate(ims):
        p=im.crop(bb); 
        if f<1: p=p.resize((int(w*f),int(h*f)),Image.LANCZOS)
        B.paste(p,(c[0]*i+(c[0]-p.width)//2,c[1]*r+c[1]-p.height))
    foot[k]={'y':r,'cx':150,'foot':335}
save(B,'bosses',84)
# what flies: cells of 160; the big flat pieces beside them
S=160; names='wonton duck crab peach prawn oyster cube crown packet ice nball leaf slice fish coin dish'.split(); D=Image.new('RGBA',(S*4+640,S*4+460+0)); at={}
def fit(im,s): b=im.getbbox(); im=im.crop(b); k=min((s-6)/im.width,(s-6)/im.height); im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS); o=Image.new('RGBA',(s,s)); o.paste(im,((s-im.width)//2,(s-im.height)//2)); return o
for i,n in enumerate(names):
    src=op(A+'coin.webp') if n=='coin' else op(A+'d0.webp') if n=='dish' else op(G+n+'.png'); D.paste(fit(src,S),(S*(i%4),S*(i//4))); at[n]=[S*(i%4),S*(i//4),S]
D.paste(op(A+'noodle.webp'),(640,0)); at['noodle']=[640,0,640]; D.paste(op(A+'roti.webp'),(0,640)); at['roti']=[0,640,460]
D.paste(op(A+'pot.webp').resize((320,320),Image.LANCZOS),(460,640)); at['pot']=[460,640,320]
R=op('/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/delivery/riders.webp')      # the one in red: right, left, away, towards us
for i,n in enumerate(('right','left','up','down')): D.paste(R.crop((192*i,0,192*i+192,192)),(790+200*(i%2),660+200*(i//2))); at['rider_'+n]=[790+200*(i%2),660+200*(i//2),192]
save(D.crop((0,0,1280,1100)),'food',84)
t=op('/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/delivery/signs.webp') if os.path.exists('/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/delivery/signs.webp') else None
t.crop((150,0,300,150)).save(O+'ticket.webp',quality=88,method=6)
json.dump({'foes':F,'bosses':foot,'cell':c,'shop':M['shop'],'pillars':M['pillars'],'food':at},open('/tmp/claude-0/s/131350770848/scratchpad/tmpg/guardmeta.json','w'))
print(open('/tmp/claude-0/s/131350770848/scratchpad/tmpg/guardmeta.json').read())
