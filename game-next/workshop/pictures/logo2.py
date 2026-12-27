# The name of the game as fat letters over a flame. python logo2.py <zh|th> <word|fire|all> <out.png> [scale] [samples]
import sys,json; A=sys.argv[:]; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
lang,what,out=A[1:4]; scale=float(A[4]) if len(A)>4 else .5; samples=int(A[5]) if len(A)>5 else 10
W,H=1000,560; fresh(W,H,samples,('#FFE2B8','#8E6BC9',.55),True,scale); words=json.load(open('words.json'))
def glyphs_of(key):
    for g in words[key]['glyphs']:
        if not g: yield None; continue
        X=[x for c in g for x,_ in c]; Y=[y for c in g for _,y in c]; yield g,(min(X)+max(X))/2,(min(Y)+max(Y))/2,max(X)-min(X),max(Y)-min(Y)
sys.path.append('/tmp/claude-0/s/131350770848/scratchpad/key/pylib2'); from shapely.geometry import Polygon; from shapely.ops import unary_union
def shape(g,cx,cy,k,at,turn,grow,soft=.05):
    """A letter as a surface: turned, put in its place, its corners rounded and the whole made fatter by `grow`."""
    rings=[Polygon([((x-cx)*k,(y-cy)*k) for x,y in c]).buffer(0) for c in g if len(c)>2]; area2=lambda c: sum(c[i-1][0]*c[i][1]-c[i][0]*c[i-1][1] for i in range(len(c)))
    signs=[area2(c) for c in g if len(c)>2]; main_=max(signs,key=abs); body=unary_union([r for r,q in zip(rings,signs) if q*main_>0]); holes=[r for r,q in zip(rings,signs) if q*main_<0]
    if holes: body=body.difference(unary_union(holes))
    body=body.buffer(-soft*.45,quad_segs=8).buffer(soft*.9,quad_segs=8).buffer(-soft*.45+grow,quad_segs=10)
    from shapely import affinity; return affinity.translate(affinity.rotate(body,turn,origin=(0,0)),*at)
def slab2(sh,m,depth,bev,y):
    sh=sh.buffer(-bev,quad_segs=6).simplify(.004)
    for poly in (sh.geoms if hasattr(sh,'geoms') else [sh]):
        if poly.is_empty: continue
        cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth; cu.bevel_depth=bev; cu.bevel_resolution=6; cu.offset=0
        for ring in [poly.exterior,*poly.interiors]:
            c=list(ring.coords)[:-1]; sp=cu.splines.new('POLY'); sp.points.add(len(c)-1)
            for p,(x,z) in zip(sp.points,c): p.co=(x,z,0,1)
            sp.use_cyclic_u=True
        o=bpy.data.objects.new('w',cu); bpy.context.scene.collection.objects.link(o); o.rotation_euler=(rad(90),0,0); o.location=(0,y,0); o.data.materials.append(m)
def shade(c1,c2,lo,hi,r=.25,coat=.8,emit=0):
    """From one colour at the foot of the letters to another at their head."""
    m=bpy.data.materials.new('s'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; g=nt.nodes.new('ShaderNodeNewGeometry'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); p=nt.nodes.new('ShaderNodeMapRange'); p.inputs[1].default_value=lo; p.inputs[2].default_value=hi; x=nt.nodes.new('ShaderNodeValToRGB'); x.color_ramp.elements[0].color=lin(c1); x.color_ramp.elements[1].color=lin(c2)
    nt.links.new(g.outputs['Position'],s.inputs[0]); nt.links.new(s.outputs['Z'],p.inputs[0]); nt.links.new(p.outputs[0],x.inputs[0]); nt.links.new(x.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=coat
    if emit: nt.links.new(x.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    return m
yel=shade('#FFA51E','#FFE95A',-.9,1.0,.22,.9,.18); dark=mat('#7E1215',.45,coat=.4); deep=mat('#4A0A18',.5)
# at: middle of a letter; k: size; turn: degrees
PLACE={'zh':[(-3.55,-.18,2.05,7),(-1.72,.12,1.95,3),(.08,.2,1.95,-1),(1.72,.18,1.55,-3),(3.42,.02,2.05,-6)]}
if what in('word','all'):
    if lang=='zh':
        L=list(glyphs_of('zh')); P=[(g,cx,cy,k,(x,z),t) for (g,cx,cy,w,h_),(x,z,k,t) in zip(L,PLACE['zh'])]
    else:
        P=[]
        for key,x0,z0,k in (('th',0,.95,1.62),('th1',0,-.72,1.72)):
            L=[a for a in glyphs_of(key) if a]; lo=min(cx-w/2 for _,cx,_,w,_ in L); hi=max(cx+w/2 for _,cx,_,w,_ in L); mid=(lo+hi)/2
            for g,cx,cy,w,h_ in L: P.append((g,cx,cy,k,(x0+(cx-mid)*k*1.06,z0+(cy-.33)*k-.05*((cx-mid)*k)**2*.35),-(cx-mid)*k*1.2))
    f=1 if lang=='zh' else .7; S_=lambda grow:[shape(g,cx,cy,k,at,t,grow,.07*f) for g,cx,cy,k,at,t in P]
    for sh in S_(.035*f): slab2(sh,yel,.06,.045*f,-.36)
    slab2(unary_union(S_(.17*f)),dark,.12,.07*f,0); low=unary_union(S_(.25*f)); from shapely import affinity; slab2(affinity.translate(low,.03,-.09),deep,.12,.07*f,.34)
    # the red stroke of the brush under it
    pts=[V((-2.7,-.2,-1.62)),V((-1.4,-.2,-1.36)),V((.4,-.2,-1.3)),V((2.0,-.2,-1.42)),V((3.0,-.2,-1.66))] if lang=='zh' else [V((-2.6,-.2,-1.72)),V((-1,-.2,-1.58)),V((1,-.2,-1.58)),V((2.7,-.2,-1.74))]
    put(tube(pts,[.03,.2,.24,.17,.02] if lang=='zh' else [.02,.16,.16,.02],40),mat('#E8392E',.28,coat=.9),None)
if what in('fire','all'):
    x,z=(1.66,.5) if lang=='zh' else (3.28,-.42); k=.8 if lang=='zh' else .7
    for dx,h_,r,l in ((0,1.55,.36,.28),(-.33,.95,.24,-.22),(.36,1.0,.24,.34),(.1,.8,.26,.05)): flame((x+dx*k,-.1+abs(dx)*.2 if what=='all' else 0,z),h_*k,r*k,(l*k,0))
area((-4,-9,7),(0,0,0),4,900,'#FFF6E4'); area((6,-7,3),(0,0,0),4,260,'#FFB6C8'); area((0,-7,-6),(0,0,0),4,120,'#FF9A60')
camera((0,0,.32),26,0,0,5.3); done(out); print('DONE',flush=True)
