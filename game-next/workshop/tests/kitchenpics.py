# Turns the finished renders (key/fin, or the latest test render where one is missing) into the game's pictures.
import os, sys, glob
from PIL import Image
K='/tmp/claude-0/s/131350770848/scratchpad/key/'; G='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/'
os.makedirs(G+'kitchen',exist_ok=True); os.makedirs(G+'food',exist_ok=True)
def find(name,*dirs):
    for d in ('fin',)+dirs:
        p=f'{K}{d}/{name}.png'
        if os.path.exists(p): return Image.open(p), d
    return None,None
missing=[]
def out(im,path,w=None,q=84):
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(path,'WEBP',quality=q,method=6,alpha_quality=90)
for n,w,q in [('stove',440,80),('fire-a',440,80),('fire-b',440,80),('shelf',300,82),('awning',1000,84),('counter',760,82),('street',1100,80)]+[('wok-'+x,520,86) for x in ('iron','enamel','porcelain','gold')]+[('on-'+x,520,86) for x in ('ckt','hokkien','ohchien','carrotcake','carrotcake_black')]+[('in-'+x,520,86) for x in 'prawn kwayteow sprout yellowmee darksoy egg oyster chive radishcake sambal'.split()]:
    im,d=find(n,'k1')
    if im is None: missing.append(n); continue
    if d!='fin': missing.append(n+' (test)')
    if n=='awning': im=im.crop((142,2,1158,259)) if d=='fin' else im      # five pairs of stripes: the tile repeats without a seam
    if n=='counter': im=im.crop((0,0,im.width,round(im.height*.985)))
    out(im,f'{G}kitchen/{n}.webp',w,q)
for n in ('ckt','hokkien','ohchien','carrotcake','carrotcake-black'):
    im,d=find('d_'+n,'f1')
    if im is None: missing.append(n); continue
    if d!='fin': missing.append('d_'+n+' (test)')
    out(im,f"{G}food/{n.replace('-','_')}.webp",360,86)
box=None
for n in 'egg prawn kwayteow sprout yellowmee darksoy oyster chive radishcake sambal'.split():
    im,d=find('i_'+n,'f1')
    if im is None: missing.append(n); continue
    if d!='fin': missing.append('i_'+n+' (test)')
    a=im.getchannel('A').point(lambda v:255*(v>210)).getbbox(); W,H=im.size
    if n=='egg':                     # every tray is seen by the same camera: one crop for all of them
        cx=(a[0]+a[2])/2/W; bottom=a[3]/H; w=min(1,(a[2]-a[0])/W*1.03); h=w*W/1.26/H; box=(max(0,cx-w/2),bottom+.02-h,cx+w/2,bottom+.02); print('crop',[round(x,3) for x in box])
    im=im.crop((round(box[0]*W),round(box[1]*H),round(box[2]*W),round(box[3]*H))); out(im,f'{G}food/{n}.webp',360,86)
ALL=['uncle','auntie','office','student','grandma','rider','tourist','kid']
for t in ALL:
    for l in 'ab':
        base=find(f'guest-{t}-{l}-joy','g1')[0]
        for m in ('joy','ok','wait','mad'):
            im,d=find(f'guest-{t}-{l}-{m}','g1')
            if d!='fin': missing.append(f'guest-{t}-{l}-{m}')
            out(im or base,f'{G}kitchen/guest-{t}-{l}-{m}.webp',340,84)
print('missing:',len(missing),*missing[:40])
print('kitchen',sum(os.path.getsize(f) for f in glob.glob(G+'kitchen/*'))//1024,'KB  food',sum(os.path.getsize(f) for f in glob.glob(G+'food/*'))//1024,'KB')
