# The sculpted parts of the menus: keys, plates, trays, frames, signs, bars. python kit.py <outdir> <samples> <px per css px> name …
# One unit = 10 css px. The camera looks down on parts that lie flat, a little from the front, so the thickness of a part shows as its lower lip.
import sys,os
S='/tmp/claude-0/s/131350770848/scratchpad'; ARGS=sys.argv[:]; __name__='kit'
_src=open(S+'/clay/keys.py',encoding='utf-8').read(); HERE=S+'/clay'
exec(open(S+'/clay/clay.py',encoding='utf-8').read().replace("os.path.abspath(__file__)","os.path.join(HERE,'clay.py')"))
exec(_src[_src.index('def soft('):_src.index('def bar(')])
OUT,SAMPLES,PPX=ARGS[1],int(ARGS[2]),float(ARGS[3]); os.makedirs(OUT,exist_ok=True)
EL=68; UP=sin(rad(EL)); FRONT=cos(rad(EL))
def stage(w,h,samples=SAMPLES,env=('#A08A7A','#FFFFFF',.56),sun=1.98):
    """An empty table w × h css px, seen from above; the light comes from the top, a little left."""
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.max_bounces=5; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.02
    s.render.film_transparent=True; s.render.resolution_x=round(w*PPX); s.render.resolution_y=round(h*PPX); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; nt=wd.node_tree; bg=nt.nodes['Background']; t=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1
    # light and dark from above to below on the picture (y), so that polished rims have a bright upper and a dark lower side
    nt.links.new(t.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Y'],mp.inputs[0]); nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0])
    r.color_ramp.elements[0].color=lin(env[0]); r.color_ramp.elements[1].color=lin(env[1]); r.color_ramp.elements[1].position=.72; e=r.color_ramp.elements.new(.45); e.color=lin('#E9DED2'); bg.inputs[1].default_value=env[2]
    def lamp(rot,power,angle,c='#FFFFFF'):
        l=bpy.data.lights.new('l','SUN'); l.energy=power; l.angle=rad(angle); l.color=lin(c)[:3]; o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.rotation_euler=Euler([rad(a) for a in rot])
    lamp((-34,-14,0),sun,18,'#FFF6E8'); lamp((28,30,0),.35,40,'#FFE2CC')
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(w,h)/10; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; d=40; o.location=V((0,-d*FRONT,d*UP)); o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler(); c.clip_end=200
    e=bpy.data.objects.new('B',None); s.collection.objects.link(e); F.B=e; F.H=e
def box(w,h,r,cut=0):
    """The outline of a plate w × h css px whose corners are rounded by r; cut: corners carved in instead."""
    a,b=w/20,h/20/UP; r/=10
    if not cut: return soft([(-a,-b),(a,-b),(a,b),(-a,b)],r*1.0,10)
    out=[]
    for x,y,t in ((a,-b,90),(a,b,180),(-a,b,270),(-a,-b,0)):
        for k in range(9): t_=rad(t+90-k*90/8) ; out.append((x+r*cos(t_),y+r*sin(t_)))
    return out
gl=lambda c,r=.2,coat=.5: mat(c,r,0,coat=coat,bump=0)
metal=lambda c='#E9A32C',r=.22: mat(c,r,.92,bump=0)
matte=lambda c,r=.6: mat(c,r,0,bump=0)
def lay(outline,z0,z1,bev,m,grow=0): put(slab(outline,z1-z0,min(bev,(z1-z0)/2-.001),z0,grow),m,F.B)
def ring(o,i,z0,z1,bev,m): lay([o,i[::-1]],z0,z1,bev,m)
def shift(o,dy): return [(x,y+dy/10/UP) for x,y in o]
# ------------------------------------------------------------------ parts: name -> (w, h, draw)
P={}
def part(name,w,h):
    def deco(f): P[name]=(w,h,f); return f
    return deco
def key(low,rim,face,deep=1.25,r=11,rimw=2.6,face_r=.18,line=None):
    """A key: a foot, a rim, and a glossy cushion lying in it."""
    def f():
        lay(box(56,50,r),-deep,.0,.16,gl(low,.32,.5)); lay(box(56,50,r),-.02,.34,.17,rim())
        lay(box(56-2*rimw,50-2*rimw,r-rimw*.8),.05,.8,.34,gl(face,face_r))
    return f
part('red',60,58)(key('#A8300C',lambda:metal('#EBA633'),'#F0400A'))
part('gold',60,58)(key('#A86E14',lambda:metal('#FFE7A6',.3),'#FFB41E'))
part('plain',60,58)(key('#B99E72',lambda:metal('#E6AE4A',.3),'#FFFAF0',face_r=.4))
part('green',60,58)(key('#0E5A37',lambda:metal('#EBA633'),'#0FA458'))
part('off',60,58)(key('#A89A84',lambda:matte('#D5C9B4',.5),'#E2D8C6',face_r=.6))
@part('go',120,100)
def go():
    lay(box(114,88,17),-1.9,0,.2,gl('#7A4708',.35,.5)); lay(box(114,88,17),-.05,.62,.3,metal('#EEA52C',.2)); ring(box(104,78,14),box(100,74,12.5),.5,.78,.1,metal('#FFDf90',.25)); lay(box(101,75,13),.1,.5,.1,gl('#7E1E08',.4)); lay(box(96,70,11),.2,1.3,.5,gl('#F03A06',.12))
    for x in (-1,1):
        for y in (-1,1): put(ball((x*4.95,y*3.72/UP,.62),(.24,.24,.2)),metal('#FFE9AE',.18),F.B)
@part('card',60,58)
def card(): lay(box(56,52,9),-.8,0,.1,matte('#DCC596',.55)); lay(box(56,52,9),-.02,.3,.15,matte('#F6EBD3',.45)); lay(box(51.4,47.4,7),.0,.36,.13,matte('#FFFDF8',.55))
@part('card-on',60,58)
def cardon(): lay(box(56,52,9),-.75,0,.1,gl('#A8300C',.35,.4)); lay(box(56,52,9),-.02,.42,.2,gl('#F0400A',.22)); lay(box(49.6,45.6,6.4),.0,.36,.12,matte('#FFF8EF',.55))
@part('card-off',60,58)
def cardoff(): lay(box(56,52,9),-.75,0,.1,matte('#B9A98C',.6)); lay(box(56,52,9),-.02,.26,.13,matte('#DDD0B9',.6)); lay(box(51.4,47.4,7),.0,.3,.12,matte('#E9DFCD',.7))
@part('slot',60,58)
def slot():        # a tray: its rim stands up, its floor lies deep
    lay(box(56,52,9),-.7,0,.1,matte('#C3A877',.55)); lay(box(54,50,8),-.1,.02,.01,matte('#F4E9D2',.6)); ring(box(56,52,9),box(48.4,44.4,6),-.05,.5,.24,metal('#E8B75C',.34))
@part('slot-on',60,58)
def sloton():
    lay(box(56,52,9),-.7,0,.1,gl('#A8300C',.4,.4)); lay(box(54,50,8),-.1,.02,.01,matte('#FFF1DC',.6)); ring(box(56,52,9),box(47.4,43.4,6),-.05,.56,.26,gl('#F0400A',.18))
@part('grade',60,58)
def grade():       # the same tray in plain grey: kitpack.py gives it the colour of a grade
    lay(box(56,52,9),-.7,0,.1,matte('#8E8E8E',.55)); lay(box(54,50,8),-.1,.02,.01,matte('#EDEDED',.6)); ring(box(56,52,9),box(48,44,6),-.05,.52,.25,gl('#C9C9C9',.22))
@part('win',132,132)
def win():
    lay(box(126,120,12),-1.3,0,.16,gl('#8A5A17',.4,.4)); lay(box(126,120,12),-.05,.55,.26,metal('#E9A32F',.24)); ring(box(118,112,9.5),box(115,109,8.6),.44,.78,.12,metal('#FFDC8A',.24)); lay(box(113,107,8),.1,.62,.05,matte('#FBF3E3',.6)); ring(box(107,101,6),box(105.4,99.4,5.6),.58,.68,.04,matte('#E9D9B8',.5))
    for x in (-1,1):
        for y in (-1,1):
            c=(x*5.55,y*5.25/UP); put(slab(turned(box(13,13*UP,2.6),45,c),.42,.18,.42),metal('#F2B23E',.2),F.B); put(slab(turned(box(6.6,6.6*UP,1.6),45,c),.36,.16,.72),gl('#F03A06',.1),F.B)
@part('frame',132,132)
def frame():
    ring(box(126,120,12),box(112,106,8),-1.3,0,.16,gl('#8A5A17',.4,.4)); ring(box(126,120,12),box(112,106,8),-.05,.6,.28,metal('#E9A32F',.24)); ring(box(119,113,9.6),box(115.6,109.6,8.8),.5,.78,.12,metal('#FFDC8A',.24))
    for x in (-1,1):
        for y in (-1,1):
            c=(x*5.55,y*5.25/UP); put(slab(turned(box(13,13*UP,2.6),45,c),.42,.18,.42),metal('#F2B23E',.2),F.B); put(slab(turned(box(6.6,6.6*UP,1.6),45,c),.36,.16,.72),gl('#F03A06',.1),F.B)
@part('sign',160,58)
def sign_():       # the beam with the name of the page: cream enamel between two gold mouldings, a gold cap at each end
    lay(box(156,50,3),-1.0,0,.1,gl('#96661C',.4,.4)); lay(box(156,50,3),-.05,.42,.2,metal('#E9A32F',.24)); lay(box(150,39,2),.1,.55,.05,gl('#FFF9EC',.35,.5)); [lay(shift(box(150,1.6,.4),y),.45,.62,.06,metal('#F2B23E',.25)) for y in (16.4,-16.4)]
    for x in (-1,1):
        c=(x*7.0,0); put(slab(turned(box(17,17*UP,2.4),45,c),.5,.2,.36),metal('#F2B23E',.2),F.B); put(slab(turned(box(9.4,9.4*UP,1.6),45,c),.4,.18,.74),gl('#F03A06',.1),F.B)
@part('title',150,62)
def title():       # the plate with the name of a window
    o=[(-7.2,-2.5),(-7.35,0),(-7.2,2.5),(7.2,2.5),(7.35,0),(7.2,-2.5)][::-1]; o=[(x,y/UP) for x,y in o]; k=lambda g:[(x*(1-g/72),y*(1-g/25)) for x,y in o]
    lay(soft(o,.8),-1.2,0,.14,gl('#8A5A17',.4,.4)); lay(soft(o,.8),-.05,.5,.24,metal('#E9A32F',.22)); lay(soft(k(3.4),.6),.1,.66,.2,gl('#FFF9EC',.3,.6))
@part('tab',60,58)
def tab(): lay(box(56,50,9),-.55,0,.1,matte('#C9B78F',.6)); lay(box(56,50,9),-.02,.2,.1,matte('#E3D6BB',.6)); lay(box(52.6,46.6,7.6),.0,.24,.1,matte('#EFE6D4',.65))
@part('tab-on',60,58)
def tabon(): lay(box(56,50,9),-1.0,0,.1,gl('#A8300C',.35,.4)); lay(box(56,50,9),-.02,.46,.22,gl('#F0400A',.2)); lay(box(49.4,43.4,6.4),.0,.5,.18,gl('#FFFBF2',.3,.6))
def groove():
    ring(box(76,18,6),box(71,13,3.6),-.2,.3,.14,metal('#E2B25A',.34)); lay(box(73,15,4.6),-.4,-.12,.01,matte('#CDBB99',.7))
part('groove',80,22)(groove)
def fill(c):
    def f():
        o=box(70,12,3.4); lay(o,-.5,.5,.3,gl(c,.14))
    return f
for n,c in (('fill-gold','#FFB21E'),('fill-green','#25AF6C'),('fill-red','#F0400A'),('fill-blue','#3B8DE6')): part(n,72,14)(fill(c))
@part('nav',160,84)
def nav():         # the counter the five places stand on
    lay(box(170,78,1),-1,0,.1,matte('#FFF9EC',.5)); lay(shift(box(172,6,1),37),-.2,.5,.24,metal('#E9A32F',.24)); lay(shift(box(172,2.4,1),31),-.1,.22,.1,matte('#E7D6B3',.5))
@part('nav-on',72,72)
def navon():
    lay(box(66,62,10),-.4,.0,.1,gl('#B93D1A',.4)); lay(box(66,62,10),-.02,.3,.14,gl('#F0400A',.25)); lay(box(61,57,8),.0,.34,.13,matte('#FFE9DA',.5))
# ------------------------------------------------------------------ little signs
import numpy as np
def dome(poly,c,z,H,b,m=None,step=.022):
    """A cushion over any outline, also one with inward corners: the height follows the distance to the edge."""
    P_=np.array(poly); lo=P_.min(0)-.03; hi=P_.max(0)+.03; xs=np.arange(lo[0],hi[0],step); ys=np.arange(lo[1],hi[1],step); X,Y=np.meshgrid(xs,ys); inside=np.zeros(X.shape,bool); D=np.full(X.shape,9.)
    for (x0,y0),(x1,y1) in zip(P_,np.roll(P_,-1,0)):
        if y0!=y1: t=(Y>np.minimum(y0,y1))&(Y<=np.maximum(y0,y1)); inside^=t&(X<(x1-x0)*(Y-y0)/(y1-y0)+x0)
        dx,dy=x1-x0,y1-y0; L=dx*dx+dy*dy or 1; u=np.clip(((X-x0)*dx+(Y-y0)*dy)/L,0,1); D=np.minimum(D,np.hypot(X-x0-u*dx,Y-y0-u*dy))
    e=np.clip(D/b,0,1); Z=z+H*np.sqrt(np.clip(1-(1-e)**2,0,1)); ok=inside; bm=bmesh.new(); I={}
    for j,i in zip(*np.nonzero(ok)): I[(j,i)]=bm.verts.new((X[j,i],Y[j,i],Z[j,i]))
    for (j,i),v in I.items():
        q=[(j,i),(j,i+1),(j+1,i+1),(j+1,i)]
        if all(k in I for k in q): bm.faces.new([I[k] for k in q])
    put(mesh_of(bm),m or gl(c,.16),F.B)
INK,EDGE='#FFFDF4','#7A3A08'
def badge(shape,c,z=.0,h=.5,b=.15,grow=0,m=None): put(slab(shape,h,b,z,grow),m or gl(c,.16),F.B)
def two(shape,c,edge=EDGE,h=.62):
    if sum(x0*y1-x1*y0 for (x0,y0),(x1,y1) in zip(shape,shape[1:]+shape[:1]))<0: shape=shape[::-1]
    badge(shape,edge,-.4,.5,.1,.13,gl(edge,.4,.5)); dome(shape,c,.08,.42,.34)
@part('i-check',34,34)
def icheck(): two(soft([(-1.25,.1),(-.72,.62),(-.32,.2),(.72,1.18),(1.25,.66),(-.32,-.98)][::-1],.2),'#2FB970','#0D4F30')
@part('i-lock',34,34)
def ilock():
    put(tube([V((-.62,.2,.1)),V((-.62,.9,.1)),V((0,1.36,.1)),V((.62,.9,.1)),V((.62,.2,.1))],.2,24),metal('#D9DDE6',.22),F.B); two(soft([(-1.05,-1.2),(1.05,-1.2),(1.05,.34),(-1.05,.34)],.34),'#F6B536','#7A4708'); put(ball((0,-.3,.64),(.24,.24,.1)),gl('#5A2E06',.4),F.B); badge(soft([(-.1,-.8),(.1,-.8),(.08,-.3),(-.08,-.3)],.05),'#5A2E06',.5,.2,.08)
@part('i-plus',34,34)
def iplus(): two(soft([q for k in range(4) for q in turned([(.36,-.36),(1.15,-.36),(1.15,.36),(.36,.36)],k*90)],.14),'#F0400A','#7A1E08')
@part('i-up',34,34)
def iup(): two(soft([(0,1.3),(-1.2,.1),(-.5,.1),(-.5,-1.15),(.5,-1.15),(.5,.1),(1.2,.1)],.2),'#38C47C','#0D4F30')
@part('i-then',46,34)
def ithen(): two(soft([(1.85,0),(.5,1.25),(.5,.5),(-1.75,.42),(-1.75,-.42),(.5,-.5),(.5,-1.25)],.2),'#FFB21E','#8A4A06')
@part('i-dot',26,26)
def idot(): badge(squircle(.95,2.3),'#8A0F0A',-.3,.4,.18); put(ball((0,0,.1),(.86,.86,.62)),gl('#F0261C',.1),F.B)
@part('i-star',34,34)
def istar(): two(soft([((1.32 if i%2==0 else .66)*cos(rad(90+i*36)),(1.32 if i%2==0 else .66)*sin(rad(90+i*36))+.0) for i in range(10)],.16),'#FFC22E','#8A4A06')
@part('i-star-off',34,34)
def istaroff(): two(soft([((1.32 if i%2==0 else .66)*cos(rad(90+i*36)),(1.32 if i%2==0 else .66)*sin(rad(90+i*36))+.0) for i in range(10)],.16),'#CDBFA6','#9A8A6E')
@part('i-info',34,34)
def iinfo():
    badge(squircle(1.42,2.0),'#8A5A17',-.5,.5,.18); badge(squircle(1.42,2.0),'',-.05,.45,.2,0,metal('#F4BE4E',.2)); badge(squircle(1.12,2.0),'#FFF6E0',.1,.42,.12)
    badge(soft([(-.17,.86),(-.1,-.2),(.1,-.2),(.17,.86)][::-1],.1),'#8A4A06',.44,.3,.1); put(ball((0,-.58,.5),(.19,.2,.18)),gl('#8A4A06',.3),F.B)
@part('orn',74,20)
def orn():         # beside a heading: a gold thorn that points to the word
    o=[(-3.4,.03),(1.6,.24),(1.6,-.24),(-3.4,-.03)][::-1]; badge(o,'',-.1,.3,.028,0,metal('#E9A32F',.22)); c=(2.5,0); badge(turned(box(11,11*UP,1.6),45,c),'',-.1,.5,.2,0,metal('#F2B23E',.2)); badge(turned(box(5.8,5.8*UP,1.2),45,c),'#F03A06',.3,.32,.14)
if __name__=='kit' or True:
    for n in ARGS[4:] or P:
        w,h,f=P[n]; t=time.time(); m=(0,0) if n[:2]=='i-' or n in ('orn','nav') else (22,28) if n in ('go','win','frame') else (12,14); stage(w+m[0],h+m[1]); f(); s=bpy.context.scene; s.render.filepath=os.path.join(os.path.abspath(OUT),n+'.png'); bpy.ops.render.render(write_still=True); print(n,round(time.time()-t,1),flush=True)
