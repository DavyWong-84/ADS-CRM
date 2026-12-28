"""raw/*.png -> the data pictures of the menus: a soft shadow under every part, three dots per css px, webp; writes kit.json and a sheet to look at."""
import sys,json,base64,io,os
from PIL import Image,ImageFilter,ImageChops
import numpy as np
D='/tmp/claude-0/s/131350770848/scratchpad/kit/'; K=3; out={}
GR={'g0':'#98A0AE','g1':'#3DA97B','g2':'#3F87D9','g3':'#9163DB','g4':'#EE9A17','g5':'#DB3A30'}
def rgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def warm(a):          # the enamel red as settled (#E85630): less blue in it, the lights stay white
    b=a[...,2]/255; red=np.clip((a[...,0]-a[...,1])/110,0,1); a[...,2]=255*(b*(1-red*(.34-.34*b**2))); return a
def shade(im,dy,blur,k):
    al=im.split()[3]; s=Image.new('L',im.size,0); s.paste(al,(0,dy)); s=s.filter(ImageFilter.GaussianBlur(blur)).point(lambda v:int(v*k)); o=Image.new('RGBA',im.size,(74,44,16,0)); o.putalpha(s); o.alpha_composite(im); return o
def save(name,im,q=88):
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,alpha_quality=92,method=6); out[name]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode(); im.save(D+'fin/'+name+'.png'); return len(b.getvalue())
os.makedirs(D+'fin',exist_ok=True); tot=0
for f in sorted(os.listdir(D+'raw')):
    n=f[:-4]; im=Image.open(D+'raw/'+f).convert('RGBA'); a=np.asarray(im).astype(float)
    if n in ('red','go','card-on','slot-on','tab-on','win','sign','title','frame','i-dot','i-plus','fill-red','nav-on','orn'): a=warm(a)
    im=Image.fromarray(np.clip(a,0,255).astype('uint8'),'RGBA'); im=im.resize((round(im.width*K/4),round(im.height*K/4)),Image.LANCZOS)
    small=n[:2]=='i-' or n in ('orn','nav') or n[:4]=='fill'
    if n=='grade':
        g=np.asarray(im).astype(float); L=g[...,:3].mean(-1)/200; H,W=L.shape; m4=Image.new('L',(W*4,H*4),0); from PIL import ImageDraw; ImageDraw.Draw(m4).rounded_rectangle(((36-24.6)*12,(36-22.6)*12,(36+24.6)*12,(36+22.4)*12),6*12,fill=255); fl=np.asarray(m4.resize((W,H),Image.LANCZOS)).astype(float)/255; soft_=np.clip(g[...,:3].mean(-1)/238,0,1)
        for k,c in GR.items():
            r=rgb(c); o=g.copy()
            for ch in range(3): o[...,ch]=np.clip(np.where(L<=1,r[ch]*L,r[ch]+(255-r[ch])*np.clip((L-1)/.27,0,1)*.9),0,255)
            for ch in range(3): o[...,ch]=o[...,ch]*(1-fl)+(255*.78+r[ch]*.22)*soft_*fl
            # the floor of the tray: light, a breath of the colour
            j=Image.fromarray(o.astype('uint8'),'RGBA'); tot+=save('grade-'+k,shade(j,5,5,.34))
        continue
    if n[:4]=='fill': im=im.crop(im.getbbox())
    if not small: im=shade(im,5 if n not in ('win','go','frame') else 9,5 if n not in ('win','go','frame') else 11,.36)
    elif n[:2]=='i-': im=shade(im,2,2,.3)
    tot+=save(n,im)
out['wall']=open(D+'wall.b64').read(); json.dump(out,open(D+'kit.json','w'),indent=0); print(len(out),tot,{k:len(v) for k,v in out.items()})
