# the finished pictures -> what the page loads: demo/a/*.webp + demo/a/meta.js
from PIL import Image; import json,os
A='/tmp/claude-0/s/131350770848/scratchpad/altar/'; O=A+'demo/a/'; F='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/'
meta={'kinds':{}}
for k in('bag','cup','box','hurry','tiffin','king'):
    ims={(v,i):Image.open(f'{A}o/{k}-{v}-{i}.png').convert('RGBA') for v in('front','side','back') for i in range(4) if os.path.exists(f'{A}o/{k}-{v}-{i}.png')}
    if len(ims)<12: print('missing',k,len(ims)); continue
    bb=[im.getchannel('A').point(lambda a:255*(a>40)).getbbox() for im in ims.values()]; w0,h0=next(iter(ims.values())).size
    x0,y0,x1,y1=min(b[0] for b in bb)-2,min(b[1] for b in bb)-2,max(b[2] for b in bb)+2,max(b[3] for b in bb)+2; x0,y0=max(0,x0),max(0,y0); x1,y1=min(w0,x1),min(h0,y1); w,h=x1-x0,y1-y0
    s=Image.new('RGBA',(w*4,h*3))
    for r,v in enumerate(('front','side','back')):
        for i in range(4): s.paste(ims[v,i].crop((x0,y0,x1,y1)),(w*i,h*r))
    s.save(O+k+'.webp',quality=86,method=6); meta['kinds'][k]={'w':w,'h':h,'cx':w0/2-x0,'foot':y1-y0-8,'ppu':88 if k=='king' else 42}
sh=[Image.open(f'{A}f/shop{i}.png').convert('RGBA') for i in range(4)]; bb=[s.getchannel('A').point(lambda a:255*(a>20)).getbbox() for s in sh]; x0,y0,x1,y1=min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb); w,h=x1-x0,y1-y0
W,H=900,1950; ox,oy=round(.26*W),round((1-.73)*H)
w+=4; h+=4; s=Image.new('RGBA',(w*2,h*2))
for i,m in enumerate(sh): s.paste(m.crop((x0,y0,x1,y1)),(w*(i%2),h*(i//2)))
s.save(O+'shop.webp',quality=88,method=6); meta['shop']={'x':ox+x0,'y':oy+y0,'w':w,'h':h}
Image.open(A+('f/bg.png' if os.path.exists(A+'f/bg.png') else 'f/bg0.png')).convert('RGB').save(O+'bg.webp',quality=86,method=6)
p=Image.open(A+'f/pillars.png').convert('RGBA'); wh=json.load(open(A+'f/where.json')); meta['pillars']=[]; crops=[]
for i,(u,v,d) in enumerate(wh['pillars']):
    cx,cy=u*W,v*H; box=(round(cx-62),round(cy-240),round(cx+62),round(cy+34)); c=p.crop(box); b=c.getchannel('A').point(lambda a:255*(a>20)).getbbox(); c=c.crop(b); crops.append(c); meta['pillars'].append({'x':box[0]+b[0],'y':box[1]+b[1],'w':c.width,'h':c.height})
sw=sum(c.width+2 for c in crops); s=Image.new('RGBA',(sw,max(c.height for c in crops))); x=0
for c,m in zip(crops,meta['pillars']): s.paste(c,(x,0)); m['sx']=x; x+=c.width+2
s.save(O+'pillars.webp',quality=86,method=6)
r=Image.open(A+'f/runes.png').convert('L'); b=r.getbbox(); r=r.crop(b); z=Image.new('RGBA',r.size,(255,255,255,0)); z.putalpha(r); z.save(O+'runes.webp',quality=70,method=6); meta['runes']={'x':b[0],'y':b[1],'w':r.width,'h':r.height}
for f,n in(('food/ckt','d2'),('food/teh','d1'),('food/bkt','d3'),('food/bkt','pot'),('food/gulurou','d4'),('staff/0-3','s0'),('staff/8-3','s1'),('staff/1-3','s2'),('staff/2-3','s3'),('ui/coin','coin'),('who/chen-face','boss')): Image.open(F+f+'.webp').save(O+n+'.webp',quality=88)
Image.open(A+'f/roti.png').save(O+'d0.webp',quality=88)
z=Image.open(A+'f/roti-top.png'); z=z.crop(z.getchannel('A').getbbox()).resize((460,460),Image.LANCZOS); z.save(O+'roti.webp',quality=88)
for n in ('noodle','tea'): Image.open(A+f'f/{n}.png').resize((640,640),Image.LANCZOS).save(O+n+'.webp',quality=86)
json.dump(meta,open(O+'meta.json','w')); print(json.dumps(meta)); print({f:os.path.getsize(O+f)//1024 for f in os.listdir(O)})
