# The four 头家 in clay, head to toe. python heroes.py <outdir> <px high> <samples> who[:outfit] …     who: chen lin mei hui huicap
import sys; _src=open('/tmp/claude-0/s/131350770848/scratchpad/key/guests.py').read(); exec(_src[:_src.index("if len(sys.argv)>3 and")])
exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/world.py').read().split('def fan(p')[1].join(['def fan(p','']).split('\ndef turner')[0])
# ---------------------------------------------------------------- a laughing mouth with teeth, a wink with one wide eye
_f=_f.replace("e='shut' if s>0 else 'proud'","e='shut' if s>0 else 'round'").replace("'grin':-.6}[mouth]","'grin':-.6,'laugh':-.64}[mouth]").replace("        if mouth=='grin': put(","        if mouth=='laugh': put(tube([(-.25,y0+.1,-.4),(0,y0+.035,-.425),(.25,y0+.1,-.4)],.062,16,.8),mat('#FFFDF6',.25,coat=.4,bump=0),H)\n        if mouth=='grin': put(")
_f=_f.replace("'round':(.148,.19)","'round':(.17,.218)").replace('((-.05,-.058,hz)),(.05,.018,.055)','((-.055,-.058,hz+.012)),(.058,.018,.064)')
exec(_f)
_ms=mouth_shape
def mouth_shape(kind):
    if kind!='laugh': return _ms(kind)
    w,h,t=.31,.33,.03; return [(lerp(-w,w,i/12),-.36-t*(1-(2*i/12-1)**2)) for i in range(13)]+[(w*cos(a),-.36-h*sin(a)**.75) for a in [pi*i/18 for i in range(1,18)]]
# ---------------------------------------------------------------- cloth
def fabric(c,rough=.85,scale=48,depth=.35,node=None):
    k=('fab',c,rough,scale,depth)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('f'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if node: nt.links.new(node(nt),b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=lin(c)
    b.inputs['Sheen Weight'].default_value=.25; b.inputs['Sheen Roughness'].default_value=.5
    t=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=2; n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=2.6
    nt.links.new(t.outputs['Object'],n.inputs['Vector']); nt.links.new(t.outputs['Object'],n2.inputs['Vector'])
    u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=depth; u.inputs['Distance'].default_value=.03; v=nt.nodes.new('ShaderNodeBump'); v.inputs['Strength'].default_value=.12; v.inputs['Distance'].default_value=.3
    nt.links.new(n.outputs[0],u.inputs['Height']); nt.links.new(n2.outputs[0],v.inputs['Height']); nt.links.new(v.outputs['Normal'],u.inputs['Normal']); nt.links.new(u.outputs['Normal'],b.inputs['Normal']); MATS[k]=m; return m
def checks(c1,c2,c3,f=3.4):
    def node(nt):
        t=nt.nodes.new('ShaderNodeTexCoord'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(t.outputs['Object'],s.inputs[0]); L=[]
        for ax in 'XZ':
            a=nt.nodes.new('ShaderNodeMath'); a.operation='MULTIPLY'; a.inputs[1].default_value=f; nt.links.new(s.outputs[ax],a.inputs[0]); b=nt.nodes.new('ShaderNodeMath'); b.operation='FRACT'; nt.links.new(a.outputs[0],b.inputs[0]); g=nt.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.5; nt.links.new(b.outputs[0],g.inputs[0]); L.append(g)
        a=nt.nodes.new('ShaderNodeMath'); a.operation='ADD'; nt.links.new(L[0].outputs[0],a.inputs[0]); nt.links.new(L[1].outputs[0],a.inputs[1]); d=nt.nodes.new('ShaderNodeMath'); d.operation='MULTIPLY'; d.inputs[1].default_value=.5; nt.links.new(a.outputs[0],d.inputs[0])
        r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation='CONSTANT'; e=r.color_ramp.elements; e[0].color=lin(c1); e[1].position=.8; e[1].color=lin(c3); x=e.new(.3); x.color=lin(c2); nt.links.new(d.outputs[0],r.inputs[0]); return r.outputs[0]
    return fabric('checks'+c1+c2+c3,node=node)
def tree(me): bm=bmesh.new(); bm.from_mesh(me); b=BVHTree.FromBMesh(bm); bm.free(); return b
def onto(bvh):
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    return on
def round_at(bvh,z,l=0,a0=0,a1=360,n=48):
    """Points around the body at a height; angle 0 is the front, + to the viewer's right."""
    o=[]
    for i in range(n+1):
        a=rad(lerp(a0,a1,i/n)); d=V((sin(a),-cos(a),0)); zz=z(math.degrees(a)) if callable(z) else z; h,m,_,_=bvh.ray_cast(d*6+V((0,.05,zz)),-d); o.append((h if h is not None else V((d.x*.5,d.y*.5,zz)))+d*l)
    return o
def hoop(bvh,z,r,m,to,l=0,flat=1,a0=0,a1=360,n=60): put(tube(round_at(bvh,z,l,a0,a1,n),r,n,flat,False),m,to)
def shell(bvh,z0,z1,m,to,l0=.05,l1=.05,a0=-180,a1=180,th=.05,wave=0,nw=7,rows=10,cols=60,hem=None,sides=None):
    """A piece of cloth around the body between two heights (skirt of an apron, a robe)."""
    bm=bmesh.new(); G_=[]
    top=round_at(bvh,z0,l0,a0,a1,cols)
    for k in range(rows+1):
        t=k/rows; zz=lerp(z0(0) if callable(z0) else z0,z1,t); r=[]
        for i in range(cols+1):
            a=rad(lerp(a0,a1,i/cols)); d=V((sin(a),-cos(a),0)); q=top[i]; r.append(bm.verts.new(V((q.x,q.y,zz))+d*((l1-l0)*t+wave*t*sin(nw*a))))
        G_.append(r)
    low=[V(v.co) for v in G_[-1]]; ends=[[V(r[0].co) for r in G_],[V(r[-1].co) for r in G_]]
    if hem: put(tube(low,hem[1],cols*2,.8,False),hem[0],to)
    if sides: [put(tube(e,sides[1],30,.8),sides[0],to) for e in ends]
    for k in range(rows):
        for i in range(cols): bm.faces.new((G_[k][i],G_[k+1][i],G_[k+1][i+1],G_[k][i+1]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=put(mesh_of(bm),m,to); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=th; md.offset=0; md=o.modifiers.new('b','BEVEL'); md.width=th*.45; md.segments=3; md.limit_method='ANGLE'; return o
# ---------------------------------------------------------------- hands and feet
def fist(p,grip,out,m,to,r=.25,thumb=1,up=False):
    """A closed hand around something that runs along `grip`; `out`: where the knuckles look; thumb: on which side it closes."""
    p=V(p); g=V(grip).normalized(); o=V(out); o=(o-g*o.dot(g)).normalized(); s=g.cross(o); L=[ball(p,(r,r,r)),ball(p-o*r*.25,(r*.95,r*.95,r*.95))]
    for i in range(4): c=p+g*((1.5-i)*.47*r); k=1-.06*abs(i-1.2); L.append(tube([c+s*r*.78*thumb+o*r*.25,c+s*r*.55*thumb+o*r*.86,c-s*r*.35*thumb+o*r*.95],[r*.27*k,r*.3*k,r*.27*k],8))
    if up: L.append(tube([p+g*r*.55-s*r*.2*thumb,p+g*r*1.25-s*r*.22*thumb,p+g*r*1.95-s*r*.34*thumb],[r*.4,r*.36,r*.33],10))
    else: L.append(tube([p-s*r*.85*thumb+g*r*.2+o*r*.2,p-s*r*.55*thumb+g*r*.62+o*r*.95,p+s*r*.15*thumb+g*r*.55+o*r*1.12],[r*.34,r*.34,r*.29],10))
    put(melt(L,None,None,.021,3,keep=True),m,to)
def palm(p,up,out,m,to,r=.25,thumb=1):
    """An open hand: fingers along `up`, the palm looks along `out`."""
    p=V(p); u=V(up).normalized(); o=V(out); o=(o-u*o.dot(u)).normalized(); s=u.cross(o); L=[ball(p,(r,r*.9,r)),ball(p+u*r*.4,(r*.98,r*.8,r*.8))]
    for i,(a,l) in enumerate(((-30,1.5),(-10,1.75),(10,1.7),(30,1.42))): d=u*cos(rad(a))+s*sin(rad(a)); L.append(tube([p+u*r*.5+s*(i-1.5)*r*.38,p+u*r*.35+s*(i-1.5)*r*.4+d*r*l],[r*.32,r*.29],8))
    d=(u*.45-s*thumb).normalized(); L.append(tube([p-s*thumb*r*.4,p+d*r*1.45],[r*.36,r*.3],8)); put(melt(L,None,None,.021,3,keep=True),m,to)
def oval(a,b,n=36,pinch=.12): return [(a*cos(t)*(1-pinch*(1 if sin(t)>0 else 0)*sin(t)),b*sin(t)) for t in [2*pi*i/n for i in range(n)]]
def flat_down(p): return Matrix.Translation(V(p))@Matrix.Rotation(rad(90),4,'X')
def foot(kind,p,rot,to,skin,c='#2B2F3E',c2='#FFFFFF',k=1):
    """Points to the viewer (-y) from the ankle at p; the ground is .3 below the ankle."""
    e=empty(p,rot,k,to); bare=kind in('slipper','sandal')
    if bare:
        L=[ball((0,-.02,-.06),(.21,.26,.2)),ball((0,-.32,-.12),(.25,.34,.13))]+[ball((x,y,-.135),(r,r*1.15,r)) for x,y,r in ((-.19,-.6,.085),(-.07,-.66,.08),(.045,-.67,.08),(.15,-.64,.075),(.235,-.57,.065))]
        put(melt(L,None,None,.022,3,keep=True),skin,e); put(move(slab(oval(.335,.52),.13,.045),flat_down((.01,-.28,-.28))),fabric(c,.7,90,.2),e)
        if kind=='slipper':
            for s in (-1,1): put(tube([V((-.0,-.52,-.09)),V((s*.14,-.42,.045)),V((s*.27,-.2,-.02)),V((s*.32,-.04,-.2))],[.04,.06,.06,.045],16,.6),mat(c,.45),e)
        else:
            for y,w in ((-.44,.12),(-.1,.09)): put(tube([V((-.31,y+.02,-.2)),V((-.22,y-.02,.0)),V((0,y-.05,.075 if y<-.2 else .13)),V((.22,y-.02,.0)),V((.31,y+.02,-.2))],[w]*5,20,.35),mat(c,.35,coat=.4),e)
    else:
        L=[ball((0,.03,-.02),(.235,.28,.24)),ball((0,-.2,-.06),(.24,.34,.21)),ball((0,-.46,-.11),(.265,.26,.165))]; m=mat(c,.32,coat=.45,bump=.03) if kind=='shoe' else fabric(c,.6,80,.15)
        put(melt(L,None,None,.025,5,keep=True),m,e); put(move(slab(oval(.3,.52,pinch=.06),.12 if kind=='shoe' else .17,.05),flat_down((0,-.24,-.27))),mat('#33241F' if kind=='shoe' else '#FFFFFF',.6),e)
        if kind=='shoe':
            put(tube([V((-.2,-.3,.0)),V((0,-.36,.125)),V((.2,-.3,.0))],.02,12),mat(darker(c),.4),e)
            for y in (-.12,-.2,-.28): put(tube([V((-.1,y,.17+y*.12)),V((.1,y,.17+y*.12))],.02,6),mat(darker(c,.6),.5),e)
        else:
            for s in (-1,1):
                for y in (-.12,-.28): put(tube([V((s*.12,y-.06,.14+(y+.12)*.4)),V((s*.24,y-.0,.0)),V((s*.262,y+.12,-.16))],.036,10,.5),mat(c2,.5),e)
            for y in (-.14,-.22,-.3): put(tube([V((-.09,y,.185+(y+.14)*.55)),V((.09,y,.185+(y+.14)*.55))],.024,6),mat('#FFFFFF',.6),e)
            put(tube([V((-.27,-.55,-.21)),V((0,-.76,-.21)),V((.27,-.55,-.21))],.028,14),mat(c2,.5),e)
    return e
def limb(pts,r,m,to,n=26): put(tube([V(q) for q in pts],r,n,1),m,to)
def sleeve(pts,share,m,to,r=(.35,.35,.33),cuff=None,cr=.05,start=V((0,0,0))):
    """Along the arm up to `share` of the upper arm (1..2: into the forearm)."""
    P_=smooth_path([V(q) for q in pts],40); j=int(20*share); path=P_[:j+1:4] if j>4 else P_[:j+1]; path=list(path); 
    if path[-1]!=P_[j]: path.append(P_[j])
    path[0]=path[0]+start; me=tube(path,list(r),22,1,False); put(me,m,to); d=P_[min(j+1,40)]-P_[j-1]
    if cuff: put(torus(P_[j]-d.normalized()*.02,r[-1]*.97,cr,look_rot(d)),cuff,to)
    return me
# ---------------------------------------------------------------- the four heads
def stache2(p,c,w=.36,r=.13,curl=.12,up=0):
    L=[]
    for s in (-1,1): L.append(tube([surf(s*.02,-.265,.05),surf(s*w*.42,-.3,.1),surf(s*w*.85,-.285,.08),surf(s*(w+.1),-.2+up,.06),surf(s*(w+.13),-.1+up+curl*.3,.05)],[r*.75,r,r*.78,r*.42,r*.18],22))
    put(melt(L,None,None,.022,3,keep=True),clay(c,.6),F.H)
def nose(c,k=1): put(ball(surf(0,-.165,.03),(.125*k,.11*k,.1*k)),mat(c,.42,sss=.3,bump=0),F.H)
def head_chen(p): nose('#F39A78'); stache2(p,'#8C8892',.36,.125,.05,-.02)
def head_lin(p):
    L=[cap([(0,50),(34,46),(56,32),(76,6),(96,-10),(130,-30),(180,-38)],.1)]
    for a0,a1,e,l,r in () if F.hat else ((-60,-44,46,.2,.2),(-30,-20,54,.3,.24),(4,2,56,.34,.25),(38,30,50,.28,.23)): L.append(lock([(a1-6,e-4,.08),(a1+4,e+8,l+.06),(a0+16,74,l),(a0+50,80,.14)],[r*.75,r,r*.95,r*.6]))
    q=at(-14,50,.16); F.hat or L.append(tube([q+V((.42,.12,.36)),q+V((.16,-.06,.4)),q+V((-.2,-.12,.3)),q+V((-.34,-.12,.04)),q+V((-.16,-.16,-.1))],[.2,.24,.23,.17,.06],22))
    for s in (-1,1): L+=[lock([(s*62,40,.05),(s*78,18,.1),(s*84,-10,.05)],[.16,.15,.06]),lock([(s*82,48,.12),(s*104,18,.16),(s*112,-14,.1)],[.2,.22,.12])]
    tailhair(L,p,4,.028); nose('#A25C38',.95); stache2(p,'#201A20',.35,.125,.3,.03)
def cateye(c):
    m=mat(c,.25,coat=.7,bump=0)
    for s in (-1,1):
        pts=[]
        for i in range(33):
            a=2*pi*i/32; x,z=.285*cos(a),.215*sin(a); k=max(0,cos(a-rad(42)))**4; x+=k*.13; z+=k*.13; z-=.02*max(0,-cos(a))*sin(a); pts.append(surf(s*(.4+x),-.02+z,.12))
        n=len(pts)-1; ys=[sum(pts[(i+d)%n].y for d in range(-5,6))/11 for i in range(n)]; pts=[V((pts[i%n].x,ys[i%n],pts[i%n].z)) for i in range(n+1)]
        put(tube(pts,.042,64,1,False),m,F.H); put(tube([surf(s*.74,.13,.1),at(s*72,8,.1),at(s*88,4,.06)],.034,10),m,F.H)
    put(tube([surf(-.13,.03,.11),surf(0,.075,.13),surf(.13,.03,.11)],.038,8),m,F.H)
def head_mei(p):
    L=[cap([(0,44),(40,34),(62,12),(80,-20),(180,-40)],.16)]; R=random.Random(8)
    for e,n,l,r in ((88,1,.34,.4),(62,6,.3,.37),(34,9,.28,.36),(6,11,.26,.34),(-22,11,.22,.33),(-46,9,.16,.3)):
        for i in range(n):
            a=-180+360*(i+.5*(int(e)%4==2))/n+R.uniform(-5,5); lim=spline_line([(0,42),(34,38),(56,26),(70,-20),(78,-50),(180,-56)],a)
            if e<lim-4 or F.hat and e>20: continue
            k=1+R.uniform(-.08,.1); L.append(ball(at(a,e,l),(r*k,r*k,r*k)))
    for a in () if F.hat else (-46,-20,6,32,54): L.append(ball(at(a,46-abs(a)*.12,.14),(.2,.18,.19)))
    put(melt(L,None,None,.03,9,keep=True),fabric(p['hair'],.7,34,.6),F.H); cateye('#F2557F')
    for s in (-1,1): q=surf(s*1.0,-.42,.02); put(ball(q+V((s*.05,-.12,-.1)),.13),GOLD(),F.H)
def scarf(c,under='#1E3B40'):
    H=F.H; m=fabric(c,.8,60,.3); C=V((0,.02,-.05)); N,K=80,26; bm=bmesh.new(); rows=[]
    def edge(t): return {1:lerp(47,53,max(0,sin(t))),-1:lerp(47,63,max(0,-sin(t))**1.4)}[1 if sin(t)>=0 else -1]
    def pt(t,f,l): d=V((sin(f)*cos(t),-cos(f),sin(f)*sin(t))); h,_,_,_=F.bvh.ray_cast(C,d); a=(h-C).length; q=1/math.sqrt((d.x/1.06)**2+(d.y/1.0)**2+(d.z/1.0)**2); k=max(0,min(1,(math.degrees(f)-edge(t)-6)/26)); k=k*k*(3-2*k); return C+d*(lerp(a,q,k)+l)
    for k in range(K+1):
        u=k/K; r=[]
        for i in range(N):
            t=2*pi*i/N; f0=edge(t); f=rad(lerp(f0,179.5,u**1.15)); l=.05+.13*min(1,u*7)+.018*sin(5*t+u*9)*min(1,u*5)*(1-u); r.append(bm.verts.new(pt(t,f,l)))
        rows.append(r)
    for a,b in zip(rows,rows[1:]):
        for i in range(N): bm.faces.new((a[i],b[i],b[(i+1)%N],a[(i+1)%N]))
    bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),m,H)
    ring=[pt(2*pi*i/60,rad(edge(2*pi*i/60)+1.5),.085) for i in range(61)]; put(tube(ring,.06,90,.8,False),m,H)
    put(tube([pt(rad(a),rad(edge(rad(a))-3.2),.012) for a in range(28,153,5)],.04,30,.6),fabric(under,.8),H)
def scarf_neck(c):
    B=F.B; m=fabric(c,.8,60,.3); m2=fabric(darker(c,.86),.8,60,.3)
    L=[torus((0,.02,-1.0),.56,.22,(8,0,0),(1.12,.98,.95)),torus((.02,-.06,-1.2),.62,.19,(15,-4,0),(1.12,.95,.9)),ball((0,.1,-1.05),(.62,.55,.3))]
    put(melt(L,None,None,.028,4,keep=True),m,B)
    for z,l,y in ((-1.02,.7,-.62),(-1.2,.74,-.66)): put(tube([V((-l,-.1,z+.12)),V((-l*.55,y+.02,z-.02)),V((0,y-.1,z-.1)),V((l*.6,y+.06,z)),V((l,-.05,z+.16))],[.05,.1,.12,.1,.05],24,.6),m,B)
def head_hui(p): scarf('#1D938F')
def head_huicap(p):
    L=[cap(GIRL,.1)]
    for a0,a1,e in [(-8,-56,10),(2,-32,26),(12,-6,31),(22,22,26),(32,52,12)]: L.append(lock([(a0,70,.04),(lerp(a0,a1,.6),50,.12),(a1,e,.09)],[.15,.17,.06]))
    for s in (-1,1): L.append(lock([(s*68,42,.03),(s*82,8,.08),(s*83,-20,.06)],[.14,.14,.05]))
    tailhair(L,p); q=at(124,20,.05); put(tube([q,q+V((.36,.1,.12)),q+V((.78,.08,-.16)),q+V((.86,.0,-.68)),q+V((1.12,-.04,-.98))],[.13,.29,.33,.24,.02],28),clay(p['hair'],.5),F.H); put(torus(q+V((.1,.03,.03)),.17,.075,(0,70,20)),clay('#FF8A1F'),F.H)
    if F.hat: return
    visorcap('#1D9A95','#14736F',k=1.02); bolt=[(.02,.2),(-.13,-.03),(-.02,-.03),(-.05,-.22),(.13,.05),(.02,.05),(.09,.2)]
    put(move(slab(bolt,.06,.015),Matrix.LocRotScale(V((0,-.93,.92)),Euler((rad(-32),0,0)),V((1.15,1,1.15)))),mat('#FFC62E',.35,coat=.5),F.H)
def head_plain(p): pass
# ---------------------------------------------------------------- what they hold
def bigfan(p,to,rot,k=1):
    fan(p,to,rot,k); M=Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V((k,k,k)))
    ribs=[V((sin(a)*.72,-.045,.72-.64*cos(a) if a else .72)) for a in [lerp(-2.75,2.75,i/20) for i in range(21)]]; ribs=[V((sin(lerp(-2.7,2.7,i/20))*.72,-.045,.72+cos(lerp(-2.7,2.7,i/20))*.7)) for i in range(21)]
    for u in (.4,.56,.72,.88): put(move(tube([V((0,-.045,.04)).lerp(q,u) for q in ribs],.012,60),M),clay('#CFAE68',.8),to)
    put(move(torus((0,0,.72),.76,.06,(90,0,0)),M),fabric('#C79A52',.8,60,.3),to); put(move(tube([V((0,0,.1)),V((0,0,-.62))],.085,8),M),fabric('#B98B49',.8,40,.6),to)
def mug(M,to,fill=None,k=1):
    st=mat('#D3D7DD',.2,.92,bump=.01); put(move(lathe([(.02,-.36),(.33,-.36),(.36,-.32),(.37,.3),(.4,.34),(.385,.37),(.35,.34),(.335,-.28),(.02,-.3)]),M),st,to); put(move(torus((0,0,.31),.385,.022),M),st,to); put(move(torus((0,0,-.3),.365,.018),M),st,to)
    put(move(tube([V((.35,0,.22)),V((.6,0,.2)),V((.64,0,-.08)),V((.52,0,-.24)),V((.35,0,-.22))],.045,20,.7),M),st,to)
    if fill: put(move(ball((0,0,.3),(.34,.34,.1)),M),mat('#F6E2BE',.45,sss=.3),to); [put(move(ball((cos(a)*.17,sin(a)*.17,.36),(.13,.13,.08)),M),mat('#F9EAD0',.45,sss=.3),to) for a in (0,1.3,2.5,3.8,5)]
def basket(c,to,yaw=0):
    e=empty(c,(4,0,yaw),1,to); s1,s2=fabric('#E9C987',.75,50,.25),fabric('#3E9A5B',.75,50,.25); rows,cols=8,26
    put(lathe([(.02,-.62),(.6,-.62),(.82,.42),(.76,.42),(.55,-.55),(.02,-.55)]),fabric('#C99E57',.8),e)
    for j in range(rows):
        u=(j+.5)/rows; z=lerp(-.58,.4,u); R=lerp(.61,.82,u)
        for i in range(cols):
            a=2*pi*i/cols; o=(i+j)%2; green=(j in(2,3,4) and (i//2+j)%3==0); put(box((.2*R/.7*.92,.05,.125),(0,0,0),s2 if green else s1,e,.022,seg=2).data,s1,e) if 0 else tile(e,a,R+(.022 if o else -.004),z,2*pi*R/cols*1.02,.128,s2 if green else s1,o)
    for z,R,r in ((.44,.84,.065),(-.6,.6,.045)): put(torus((0,0,z),R,r),s1,e)
    put(tube([V((-.8,0,.42)),V((-.74,0,.95)),V((-.35,0,1.36)),V((0,0,1.44)),V((.35,0,1.36)),V((.74,0,.95)),V((.8,0,.42))],.07,40,.9),fabric('#D9B26A',.75,30,.7),e)
    # what she bought
    for i,(x,y,l,a) in enumerate(((-.46,-.12,.95,-20),(-.62,.16,.85,-34),(-.28,.18,1.0,-8),(-.5,.3,.9,-14))):
        d=V((sin(rad(a)),-.1,cos(rad(a)))); q=V((x,y,.34)); put(tube([q,q+d*l*.35,q+d*l*.55],[.1,.085,.05],10,.6),mat('#E9F6D4',.4,coat=.4),e)
        for w in (-1,0,1): f=d+V((w*.45,-.12*abs(w),0)); put(tube([q+d*l*.3,q+f*l*.62,q+f*l*.88,q+f*l*1.02],[.05,.18,.15,.02],16,.28),mat('#5DB545' if w else '#76C653',.4,coat=.35),e)
    put(ball((.08,-.38,.56),(.24,.23,.21)),mat('#E8392C',.18,coat=.9,bump=0),e); [put(tube([V((.08,-.38,.75)),V((.08+cos(a)*.13,-.38+sin(a)*.13,.76))],[.03,.01],6),clay('#3E8F3A'),e) for a in (0,1.25,2.5,3.8,5)]
    for x,y,r in ((.36,-.2,24),(.56,.04,38),(.2,.12,8)):
        d=V((sin(rad(r)),-.1,cos(rad(r)))); q=V((x,y,.3)); put(tube([q,q+d*.3,q+d*.55,q+d*.68],[.17,.18,.13,.06],16),mat('#6A2C91',.15,coat=1,bump=0),e); put(tube([q+d*.6,q+d*.74,q+d*.86],[.12,.06,.04],8),clay('#4E9A3C'),e)
def tile(e,a,R,z,w,h,m,o):
    b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=(w,.05,h*.94),verts=b.verts); bmesh.ops.bevel(b,geom=b.edges[:],offset=.02,segments=2,affect='EDGES'); me=mesh_of(b); me.transform(Matrix.LocRotScale(V((R*sin(a),-R*cos(a),z)),Euler((rad(-11),0,a)),V((1,1,1)))); put(me,m,e)
def foodbag(c,to,rot):
    e=empty(c,rot,1,to); o=fabric('#F47A1C',.6,70,.2); k=fabric('#26262E',.7,60,.3); x,y,z=.98,.8,.78
    box((x,y,z),(0,0,0),o,e,.1); box((x*1.03,y*1.03,.13),(0,0,z/2),fabric('#FF8F33',.6,70,.2),e,.06)
    for q in (-1,1):
        for w in (-1,1): put(tube([V((q*x*.485,w*y*.485,-z*.45)),V((q*x*.485,w*y*.485,z*.42))],.035,6),k,e)
    for zz in (-z*.46,z*.4): 
        P_=[V((q*x*.5,w*y*.5,zz)) for q,w in ((-1,-1),(1,-1),(1,1),(-1,1))]
        for a,b in zip(P_,P_[1:]+P_[:1]): put(tube([a,b],.032,6),k,e)
    box((x*1.015,y*1.015,.13),(0,0,-.08),mat('#E8ECF2',.22,.35),e,.02)
    for w in (-1,1): put(tube([V((-.3,w*y*.5,.2)),V((-.28,w*.36,.62)),V((-.12,w*.1,.92)),V((.12,w*.1,.92)),V((.28,w*.36,.62)),V((.3,w*y*.5,.2))],.06,30,.55),k,e)
def hibiscus(on,x,z,R,rot,c='#FFF1DE',c2='#E5574F'):
    poly=[(x+R*(.42+.58*abs(cos(2.5*t))**.55)*cos(t+rot),z+R*(.42+.58*abs(cos(2.5*t))**.55)*sin(t+rot)) for t in [2*pi*i/70 for i in range(70)]]; put(patch(poly,.022,.05,on),fabric(c,.8),F.B)
    for i in range(5): a=2*pi*i/5+rot; put(tube([on(x+cos(a)*R*.12,z+sin(a)*R*.12,.03),on(x+cos(a)*R*.55,z+sin(a)*R*.55,.028)],[.026,.007],8,.5),clay(c2),F.B)
    q=on(x,z,.02); put(tube([q,on(x+R*.3*cos(rot+.3),z+R*.3*sin(rot+.3),.1),on(x+R*.52*cos(rot+.3),z+R*.52*sin(rot+.3),.11)],[.03,.024,.03],8),clay('#FFC93A'),F.B)
def leafs(on,x,z,R,a,c='#2F8F55'):
    for d in (-.5,.5): b=a+d; poly=[(x+cos(b)*R*u-sin(b)*w*R,z+sin(b)*R*u+cos(b)*w*R) for u,w in ((0,0),(.3,.2),(.62,.24),(1,0),(.62,-.24),(.3,-.2))]; put(patch(poly,.016,.04,on),clay(c,.7),F.B)
# ---------------------------------------------------------------- bodies
def trunk(p,belly=1.0):
    w=p['wide']; me=melt([ball((0,.06,-2.02),(.86*w,.7*belly*(1+.12*(w-1)),.98)),ball((0,.05,-1.4),(.66*w,.5,.55))]+[ball((s*.56*w,.05,-1.28),(.32,.32,.27)) for s in (-1,1)],None,None,.035,8,keep=True); return me,tree(me)
def lower(p,me,z):
    """The body below a height is left out (the trousers begin there)."""
    return cut(me,V((0,0,z)),V((0,0,1)))
def trousers(p,L,share,m,to,r=(.47,.42,.38),hem=None,skin=None,hr=.05):
    w=p['wide']; parts=[ball((0,.06,-2.78),(.82*w,.66,.44))]; ends=[]
    for hip,knee,ank in L:
        P_=smooth_path([V(hip),V(knee),V(ank)],40); j=int(40*share); parts.append(tube([P_[0],P_[j//3],P_[2*j//3],P_[j]],[r[0],lerp(r[0],r[1],.6),r[1],r[2]],20)); ends.append((P_[j],P_[min(j+1,40)]-P_[j-2])); 
        if skin: put(tube([V(hip),V(knee),V(ank)],[.3,.27,.215],26),skin,to)
    me=melt(parts,None,None,.03,6,keep=True); put(me,m,to)
    if hem: [put(torus(q+d.normalized()*.09,r[2]*.93,hr,look_rot(d)),hem,to) for q,d in ends]
    return me
def collar(on,m,k=1,open_=.02):
    for s in (-1,1): put(patch([(s*open_,-1.16),(s*.34,-1.0),(s*.54,-1.13),(s*.34,-1.44)][::s],.07,.08,on),m,F.B)
def arm_pts(p,s,pose): return [V((s*.6*p['wide'],.04,-1.34))]+[V(q) for q in pose]
# ---------------------------------------------------------------- the three other outfits, the same for all four
def standing(p):
    k=p['wide']/1.15; p['arms']={'L':[(-1.38*k,-.16,-1.98),(-1.46*k,-.86,-1.62)],'R':[(1.5*k,-.02,-1.56),(1.84*k,-.3,-.86)]}; p['legs']=[[(s*.42*k,.05,-2.85),(s*.52*k,.0,-3.5),(s*.58*k,.0,-4.1)] for s in (-1,1)]; p['feet']=[(0,0,-16),(0,0,18)]; p['lean']=(0,2,4); p['look']=(4,-5,-3)
SHOES={'chen':('slipper','#2C3550','#FFFFFF'),'lin':('shoe','#6E3A24','#FFFFFF'),'mei':('sandal','#D63A3A','#FFFFFF'),'hui':('sneaker','#FFF8EA','#F5832A')}
def both_arms(p,skin,m,c,share=.74,cuff=None,r=(.34,.38,.38),wave=True):
    B=F.B
    for s,k in ((-1,'L'),(1,'R')): P_=arm_pts(p,s,p['arms'][k]); limb(P_,[.3,.28,.24,.2],skin,B); sleeve(P_,share,m,B,r,cuff or fabric(darker(c,.92)),.05,V((-s*.13,0,.04)))
    a,b=V(p['arms']['L'][-1]),V(p['arms']['R'][-1]); fist(a,(0,0,1),(.1,-1,0),skin,B,.27,-1); palm(b,(.22,-.05,1),(0,-1,0),skin,B,.26,1); return a,b
def shoes(p,skin,kind): k,c,c2=SHOES[kind]; [foot(k,p['legs'][i][2],p['feet'][i],F.B,skin,c,c2) for i in (0,1)]
def wear_apron(p,skin,kind):
    B=F.B; c='#8FBFF0'; me,bvh,on,m=shirt(p,c,1.08,skin=skin,placket=False); trousers(p,p['legs'],.92,fabric('#39415C'),B,(.45,.4,.36),fabric('#2E354C'),skin,.05); shoes(p,skin,kind); red=fabric('#E2382E'); g=fabric('#FFC63A',.6); w=p['wide']
    shell(bvh,-2.12,-3.42,red,B,.08,.2,-112,112,.07,.018,8,hem=(g,.045),sides=(g,.04)); bib=[(-.44,-1.46),(0,-1.44),(.44,-1.46),(.62,-1.8),(.86,-2.25),(0,-2.3),(-.86,-2.25),(-.62,-1.8)]; put(patch([(x*w/1.1,z) for x,z in bib],.085,.09,on),red,B)
    put(tube([on(x*w/1.1,z,.1) for x,z in ((-.9,-2.24),(-.62,-1.8),(-.44,-1.47),(0,-1.45),(.44,-1.47),(.62,-1.8),(.9,-2.24))],.036,60),g,B)
    for s in (-1,1): put(tube([on(s*.4*w/1.1,-1.5,.09),on(s*.42*w/1.1,-1.26,.07),V((s*.4,-.02,-.98))],.07,14,.5),red,B)
    # a wok over the fire
    k=lambda x,z:on(x,z,.1); put(patch([(-.36,-1.84),(.36,-1.84),(.29,-2.02),(.14,-2.13),(-.14,-2.13),(-.29,-2.02)],.115,.06,on),g,B); [put(tube([on(s*.34,-1.86,.115),on(s*.47,-1.8,.115),on(s*.36,-1.93,.115)],.024,10),g,B) for s in (-1,1)]
    for x,h in ((-.17,.17),(0,.25),(.17,.17)): put(patch([(x-.07,-1.79),(x+.07,-1.79),(x+.075,-1.73),(x+.01,-1.79+h),(x-.06,-1.72)],.115,.05,on),g,B)
    a,b=both_arms(p,skin,m,c); turner(a+V((0,-.1,.35)),B,(6,-8,8),1.25)
def wear_batik(p,skin,kind):
    B=F.B; c='#12807A'; w=p['wide']; me,bvh,on,m=shirt(p,c,1.08,z=-2.92,skin=skin,button='#FFE28A'); hoop(bvh,-2.84,.055,fabric('#F6B53A'),B,.02,.7); trousers(p,p['legs'],.92,fabric('#E6D3A4'),B,(.46,.41,.37),fabric('#D2BC86'),skin,.05); shoes(p,skin,kind)
    for i,(x,z,R,r_) in enumerate(((-.46,-1.62,.24,.4),(.5,-1.6,.24,1.2),(-.74,-2.16,.24,2.0),(-.26,-2.2,.25,.7),(.38,-2.12,.28,.2),(.86,-2.3,.22,.9),(-.5,-2.62,.22,1.6),(.3,-2.62,.22,.2))): hibiscus(on,x*w/1.2,z,R,r_,('#FF8A4A','#FF6F9A','#FFD24A')[i%3],('#C8322E','#B92358','#E2782A')[i%3])
    for x,z,R,a in ((-.18,-1.86,.2,-.6),(.16,-1.84,.18,2.6),(.72,-1.92,.2,-.4),(-.7,-1.86,.18,2.2),(.04,-2.48,.18,-1.2),(-.86,-2.5,.18,3.4),(.7,-2.62,.18,.4)): leafs(on,x*w/1.2,z,R,a,'#8FD36A')
    a,b=both_arms(p,skin,m,c,cuff=fabric('#F6B53A')); q=a+V((-.03,-.2,.44)); wh=mat('#FFFDF6',.25,coat=.6,bump=0); gr=clay('#1E8F63',.4)
    put(move(lathe([(.02,-.2),(.17,-.2),(.22,-.14),(.3,.14),(.32,.22),(.28,.22),(.25,.12),(.02,.1)]),Matrix.Translation(q)),wh,B); put(torus(q+V((0,0,.1)),.292,.018),gr,B); put(torus(q+V((0,0,.02)),.262,.014),gr,B); put(ball(q+V((0,0,.14)),(.26,.26,.02)),mat('#4A2413',.15),B); put(torus(q+V((-.36,0,.02)),.11,.032,(90,0,0)),wh,B); put(move(lathe([(.02,0),(.36,.02),(.44,.08),(.42,.1),(.02,.05)]),Matrix.Translation(q+V((0,0,-.25)))),wh,B)
def wear_fortune(p,skin,kind):
    B=F.B; c='#D9261F'; w=p['wide']; red=fabric(c); G_=GOLD(); teal=fabric('#1FA58F'); me,bvh=trunk(p,1.08); on=onto(bvh); put(cut(me,V((0,0,-2.6)),V((0,0,1))),red,B)
    trousers(p,p['legs'],.93,fabric('#3A2A38'),B,(.42,.38,.34),None,skin,.05); shoes(p,skin,kind); shell(bvh,-2.1,-3.86,red,B,.05,.3,-180,180,.07,.03,7,cols=84,hem=(G_,.06)); shell(bvh,-2.1,-3.62,fabric('#F6B93A',.6),B,.115,.36,-24,24,.05,.0,7,cols=14); shell(bvh,-2.1,-3.55,fabric('#B51A1C'),B,.15,.4,-17,17,.05,.0,7,cols=12)
    hoop(bvh,-2.12,.1,fabric('#23262F',.5),B,.075,.75); b=on(0,-2.12,.17); put(ball(b,(.2,.07,.16)),G_,B); put(ball(b+V((0,-.06,0)),(.09,.05,.08)),RUBY(),B)
    for a in (-62,-36,36,62): q=round_at(bvh,-2.12,.17,a,a+1,1)[0]; put(ball(q,(.075,.06,.075)),mat('#1FA67A',.15,coat=1,bump=0),B)
    # cloud collar, gold edge
    pts=[(-.86,-1.42),(-.5,-1.62),(-.2,-1.5),(0,-1.74),(.2,-1.5),(.5,-1.62),(.86,-1.42),(.6,-1.08),(0,-1.02),(-.6,-1.08)]; put(patch([(x*w/1.1,z) for x,z in pts],.05,.08,on),teal,B); put(tube([on(x*w/1.1,z,.065) for x,z in pts[:7]],.036,60),G_,B); put(torus((0,0,-1.02),.44,.075,(10,0,0),(1.05,.88,1)),G_,B)
    for s in (-1,1): c_=on(s*.42*w,-1.86,.02); [put(tube([c_+V((cos(rad(t))*r_*s+dx*s,-.02,sin(rad(t))*r_+dz)) for t in range(0,300,30)],.022,20),G_,B) for r_,dx,dz in ((.1,-.1,0),(.13,.08,.03))]
    for s,k in ((-1,'L'),(1,'R')): P_=arm_pts(p,s,p['arms'][k]); limb(P_,[.3,.28,.24,.2],skin,B); sleeve(P_,1.62,red,B,(.34,.38,.4,.46),G_,.06,V((-s*.13,0,.04)))
    a,b=V(p['arms']['L'][-1]),V(p['arms']['R'][-1]); palm(a+V((0,-.02,-.02)),(-.2,-1,.1),(0,0,1),skin,B,.26,-1); palm(b,(.22,-.05,1),(0,-1,0),skin,B,.26,1); q=a+V((-.02,-.3,.3))
    put(melt([ball(q+V((0,0,.08)),(.23,.19,.2)),tube([q+V((-.5,0,.2)),q+V((-.32,0,-.02)),q+V((0,0,-.1)),q+V((.32,0,-.02)),q+V((.5,0,.2))],[.06,.17,.2,.17,.06],24,1)],None,None,.02,3,keep=True),mat('#FFC22A',.22,.55,coat=.8,bump=0),B)
    z,k=p.get('hat',(0,1)); M=Matrix.LocRotScale(V((0,.04,.4+z)),Euler((rad(-9),0,0)),V((k,k,k))); H=F.H; put(move(cut(ball((0,0,0),(1.08,1.04,.8)),V((0,0,.0)),V((0,0,1))),M),red,H); put(move(torus((0,0,.03),1.05,.1,(0,0,0),(1.02,.98,1.25)),M),G_,H)
    put(move(ball((0,-1.02,.36),(.34,.12,.3),(-24,0,0)),M),G_,H); put(move(ball((0,-1.13,.37),(.15,.1,.15)),M),RUBY(),H); [put(move(ball((x,-1.07,.36),(.06,.05,.06)),M),mat('#1FA67A',.15,coat=1,bump=0),H) for x in (-.23,.23)]
    for s in (-1,1): put(move(tube([V((s*.98,.05,.12)),V((s*1.2,.05,.2)),V((s*1.32,.05,.2))],[.06,.05,.05],10),M),G_,H); put(move(ball((s*1.66,.05,.24),(.42,.05,.17),(0,s*-8,0)),M),clay('#2A2430',.5),H); put(move(torus((0,0,0),1,.1,(90,0,0)),M@Matrix.LocRotScale(V((s*1.66,.05,.24)),Euler((0,rad(s*-8),0)),V((.42,.5,.17)))),G_,H); put(move(ball((s*1.66,-.0,.24),(.08,.05,.07)),M),RUBY(),H)
WEAR={'apron':wear_apron,'batik':wear_batik,'fortune':wear_fortune}
F.props=F.legs=True; F.hat=False
def free_hands(p,skin):
    """Hands for the pictures where somebody else says what they hold: fists, a thumb or a finger up."""
    for s,k in ((-1,'L'),(1,'R')):
        q=V(p['arms'][k][-1]); d=q-V(p['arms'][k][-2]); how=p.get('do_'+k,'fist'); r_=.27 if p['wide']>1.1 else .25
        if how=='up': fist(q,(.02,-.06,1),(-.1*s,-1,0),skin,F.B,r_,s,True)
        elif how=='finger': fist(q,(0,0,1),(0,-1,0),skin,F.B,r_,-s); put(tube([q+V((.02*s,-.1,.12)),q+V((.0,-.12,.42)),q+V((-.03*s,-.12,.66))],[r_*.42,r_*.38,r_*.32],12),skin,F.B)
        elif how=='low': fist(q,(0,-1,.1),(0,-.2,-1),skin,F.B,r_,-s)
        else: fist(q,p.get('grip_'+k,(0,0,1)),(0,-1,0),skin,F.B,r_,s if k=='R' else -1)
def own_chen(p,skin):
    B=F.B; w=p['wide']; me,bvh=trunk(p,1.12); on=onto(bvh); put(me,skin,B); white=fabric('#FBF8F2',.85,60,.35); vest=me.copy(); bm=bmesh.new(); bm.from_mesh(vest); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for v in bm.verts: v.co+=v.normal*.045
    def bare(c): 
        x=abs(c.x)/w; neck=-1.34-.3*max(0,1-(x/.36)**2) if c.y<.15 else -1.16
        return c.z>neck and x<.4 or x>.52 and c.z>-1.86+.5*max(0,.72-x) or c.z>-1.02 or c.z<-2.72
    near=[e for e in bm.edges if (lambda c:c.z>-2.0 or c.z<-2.6)((e.verts[0].co+e.verts[1].co)/2)]; bmesh.ops.subdivide_edges(bm,edges=near,cuts=2,use_grid_fill=True)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if bare(f.calc_center_median())],context='FACES'); o=put(mesh_of(bm),white,B); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.06; md.offset=1; md=o.modifiers.new('b','SMOOTH'); md.factor=.5; md.iterations=8
    hoop(bvh,-2.7,.05,white,B,.05,1); nz=lambda x:-1.34-.3*max(0,1-(x/.36)**2)
    put(tube([on(x*w,nz(x),.06) for x in [lerp(-.4,.4,i/16) for i in range(17)]],.045,40),white,B)
    for s in (-1,1): put(tube([on(s*.4*w,-1.33,.06),on(s*.405*w,-1.2,.05),V((s*.42*w,-.12,-1.03))],.045,12),white,B); put(tube([V((s*.53*w,-.1,-1.03)),on(s*.525*w,-1.25,.05)]+[on(s*x*w,-1.86+.5*max(0,.72-x),.055) for x in (.53,.6,.68,.74,.8)]+[on(s*.86*w,-1.87,.05)],.045,40),white,B)
    if F.legs: L=p['legs']; ck=checks('#F4F7FC','#7C97C8','#34559A',3.6); trousers(p,L,.52,ck,B,(.5,.47,.46),ck,skin,.045); foot('slipper',L[0][2],p['feet'][0],B,skin,'#2C3550'); foot('slipper',L[1][2],p['feet'][1],B,skin,'#2C3550')
    for s,k in ((-1,'L'),(1,'R')): limb(arm_pts(p,s,p['arms'][k]),[.33,.3,.25,.21],skin,B)
    a,b=V(p['arms']['L'][-1]),V(p['arms']['R'][-1])
    if not F.props: free_hands(p,skin)
    else: fist(a,(.1,-.05,1),(.1,-1,0),skin,B,.28,-1); bigfan(a+V((-.03,-.1,.5)),B,(4,-5,6),1.0); fist(b,(.3,-.5,.6),(.6,-.8,-.2),skin,B,.28,1)
    # towel over the shoulder, two red stripes
    tw=fabric('#FFFFFF',.95,70,.45); red=fabric('#D8363A',.95,70,.45); q=.56*w; path=[V((q-.03,.62,-1.55)),V((q-.02,.3,-1.06)),V((q-.02,-.12,-.96)),on(q,-1.3,.17),on(q,-1.75,.2),on(q+.02,-2.42,.2)]
    put(tube(path,.27,40,.3),tw,B); put(tube([v+V((-.05,-.05,.0)) for v in path[2:]],[.2,.24,.24],30,.3),tw,B)
    for z in (-2.06,-2.2): put(tube([on(q-.24,z,.27),on(q-.12,z,.3),on(q+.06,z,.3),on(q+.2,z,.25)],.034,14,.7),red,B)
def shirt(p,c,belly=1.0,z=-2.85,open_neck=True,skin=None,placket=True,button='#FFF1D0'):
    B=F.B; me,bvh=trunk(p,belly); on=onto(bvh); m=fabric(c); put(cut(me,V((0,0,z)),V((0,0,1))),m,B); hoop(bvh,z+.05,.045,m,B,.0)
    if open_neck: put(patch([(-.2,-1.06),(0,-1.02),(.2,-1.06),(0,-1.42)],.012,.05,on),skin,B); put(ball((0,.02,-1.02),(.36,.32,.2)),skin,B); collar(on,fabric(darker(c,.95)))
    if placket:
        put(tube([on(.09,zz,.012) for zz in (-1.42,-1.7,-2.0,-2.3,-2.6,z+.08)],.02,20),fabric(darker(c,.84)),B)
        for zz in (-1.52,-1.84,-2.16,-2.48): put(ball(on(0,zz,.02),(.05,.03,.05)),mat(button,.3,coat=.6,bump=0),B)
    return me,bvh,on,m
def own_lin(p,skin):
    B=F.B; w=p['wide']; c='#F2B92F'; me,bvh,on,m=shirt(p,c,1.04,skin=skin); L=p['legs']
    if F.legs: trousers(p,L,.93,fabric('#4B4247'),B,(.44,.39,.35),fabric('#3F383C')); [foot('shoe',L[i][2],p['feet'][i],B,skin,'#6E3A24') for i in (0,1)]
    pk=[(.3,-1.62),(.72,-1.62),(.72,-1.94),(.51,-2.06),(.3,-1.94)]; put(patch(pk,.035,.06,on),fabric(darker(c,.93)),B); put(tube([on(.29,-1.64,.04),on(.51,-1.64,.045),on(.73,-1.64,.04)],.03,10,.6),fabric(darker(c,.86)),B)
    nb,nb2=fabric('#2F3F73'),fabric('#25325E'); shell(bvh,-2.3,-3.38,nb,B,.07,.2,-128,128,.06,.022,9); hoop(bvh,-2.3,.1,nb2,B,.05,.55)
    e=tree(shell(bvh,-2.3,-3.38,nb,B,.07,.2,-128,128,.06,.022,9).data); oa=onto(e); put(patch([(-.42,-2.62),(.42,-2.62),(.42,-3.0),(.34,-3.1),(-.34,-3.1),(-.42,-3.0)],.045,.06,oa),nb2,B); put(tube([oa(-.44,-2.63,.05),oa(0,-2.63,.055),oa(.44,-2.63,.05)],.028,14,.6),nb,B)
    q=V((.93*w,-.18,-2.34)); put(ball(q,(.12,.12,.12)),nb2,B)
    for d,r in ((V((.42,-.12,.22)),.17),(V((.46,-.1,-.1)),.16)): put(tube([q,q+d*.55,q+d],[.05,r,r*.7],12,.4),nb2,B)
    for d in (V((.2,-.1,-.6)),V((.38,-.06,-.5))): put(tube([q,q+d*.6,q+d],[.06,.09,.1],12,.3),nb2,B)
    for s,k in ((-1,'L'),(1,'R')): P_=arm_pts(p,s,p['arms'][k]); limb(P_,[.3,.27,.23,.2],skin,B); sleeve(P_,.74,m,B,(.33,.37,.37),fabric(darker(c,.92)),.05,V((-s*.12,0,.04)))
    if not F.props: return free_hands(p,skin)
    a,b=V(p['arms']['L'][-1]),V(p['arms']['R'][-1]); lipA=a+V((.72,-.34,-.02)); M1=Matrix.LocRotScale(a+V((.42,-.24,.16)),Euler((0,rad(118),rad(8))),V((1,1,1)))@Matrix.Rotation(rad(180),4,'Z'); mug(M1,B); fist(a,(.9,-.2,-.45),(-.1,-1,.2),skin,B,.26,-1)
    M2=Matrix.LocRotScale(b+V((-.62,-.16,.04)),Euler((0,rad(-4),rad(6))),V((1.04,1.04,1.04))); mug(M2,B,True); fist(b,(0,0,1),(.25,-1,0),skin,B,.27,1)
    top=M1@V((.24,-.0,.36)); end=M2@V((-.05,-.05,.36)); tea=mat('#D98A3A',.12,coat=1,sss=.35,bump=.02); put(tube([M1@V((.2,0,.1)),top,V((lerp(top.x,end.x,.35),lerp(top.y,end.y,.5),lerp(top.z,end.z,.25))),V((lerp(top.x,end.x,.8),lerp(top.y,end.y,.9),lerp(top.z,end.z,.65))),end],[.12,.13,.1,.085,.11],40),tea,B)
def own_mei(p,skin):
    B=F.B; w=p['wide']; c='#D8293B'; me,bvh,on,m=shirt(p,c,1.1,z=-2.92,skin=skin,button='#FFD98A'); L=p['legs']; g=fabric('#2F7A49')
    if F.legs: trousers(p,L,.66,g,B,(.52,.48,.44),fabric('#276A3E'),skin,.07); [foot('sandal',L[i][2],p['feet'][i],B,skin,'#D63A3A') for i in (0,1)]
    for x,z,R,r in ((-.52,-1.68,.25,.4),(.5,-1.62,.27,1.2),(-.3,-2.34,.3,2.0),(.42,-2.3,.3,.2),(.82,-2.02,.2,.9),(-.88,-2.12,.2,1.6)): hibiscus(on,x*w/1.2,z,R,r)
    for x,z,R,a in ((-.2,-1.92,.2,-.6),(.18,-1.94,.18,2.6),(-.72,-1.98,.18,2.2),(.12,-2.66,.18,-1.2),(-.68,-2.6,.2,3.4)): leafs(on,x*w/1.2,z,R,a)
    for s,k in ((-1,'L'),(1,'R')):
        P_=arm_pts(p,s,p['arms'][k]); limb(P_,[.33,.31,.27,.22],skin,B); sm=sleeve(P_,.72,m,B,(.36,.4,.4),fabric(darker(c,.9)),.05,V((-s*.14,0,.04))); so=onto(tree(sm)); q=P_[0].lerp(P_[1],.42); hibiscus(so,q.x,q.z-.02,.2,.7)
    put(ball(V(p['arms']['R'][0]).lerp(V((.75,.04,-1.34)),.18)+V((.0,-.03,.2)),(.3,.27,.24),(0,-8,0)),skin,B)
    if not F.props: return free_hands(p,skin)
    a,b=V(p['arms']['L'][-1]),V(p['arms']['R'][-1]); fist(a,(1,0,0),(0,-1,.35),skin,B,.28,-1); fist(b,(.95,.2,.1),(-.1,-.9,.5),skin,B,.29,-1); basket(a+V((.0,-.03,-1.44)),B,8)
def own_hui(p,skin,capped=False):
    B=F.B; w=p['wide']; wh='#FFF8EA'; tl='#1D938F'; og='#F5832A'; me,bvh,on,m=shirt(p,wh,1.0,z=-2.72,open_neck=False,placket=False); hoop(bvh,-2.68,.09,fabric(tl),B,.015,.8)
    zipm=mat('#B9BEC8',.3,.7); put(tube([on(0,z,.015) for z in (-1.15,-1.5,-1.9,-2.3,-2.62)],.026,24),zipm,B)
    for z,c in ((-1.62,tl),(-1.79,og),(-1.96,tl)): put(tube([on(-.82*w,z+.34,.012),on(-.5*w,z+.14,.02),on(-.25*w,z-.02,.02),on(0,z-.16,.024),on(.25*w,z-.02,.02),on(.5*w,z+.14,.02),on(.82*w,z+.34,.012)],.07,40,.35),fabric(c),B)
    put(tube([on(-.52,-2.42,.02),on(-.36,-2.24,.02)],.045,8,.5),fabric(tl),B); put(tube([on(.52,-2.42,.02),on(.36,-2.24,.02)],.045,8,.5),fabric(tl),B)
    if capped:
        put(ball((0,.02,-1.02),(.34,.3,.2)),skin,B); put(torus((0,.0,-1.05),.45,.1,(12,0,0),(1.04,.88,1.25)),fabric(tl),B)
    else: scarf_neck(tl)
    L=p['legs']; nv=fabric('#2E3552')
    if F.legs: legs_hui(p,L,nv,B,skin,wh,og)
    for s,q in ((-1,'L'),(1,'R')): P_=arm_pts(p,s,p['arms'][q]); limb(P_,[.26,.24,.21,.18],skin,B); sleeve(P_,.5,m,B,(.31,.335,.335),None,.05,V((-s*.1,0,.04))); sleeve(P_,1.78,fabric(tl),B,(.29,.33,.33,.32,.3),fabric(darker(tl,.85)),.06)
    if not F.props: return free_hands(p,skin)
    a,b=V(p['arms']['L'][-1]),V(p['arms']['R'][-1]); fist(a,(1,0,0),(0,-1,.2),skin,B,.25,-1); foodbag(a+V((0,-.02,-.94)),B,(6,-4,16)); fist(b,(.02,-.06,1),(-.1,-1,0),skin,B,.27,1,True)
def legs_hui(p,L,nv,B,skin,wh,og):
    tm=trousers(p,L,.93,nv,B,(.42,.38,.33),fabric('#262C46'),None,.06)
    to=onto(tree(tm)); k=V(L[1][0]).lerp(V(L[1][1]),.62); put(patch([(k.x-.05,k.z+.22),(k.x+.3,k.z+.2),(k.x+.3,k.z-.2),(k.x-.05,k.z-.2)],.05,.07,to),fabric('#3A4263'),B)
    for i in (0,1): foot('sneaker',L[i][2],p['feet'][i],B,skin,wh,og)
HEROES={
'chen':P(sex='m',skin='#F3B98E',hair='#8C8892',brow='#6E6A74',browW=.095,browUp=.05,do=head_chen,mood={2:('wink','laugh')},chub=1.12,wide=1.32,own=own_chen,look=(10,-9,-4),lean=(0,-5,6),
  arms={'L':[(-1.5,-.1,-1.98),(-1.72,-.72,-1.28)],'R':[(1.72,.05,-1.95),(1.12,-.62,-2.42)]},legs=[[(-.5,.0,-2.85),(-.84,-.85,-3.12),(-1.2,-1.35,-3.62)],[(.5,.05,-2.85),(.56,.0,-3.45),(.56,.02,-4.1)]],feet=[(-66,8,-16),(0,0,10)]),
'lin':P(sex='m',skin='#A9683F',hair='#262026',brow='#201A20',browW=.085,browUp=.04,rosy='#C2503E',do=head_lin,mood={2:('round','laugh')},chub=1.06,wide=1.16,zoom=3.0,mid=.16,hat=(.02,1.05),own=own_lin,look=(6,6,-3),lean=(0,3,4),
  arms={'L':[(-1.5,.0,-.95),(-1.72,-.62,-.12)],'R':[(1.36,-.15,-2.05),(.62,-.98,-1.92)]},legs=[[(-.44,.05,-2.85),(-.56,.0,-3.5),(-.62,.0,-4.1)],[(.44,.05,-2.85),(.6,-.05,-3.5),(.7,-.05,-4.1)]],feet=[(0,0,-20),(0,0,24)]),
'mei':P(sex='f',skin='#F5BE95',hair='#4B302B',do=head_mei,mood={2:('shut','laugh')},chub=1.1,wide=1.26,zoom=3.3,mid=.2,hat=(.14,1.12),own=own_mei,look=(-4,7,-4),lean=(0,4,-4),
  arms={'L':[(-1.6,-.1,-1.98),(-1.32,-.98,-2.02)],'R':[(1.78,.0,-1.5),(1.72,-.3,-.62)]},legs=[[(-.5,.05,-2.85),(-.56,.0,-3.5),(-.58,.02,-4.1)],[(.5,.05,-2.85),(.6,-.04,-3.5),(.66,-.02,-4.1)]],feet=[(0,0,-14),(0,0,18)]),
'hui':P(sex='f',skin='#F2B78A',hair='#35252A',brow='#35252A',do=head_hui,mood={2:('round','laugh')},zoom=2.9,wide=.98,own=own_hui,look=(4,5,-2),lean=(-3,7,14),
  arms={'L':[(-1.22,.12,-2.0),(-1.36,-.66,-2.06)],'R':[(1.28,.12,-1.96),(1.42,-.62,-1.42)]},legs=[[(-.36,.08,-2.8),(-.46,-.1,-3.42),(-.84,.86,-3.62)],[(.36,.02,-2.8),(.6,-.72,-3.2),(1.0,-.96,-3.86)]],feet=[(66,0,-30),(-22,0,40)]),
}
HEROES['huicap']={**HEROES['hui'],'do':head_huicap,'own':lambda p,s:own_hui(p,s,True)}
for v in HEROES.values(): v.setdefault('god',{'iris':'#F2A21C'})
WIDE,HIGH=5.9,6.8; GROUND=-4.47
def figure(who,arms,look=(0,0,0),to=None,legs=False,**more):
    """One of the four for another picture: no props, arms as told."""
    MATS.clear(); p={**HEROES[who],'arms':arms,**more}; F.uneven=False; F.props,F.legs,F.hat=False,legs,False; standing_legs(p); root=empty((0,0,0),to=to); H=empty((0,0,.1),k=1.13,to=root); B=empty(to=root); F.H,F.B=H,B
    head(p); p['do'](p); face(p,2); nod,tilt,yaw=look; H.rotation_euler=Euler((rad(nod),rad(tilt),rad(yaw)),'YXZ'); p['own'](p,mat(p['skin'],.5,sss=.22,bump=.035)); return root
def standing_legs(p): k=p['wide']/1.15; p['legs']=[[(s*.42*k,.05,-2.85),(s*.52*k,.0,-3.5),(s*.58*k,.0,-4.1)] for s in (-1,1)]; p['feet']=[(0,0,-16),(0,0,18)]
def bust(who,kind,out,px,samples):
    """face: the head for the round pictures; good, try: from the hips up, for the bill."""
    size={'face':(1,1),'good':(620,568),'try':(620,568)}[kind]; fresh(px*size[0]/size[1],px,samples,('#C6A58F','#F3F7FF',.72),True); at0=(0,0,-.4)
    area((-3.8,-6,4.2),at0,2.6,560,'#FFF3DF'); area((5,-4.6,.2),at0,4.5,140,'#FFE3CC'); area((3.2,4.2,3.4),at0,3,470,'#FFE0B8'); area((-4,3.6,1.5),at0,3,220,'#FFF0D8'); w=HEROES[who]['wide']; k=w/1.15
    if kind=='face': figure(who,{'L':[(-1.2*k,.12,-2.1),(-1.1*k,-.1,-2.8)],'R':[(1.2*k,.12,-2.1),(1.1*k,-.1,-2.8)]},(-2,-4,6)); camera((0,0,HEROES[who].get('mid',.06)),20,4,0,HEROES[who].get('zoom',2.7))
    elif kind=='good': figure(who,{'L':[(-1.42*k,-.3,-1.78),(-1.62*k,-.86,-1.12)],'R':[(1.42*k,-.3,-1.78),(1.62*k,-.86,-1.12)]},(-4,-6,-5),do_L='up',do_R='up'); camera((0,0,-.36),20,4,0,4.7)
    else: figure(who,{'L':[(-1.3*k,-.4,-1.95),(-1.0*k,-.98,-1.36)],'R':[(1.3*k,-.4,-1.95),(1.0*k,-.98,-1.36)]},(2,8,6),mood={2:FACES['ok']}); camera((0,0,-.36),20,4,0,4.7)
    done(os.path.join(out,f'{who}-{kind}.png')); print('DONE',who,kind,flush=True)
def hero(who,outfit,out,px,samples):
    fresh(px*WIDE/HIGH,px,samples,('#C6A58F','#F3F7FF',.72),True); at0=(0,0,-1.3)
    area((-3.8,-6,4.2),at0,2.6,640,'#FFF3DF'); area((5,-4.6,.2),at0,4.5,150,'#FFE3CC'); area((3.2,4.2,3.4),at0,3,560,'#FFE0B8'); area((-4,3.6,1.5),at0,3,240,'#FFF0D8')
    p=dict(HEROES[who]); F.uneven=False; F.props=F.legs=True; F.hat=outfit=='fortune'
    if outfit!='own': standing(p)
    root=empty((0,0,0)); body=empty((0,0,-4.4),p['lean'],to=root); up=empty((0,0,4.4),to=body); H=empty((0,0,.1),k=1.13,to=up); B=empty(to=up); F.H,F.B=H,B
    head(p); p['do'](p); face(p,2); yaw,tilt,nod=p['look']; H.rotation_euler=Euler((rad(nod),rad(tilt),rad(yaw)),'YXZ'); skin=mat(p['skin'],.5,sss=.22,bump=.035); (p['own'](p,skin) if outfit=='own' else WEAR[outfit](p,skin,who[:3] if who.startswith('hui') else who))
    if who=='hui' and outfit!='own': scarf_neck('#1D938F')
    camera((-.12,0,-1.3),22,8,0,HIGH); done(os.path.join(out,f'{who}-{outfit}.png')); print('DONE',who,outfit,flush=True)
def stand(out,px,samples):
    """The round cream stone they stand on, in the same scale: 5.9 x 1.9 around its middle."""
    fresh(px*WIDE/HIGH,px*1.9/HIGH,samples,('#C6A58F','#F3F7FF',.72),True); at0=(0,0,-4.8); area((-3.8,-6,1),at0,2.6,560,'#FFF3DF'); area((5,-4.6,-3),at0,4.5,120,'#FFE3CC'); area((0,2,1),at0,4,300,'#FFF6E6')
    put(lathe([(.02,GROUND-.95),(2.36,GROUND-.95),(2.43,GROUND-.9),(2.45,GROUND-.8),(2.45,GROUND-.12),(2.42,GROUND-.04),(2.34,GROUND),(.02,GROUND)],n=128),mat('#F8E9C6',.6,bump=.03),None); camera((-.12,0,-4.85),22,8,0,1.9); done(os.path.join(out,'stand.png')); print('DONE stand')
if sys.argv[0].endswith('heroes.py'):
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in sys.argv[4:]:
        a,_,o=n.partition(':'); t=time.time()
        if a=='stand': stand(sys.argv[1],int(sys.argv[2]),int(sys.argv[3])); continue
        try: (bust if o in('face','good','try') else hero)(a,o or 'own',sys.argv[1],int(sys.argv[2]),int(sys.argv[3])); print(round(time.time()-t,1),flush=True)
        except Exception: import traceback; traceback.print_exc()
