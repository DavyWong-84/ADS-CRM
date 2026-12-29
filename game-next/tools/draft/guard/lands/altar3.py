# 异世界祭坛: a takeaway shop that was carried off to another world. python altar.py <layer> <out.png> [scale] [samples] [frame] [state]
#   layer  all | bg (shop only casts its shadow) | shop (alone, cut out) | runes (white on black, to be tinted by the game)
import sys, json; ARGS=sys.argv[:]; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/world.py').read())
S0='/tmp/claude-0/s/131350770848/scratchpad/'; HERE=S0+'key'; WORDS=json.load(open(S0+'altar/words.json'))
layer,out=ARGS[1],ARGS[2]; scale=float(ARGS[3]) if len(ARGS)>3 else .4; samples=int(ARGS[4]) if len(ARGS)>4 else 12; frame=int(ARGS[5]) if len(ARGS)>5 else 0
W,H=900,1950; fresh(W,H,samples,('#7F78D8','#FFDDF0',.6),layer in('shop','pillars') or layer.startswith('pillar'),scale); sc=bpy.context.scene; q=random.Random(7)
EL=48; Z=float(os.environ.get('Z','2.2')); AT=(0,-4.2*Z,0); DIST=54*Z; VIEW=36.8*Z; REACH=15
def glowing(c,power=1):
    k=('glow',c,power)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('g'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=lin(c); e.inputs[1].default_value=power; nt.links.new(e.outputs[0],o.inputs[0]); MATS[k]=m; return m
def stone(c,c2,rough=.85,size=1.3,bump=.35):
    k=('stone',c,c2,size)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('st'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; N=nt.nodes.new; L=nt.links.new; b.inputs['Roughness'].default_value=rough
    ge=N('ShaderNodeNewGeometry'); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=size; n.inputs['Detail'].default_value=6; n.inputs['Roughness'].default_value=.65; L(ge.outputs['Position'],n.inputs['Vector'])
    r=N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[0].color=lin(c2); r.color_ramp.elements[1].position=.68; r.color_ramp.elements[1].color=lin(c); L(n.outputs[0],r.inputs[0])
    oi=N('ShaderNodeObjectInfo'); hs=N('ShaderNodeHueSaturation'); mr=N('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.86; mr.inputs['To Max'].default_value=1.12; L(oi.outputs['Random'],mr.inputs['Value']); L(mr.outputs[0],hs.inputs['Value']); L(r.outputs[0],hs.inputs['Color']); L(hs.outputs[0],b.inputs['Base Color'])
    n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=size*3.2; n2.inputs['Detail'].default_value=5; L(ge.outputs['Position'],n2.inputs['Vector']); u=N('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.12; L(n2.outputs[0],u.inputs['Height']); L(u.outputs[0],b.inputs['Normal']); MATS[k]=m; return m
SLAB=lambda:stone('#DCD3E6','#B3A8CB'); DARK=lambda:stone('#8F86B4','#6F6799'); PALE=lambda:stone('#EFE6EC','#C9BCD6'); GRASS=lambda:stone('#8FD6A0','#57AE8C',.9,1.0,.5); ROCK=lambda:stone('#9C8FC0','#6D61A0',.9,.7,.8)
RUNE='#7CF3FF'; RG=lambda k=1:glowing(RUNE,2.6*k)
RUNES=[]
def bev(o,w=.05,s=2): m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=s; m.limit_method='ANGLE'; return o
def sector(r0,r1,a0,a1,z0,z1,m,to=None,w=.05,n=7):
    """a stone of a ring"""
    bm=bmesh.new(); A=[lerp(a0,a1,i/n) for i in range(n+1)]; f=lambda r,a,z:bm.verts.new((r*cos(a),r*sin(a),z))
    T0=[f(r0,a,z1) for a in A]; T1=[f(r1,a,z1) for a in A]; B0=[f(r0,a,z0) for a in A]; B1=[f(r1,a,z0) for a in A]
    for i in range(n): bm.faces.new((T0[i],T1[i],T1[i+1],T0[i+1])); bm.faces.new((B0[i+1],B1[i+1],B1[i],B0[i])); bm.faces.new((T1[i],B1[i],B1[i+1],T1[i+1])); bm.faces.new((T0[i+1],B0[i+1],B0[i],T0[i]))
    for i in (0,n): bm.faces.new((T0[i],B0[i],B1[i],T1[i]) if i==0 else (T1[i],B1[i],B0[i],T0[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return bev(put(mesh_of(bm),m,to,flat=True),w)
def ring(r0,r1,n,z0,z1,m,gap=.05,off=0,jig=.03):
    g=gap/((r0+r1)/2)
    for i in range(n): a=2*pi*i/n+off; sector(r0+gap/2,r1-gap/2,a+g/2,a+2*pi/n-g/2,z0,z1+q.uniform(-jig,jig),m)
def rune(me): o=put(me,RG(),None); RUNES.append(o); return o
def flatring(r,w,z,n=96):
    bm=bmesh.new(); L=[(bm.verts.new((r*cos(a),r*sin(a),z)),bm.verts.new(((r+w)*cos(a),(r+w)*sin(a),z))) for a in [2*pi*i/n for i in range(n)]]
    for a,b in zip(L,L[1:]+L[:1]): bm.faces.new((a[0],a[1],b[1],b[0]))
    return mesh_of(bm)
def bar(p0,p1,w,z):
    a,b=V((*p0,z)),V((*p1,z)); s=(b-a).normalized().cross(V((0,0,1)))*w/2; bm=bmesh.new(); bm.faces.new([bm.verts.new(x) for x in (a-s,a+s,b+s,b-s)]); return mesh_of(bm)
def letter(key,size,M,m,depth=.05,bevel=.015,fat=0,to=None,rune_=False):
    """words standing in the plane of M (x right, y up)"""
    d=WORDS[key]; P=[p for g in d['glyphs'] for c in g for p in c]; xs=[p[0] for p in P]; ys=[p[1] for p in P]; k=size/(max(ys)-min(ys)); cx,cy=(max(xs)+min(xs))/2,(max(ys)+min(ys))/2
    for g in d['glyphs']:
        if not g: continue
        cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth; cu.bevel_depth=bevel; cu.offset=fat
        for c in g:
            sp=cu.splines.new('POLY'); sp.points.add(len(c)-1)
            for p,(x,y) in zip(sp.points,c): p.co=((x-cx)*k,(y-cy)*k,0,1)
            sp.use_cyclic_u=True
        o=bpy.data.objects.new('w',cu); sc.collection.objects.link(o); o.data.materials.append(m)
        if to: o.parent=to
        o.matrix_local=M
        if rune_: RUNES.append(o)
def group(f):
    a=set(bpy.data.objects); f(); return [o for o in bpy.data.objects if o not in a]
# ------------------------------------------------------------ the altar
R=6.5; PIL=5.95; UP=.75      # the altar stands so much above the ground
def altar():
    ring(5.3,R,28,-1.2,0,SLAB(),.05,0); ring(R-.05,R+.6,28,-1.35,-.28,PALE(),.05,.1); ring(R+.55,R+1.2,30,-1.5,-.53,SLAB(),.05,.05)
    ring(3.95,5.3,20,-1.0,0,PALE(),.05,.17,.015)
    put(lathe([(.02,-.02),(4.0,-.02),(4.0,-1),(.02,-1)],n=64),SLAB(),None)
    z=.03
    for r,w in ((5.24,.07),(5.08,.035),(4.12,.035),(3.98,.07)): rune(flatring(r,w,z))
    for i in range(48):
        a=2*pi*i/48+pi/48; near=min(abs((a-rad(45*k+22.5)+pi)%(2*pi)-pi) for k in range(8))
        if near>.17: rune(bar((4.24*cos(a),4.24*sin(a)),((4.24+(.66 if i%2 else .3))*cos(a),(4.24+(.66 if i%2 else .3))*sin(a)),.06,z))
    for i in range(8):
        a=rad(45*i+22.5); c=V((4.6*cos(a),4.6*sin(a),z)); me=flatring(.5,.055,0,40); me.transform(Matrix.Translation(c)); rune(me); letter('r%d'%i,.6,Matrix.Translation(c),RG(1.15),.002,0,.014,None,True)
def pillar(a,h,broken=False,fire=True):
    x,y=PIL*cos(a),PIL*sin(a); e=empty((x,y,0),(0,0,math.degrees(a)))
    box((1.35,1.35,.36),(0,0,.18),PALE(),e,.07); put(lathe([(.02,.34),(.6,.34),(.64,.42),(.6,.52),(.5,.58),(.02,.58)],n=40),SLAB(),e)
    top=h; n=max(2,round((h-.6)/.85)); z=.56; 
    flute=lambda b,zz:-.045*(.5+.5*cos(b*12))
    for i in range(n):
        hh=(top-.58)/n; r=.46-.02*i; tw=q.uniform(-.03,.03); o=put(lathe([(.02,0),(r-.03,0),(r,.04),(r,hh-.05),(r-.03,hh-.012),(.02,hh-.012)],Matrix.Translation((tw,tw*.5,z)),60,flute),SLAB() if i%2 else PALE(),e); z+=hh
    me=torus((0,0,.58+(top-.58)*.5),.475,.035,n=48); o=put(me,RG(.9),e); RUNES.append(o)
    if broken:
        for k in range(3): b=q.uniform(0,6.3); put(ball((cos(b)*.25,sin(b)*.25,z-.05),(.24,.2,.17)),SLAB(),e)
    else:
        put(lathe([(.02,z),(.46,z),(.66,z+.2),(.66,z+.28),(.02,z+.28)],n=40),SLAB(),e); box((1.25,1.25,.24),(0,0,z+.38),PALE(),e,.06); z+=.5
    # the bowl with its flame
    put(lathe([(.02,z),(.2,z),(.17,z+.12),(.5,z+.34),(.56,z+.5),(.48,z+.5),(.4,z+.38),(.02,z+.34)],n=48),mat('#E8A93A',.32,.8,bump=.05),e)
    # moss on its foot
    for k in range(4): b=q.uniform(0,6.3); put(ball((cos(b)*.62,sin(b)*.62,.36),(.2,.2,.09)),GRASS(),e)
    if fire:
        for (dx,dy,hh,rr) in ((0,0,1.05,.3),(-.2,-.08,.7,.2),(.2,.05,.75,.2),(.02,-.2,.6,.18)): flame((dx,dy,z+.38),hh,rr,(.06,0),e)
        lamp((x*.97,y*.97-.2,z+1.0),70,'#FFA850',.3)
    return z
# ------------------------------------------------------------ the other world around it
def isle(p,r,h,what=''):
    from mathutils import noise
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1); o=V((q.uniform(0,9),0,0))
    for v in bm.verts:
        c=v.co.copy(); d=1+.3*noise.noise(c*1.8+o); v.co=V((c.x*r*d,c.y*r*d,c.z*r*.16 if c.z>0 else c.z*h*d))
        if c.z<0: k=max(.08,1+c.z*.75); v.co.x*=k; v.co.y*=k
    e=empty(p); put(mesh_of(bm),ROCK(),e); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=4,radius=1)
    for v in bm.verts: c=v.co.copy(); d=1+.3*noise.noise(V((c.x,c.y,0))*1.8+o)+.05*noise.noise(c*6); v.co=V((c.x*r*1.03*d,c.y*r*1.03*d,.1+c.z*r*.2))
    put(mesh_of(bm),GRASS(),e); z=r*.24
    for w in what.split(','):
        k=w.split(':'); 
        if k[0]=='shroom': shroom((float(k[1]),float(k[2]),z),float(k[3]),k[4],e)
        if k[0]=='crystal': crystal((float(k[1]),float(k[2]),z),float(k[3]),k[4],e)
        if k[0]=='ruin':
            for x,hh in ((-.7,1.9),(.7,1.5)): put(lathe([(.02,0),(.34,0),(.3,.1),(.26,hh),(.34,hh+.1),(.02,hh+.12)],Matrix.Translation((float(k[1])+x,float(k[2]),z-.1)),24),PALE(),e)
            box((2.1,.6,.3),(float(k[1])-.1,float(k[2]),z+1.85),SLAB(),e,.06,(0,9,0))
        if k[0]=='tree': tree((float(k[1]),float(k[2]),z),float(k[3]),e)
    return e
def shroom(p,k,c,to):
    e=empty(p,(q.uniform(-6,6),q.uniform(-6,6),0),k,to); put(tube([V((0,0,-.1)),V((.05,0,.6)),V((0,0,1.15))],[.24,.17,.15],12),clay('#FFF3E4',.6),e)
    put(lathe([(.02,.98),(.7,.94),(.98,1.02),(1.0,1.12),(.85,1.45),(.5,1.72),(.02,1.82)],n=48),mat(c,.35,coat=.5,sss=.15,bump=.03),e)
    for i in range(7): a=q.uniform(0,6.3); r=q.uniform(.25,.8); zz=1.12+.68*math.sqrt(max(0,1-(r/.98)**2)); put(ball((cos(a)*r,sin(a)*r,zz),(.13,.13,.06)),clay('#FFF8EE',.4),e)
def crystal(p,k,c,to):
    e=empty(p,to=to,k=k)
    for (x,y,h,r,tx,ty) in ((0,0,1.9,.34,4,-4),(-.4,.1,1.2,.24,2,-22),(.42,-.05,1.35,.25,-4,20),(.1,-.36,.8,.2,22,6)):
        o=put(lathe([(.02,-.1),(r*.8,-.1),(r,h*.62),(.02,h)],Matrix.Translation((x,y,0))@Euler((rad(tx),rad(ty),0)).to_matrix().to_4x4(),6),crystalmat(c),e,flat=True); bev(o,.025,2)
def crystalmat(c): 
    m=mat(c,.12,coat=1,sss=.3,bump=0); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=.55; return m
def tree(p,k,to):
    e=empty(p,(0,0,q.uniform(0,360)),k,to); put(tube([V((0,0,-.1)),V((.12,0,.7)),V((-.05,.05,1.5))],[.2,.13,.1],12),clay('#8A6A8E',.7),e)
    for x,y,z,r in ((0,0,2.0,.75),(-.55,.1,1.7,.5),(.55,-.1,1.75,.52),(.1,-.45,1.65,.5),(.05,.1,2.5,.5)): put(ball((x,y,z),(r,r,r*.9)),clay(q.choice(['#F7A8C8','#FFC0D6','#F08FB8']),.75),e)
def meadow():
    """the ground of the other world: soft grass, lilac and blue-green, with worn stones sunk into it"""
    m=bpy.data.materials.new('meadow'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; N=nt.nodes.new; L=nt.links.new; b.inputs['Roughness'].default_value=.95; ge=N('ShaderNodeNewGeometry')
    n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.16; n.inputs['Detail'].default_value=5; L(ge.outputs['Position'],n.inputs['Vector']); r=N('ShaderNodeValToRGB'); c=r.color_ramp; c.elements[0].position=.3; c.elements[0].color=lin('#6793BE'); c.elements[1].position=.72; c.elements[1].color=lin('#8A84CC'); x=c.elements.new(.5); x.color=lin('#6BAFB4'); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=2.2; n2.inputs['Detail'].default_value=6; L(ge.outputs['Position'],n2.inputs['Vector']); u=N('ShaderNodeBump'); u.inputs['Strength'].default_value=.55; u.inputs['Distance'].default_value=.25; L(n2.outputs[0],u.inputs['Height']); L(u.outputs[0],b.inputs['Normal']); return m
def world():
    from mathutils import noise
    G=-UP; F1,F2=20.5,27.5          # so far out the open field reaches, to the sides and up and down
    far=lambda x,y:math.hypot(x/F1,y/F2)
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=260,y_segments=340,size=1)
    for v in bm.verts:
        v.co=V((v.co.x*62,14+v.co.y*86,0)); d=math.hypot(v.co.x,v.co.y); e=far(v.co.x,v.co.y)
        v.co.z=G+.16*noise.noise(V((v.co.x*.35,v.co.y*.35,0)))*min(1,max(0,(d-7)/3))+.5*noise.noise(V((v.co.x*.12,v.co.y*.12,3)))*min(1,max(0,(e-.95)*3))+min(3.2,max(0,(e-1.12)*4.5))
    put(mesh_of(bm),meadow(),None)
    # stones sunk into the grass: rings that fall apart the further out they are, and one that is still whole: so far the shop reaches
    for r0,r1,n,part in ((8.0,9.2,28,.8),(9.4,10.7,30,.5),(11,12.4,32,.3),(12.8,14.0,34,.16),(16.4,17.8,44,.17),(18.6,20.2,46,.15),(21.2,23,50,.13),(24,26,52,.12)):
        for i in range(n):
            if q.random()>part: continue
            a=2*pi*i/n+q.uniform(-.04,.04); g=.05; k=q.uniform(0,.35); sector(r0+k*.5,r1-k,a+g/2,a+2*pi/n*q.uniform(.75,.98)-g/2,G-.5,G+q.uniform(.03,.1),[SLAB(),PALE()][i%2],None,.07)
    n=56
    for i in range(n):
        if q.random()>.9: continue
        a=2*pi*i/n; sector(REACH-.42,REACH+.42,a+.012,a+2*pi/n-.012,G-.5,G+q.uniform(.05,.11),[SLAB(),PALE()][i%2],None,.06)
    rune(flatring(REACH-.06,.12,G+.13,160))
    for i in range(16):
        a=2*pi*(i+.5)/16; rune(bar(((REACH-.9)*cos(a),(REACH-.9)*sin(a)),((REACH-.55)*cos(a),(REACH-.55)*sin(a)),.3,G+.13))
    # little flowers and tufts
    tuft=[clay('#7FD0B4',.9),clay('#A6E0C8',.9),clay('#9C8BE0',.9)]; fl=[glowing('#FFE59A',1.1),glowing('#FFB7DC',1.0),glowing('#BFF3FF',1.1)]
    for i in range(560):
        x,y=q.uniform(-24,24),q.uniform(-34,44); d=math.hypot(x,y)
        if d<8.3 or abs(d-REACH)<.7: continue
        c=q.choice(tuft); u=q.uniform(1.1,1.9)
        for k in range(4): a=q.uniform(0,6.3); put(tube([V((x,y,G)),V((x+.09*u*cos(a),y+.09*u*sin(a),G+.2*u)),V((x+.24*u*cos(a),y+.24*u*sin(a),G+.34*u))],[.05*u,.045*u,.01],5,1,True,6),c,None)
        if i%3==0: put(ball((x+.1,y,G+.32*u),(.09*u,.09*u,.07*u),seg=12),q.choice(fl),None)
    # where the field ends: a wood of this world, thick, with big crystals and mushrooms in it; they come out of there
    def at(x,y,f): e=empty((x,y,G)); f(e)
    hues=['#FF7F9E','#FFC24D','#FF8A5C','#B98BFF']; ice=['#8FE9FF','#D39BFF','#8FE9FF']; taken=[]
    def free(x,y,r):
        if any(math.hypot(x-a,y-b)<(r+c)*.72 for a,b,c in taken): return False
        taken.append((x,y,r)); return True
    for i in range(1500):
        x,y=q.uniform(-34,34),q.uniform(-46,66); e=far(x,y)
        if e<1.03 or e>1.95: continue
        near=e<1.16; w=q.random(); k=q.uniform(1.1,1.7) if near else q.uniform(1.7,2.7)
        if not free(x,y,k*1.05): continue
        lift=min(3.2,max(0,(e-1.12)*4.5))
        def grow(E,w=w,k=k,lift=lift):
            E.location.z+=lift-.1
            if w<.6: tree((0,0,0),k*1.05,E)
            elif w<.8: shroom((0,0,0),k,q.choice(hues),E)
            else: crystal((0,0,0),k*.95,q.choice(ice),E)
        at(x,y,grow)
    # low things on the open field: pieces of an older altar, small mushrooms and crystals
    for x,y,h,t_ in ((-12.2,9.6,1.0,14),(12.6,13.4,.8,-16),(-15.6,-6.2,.9,-12),(10.4,-15.2,.7,10),(-7.2,20.6,1.1,-8),(16.6,3.6,.8,9),(5.6,22.4,.9,14)):
        e=empty((x,y,G),(t_,t_*.6,0)); put(lathe([(.02,0),(.72,0),(.72,.2),(.54,.32),(.5,h),(.02,h+.1)],n=36),PALE(),e)
        for k in range(4): a=q.uniform(0,6.3); put(ball((x+1.1*cos(a),y+1.1*sin(a),G+.1),(.32,.26,.2)),SLAB(),None)
    for i in range(26):
        a=q.uniform(0,6.3); r=q.uniform(10.2,19.5)
        if abs(r-REACH)<1.1: continue
        at(r*cos(a),r*sin(a),lambda e:(shroom((0,0,0),q.uniform(.32,.5),q.choice(hues),e) if i%2 else crystal((0,0,0),q.uniform(.35,.55),q.choice(ice),e)))
# ------------------------------------------------------------ another land: LAND=city|tomb|ice... (lands/<name>.py says its own world() and may change the light)
exec(open(S0+'altar/lands/common.py').read())
# ------------------------------------------------------------ the shop and the piece of street that came along
def street_piece():
    from mathutils import noise
    def blob(r,z0,z1,m,k=.09,amp=1): 
        n=72; rs=[r*(1+k*amp*noise.noise(V((cos(2*pi*i/n)*1.6,sin(2*pi*i/n)*1.6,3.1)))+k*.5*noise.noise(V((cos(2*pi*i/n)*6,sin(2*pi*i/n)*6,1)))) for i in range(n)]; bm=bmesh.new(); T=[bm.verts.new((rs[i]*cos(2*pi*i/n),rs[i]*sin(2*pi*i/n)*.92,z1)) for i in range(n)]; B=[bm.verts.new((rs[i]*1.0*cos(2*pi*i/n),rs[i]*sin(2*pi*i/n)*.92,z0)) for i in range(n)]
        bm.faces.new(T); 
        for i in range(n): bm.faces.new((T[i],B[i],B[(i+1)%n],T[(i+1)%n]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return bev(put(mesh_of(bm),m,None,flat=True),.05)
    blob(3.5,0,.1,stone('#77738F','#5F5B7C',.9,3,.5),.1)                      # tar
    blob(2.95,.05,.2,stone('#F3DFC8','#E0C5AC',.8,2,.2),.12)                    # the five-foot way
    for x in (-1.9,-.75,.4,1.55): box((.62,.1,.012),(x+.1,-2.83+abs(x)*.14,.105),mat('#FFE07A',.6,bump=0),None,.004,(0,0,x*5))
    # what stood on it: a lamp post, stools, the scooter
    game('lamp',(-2.75,.35,.12),200,.62,glow=2.5); lamp((-2.55,-.1,2.9),45,'#FFD08A',.3)
    game('bike',(2.55,-1.5,.12),115,1.05); 
    for x,y,c in ((-2.35,-1.45,'#E3352B'),(-1.95,-1.95,'#3F8FD9')): put(move(lathe([(.02,.42),(.2,.42),(.23,.38),(.28,0),(.24,0),(.19,.34),(.02,.36)],n=24),Matrix.Translation((x,y,.18))),clay(c,.4),None)
def cook(who,g,p,k,turn,pose,shirt,apron,nod=0,tilt=0,hold=None):
    pp=PEOPLE[who]; F.uneven=False; root=empty(p,(0,0,turn),k); H=empty(to=root); B=empty(to=root); F.H,F.B=H,B; head(pp); pp['do'](pp,g); face(pp,g); H.rotation_euler=Euler((rad(nod),rad(tilt),0),'YXZ'); w=pp.get('wide',1.0); sk=mat(pp['skin'],.5,sss=.22,bump=.035)
    parts=[ball((0,.06,-2.02),(.82*w,.66,.98)),ball((0,.05,-1.4),(.64*w,.48,.55))]+[ball((s*.54*w,.05,-1.28),(.3,.31,.26)) for s in (-1,1)]
    me=melt(parts,None,None,.05,7,keep=True); bm=bmesh.new(); bm.from_mesh(me); bvh=BVHTree.FromBMesh(bm); bm.free(); put(me,clay(shirt,.62),B)
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    put(ball((0,.02,-1.02),(.34,.3,.2)),sk,B); put(patch([(-.4,-1.42),(0,-1.4),(.4,-1.42),(.5,-1.75),(.7*w,-2.1),(.74*w,-2.8),(0,-2.85),(-.74*w,-2.8),(-.7*w,-2.1),(-.5,-1.75)],.06,.1,on),clay(apron,.7),B)
    for s,key in ((-1,'L'),(1,'R')):
        pts=[V((s*.6*w,.04,-1.32))]+[V(x) for x in pose[key]]; put(tube(pts,[.27,.245,.2,.185],22,1),sk,B); e=pts[0].lerp(pts[1],.8); put(tube([pts[0]+V((-s*.12,0,.05)),pts[0].lerp(pts[1],.4),e],[.33,.335,.33],12),clay(shirt,.62),B); hand(pts[-1],pts[-1]-pts[-2],sk,B,.28)
    if hold: hold(B)
    return root
CT=1.02     # the top of the counter
def fly_noodles(c,k,seed):
    qq=random.Random(seed)
    for i in range(9): x,y,z=qq.uniform(-.34,.34),qq.uniform(-.2,.2),qq.uniform(.1,.62); a=qq.uniform(0,6); put(tube([V(c)+V((x,y,z))*k,V(c)+V((x+.12*cos(a),y+.05,z+.1))*k,V(c)+V((x+.24*cos(a),y+.1*sin(a),z+.02))*k],.035*k,10,.5),glossy('#D88A3A',.2),None)
    for i in range(3): p=V(c)+V((qq.uniform(-.3,.3),qq.uniform(-.2,.2),qq.uniform(.25,.6)))*k; prawn(p,.26*k,(qq.uniform(0,90),20,qq.uniform(0,360)),None)
def boxes(p,n,rot=0,k=1):
    e=empty(p,(0,0,rot),k)
    for i in range(n): box((.44,.34,.2),(0,0,.1+i*.22),clay('#FFF6E8',.6),e,.03); box((.46,.36,.05),(0,0,.2+i*.22),clay('#E3352B',.5),e,.015)
def shop():
    fr=frame%4; swing=[0,.5,1,.5][fr]; red=mat('#DC3027',.4,coat=.4,bump=.02); cream=clay('#FFF0D8',.55); wood_=clay('#B9713A',.6); dark=clay('#7A4226',.65); gold=clay('#F4B836',.4); st=STEEL()
    e=empty((0,.15,.18))
    # floor and the wall at the back, shelves, a tiled roof that slopes back so that the kitchen lies open
    box((4.9,3.3,.12),(0,0,.06),clay('#E9C79B',.7),e,.05)
    box((4.9,.2,2.7),(0,1.5,1.4),clay('#FFE2B0',.7),e,.05)
    for x in (-2.35,2.35): box((.22,.22,3.0),(x,1.42,1.5),dark,e,.05); box((.18,.18,2.75),(x,-.15,1.4),dark,e,.05)
    for z in (1.75,2.25): box((3.9,.3,.07),(0,1.28,z),dark,e,.02)
    qq=random.Random(3)
    for z in (1.79,2.29):
        for i in range(9): x=-1.75+i*.44; c=qq.choice(['#E3352B','#2F9E86','#F2B632','#FFF6E8','#3F8FD9']); put(move(lathe([(.02,0),(.13,0),(.14,.03),(.13,.24),(.08,.3),(.02,.31)],n=20),Matrix.Translation((x,1.25,z))),clay(c,.4),e)
    # roof: rows of red tiles over the back half
    for i in range(16):
        x=-2.75+i*.367
        put(tube([V((x,1.95,2.72)),V((x,1.1,3.2)),V((x,.25,3.48))],.19,10,.75),mat(['#D8402F','#C93226'][i%2],.5,coat=.25,bump=.04),e)
    put(tube([V((-2.95,.2,3.54)),V((2.95,.2,3.54))],.17,6),mat('#A8241C',.45,coat=.3),e)
    for s in (-1,1): put(ball((s*2.98,.2,3.62),(.24,.2,.24)),GOLD(),e)
    # striped cloth hanging from the ridge to both sides, short, out of the way of the view
    n=12
    for i in range(n):
        w=5.5/n; x=-2.75+w*(i+.5); m=mat(['#E3372C','#FFF4E2'][i%2],.6,bump=.02); bm=bmesh.new(); L=[]
        for (y,z) in ((.12,3.42),(-.28,3.2),(-.5,3.0)): L.append([bm.verts.new((x-w/2,y,z)),bm.verts.new((x+w/2,y,z))])
        for a,b in zip(L,L[1:]): bm.faces.new((a[0],a[1],b[1],b[0]))
        low=[bm.verts.new((x-w/2*cos(pi*k/8),-.52,2.82-.13*sin(pi*k/8))) for k in range(9)]; bm.faces.new([L[-1][0]]+low+[L[-1][1]]); o=put(mesh_of(bm),m,e,True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.05
    # the sign on the roof
    g=empty((0,.35,4.1),(-26,0,0),1,e); box((3.3,.2,1.12),(0,0,0),gold,g,.12); box((3.1,.24,.94),(0,-.02,0),red,g,.1); picture(S0+'altar/sign-waimai.png',(1.75,.878),(0,-.152,0),g,(90,0,0),.5,.75,True)
    for i in range(9):
        for zz in (-.5,.5): put(ball((-1.5+i*.375,-.13,zz),.05),glowing('#FFE08A',3.2 if (i+fr)%2 else 1.2),g)
    for s in (-1,1): put(tube([V((s*1.2,.2,-.5)),V((s*1.2,.3,-.85))],.05,4),st,g)
    # the counter: front and both sides
    box((4.9,.72,CT-.1),(0,-1.42,(CT-.1)/2+.02),red,e,.07); box((5.1,.9,.1),(0,-1.42,CT),st,e,.04)
    for s in (-1,1): box((.62,1.6,CT-.1),(s*2.15,-.35,(CT-.1)/2+.02),red,e,.06); box((.76,1.75,.1),(s*2.15,-.32,CT),st,e,.04)
    box((4.6,.06,.62),(0,-1.8,.5),cream,e,.04); picture(S0+'altar/sign-yiguo.png',(1.5,.495),(0,-1.835,.5),e,(90,0,0),.6,0,True)
    for s in (-1,1): put(ball((s*1.75,-1.84,.5),(.17,.04,.17)),gold,e)
    # lanterns at the corners
    for s in (-1,1):
        o=empty((s*2.62,-.42,2.35),(0,s*4*(swing-.5),0),1,e); put(tube([V((0,0,.5)),V((0,0,.2))],.02,3),dark,o); put(lathe([(.02,-.32),(.14,-.32),(.27,-.18),(.32,0),(.27,.18),(.14,.32),(.02,.32)],n=32,wave=lambda a,z:.04*cos(a*10)),glowing('#FF6A3C',1.25),o)
        for zz in (-.33,.33): put(ball((0,0,zz),(.14,.14,.05)),GOLD(),o)
        put(tube([V((0,0,-.36)),V((0,0,-.62))],[.05,.03],4),clay('#FFC83A',.6),o); lamp((s*2.62,-.9,2.4),26,'#FF9A55',.3)
    lamp((0,-.3,2.55),85,'#FFD79A',.5); lamp((0,-3.2,2.6),150,'#FFB866',.8)
    # woks and fires; the noodles go up and down
    lift=[.0,.16,.34,.18][fr]; tl=[0,-12,-20,-8][fr]
    we=empty((-1.05,-1.3,CT+.34+lift*.35),(tl,0,0),1,e); w=wok((0,0,0),.56,we,(.55,-.95,0)); 
    ckt((0,0,-.12),.38,.12,we,seed=2+fr,n=22,prawns=((.1,.1,40),),k=.4)
    base=V((-1.05,-1.15,CT+.18+lift*.5)); o=group(lambda:fly_noodles(base,[.55,1.0,1.25,.95][fr],11+fr))
    for x in o: x.location.z+=[-.12,.1,.36,.2][fr]
    fire((-1.05,-1.15,CT+.05),.36,.5*[1,1.25,.95,1.15][fr],9,3+fr,e,.8)
    # soup pot on the right
    put(move(lathe([(.02,0),(.42,0),(.46,.04),(.46,.46),(.5,.5),(.42,.5),(.41,.42),(.02,.42)],n=40),Matrix.Translation((1.2,-1.35,CT+.12))),st,e); put(ball((1.2,-1.35,CT+.55),(.4,.4,.05)),glossy('#E8902F',.15),e)
    for i in range(3): put(ball((1.2+.16*cos(i*2.1+fr),-1.35+.16*sin(i*2.1+fr),CT+.6),(.08,.08,.06)),glossy('#FFD27A',.15),e)
    fire((1.2,-1.35,CT+.02),.4,.22,9,8+fr,e,.8)
    o=group(lambda:(boxes((2.2,.0,CT+.23),3,80),boxes((2.2,-.6,CT+.23),2,95),boxes((-2.2,-.75,CT+.23),2,85))); 
    e2=empty((-2.2,.1,CT+.05),(0,0,0),1.6,e); game('sauce',(0,0,0),0,1.0,e2)
    # the staff: 阿明 at the wok, 美玲 packing in the middle, 阿发 at the soup
    s=swing
    cook(0,3,(-1.0,.02,2.42),.5,0,{'L':[(-1.0,-.9,-1.9),(-.75,-1.75,-1.95+s*.22)],'R':[(1.05,-.75,-1.75+s*.15),(.6,-1.6,-1.7+s*.35)]},'#F6EFE4','#C5302A',nod=-4+6*s,tilt=5,hold=lambda B:turner((.6,-1.75,-1.75+s*.3),B,(60+10*s,0,-14),.95))
    cook(7,2,(.18,.2,2.32),.47,4,{'L':[(-.95,-.6,-1.9),(-.42,-1.5,-1.75+.25*s)],'R':[(.95,-.6,-1.9),(.42,-1.5,-1.75+.25*s)]},'#FFD36E','#2F9E86',nod=6-5*s,tilt=-6,hold=lambda B:(box((1.05,.8,.5),(0,-1.75,-1.7+.25*s),clay('#FFF6E8',.6),B,.06),box((1.1,.85,.12),(0,-1.75,-1.45+.25*s),clay('#E3352B',.5),B,.04)))
    cook(11,3,(1.28,.0,2.42),.5,-6,{'L':[(-1.15,-.7,-1.85),(-.6,-1.6,-1.9)],'R':[(1.3,-.6,-1.75),(.75+.25*cos(fr*pi/2),-1.55+.2*sin(fr*pi/2),-1.35)]},'#8FC7F2','#2C4A86',nod=2,tilt=-4+3*s,hold=lambda B:put(tube([V((.75+.25*cos(fr*pi/2),-1.6+.2*sin(fr*pi/2),-1.2)),V((.45,-2.3,-2.35))],[.07,.07],6),wood(),B))
# ------------------------------------------------------------ light and picture
def light():
    sun((.5,.55,-.72),2.35,'#FFDDBB',7); sun((-.6,.25,-.6),.75,'#B9C4FF',30); area((0,16,13),(0,0,0),12,1500,'#FFB3DA')
LAND=os.environ.get('LAND')
if LAND: exec(open(S0+'altar/lands/'+LAND+'.py').read())
KS=1.1
def bigger(objs,k):
    e=empty((0,0,0),(0,0,0),k)
    for o in objs:
        if o.parent is None: o.parent=e
        if o.type=='LIGHT': o.data.energy*=k*k
altarset=group(altar)
PILLARS=[]
def ps():
    for i in range(8):
        a=rad(45*i); h={0:3.4,1:4.2,2:4.5,3:4.2,4:3.4,5:2.0,6:1.0,7:2.3}[i]; PILLARS.append((i,group(lambda:pillar(a,h,i in(5,6,7)))))
pill=group(ps); wor=group(world); st_=group(street_piece); bigger(st_,KS); random.seed(1); shp=[] if os.environ.get('FAST') else group(shop); bigger(shp,KS); light()
cam=camera(AT,DIST,EL,0,VIEW)
if layer=='bg':
    for o in shp+pill: o.visible_camera=False
if layer in('shop','pillars','pillar'):
    mine=set(shp if layer=='shop' else pill if layer=='pillars' else PILLARS[frame][1])
    for o in bpy.data.objects:
        if o not in mine and o.type!='LIGHT': o.visible_camera=False
if layer=='runes':
    keep=set(RUNES); black=glowing('#000000',0)
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE'):
            if o in keep: o.data.materials.clear(); o.data.materials.append(glowing('#FFFFFF',1))
            elif o in shp or o in pill: o.hide_render=True
            else: o.data.materials.clear(); o.data.materials.append(black)
        if o.type=='LIGHT': o.hide_render=True
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=0
if layer in('shop','pillar') or os.environ.get('CROP'):
    
    if layer=='shop': box_of='.385,.503,.615,.612'
    else:
        from bpy_extras.object_utils import world_to_camera_view as wc
        bpy.context.view_layer.update(); a=rad(45*frame); P=[wc(sc,cam,V((PIL*cos(a)+dx,PIL*sin(a)+dy,z))) for dx in(-1.2,1.2) for dy in(-1.2,1.2) for z in(-.2,8.2 if frame not in(5,6,7) else 5.2)]
        box_of=','.join(str(v) for v in(min(p.x for p in P),min(p.y for p in P),max(p.x for p in P),max(p.y for p in P)))
    x0,y0,x1,y1=[float(v) for v in (os.environ.get('CROP') or box_of).split(',')]; r=sc.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=x0,y0,x1,y1
if layer=='where':
    # the picture place of ground points, for the game: a grid of (x, y) -> share of the width, share of the height, size
    from bpy_extras.object_utils import world_to_camera_view as wc
    bpy.context.view_layer.update(); f=lambda x,y,z:(lambda v:[round(v.x,5),round(1-v.y,5),round(v.z,3)])(wc(sc,cam,V((x,y,z)))); json.dump({'ground':{f'{x},{y}':f(x,y,-UP) for x in range(-14,15,2) for y in range(-18,31,2)},'altar':{f'{x},{y}':f(x,y,0) for x in range(-6,7,2) for y in range(-6,7,2)},'pillars':[f(PIL*cos(rad(45*i)),PIL*sin(rad(45*i)),0) for i in range(8)],'up':UP},open(out,'w')); sys.exit()
done(out); print('DONE',layer,frame,flush=True)
