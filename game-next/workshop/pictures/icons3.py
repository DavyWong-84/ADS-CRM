# The buttons of the home page as little clay things. python icons3.py <outdir> <px> <samples> [name …]
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
OUT,PX,SA=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
def slab(pts,thick,m,p=(0,0,0),rot=(0,0,0),to=None,r=.05,round_=0):
    """A flat shape, seen from the front, with soft edges. pts: [(x,z)…]; round_: corners rounded off by that much."""
    if round_:
        q=[]
        for i,b in enumerate(pts):
            a,c=V((*pts[i-1],0)),V((*pts[(i+1)%len(pts)],0)); b=V((*b,0)); u=(a-b); w=(c-b); d=min(round_,u.length*.48,w.length*.48); A,C=b+u.normalized()*d,b+w.normalized()*d
            for k in range(7): t=k/6; e=A*(1-t)**2+b*2*t*(1-t)+C*t*t; q.append((e.x,e.y))
        pts=q
    cu=bpy.data.curves.new('s','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(.001,thick/2-r); cu.bevel_depth=r; cu.bevel_resolution=5; cu.offset=-r
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for i,(x,z) in enumerate(pts): s.points[i].co=(x,z,0,1)
    o=bpy.data.objects.new('s',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    e=empty(p,rot,1,to); o.parent=e; o.rotation_euler=(pi/2,0,0); return e
def circle(R,n=48,cx=0,cz=0): return [(cx+R*cos(2*pi*i/n),cz+R*sin(2*pi*i/n)) for i in range(n)]
def rect(w,h,cx=0,cz=0): return [(cx-w/2,cz-h/2),(cx+w/2,cz-h/2),(cx+w/2,cz+h/2),(cx-w/2,cz+h/2)]
def star(R,r=.45,n=5,cx=0,cz=0,turn=90): return [(cx+(R if i%2==0 else R*r)*cos(rad(turn+i*180/n)),cz+(R if i%2==0 else R*r)*sin(rad(turn+i*180/n))) for i in range(2*n)]
G=lambda c,r=.32,coat=.6: mat(c,r,coat=coat,bump=.015)
RED,CREAM,GOLD,BLUE,VIO,GRN=('#E23A30','#FFF4DE','#FFC530','#3E7FE0','#8A5AE0','#35B26A')
def hat():
    w=mat('#FFFBF2',.5,sss=.15,bump=.03); q=empty((0,0,-.1),(8,-7,0))
    L=[ball((0,0,.45),(.8,.72,.62))]+[ball((.62*cos(a),.5*sin(a),.55+.1*sin(a*3)),(.5,.48,.46)) for a in [k*pi/3 for k in range(6)]]+[ball((0,0,.8),(.62,.58,.44))]
    melt(L,w,q,.035,9); put(lathe([(.0,-.72),(.74,-.72),(.8,-.66),(.86,.12),(.8,.18),(0,.18)],n=64),w,q)
    put(torus((0,0,-.42),.79,.075),G(RED),q); put(torus((0,0,-.62),.77,.05),w,q)
def staff():
    for x,y,z,k,c,sk in ((-.72,.5,-.1,.86,GOLD,'#F5BE92'),(.72,.5,-.1,.86,GRN,'#E8A878'),(0,-.1,-.12,1.08,BLUE,'#FFD0A6')):
        q=empty((x,y,z),(0,0,0),k); put(ball((0,0,.55),(.42,.42,.42)),mat(sk,.45,sss=.2,bump=.02),q)
        put(lathe([(0,-.85),(.56,-.85),(.62,-.76),(.6,-.4),(.44,-.05),(.2,.1),(0,.12)],n=48),G(c),q)
def mapp():
    q=empty((0,0,-.18),(-24,0,0)); cols=('#FFF4DE','#F2E2BE','#FFF4DE')
    for i,x in enumerate((-.72,0,.72)):
        e=empty((x,-.0,0),(0,0,(16,-16,16)[i]),1,q); slab(rect(.78,1.35),.09,G(cols[i],.5,.2),(0,0,0),to=e,round_=.08)
        slab([(-.36,-.3),(-.05,-.05),(.36,-.22),(.36,-.62),(-.36,-.62)] if i!=1 else [(-.36,.62),(.36,.62),(.36,.1),(-.1,.25)],.05,G('#8FD07A',.5,.2),(0,-.05,0),to=e,round_=.05)
        put(tube([V((-.36,-.09,(.05,.3,.0)[i])),V((0,-.09,(.24,.1,.18)[i])),V((.36,-.09,(.3,.0,.35)[i]))],[.045,.045,.045],10),G('#F39A3A'),e)
    p=empty((.1,-.35,.25),(4,-6,0)); put(lathe([(0,-.62),(.05,-.56),(.2,-.2),(.4,.18),(.47,.45),(.4,.72),(.22,.88),(0,.93)],n=48),G(RED,.22,.9),p,False); slab(circle(.2),.1,mat('#FFFFFF',.4),(0,-.44,.45),to=p)
def kitchen():
    wok((0,0,.12),1.02,None,None,(-24,0,0)) if False else None
    q=empty((-.12,0,.28),(-14,8,0)); iron=mat('#3B4150',.32,.55,coat=.3,bump=.01)
    o=put(lathe([(0,-.52),(.45,-.47),(.85,-.2),(1.1,.16),(1.16,.2),(1.1,.22),(1.02,.14),(.78,-.16),(.4,-.4),(0,-.44)],n=72),iron,q)
    q2=random.Random(4)
    for i in range(34):
        a=q2.uniform(0,6.28); R=.78*q2.random()**.5; put(tube([V((R*cos(a)+dx*cos(a*3),R*.95*sin(a)+dx*sin(a*3),.2-.32*R*R+q2.uniform(0,.12)+(.1 if dx==0 else 0))) for dx in (-.24,0,.24)],[.05,.065,.05],8),G(('#E8A650','#F4C274','#C97C32')[i%3],.35),q)
    for x,y in ((-.35,-.3),(.3,-.4),(.1,.2)): put(torus((x,y,.32),.15,.07,(60,20*x,30),arc=.75),G('#FF8456',.3),q)
    for x,y,a in ((-.1,-.52,20),(.5,-.1,80),(-.55,.05,-30)): put(tube([V((x,y,.36)),V((x+.22*cos(rad(a)),y+.1*sin(rad(a)),.4))],[.05,.045],8),G('#54B840'),q)
    put(tube([V((1.05,-.1,.18)),V((1.5,-.16,.42))],[.1,.12],12),mat('#8A5328',.5),q)
    for x,h,z in ((-.46,1.0,-.78),(-.0,1.25,-.86),(.46,1.0,-.78)):
        put(lathe([(0,-.25),(.15,-.2),(.22,-.02),(.17,.22),(.07,.42),(0,.55)],Matrix.Translation((x,-.35,z))@Matrix.Scale(h,4),n=24),mat('#FF8A1E',.4,emit=.9)); put(lathe([(0,-.2),(.09,-.16),(.12,-.02),(.06,.2),(0,.3)],Matrix.Translation((x,-.52,z-.05))@Matrix.Scale(h,4),n=24),mat('#FFE46A',.4,emit=1.2))
def cards():
    for x,z,a,c,y in ((-.42,.02,16,'#6E45C8',.14),(.0,.06,0,'#8157DA',0),(.44,-.02,-16,'#9A6FF0',-.14)):
        e=empty((x,y,z),(0,a*-1,0)); slab(rect(1.05,1.55),.12,G('#FFF6E4',.4),to=e,round_=.16); slab(rect(.86,1.36),.08,G(c,.3),(0,-.06,0),to=e,round_=.12)
    slab(star(.36,.5),.12,G(GOLD,.22,.9),(.44+.0,-.3,-.02),(0,16,0),round_=.06)
def daily():
    q=empty((0,0,0),(4,0,-14)); slab(rect(1.7,1.62),.34,G('#FFF8EA',.45,.3),to=q,round_=.2); slab(rect(1.7,.5,0,.58),.4,G(RED),(0,0,0),to=q,round_=.18)
    for x in (-.42,.42): put(tube([V((x,-.1,.62)),V((x,-.1,1.05))],[.09,.09],12),G('#FFF4DE',.3),q)
    put(tube([V((-.4,-.24,-.2)),V((-.1,-.24,-.46)),V((.44,-.24,.12))],[.1,.1,.1],12),G(GRN,.3),q)
def gift():
    q=empty((0,0,-.12),(14,0,24)); box((1.35,1.35,1.0),(0,0,-.3),G(RED),q,.1); box((1.56,1.56,.36),(0,0,.34),G('#F2554A'),q,.09); g=G(GOLD,.25,.8)
    box((.3,1.4,1.04),(0,0,-.3),g,q,.04); box((1.4,.3,1.04),(0,0,-.3),g,q,.04); box((.32,1.6,.4),(0,0,.34),g,q,.05); box((1.6,.32,.4),(0,0,.34),g,q,.05)
    for s in (-1,1): put(torus((s*.3,0,.74),.24,.1,(90,s*28,-24),(1.25,.85,1)),g,q)
    put(ball((0,0,.62),.15),g,q)
def mail():
    q=empty((0,0,0),(4,-6,-12)); slab(rect(1.9,1.35),.26,G('#FFF6E2',.45,.3),to=q,round_=.16); slab([(-.9,.66),(.9,.66),(.1,-.12),(-.1,-.12)],.2,G('#F4DDAE',.45,.3),(0,-.12,0),to=q,round_=.12)
    slab(circle(.25),.16,G(RED,.25,.9),(0,-.26,-.1),to=q)
def court():
    q=empty((0,0,-.12),(-14,0,0)); put(lathe([(0,-.75),(.42,-.75),(.46,-.6),(.8,-.38),(1.05,.05),(1.1,.16),(1.04,.18),(.95,.06),(0,-.02)],n=72),G('#2E9C93',.25,.8),q); put(torus((0,0,.14),1.05,.05),G('#FFF4DE',.3),q)
    put(lathe([(0,.1),(.96,.06),(.96,-.1),(0,-.1)],n=48),G('#F2A34A',.2,.9),q); r=random.Random(2)
    for i in range(16): a=r.uniform(0,6.28); R=.55*r.random()**.5; put(tube([V((R*cos(a)+d*cos(a*2),R*sin(a)+d*sin(a*2),.14+(.1 if d==0 else 0))) for d in (-.3,0,.3)],[.05]*3,8),G(('#FFE08A','#F7CB5E')[i%2]),q)
    slab([(p[0]*1.0,p[1]*1.15) for p in circle(.26)],.2,G('#FFFDF6'),(.36,-.3,.32),(70,0,20),q); put(ball((.36,-.42,.36),(.13,.1,.13)),G('#FFB52E',.2),q); put(torus((-.36,-.4,.3),.17,.08,(50,10,20),arc=.75),G('#FF8456'),q)
    for x in (.1,.32): put(tube([V((x,.1,.2)),V((x+.75,.3,1.25))],[.05,.06],10),G('#B8452E',.35),q)
def shop():
    q=empty((0,0,-.05),(6,0,-16)); box((1.6,.9,.62),(0,0,-.66),G('#C9713A',.45,.3),q,.06); box((1.74,1.04,.12),(0,0,-.32),G('#FFE7BF',.4),q,.04)
    for x in (-.72,.72): put(tube([V((x,-.36,-.3)),V((x,-.36,.5))],[.06,.06],10),G('#FFF4DE',.4),q)
    box((1.5,.1,.8),(0,.36,.1),G('#FFD98A',.4,.3),q,.03)
    for i in range(6):
        x=-1.0+.4*i; slab([(-.2,-.5),(.2,-.5),(.2,.42),(-.2,.42)],.1,G((RED,'#FFF6E6')[i%2],.4,.4),(x+0,-.34,.62),(-42,0,0),q,.04,.0); put(ball((x,-.72,.32),(.2,.09,.17)),G((RED,'#FFF6E6')[i%2],.4,.4),q)
    for x,c in ((-.4,GRN),(.0,'#FFB52E'),(.4,RED)): put(ball((x,-.2,-.16),.15),G(c,.3),q)
def friends():
    q=empty((0,0,0),(0,8,-10)); me=ball((0,0,0),(1,1,1),seg=96)
    for v in me.vertices:
        x,y,z=v.co; v.co=(x*1.06,y*.5,z*.92+.62*abs(x)**.62*(.55+.45*(z+1)/2)-.42)
    put(me,G(RED,.2,1),q); put(ball((-.5,-.4,.5),(.16,.05,.11),(0,-35,0)),mat('#FFE3DC',.3),q)
def passc():
    q=empty((0,0,0),(8,-10,-16)); slab(rect(1.95,1.3),.18,G('#3A2B22',.3,.8),to=q,round_=.18); slab(rect(1.95,.24,0,-.3),.22,G(GOLD,.25,.8),to=q,round_=.02)
    slab([(-.42,-.2),(.42,-.2),(.52,.36),(.24,.12),(0,.46),(-.24,.12),(-.52,.36)],.14,G(GOLD,.2,.9),(0,-.12,.2),to=q,round_=.04)
def cash():
    g=mat('#FFC530',.25,.35,coat=.6)
    for x,n,y in ((-.5,3,.1),(.5,5,.2),(0,2,-.5)):
        for k in range(n): put(lathe([(0,-.09),(.46,-.09),(.5,-.05),(.5,.05),(.46,.09),(.38,.09),(.36,.06),(0,.06)],Matrix.Translation((x+.03*(k%2),y,-.72+.2*k)),n=48),g)
def bolt(): q=empty((0,0,0),(0,0,-14)); slab([(.18,1.05),(-.62,-.1),(-.08,-.1),(-.22,-1.05),(.64,.22),(.1,.22),(.42,1.05)],.4,G('#5BE36A',.2,1),to=q,r=.07,round_=.16)
def coin():
    g=mat('#FFC22A',.28,.3,coat=.7); q=empty((0,0,0),(0,0,-16)); slab(circle(1.0),.36,g,to=q,r=.12); slab(circle(.76),.3,mat('#F0A31A',.35,.25),(0,-.06,0),to=q,r=.03); slab(star(.52,.5),.16,g,(0,-.2,0),to=q,round_=.06)
def gem():
    q=empty((0,0,.02),(6,0,12)); m=mat('#46C4F6',.12,.05,coat=1,bump=0); bm=bmesh.new(); n=8; T=[bm.verts.new((.58*cos(2*pi*i/n+.39),.58*sin(2*pi*i/n+.39),.62)) for i in range(n)]; M_=[bm.verts.new((1.02*cos(2*pi*i/n+.39),1.02*sin(2*pi*i/n+.39),.22)) for i in range(n)]; b=bm.verts.new((0,0,-.95)); bm.faces.new(T)
    for i in range(n): j=(i+1)%n; bm.faces.new((T[i],M_[i],M_[j])); bm.faces.new((T[i],M_[j],T[j])); bm.faces.new((M_[i],b,M_[j]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); o=put(mesh_of(bm),m,q,True); md=o.modifiers.new('b','BEVEL'); md.width=.03; md.segments=2
def brick(p,to=None,rot=(0,0,0),k=1,c='#D9583C'):
    e=empty(p,rot,k,to); box((1.0,.5,.36),(0,0,0),mat(c,.7,bump=.12),e,.05)
    for x in (-.25,.25): put(lathe([(0,.185),(.1,.185),(.12,.2),(0,.2)],Matrix.Translation((x,0,0)),n=20),mat('#A83C26',.7),e)
def m_brick():
    q=empty((0,0,-.28),(16,0,24)); brick((-.02,0,-.2),q,(0,0,4),1.35); brick((.05,.0,.3),q,(0,0,-8),1.35,'#E4694A')
def plank(p,to,rot=(0,0,0),l=1.9):
    e=empty(p,rot,1,to); box((l,.44,.2),(0,0,0),mat('#D79A57',.6,bump=.05),e,.05); 
    for x in (-l/2,l/2): box((.03,.4,.16),(x*1.001,0,0),mat('#F0C48A',.6),e,.02)
    for y in (-.1,.08): put(tube([V((-l*.42,y,.1)),V((0,y+.03,.102)),V((l*.42,y-.01,.1))],[.012]*3,6),mat('#B0733A',.7),e)
def m_wood():
    q=empty((0,0,-.2),(18,0,26)); plank((0,.26,-.2),q); plank((.02,-.26,-.2),q); plank((0,.0,.06),q,(0,0,-7)); plank((.0,.0,.32),q,(0,0,5),1.7)
def tile(p,to,rot=(0,0,0),k=1,c='#D9482F'):
    e=empty(p,rot,k,to); bm=bmesh.new(); n=14; A=[]
    for y in (-.75,.75): A.append([bm.verts.new((.5*cos(pi*i/n),y,.42*sin(pi*i/n))) for i in range(n+1)])
    for a in range(n): bm.faces.new((A[0][a],A[0][a+1],A[1][a+1],A[1][a]))
    o=put(mesh_of(bm),mat(c,.45,coat=.4,bump=.05),e); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.13; md.offset=0; m2=o.modifiers.new('b','BEVEL'); m2.width=.03; m2.segments=3
def m_tile():
    q=empty((0,0,-.35),(26,0,28)); tile((-.52,0,0),q,c='#C8402A'); tile((.52,0,0),q,c='#D9482F'); tile((0,-.05,.42),q,c='#EA5C3C')
def m_neon():
    q=empty((0,0,0),(4,0,-12)); slab(rect(1.9,1.35),.22,G('#2E2358',.35,.5),(0,.1,0),to=q,round_=.2)
    put(tube([V((p[0],-.12,p[1])) for p in rect(1.62,1.08)]+[V((-.81,-.12,-.54))],[.05]*5,10),mat('#FF5A9C',.3,emit=2.2),q)
    P=star(.42,.45); put(tube([V((x,-.14,z)) for x,z in P+P[:1]],[.055]*11,10),mat('#FFE04A',.3,emit=2.4),q)
def nest_(q,k=1,z=0):
    r=random.Random(5); c=[mat(x,.5,sss=.35,bump=.03) for x in ('#FFF8EA','#F6E6C8','#FFF1DA')]
    for i in range(70):
        a=r.uniform(0,6.28); R=r.uniform(.38,.72)*k; h=r.uniform(-.05,.3)*k; put(tube([V((R*cos(a+t),R*.9*sin(a+t),z+h+.06*sin(t*5+i))) for t in (0,.35,.7,1.05)],[.03*k,.05*k,.045*k,.02*k],7),c[i%3],q)
def e_nest():
    q=empty((0,0,-.1),(-20,0,0)); w=G('#FFFFFF',.2,.9); put(lathe([(0,-.62),(.42,-.62),(.46,-.5),(.85,-.25),(1.08,.14),(1.1,.2),(1.04,.2),(.9,.05),(0,-.05)],n=72),w,q)
    for a in range(22): put(ball((.955*cos(a*.2856),.955*sin(a*.2856),-.08),(.075,.075,.075)),G('#3E78D0',.3),q)
    put(torus((0,0,.19),1.06,.035),G('#3E78D0',.3),q); nest_(q,1.12,.3); nest_(q,.85,.46)
def carrot(p,to,rot,k=1): e=empty(p,rot,k,to); put(lathe([(0,-.75),(.06,-.7),(.17,0),(.2,.3),(.14,.42),(0,.44)],n=24),G('#FF8A2A',.4,.3),e); [put(tube([V((0,0,.4)),V((.1*cos(a),.1*sin(a),.62)),V((.2*cos(a),.2*sin(a),.8))],[.035,.05,.02],7),G('#58B848',.5,.2),e) for a in (0,2,4)]
def crate(q,c='#C98A4C'):
    w=mat(c,.6,bump=.06); w2=mat('#B4763B',.6,bump=.06)
    for z in (-.62,-.3,.02): box((1.8,.09,.26),(0,-.6,z),w,q,.03); box((1.8,.09,.26),(0,.6,z),w2,q,.03); box((.09,1.2,.26),(-.86,0,z),w2,q,.03); box((.09,1.2,.26),(.86,0,z),w2,q,.03)
    for x in (-.78,.78): box((.18,.06,.98),(x,-.67,-.3),w2,q,.03)
    box((1.7,1.15,.08),(0,0,-.7),w2,q,.02)
def greens(p,to,k=1):
    r=random.Random(int(p[0]*100)); 
    for i in range(16): a=r.uniform(0,6.28); d=r.uniform(.05,.36); put(ball((p[0]+k*d*cos(a),p[1]+k*d*sin(a),p[2]+k*(.4-d*.5)),(.17*k,.16*k,.15*k)),G(('#4CB04A','#6CC85A','#3E9E44')[i%3],.5,.2),to)
def e_market():
    q=empty((0,0,-.2),(10,0,18)); crate(q); greens((-.42,.1,.1),q,1.15); greens((.05,.32,.2),q,1); carrot((.42,.1,.35),q,(20,24,0)); carrot((.62,-.1,.3),q,(6,44,0))
    for x,y in ((-.05,-.3),(.3,-.38),(-.42,-.4)): put(ball((x,y,.22),(.21,.21,.19)),G('#E8382E',.2,.9),q); put(torus((x,y,.4),.05,.03),G('#4CA048',.5),q)
def e_yard():
    q=empty((0,0,-.35),(14,0,26)); [brick((x,y,-.25),q,(0,0,0),.82) for x in (-.42,.42) for y in (-.22,.22)]; [brick((x,y,.06),q,(0,0,0),.82,'#E4694A') for x in (-.42,.42) for y in (-.22,.22)]
    plank((0,-.12,.32),q,(0,0,6),1.9); plank((.05,.1,.54),q,(0,0,-8),1.7)
def e_flyers():
    q=empty((0,0,0),(6,0,-10))
    for i,(a,x) in enumerate(((16,-.32),(2,0),(-13,.34))): e=empty((x,-.12*i,-.05),(0,-a,0),1,q); slab(rect(1.05,1.4),.05,G(('#FFD24A','#FFF6E2','#FF7A5C')[i],.5,.2),to=e,round_=.06); slab(rect(.8,.28,0,.42),.05,G(RED if i!=2 else '#FFF6E2',.4),(0,-.04,0),to=e,round_=.05); [slab(rect(.72,.07,0,.1-j*.2),.04,G('#8A6A50' if i!=2 else '#FFE4DA',.5,.1),(0,-.04,0),to=e,round_=.02) for j in range(4)]
def e_roof():
    q=empty((0,0,-.1),(8,0,22)); box((1.5,1.2,.8),(0,0,-.55),G('#FFE7C0',.6,.2),q,.04)
    for s in (-1,1):
        e=empty((s*.44,0,.18),(0,s*38,0),1,q); box((1.24,1.5,.1),(0,0,0),G('#D9482F',.5,.3),e,.03)
        for y in range(6): put(tube([V((-.6,-.65+y*.26,.07)),V((.6,-.65+y*.26,.07))],[.07,.07],8),G('#E4583A',.5,.3),e)
    e=empty((.52,-.95,.5),(0,-34,0),1,q); put(tube([V((0,0,-.62)),V((0,0,.35))],[.07,.06],12),mat('#B0733A',.5),e); box((.6,.24,.24),(0,0,.45),mat('#C9D2DE',.25,.8),e,.05)
def e_learn():
    q=empty((0,0,-.1),(-34,0,-10))
    for s in (-1,1): e=empty((s*.5,0,0),(0,s*-13,0),1,q); slab(rect(1.02,1.5),.18,G('#D9382F',.35),(0,.08,0),to=e,round_=.08); slab(rect(.94,1.4),.16,G('#FFF8EA',.5,.2),(0,-.04,0),to=e,round_=.06); [slab(rect(.62,.07,0,-.12-j*.17),.03,G('#B89A7A',.6,.1),(0,-.13,0),to=e) for j in range(3)]
    slab(circle(.24,cz=.3),.06,G(GOLD,.3),(-.5,-.16,0),(0,0,0),q); slab(star(.27,.5,cz=.3),.07,G(GRN,.3),(.5,-.16,0),to=q,round_=.03)
def e_delivery():
    q=empty((0,0,-.15),(12,0,26)); c=G('#2FA56C',.35,.6); box((1.35,1.2,1.25),(0,0,0),c,q,.12); box((1.42,1.27,.24),(0,0,.66),G('#268A5A',.35,.6),q,.08); box((1.38,1.23,.12),(0,0,.2),G('#FFF4DE',.4),q,.04)
    slab(circle(.32),.08,G('#FFF4DE',.4),(0,-.64,-.18),to=q); slab([(-.14,-.14),(.14,-.14),(.2,.06),(-.2,.06)],.05,G(RED),(0,-.7,-.2),to=q,round_=.04); put(torus((0,0,.86),.24,.06,(90,0,0),arc=1),G('#1E6E47',.4),q)
def e_bazaar():
    q=empty((0,0,0),(4,0,0)); 
    for x,z,k,c in ((-.42,.1,1,'#E8352B'),(.5,-.12,.82,'#F29A1E')):
        e=empty((x,0,z),(0,0,0),k,q); put(ball((0,0,0),(.62,.62,.5)),mat(c,.45,sss=.3,emit=.35),e)
        for a in range(10): put(tube([V((.63*cos(a*.628)*cos(t),.63*sin(a*.628)*cos(t),.51*sin(t))) for t in (-1.1,-.5,0,.5,1.1)],[.018]*5,6),mat('#C22A20' if c=='#E8352B' else '#D47E10',.5),e)
        for s in (-1,1): put(lathe([(0,-.07),(.28,-.07),(.28,.07),(0,.07)],Matrix.Translation((0,0,s*.5)),n=32),G(GOLD,.3),e)
        put(tube([V((0,0,.55)),V((0,0,1.0))],[.025,.025],8),G(GOLD,.3),e); [put(tube([V((d*.06,0,-.55)),V((d*.09,0,-.95))],[.025,.02],6),G(GOLD,.4),e) for d in (-1,0,1)]
def shard():
    q=empty((0,0,0),(6,0,-12)); a,b,c_,d=(0,1.05),(.62,.1),(0,-1.05),(-.62,.1); slab([a,b,c_,d],.5,G('#8A5AE0',.15,1),to=q,r=.09,round_=.16); slab([(0,.72),(.36,.1),(0,-.55),(-.36,.1)],.3,mat('#C4A2FF',.15,coat=1,emit=.15),(0,-.2,0),to=q,r=.05,round_=.1)
def clock():
    slab(circle(1.0),.4,G('#8A6BD6',.3),r=.12); slab(circle(.78),.3,G('#FFF8EA',.5,.2),(0,-.1,0),r=.04)
    for p,w in (((0,.5),.09),((.36,-.16),.09)): put(tube([V((0,-.32,0)),V((p[0],-.32,p[1]))],[w,w],10),G('#4A3787',.4))
def basket(p,R,to,fill):
    e=empty(p,(0,0,0),1,to); m1=mat('#D9A55C',.6,bump=.06); m2=mat('#B97F3C',.6,bump=.06)
    for j in range(8):
        z=-.72*R+j*.13*R; rr=R*(.74+.035*j)
        for k in range(26): a=2*pi*k/26; put(ball((rr*cos(a),rr*sin(a),z),(R*.13,R*.05,R*.075),(0,0,math.degrees(a)+90),10),m1 if (k+j)%2 else m2,e)
    put(torus((0,0,.34*R),R*1.02,R*.085),m1,e); put(torus((0,0,-.78*R),R*.74,R*.06),m2,e); fill(e,R)
def fruit(kind):
    def f(e,R):
        r=random.Random(len(kind))
        for i in range(34):
            a=i*2.4; d=.86*R*((i+.5)/34)**.5; z=.32*R+.42*R*(1-(d/R)**2)
            if kind=='mango': put(ball((d*cos(a),d*sin(a),z),(R*.25,R*.17,R*.15),(r.uniform(-25,25),r.uniform(-20,20),r.uniform(0,360)),20),G(('#FFC62E','#FFB01E','#F7D048')[i%3],.35,.6),e)
            if kind=='rambutan':
                c=V((d*cos(a),d*sin(a),z)); put(ball(c,(R*.17,)*3,seg=20),G('#D92E2A',.5,.3),e)
                for k in range(26): v=V((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized(); put(tube([c+v*R*.15,c+v*R*.27],[R*.02,R*.008],5),G(('#E8443A','#8CC04A')[k%5==0],.5,.2),e)
            if kind=='mangosteen': c=V((d*cos(a),d*sin(a),z)); put(ball(c,(R*.18,R*.18,R*.16),seg=20),G('#5A2350',.35,.6),e); [put(ball(c+V((R*.09*cos(t),R*.09*sin(t),R*.15)),(R*.08,R*.05,R*.025),(0,0,math.degrees(t)),10),G('#7DB84E',.5,.3),e) for t in (0,1.57,3.14,4.71)]
    return f
def baskets():
    basket((-2.55,.0,0),1.12,None,fruit('mango')); basket((.0,-.25,-.02),1.2,None,fruit('rambutan')); basket((2.55,0,0),1.12,None,fruit('mangosteen')); greens((-1.25,.5,.55),None,1.7); greens((1.3,.5,.55),None,1.7)
def podium():
    g=mat('#F0B53A',.28,.55,coat=.4); put(lathe([(0,-.55),(2.1,-.55),(2.16,-.46),(2.16,-.2),(2.06,-.12),(1.9,-.08),(1.9,.0),(1.84,.06),(0,.06)],n=96),g); put(torus((0,0,-.33),2.17,.045),mat('#FFE08A',.25,.6)); put(lathe([(0,.075),(1.6,.075),(1.66,.05),(0,.05)],n=96),mat('#D9482F',.35,coat=.5))
WIDE={'baskets':(1100,520,13,16,3.75),'podium':(620,260,30,12,2.0)}
ALL={**{k:globals()[k] for k in ('m_brick','m_wood','m_tile','m_neon','e_nest','e_market','e_yard','e_flyers','e_roof','e_learn','e_delivery','e_bazaar','shard','clock','baskets','podium')},'hat':hat,'staff':staff,'map':mapp,'kitchen':kitchen,'cards':cards,'daily':daily,'gift':gift,'mail':mail,'court':court,'shop':shop,'friends':friends,'pass':passc,'cash':cash,'bolt':bolt,'coin':coin,'gem':gem}
os.makedirs(OUT,exist_ok=True)
for n in sys.argv[4:] or ALL:
    W,H,_,EL_,HH=WIDE.get(n,(PX,PX,0,12,2.75)); k_=PX/224 if n in WIDE else 1; fresh(int(W*k_) if n in WIDE else PX,int(H*k_) if n in WIDE else PX,SA,('#A08CA8','#FFF8F0',.75),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,110,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.2,210,'#FFC09A')
    ALL[n](); camera((0,0,(.15 if n=='baskets' else -.2 if n=='podium' else 0)),16,EL_,0,HH); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
