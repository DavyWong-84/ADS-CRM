# The food, stoves and rooms of the other venues: finished renders (key/fin, else the test render) → the game's pictures. Only the given names, or all.
import os, sys, glob, math
from PIL import Image, ImageDraw, ImageChops
K='/tmp/claude-0/s/131350770848/scratchpad/key/'; G='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/'; only=sys.argv[1:]
FD='toast toast_butter eggs wantan currymee currymee_charsiu kopi kopi_o teh cham friedrice friedrice_prawn kangkung gulurou sambalprawn bkt steamfish butterprawn butterprawn_noleaf kamheongcrab roastduck bbqpork roastcombo peachbuns yeesang yeesang_nosalmon'.split()
FI='bread kaya butter kopi teh milk noodle wonton charsiu curry taupok rice kangkung pork pineapple sweetsour ribs herbs fish ginger curryleaf crab kamheong duck porkstrip glaze buns veg salmon crackers'.split()
WOKS='friedrice friedrice_prawn kangkung gulurou sambalprawn butterprawn butterprawn_noleaf kamheongcrab'.split(); WOKI='rice kangkung pork pineapple sweetsour curryleaf crab kamheong'.split()
missing=[]
def find(name,*dirs):
    for d in ('fin',)+dirs:
        p=f'{K}{d}/{name}.png'
        if os.path.exists(p):
            if d!='fin': missing.append(name)
            return Image.open(p)
    missing.append(name+' (none)'); return None
def out(im,path,w=None,q=84):
    if im is None: return
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(path,'WEBP',quality=q,method=6,alpha_quality=90)
def cut(im):
    """What is lower than the front of the wok's rim is not there."""
    W,H=im.size; k=4; m=Image.new('L',(W*k,H*k),255); d=ImageDraw.Draw(m); u=W/3.173; cx,cy=.5*W,.419*H; d.rectangle((0,cy*k,W*k,H*k),fill=0); rx,ry=.975*u,.745*u*.965; d.pieslice(((cx-rx)*k,(cy-ry)*k,(cx+rx)*k,(cy+ry)*k),0,180,fill=255); m=m.resize((W,H),Image.LANCZOS); im=im.copy(); im.putalpha(ImageChops.multiply(im.getchannel('A'),m)); return im
def want(n): return not only or n in only
a=Image.open(K+'fin/i_egg.png').getchannel('A').point(lambda v:255*(v>210)).getbbox(); W,H=Image.open(K+'fin/i_egg.png').size; cx=(a[0]+a[2])/2/W; w=min(1,(a[2]-a[0])/W*1.03); h=w*W/1.26/H; b=a[3]/H; BOX=(max(0,cx-w/2),b+.02-h,cx+w/2,b+.02)
for n in FD:
    if want('d_'+n): out(find('d_'+n,'f2a'),f'{G}food/{n}.webp',360,86)
    if want('on-'+n): im=find('on-'+n,'k2'); out(cut(im) if n in WOKS and im else im,f'{G}kitchen/on-{n}.webp',520,86)
for n in FI:
    if want('i_'+n):
        im=find('i_'+n,'f2a')
        if im: W,H=im.size; out(im.crop((round(BOX[0]*W),round(BOX[1]*H),round(BOX[2]*W),round(BOX[3]*H))),f"{G}food/{'in_' if n in('kopi','teh','kangkung') else ''}{n}.webp",360,86)
    if want('in-'+n): im=find('in-'+n,'k2'); out(cut(im) if n in WOKI and im else im,f'{G}kitchen/in-{n}.webp',520,86)
if want('in-egg_pot'): out(find('in-egg_pot','k2'),f'{G}kitchen/in-egg_pot.webp',520,86)
for n in 'pot claypot steamer grill roaster bar platter'.split():
    if want('st-'+n): out(find('st-'+n,'k2'),f'{G}kitchen/st-{n}.webp',520,86)
for n in 'kopitiam daichow restaurant court'.split():
    if want('room-'+n): out(find('room-'+n,'k2'),f'{G}kitchen/room-{n}.webp',1100,80)
    if want('awning-'+n):
        im=find('awning-'+n,'k2')
        if im:
            # a whole number of stripes, so that the strip can be repeated without a seam
            s=im.width/1300; im=im.crop((round(142*s),round(2*s),round(1158*s),round(259*s))); out(im,f'{G}kitchen/awning-{n}.webp',1000,84)
    if n!='daichow' and want('counter-'+n):
        im=find('counter-'+n,'k2'); out(im and im.crop((0,0,im.width,round(im.height*.985))),f'{G}kitchen/counter-{n}.webp',760,82)
print('still test pictures:',len(missing),*missing[:90]); print('kitchen',sum(os.path.getsize(f) for f in glob.glob(G+'kitchen/*'))//1024,'KB food',sum(os.path.getsize(f) for f in glob.glob(G+'food/*'))//1024,'KB')
