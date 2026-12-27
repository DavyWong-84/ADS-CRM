# python3 towncut.py <dir> look <out.png> | assets : puts the street together (sky, glow, dusk at the foot) and cuts the shops out -> next/game/assets/town2
import sys,os; import numpy as np; from PIL import Image, ImageFilter
D,what=sys.argv[1:3]; W,H=900,1950; BOX={'hawker':(14,1056,446,396),'kopitiam':(442,748,448,478),'daichow':(10,546,450,456),'restaurant':(440,284,460,496)}; LIMIT=78*1024
def arr(im): return np.asarray(im).astype(np.float32)/255
def sky():
    s=Image.open(D+'/sky.png').convert('RGB').resize((W,360),Image.LANCZOS); c=np.zeros((H,W,3),np.float32); c[:360]=arr(s); c[360:]=c[359:360]; return c
def glow(rgb,k=.3):
    """The soft light round lamps, windows and signs."""
    hot=np.clip((rgb.max(2,keepdims=True)-.8)/.2,0,1)*np.clip((rgb[...,:1]-rgb[...,2:])/.25,0,1)*rgb; im=Image.fromarray((hot*255).astype(np.uint8)); out=rgb
    for r,a in ((4,.25),(12,.34),(30,.42)): out=1-(1-out)*(1-arr(im.filter(ImageFilter.GaussianBlur(r)))*a*k*2)
    return out
def grade(rgb,y0=0):
    g=rgb.mean(2,keepdims=True); rgb=g+(rgb-g)*1.1; rgb=np.clip(rgb,0,1); rgb=rgb*rgb*(3-2*rgb)*.35+rgb*.65
    y=(np.arange(rgb.shape[0])+y0)[:,None,None]; d=np.clip((y-1500)/450,0,1)*.45; return np.clip(rgb*(1-d)+np.array([28,16,60],np.float32)/255*d,0,1)
def full(f):
    im=Image.open(f).convert('RGBA'); im=im.resize((W,H),Image.LANCZOS) if im.size!=(W,H) else im; a=arr(im); al=a[...,3:]; S=sky(); far=np.clip((420-np.arange(H))/160,0,1)[:,None,None]*.12; body=a[...,:3]*(1-far)+np.array([.86,.52,.62])*far; return body*al+S*(1-al)
if what=='look': Image.fromarray((grade(glow(full(D+'/town.png')))*255).astype(np.uint8)).save(sys.argv[3])
else:
    G='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/town2/'; os.makedirs(G,exist_ok=True); raw=full(D+'/town.png'); base=grade(glow(raw)); Image.fromarray((base*255).astype(np.uint8)).save(G+'town.webp',quality=82,method=6); tot=os.path.getsize(G+'town.webp')
    for id,(x,y,w,h) in BOX.items():
        for st in ('site','open','grand'):
            f=f'{D}/{id}-{st}.png'
            if not os.path.exists(f): print('missing',f); continue
            a=arr(Image.open(f).convert('RGBA').resize((w,h),Image.LANCZOS)); part=raw.copy(); S=sky()[y:y+h,x:x+w]; far=np.clip((420-np.arange(y,y+h))/160,0,1)[:,None,None]*.12; body=a[...,:3]*(1-far)+np.array([.86,.52,.62])*far; part[y:y+h,x:x+w]=body*a[...,3:]+S*(1-a[...,3:])
            P=grade(glow(part))[y:y+h,x:x+w]; B=base[y:y+h,x:x+w]; M=arr(Image.open(f[:-4]+'-mask.png').convert('RGBA').resize((w,h),Image.LANCZOS))[...,3]
            d=P-B; soft=np.abs(d).max(2); need=arr(Image.fromarray(((soft>5/255)*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6))); need=np.maximum(need,np.clip(M*1.02,0,1)); 
            e=np.minimum(np.minimum(np.arange(w)[None,:],np.arange(w)[::-1][None,:]),np.minimum(np.arange(h)[:,None],np.arange(h)[::-1][:,None])); al=need*np.minimum(1,e/14); C=np.clip((P-(1-need[...,None])*B)/np.maximum(need[...,None],1/32),0,1)
            out=Image.fromarray((np.dstack([C,al])*255).astype(np.uint8),'RGBA')
            for q in range(82,30,-6):
                out.save(G+f'{id}-{st}.webp',quality=q,method=4)
                if os.path.getsize(G+f'{id}-{st}.webp')<=LIMIT: break
            tot+=os.path.getsize(G+f'{id}-{st}.webp'); print(id,st,'q',q)
    print(round(tot/1024),'KB')
