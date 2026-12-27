# python3 herofin.py <render dir> <game dir> [which figure stands for hui]: soft shadows under the feet, cut to size -> assets/hero, assets/who, assets/scenes
import sys,os; from PIL import Image,ImageDraw,ImageFilter
src,game,hui=sys.argv[1],sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else 'huicap'); A=game+'/assets/'
FEET={('chen','own'):[(.445,.965,.10,1),(.24,.965,.09,.45)],('lin','own'):[(.40,.962,.115,1),(.62,.962,.115,1)],('mei','own'):[(.41,.962,.11,1),(.635,.965,.115,1),(.24,.955,.15,.9)],('hui','own'):[(.695,.955,.13,1),(.29,.955,.15,.35)]}
def shaded(im,feet):
    W,H=im.size; k=3; s=Image.new('L',(W//k,H//k),0)
    for x,y,r,a in feet:
        t=Image.new('L',s.size,0); ImageDraw.Draw(t).ellipse([(x-r)*W/k,(y-r*.2)*H/k,(x+r)*W/k,(y+r*.2)*H/k],fill=int(150*a)); s=Image.composite(Image.new('L',s.size,255),s,t.filter(ImageFilter.GaussianBlur(W/k*.012))) if 0 else Image.fromarray(__import__('numpy').maximum(__import__('numpy').array(s),__import__('numpy').array(t.filter(ImageFilter.GaussianBlur(W/k*.013)))))
    o=Image.new('RGBA',im.size,(74,44,20,0)); o.putalpha(s.resize(im.size,Image.BICUBIC)); o.alpha_composite(im); return o
OUT={'own':'singlet','apron':'apron','batik':'batik','fortune':'fortune'}
for w in ('chen','lin','mei','hui'):
    f=hui if w=='hui' else w
    for o,name in OUT.items():
        p=f'{src}/{f}-{o}.png'
        if not os.path.exists(p): print('missing',p); continue
        im=shaded(Image.open(p).convert('RGBA'),FEET.get((w,o),[(.42,.962,.11,1),(.62,.962,.11,1)])); h=780 if o=='own' else 560; im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS); q=f'{A}hero/{w}/figure-{name}.webp'; im.save(q,quality=88,method=6); print(q.split('assets/')[1],im.size,os.path.getsize(q)//1024,'KB')
    p=f'{src}/{f}-face.png'
    if os.path.exists(p): im=Image.open(p).convert('RGBA').resize((200,200),Image.LANCZOS); im.save(f'{A}who/{w}-face.webp',quality=88,method=6)
    for k in ('good','try'):
        p=f'{src}/{f}-{k}.png'
        if os.path.exists(p): Image.open(p).convert('RGBA').resize((620,568),Image.LANCZOS).save(f'{A}scenes/hero-{w}-{k}.webp',quality=86,method=6)
p=src+'/stand.png'
if os.path.exists(p): im=Image.open(p).convert('RGBA'); im=im.resize((677,round(im.height*677/im.width)),Image.LANCZOS); im.save(A+'hero/stand.webp',quality=86,method=6); print('stand',im.size)
