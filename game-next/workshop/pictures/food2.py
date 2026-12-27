# The food of the coffee shop, the zinc-roof restaurant and the banquet hall. python food2.py <outdir> <px> <samples> name …
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
def glowing(c,power=1):
    k=('gl',c,power)
    if k in MATS: return MATS[k]
    m=mat(c,.5,bump=0).copy(); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=power; MATS[k]=m; return m
def MX(p,r=(0,0,0),k=1): return Matrix.LocRotScale(V(p),Euler([rad(a) for a in r]),V((k,k,k)))
def blade(M,l,w,to=None,cols=('#2F8F2E','#8CCB4A'),curl=.12,wave=0,fold=.25,seed=1,tip=1.0,m=None):
    """A leaf along x with a midrib: pointed at the far end, thin at its stalk."""
    bm=bmesh.new(); N,K=18,8; g=[]
    for i in range(N+1):
        u=i/N; e=(sin(pi*min(1,u**.72))**.8)*(1-.15*u*tip); row=[]
        for j in range(K+1): v=j/K*2-1; row.append(bm.verts.new((l*u,w*.5*e*v,curl*l*(u-u*u)*1.6+fold*w*abs(v)*e*.5+wave*w*sin(u*11+seed)*abs(v)*e)))
        g.append(row)
    for a,b in zip(g,g[1:]):
        for j in range(K): bm.faces.new((a[j],b[j],b[j+1],a[j+1]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4); me=mesh_of(bm); tint(me,lambda co,k:mixc(cols[0],cols[1],(1-min(1,abs(co.y)/(w*.07+.001)))*.8+.25+.5*noise.noise(co*3/l+V((seed,0,0))))); me.transform(M); o=put(me,m or vmat(.2,.7,.12),to); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.035*l**.5; return o
def slab(M,s,face,edge,to=None,r=.09,rough=.28,coat=.6,rim=.12,mottle=.5,marks=0):
    """A slice: its cut face lighter than its skin."""
    x,y,z=s; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(x,y,z),verts=bm.verts); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>z*.5],offset=min(r*2.4,min(x,y)*.45),segments=6,profile=.5,affect='EDGES'); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<z*.1 and len(e.link_faces)==2 and any(abs(f.normal.z)<.5 for f in e.link_faces)],offset=min(z*.3,.05),segments=3,profile=.5,affect='EDGES')
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>min(x,y)*.14],cuts=5,use_grid_fill=True)
    me=mesh_of(bm); o=V((M.translation.x*5,M.translation.y*7,1))
    def col(co,k):
        d=max(abs(co.x)-x/2+rim,abs(co.y)-y/2+rim)/rim; side=d>.8 or abs(co.z)<z*.3; g=marks*max(0,1-abs(((co.x+co.y)/(x*.3))%1-.5)*5) if marks else 0; return mixc(face,edge,1+.25*noise.noise(co*6+o) if side else max(0,d)**2*.9+g+mottle*.5*noise.noise(co*6+o))
    tint(me,col); me.transform(M); return put(me,vmat(rough,coat,.25),to)
def many(ps,m,to=None): put(melt(ps,None,None,.02,2,keep=True) if False else joined(ps),m,to)
def joined(meshes):
    bm=bmesh.new()
    for me in meshes: bm.from_mesh(me)
    return mesh_of(bm)
_grain=None
def grain(M,k=(1,.42,.42)):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=8,v_segments=6,radius=.5); bmesh.ops.scale(bm,vec=k,verts=bm.verts); me=mesh_of(bm); me.transform(M); return me
def rice(c,R,h,n,cols=('#FFFFFF','#FFF6E6'),seed=1,to=None,size=.13):
    q=random.Random(seed); H=heap(R,h); put(move(ball((0,0,0),(R*.92,R*.92,h*.92)),Matrix.Translation(V(c))),mat(cols[0],.5,sss=.4,bump=0),to); A=[[],[]]
    for i in range(n): r=R*.97*math.sqrt((i+.5)/n); a=i*2.399963; x,y=cos(a)*r,sin(a)*r; A[i%2].append(grain(rot(V(c)+V((x,y,H(x,y)*.97+q.uniform(-.01,.05)*R)),(q.uniform(-30,30),q.uniform(-30,30),q.uniform(0,360)),R*size*q.uniform(.9,1.15))))
    for a,b in zip(A,cols): put(joined(a),mat(b,.4,coat=.2,sss=.08,bump=0),to)
def liquid(c,R,col,to=None,sx=1,sy=1,rough=.05,dots=None,seed=2,n=26):
    put(ball(c,(R*sx,R*sy,.03)),mat(col,rough,coat=1,sss=.15,bump=0),to); q=random.Random(seed)
    if dots:
        L=[]
        for i in range(n): a=i*2.4; r=R*.9*math.sqrt((i+.5)/n); L.append(ball((c[0]+cos(a)*r*sx,c[1]+sin(a)*r*sy,c[2]+.026),(R*q.uniform(.03,.085),)*2+(.012,)))
        put(joined(L),mat(dots,.05,coat=1,bump=0),to)
def spoon(p,rz,k=1,to=None,m=None,ry=-18):
    M=rot(p,(0,ry,rz),k); m=m or STEEL(); put(move(ball((0,0,0),(.2,.15,.05)),M),m,to); put(move(tube([V((.15,0,.02)),V((.5,0,.07)),V((1.15,0,.05))],[.03,.026,.04],8,.6),M),m,to)
def curryleaf(M,l,to=None,n=6,cols=('#1F6B22','#5FAE3A'),k=1):
    put(move(tube([V((0,0,0)),V((l*.5,.03,.05)),V((l,0,.02))],[.026,.022,.012],10),M),glossy('#5E8F33',.3),to)
    for i in range(n):
        u=(i+1)/(n+.4)
        for s in (-1,1): blade(M@rot((l*u,0,.05*sin(u*3)),(0,-8,s*(62-22*u)),1),.36*k*(1-.25*abs(u-.5)),.17*k,to,cols,.2,0,.3,i*2+s)
    blade(M@rot((l,0,.02),(0,-6,0),1),.34*k,.16*k,to,cols,.2,0,.3,9)
def goji(p,k,to=None,a=0): put(ball(p,(.085*k,.055*k,.05*k),(0,0,a)),glossy('#E2301C',.15,.9,.2),to)
def staranise(M,k=1,to=None):
    for i in range(8): a=45*i; put(move(tube([V((.03,0,0)),V((.13,0,.03)),V((.27,0,.02))],[.03,.06,.012],8,.7),M@rot((0,0,0),(0,0,a),k)),glossy('#6B3317',.35,.4,.05),to); put(move(ball((.15,0,.05),(.045,.026,.02)),M@rot((0,0,0),(0,0,a),k)),glossy('#C77B33',.15,.8),to)
def garlic(M,k=1,to=None,c='#FFF6EC'):
    L=[ball((cos(a)*.17,sin(a)*.17,0),(.2,.2,.25)) for a in [i*pi/3 for i in range(6)]]+[ball((0,0,.0),(.2,.2,.27)),ball((0,0,.26),(.09,.09,.12)),ball((0,0,.4),(.05,.05,.12))]; me=melt(L,None,None,.02,5,keep=True); tint(me,lambda co,i:mixc(c,'#D9A9B8',.12+max(0,sin(math.atan2(co.y,co.x)*6))*.22+max(0,co.z-.2)*.8)); me.transform(M@rot((0,0,0),(0,0,0),k)); put(me,vmat(.35,.3,.3),to)
def chili(M,to=None,k=1,c='#E31B12'): put(move(tube([V((-.75,.12,0)),V((-.35,-.02,.02)),V((.1,-.02,.04)),V((.45,.08,.05))],[.02,.11,.16,.15],24),M@rot((0,0,0),(0,0,0),k)),glossy(c,.1,1,.15),to); put(move(tube([V((.42,.07,.05)),V((.58,.12,.08)),V((.78,.28,.1))],[.13,.05,.04],10),M@rot((0,0,0),(0,0,0),k)),glossy('#3E9A2E'),to)
def chiliring(p,k,r,to=None,c='#E8261A'): put(move(torus((0,0,0),.1,.035),rot(p,r,k)),glossy(c,.12,.9,.15),to)
def ringo(p,k,r,to=None,c='#4FB23A'): put(move(torus((0,0,0),.075,.026),rot(p,r,k)),glossy(c,.2,.7,.15),to)
# =================================================================== the coffee shop
BREAD=('#FFF4D8','#B5682A')
def toastslice(M,to=None,toasted=False,k=(1.12,1.02,.24)): slab(M,k,BREAD[0] if not toasted else '#F5C277',BREAD[1] if not toasted else '#8E4A1C',to,.1,.55,.1,.13,.35 if not toasted else .5,0 if not toasted else .75)
def i_bread():
    for x,y,z,rx,ry,a in ((-.72,.02,.08,4,-24,6),(-.18,.04,.2,3,-26,-4),(.36,.0,.32,3,-27,5),(.86,.05,.42,2,-29,-5)): toastslice(rot((x,y,z),(rx,ry,a),1.12))
def i_kaya():
    b=bowl((-.3,.08,.16),1.02,band='#F0B429'); q=random.Random(4); n=150; P=[V((-.3+cos(i*.21)*.72*(1-i/n),.08+sin(i*.21)*.72*(1-i/n),.3+.34*(i/n)+.0)) for i in range(n)]; me=melt([ball((-.3,.08,.2),(.86,.86,.24)),tube(P,[.12]*(n-1)+[.03],n)],None,None,.028,3,keep=True); tint(me,lambda co,k:mixc('#C9C93A','#7E9A1C',.45+1.1*noise.noise(co*2.4))); put(me,vmat(.1,1,.3))
    for a,l,y in ((18,1.5,-.62),(38,1.3,-.35)): put(tube([V((.35,y,.0)),V((.75,y+.12*(a/18),.22)),V((1.2,y+.5*(a/18)*.7,.3))],[.05,.12,.01],16,.25),glossy('#2F9E3B',.25,.6,.15))
def i_butter():
    m=glossy('#FFD84A',.22,.6,.4); box((1.35,1.0,.66),(.38,.06,.06),m,None,.09,(0,0,-6)); 
    for x,ry,a in ((-.62,-30,3),(-.95,-52,-3)): box((.2,1.0,.66),(x,.03,.05),glossy('#FFE27A',.22,.6,.4),None,.07,(0,ry,a))
    ware([(.9,-.27),(1.0,-.25),(1.02,-.2),(.9,-.24)],mat('#F4F7FB',.4),None,6,1.35,.98,ring=True)
def beans(ps,to=None):
    A,B=[],[]
    for M in ps: A.append(move(ball((0,0,0),(.2,.145,.11)),M)); B.append(move(tube([V((-.17,.0,.085)),V((-.05,.018,.112)),V((.06,-.018,.112)),V((.17,0,.085))],.02,10),M))
    put(joined(A),glossy('#5B2E14',.24,.7,.05),to); put(joined(B),mat('#24100A',.6),to)
def cup(p,k,col,band='#2C8C5A',to=None,foam=None):
    e=empty(p,(0,0,0),k,to); ware([(.02,-.5),(.34,-.5),(.4,-.44),(.5,-.2),(.62,.24),(.64,.3),(.6,.32),(.56,.27),(.46,-.16),(.02,-.3)],CHINA('#F7F5F0'),e); ware([(.525,-.1),(.585,.1),(.6,.1),(.535,-.1)],CHINA(band),e,ring=True); put(tube([V((.58,0,.14)),V((.88,0,.16)),V((.9,0,-.12)),V((.5,0,-.24))],[.07,.075,.075,.06],18),CHINA('#F7F5F0'),e); liquid((0,0,.17),.56,col,e)
    if foam: put(joined([torus((0,0,.185),.505,.02)]+[ball((cos(a)*r_,sin(a)*r_,.19),(w,w,.022)) for a,r_,w in ((2.2,.42,.055),(2.45,.36,.035),(2.0,.35,.03),(5.4,.43,.045),(5.65,.38,.03),(.5,.44,.03))]),glossy(foam,.25,.6,.4),e)
    return e
def i_kopi():
    q=random.Random(3); P=[]
    for i in range(120): a=i*2.4; r=1.25*math.sqrt((i%60+.5)/60); x,y=cos(a)*r*1.0,sin(a)*r*.7; P.append(rot((x,y,-.16+(.2 if i>=60 else 0)+.32*max(0,1-r/1.25)),(q.uniform(-40,40),q.uniform(-40,40),q.uniform(0,360)),1.18))
    beans([p for p in P if (p.translation-V((.55,-.1,0))).length>.62]); cup((.55,-.1,.32),.86,'#1C0B05','#C8322B')
def i_teh():
    e=empty((-.42,.16,.12),(0,0,0),1.0); body=mat('#149AA0',.14,coat=1,bump=0); trim=mat('#F2C14A',.25,.6,bump=0); ware([(.02,-.42),(.52,-.42),(.72,-.2),(.76,.05),(.66,.3),(.44,.44),(.02,.44)],body,e); ware([(.02,.43),(.42,.43),(.4,.5),(.2,.6),(.02,.62)],body,e); put(ball((0,0,.7),(.1,.1,.1)),trim,e)
    put(tube([V((-.62,-.1,-.05)),V((-.95,-.18,.08)),V((-1.02,-.22,.42)),V((-1.18,-.26,.52))],[.18,.13,.09,.075],20),body,e); put(tube([V((.3,.42,.3)),V((.2,.62,.9)),V((-.2,.62,.9)),V((-.35,.42,.3))],.055,22),trim,e)
    ware([(.735,-.12),(.765,.03),(.782,.03),(.75,-.12)],CHINA('#FFFFFF'),e,ring=True); cup((.78,-.34,.2),.78,'#C4551A','#149AA0')
def can(p,k,r=(0,0,0),to=None,openn=True):
    e=empty(p,r,k,to); ware([(.02,-.55),(.48,-.55),(.5,-.5),(.5,.5),(.48,.55),(.44,.55),(.43,.46),(.02,.46)],STEEL(),e); ware([(.49,-.44),(.515,-.42),(.515,.42),(.49,.44)],mat('#2F8FE0',.3,coat=.6,bump=0),e,ring=True); ware([(.505,-.14),(.526,-.12),(.526,.2),(.505,.22)],mat('#FFFFFF',.3,coat=.6,bump=0),e,ring=True)
    for i in range(12): a=2*pi*i/12; put(ball((cos(a)*.525,sin(a)*.525,.04),(.07,.07,.09)),mat('#E03A33',.3,coat=.6,bump=0),e)
    if openn:
        L=[ball((0,0,.5),(.44,.44,.1)),ball((0,0,.6),(.24,.24,.1)),tube([V((.2,-.36,.54)),V((.3,-.5,.5)),V((.31,-.54,.2)),V((.31,-.54,-.1))],[.12,.1,.08,.1],16)]; put(melt(L,None,None,.02,4,keep=True),glossy('#FFF8E6',.06,1,.4),e)
def i_milk(): can((-.62,.26,.24),1.0); can((.62,.02,.3),1.12)
def nest(c,R,cols,seed,to=None): curls_of(c,R,R*.7,26,cols,seed,.045,.042,to,(0,16),(240,420),(.35,.8))
def i_noodle():
    C=[('#FFE58A','#EDB93E'),('#FFDD70','#E2A62E')]
    for x,y,z,s in ((-.66,.3,-.2,1),(.62,.34,-.2,2),(.0,-.36,-.08,3)): nest((x,y,z),.74,C,s)
def wonton(M,to=None,cols=('#FFF3D8','#EBCB97'),fill='#F19A7C',seed=1):
    bm=bmesh.new(); N,K=72,26; g=[]
    for j in range(K+1):
        u=j/K; z=-.26+.68*u; r=.36*math.sqrt(max(0,1-((z+.0)/.27)**2)) if z<.12 else 0
        if z>=.1: w=(z-.1)/.42; r=.17+.17*w**1.2
        r=max(r,.02 if j==0 else .16 if z>-.1 else .05); ruf=max(0,(z-.02)/.5); row=[]
        for i in range(N): a=2*pi*i/N; f=1+ruf*(.2*sin(a*6+seed)+.12*sin(a*11+seed*2)); row.append(bm.verts.new((cos(a)*r*f,sin(a)*r*f,z+ruf*.06*sin(a*7+seed))))
        g.append(row)
    for a,b in zip(g,g[1:]):
        for i in range(N): bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
    bm.faces.new(g[0][::-1]); me=mesh_of(bm); tint(me,lambda co,k:mixc(cols[0],fill if co.z<.06 else cols[1],.25+.35*noise.noise(co*5+V((seed,0,0)))+(.42 if co.z<.0 else 0))); me.transform(M); o=put(me,vmat(.24,.6,.4),to); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.035; put(move(ball((0,0,.13),(.17,.17,.09)),M),glossy(cols[1],.3,.5,.4),to)
def i_wonton():
    for x,y,z,s,t in ((-.8,.4,.05,1,8),(.02,.46,.05,2,-6),(.82,.38,.05,3,10),(-.42,-.36,.14,4,-8),(.44,-.38,.14,5,8)): wonton(rot((x,y,z),(t,-t,s*40),1.22),seed=s)
CS=('#EE8068','#9A140C')
def cs(M,to=None,k=(.86,.6,.17)): slab(M,k,CS[0],CS[1],to,.09,.14,1,.15,.9)
def i_charsiu():
    me=melt([ball((-.95+i*.24,.5+.03*sin(i*2),-.02+.02*sin(i*3)),(.26,.27,.24)) for i in range(9)],None,None,.03,4,keep=True); tint(me,lambda co,k:mixc('#D02A1A','#5E0F08',.25+1.4*noise.noise(co*2.6)+max(0,.02-co.z)*.6)); put(me,vmat(.2,.6,.12))
    for i in range(6): cs(rot((-.98+i*.37,-.36+.03*(i%2),.0+.06),(0,-34,(-4,3)[i%2]),1.0),k=(.82,.95,.16))
def i_curry():
    b=bowl((0,0,.12),1.28,band='#C8322B'); liquid((0,0,.2),1.12,'#F28C1E',None,dots='#D93A12',n=30); curryleaf(rot((-.35,.12,.24),(0,0,-22),1),.62,n=3,k=.8); chili(rot((.35,-.35,.26),(0,0,25),.55)); 
    for x,y in ((.42,.4),(-.5,-.42),(.05,-.02)): put(ball((x,y,.22),(.13,.12,.04)),glossy('#FFE2A6',.1,.9,.3))
def puff(p,s,r,to=None,cut=False): cube(p,(s,s*.95,s*.8),r,to,cols=('#F7C667','#B8691C'),edge=.7) if not cut else slab(rot(p,r,1),(s,s*.95,s*.6),'#FFF1C4','#C07322',to,.08,.5,.1,.1,.6)
def i_taupok():
    for x,y,z,a in ((-.84,.42,.08,12),(-.02,.48,.08,-14),(.82,.42,.08,20),(-.8,-.38,.1,-18),(.02,-.32,.12,25),(.4,.06,.62,-30),(-.42,.08,.6,40)): puff((x,y,z),.74,(8*(a%3-1),6,a))
    puff((.84,-.4,.2),.78,(22,-8,-8),cut=True)
# ------------------------------------------------------------------- its dishes
def toasts(kaya=True,butter=False,z0=.12):
    for x,a in ((-.62,6),(.66,-8)):
        e=empty((x,.02,z0),(0,0,a),1.0)
        for i,z in enumerate((0,.4)): toastslice(rot((0,0,z),(0,0,0),1),e,True,(1.16,1.5,.2))
        me=melt([ball((sx*.24,sy*.3,.2),(.36,.36,.1)) for sx in (-1,0,1) for sy in (-2,-1,0,1,2)]+[ball((.0,-.74,.16),(.2,.1,.09)),ball((.3,-.75,.14),(.12,.08,.11)),ball((-.34,-.74,.17),(.14,.08,.07))],None,None,.03,2,keep=True); put(me,glossy('#8FA81E',.12,1,.25),e)
        if butter: box((.92,1.42,.15),(0,-.04,.62),glossy('#FFDE55',.14,.8,.4),e,.06,(0,0,3)); 
def d_toast(butter=False): plate('#2C8C5A'); toasts(True,butter)
def d_eggs():
    plate('#2C8C5A'); b=bowl((0,.02,.5),1.18,band='#2C8C5A'); put(melt([ball((-.42,.1,.44),(.6,.6,.16)),ball((.42,-.06,.45),(.6,.6,.16)),ball((0,.45,.42),(.4,.3,.12)),ball((0,-.5,.42),(.4,.3,.12))],None,None,.03,4,keep=True),glossy('#FFFDF2',.07,1,.5))
    for x,y in ((-.4,.12),(.42,-.06)): put(ball((x,y,.58),(.34,.34,.2)),glossy('#FF9A0E',.05,1,.3))
    put(tube([V((-.75,-.42,.58)),V((-.3,-.3,.6)),V((.1,.3,.6)),V((.6,.44,.58))],[.03,.05,.045,.03],20,.4),glossy('#3A1608',.05,1,.05)); q=random.Random(3); put(joined([ball((q.uniform(-.75,.75),q.uniform(-.55,.55),.7),(.018,.018,.014)) for _ in range(46)]),mat('#3B2A20',.7)); spoon((1.18,-.72,.34),28,1.05,m=CHINA('#F4F4F8'),ry=-4)
def choy(M,to=None,l=1.0): 
    put(move(tube([V((0,0,0)),V((l*.35,.02,.04)),V((l*.6,0,.03))],[.07,.06,.05],10,.7),M),glossy('#B9E07A',.2,.7,.25),to)
    for a,s in ((-14,1),(16,.9)): blade(M@rot((l*.5,0,.03),(0,-6,a),1),l*.72*s,l*.34*s,to,('#1F7A2C','#5DB545'),.16,.1,.2,a)
def d_wantan():
    plate('#D92B2B'); R,h=1.4,.5; curls_of(C0,R,h,50,[('#F3B94E','#C27A1F'),('#E9A63C','#AE6414')],4,.046,.042,None,(0,18),(200,340),(.25,.6))
    for i in range(4): cs(rot(at_heap(C0,R,h,-.42+i*.19,.4-.03*i,.16),(-10,-26,-14),1),k=(.66,.84,.15))
    for x,y,s in ((.62,.12,1),(.36,-.42,2),(-.2,-.5,3)): wonton(rot(at_heap(C0,R,h,x,y,.2),(8,-4,s*70),1.05),seed=s)
    for x,y,a in ((-.88,-.3,140),(-.8,-.14,160)): choy(rot(at_heap(C0,R,h,x*.8+.3,y,.1),(0,0,a),1),l=.9)
    for i in range(7): a=i*2.1; r=.7; ringo(at_heap(C0,R,h,cos(a)*r,sin(a)*r,.09),1.1,(30,10,a*50))
def soupbowl(c,band,liq,dots=None,k=1.62): bowl((0,0,.34),k,c,band=band); liquid((0,0,.44),k*.86,liq,None,dots=dots)
def d_currymee(charsiu=False):
    soupbowl('#F4F4F8','#D92B2B','#F08A1C','#D8380F'); curls_of((0,-.05,.3),1.18,.42,34,[('#FFE07A','#EDB02E'),('#FFD65E','#E09F22')],5,.052,.048,None,(0,18),(200,340),(.3,.66))
    for x,y,a in ((-.74,.2,20),(-.36,.62,-18),(-.3,.18,40)): puff((x,y,.98 if x>-.35 else .86),.52,(12,6,a))
    if charsiu:
        for i in range(4): cs(rot((.2+i*.21,.52-.13*i,1.0),(-6,-26,-30),1),k=(.62,.78,.14))
    else: puff((.5,.42,.92),.54,(6,14,-34)); puff((.84,.02,.84),.46,(6,14,10))
    curryleaf(rot((-.62,-.42,.98),(0,0,18),1),.7,n=3,k=1.0); chili(rot((.36,-.56,.94),(0,0,12),.6))
    for x,y in ((-.1,.2),(.62,.02),(-.82,-.1)): put(ball((x,y,.8),(.12,.11,.05)),glossy('#F9C24A',.2,.7,.3))
def saucer(rim): ware([(.02,-.14),(.7,-.14),(1.05,-.05),(1.36,.12),(1.4,.17),(1.34,.19),(1.05,.05),(.8,-.02),(.02,-.03)],CHINA('#F7F5F0')); ware([(1.32,.15),(1.36,.1),(1.43,.12),(1.45,.17),(1.42,.215),(1.35,.21)],CHINA(rim),ring=True)
def d_kopi(o=False): saucer('#2C8C5A'); cup((-.06,.04,.78),1.7,'#A0602C' if not o else '#1E0C05','#2C8C5A',foam='#D9A66A' if not o else None); spoon((.52,-1.0,.16),12,.78,ry=-3)
def glassm(c='#FFFFFF'):
    k=('glass',c)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('glass'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; tr=nt.nodes.new('ShaderNodeBsdfTransparent'); mix=nt.nodes.new('ShaderNodeMixShader'); lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35; out=nt.nodes['Material Output']; b.inputs['Base Color'].default_value=lin('#E9F4FA'); b.inputs['Roughness'].default_value=.05; b.inputs['Coat Weight'].default_value=1
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value=.1; r.inputs[4].default_value=.75; nt.links.new(lw.outputs['Facing'],r.inputs[0]); nt.links.new(r.outputs[0],mix.inputs[0]); nt.links.new(tr.outputs[0],mix.inputs[1]); nt.links.new(b.outputs[0],mix.inputs[2]); nt.links.new(mix.outputs[0],out.inputs[0]); MATS[k]=m; return m
def mug(layers,foam,p=(0,0,.72),k=1.5,to=None,handle=True):
    """A thick glass: layers = [(from, to, colour)] of its height 0..1. The drink is the body; the glass shows as foot, rim and handle."""
    e=empty(p,(0,0,0),k,to); R=.6; z=lambda u:-.5+1.0*u; G=mat('#D6E8F2',.05,coat=1,sss=.2,bump=0); ware([(.02,-.6),(.55,-.6),(R,-.54),(R,-.49),(.02,-.49)],G,e); ware([(R-.07,z(layers[-1][1])-.02),(R,z(layers[-1][1])-.02),(R+.02,.52),(R-.02,.55),(R-.07,.5)],G,e,ring=True)
    n=len(layers)
    for i,(a,b,c) in enumerate(layers): ware([(.02,z(a)),(R-.005,z(a)),(R+.002,z(b)),(.02,z(b))],mat(c,.05,coat=1,sss=.12,bump=0),e)
    for x in (-.42,): put(tube([V((x,-.455,-.36)),V((x-.005,-.46,.0)),V((x,-.455,.24))],[.012,.03,.012],12,.4),glowing('#FFFFFF',.9),e)
    if handle: put(tube([V((R-.02,0,.28)),V((R+.34,0,.28)),V((R+.36,0,-.26)),V((R-.02,0,-.3))],[.08,.085,.085,.075],20),G,e)
    if foam: top=z(layers[-1][1]); q=random.Random(5); L=[ball((0,0,top+.03),(R-.08,R-.08,.09))]+[ball((cos(i*2.4)*(R-.16)*math.sqrt(i/30),sin(i*2.4)*(R-.16)*math.sqrt(i/30),top+.09),(q.uniform(.06,.11),)*2+(.05,)) for i in range(30)]; put(melt(L,None,None,.018,2,keep=True),glossy(foam,.25,.6,.4),e)
    return e
def d_teh(): saucer('#E05A2B'); mug([(0,.84,'#C97B3C')],'#F6DDB0',(-.08,.04,.92),1.55)
def d_cham(): saucer('#7440C4'); mug([(0,.36,'#5C2C14'),(.36,.82,'#A8683A')],'#E8C79A',(-.08,.04,.92),1.55)
def shoot(name,out,px=448,samples=40):
    ing=name.startswith('i_'); fresh(px,px if not ing else int(px*.86),samples,('#A99A9C','#FFFFFF',.62),True); area((-3.2,-2.6,6),(0,0,0),2.6,330,'#FFF1DE'); area((4,2.5,4.5),(0,0,0),3,190,'#FFDDBB'); area((0,-6,2),(0,0,.3),3,55)
    if ing: steel()
    base,_,mod=name.partition(':'); f=globals()[base]; f(True) if mod else f()
    camera((0,0,.1 if not ing else .06),16,54 if not ing else 52,0,3.5 if not ing else 2.95); done(os.path.join(out,name.replace(':','_')+'.png')); print('DONE',name,flush=True)
# =================================================================== under the zinc roof
def i_rice(): ware([(.02,-.32),(.9,-.32),(1.1,-.1),(1.2,.18),(1.24,.22),(1.18,.25),(1.1,.15),(.02,-.05)],mat('#2E6FD0',.2,coat=.8,bump=0),None,2,1.12,.86); e=empty((0,0,.12),(0,0,0),(1.0,.76,1)); rice((0,0,0),1.2,.72,900,to=e,size=.16)
def kk(M,l,to=None,seed=1,leaves=3):
    """A stalk of water spinach: a hollow stem, long pointed leaves at its end."""
    q=random.Random(seed); P=[V((0,0,0)),V((l*.4,q.uniform(-.05,.05),.04)),V((l*.8,q.uniform(-.06,.06),.03))]; put(move(tube(P,[.062,.055,.035],14),M),glossy('#A9D65C',.2,.7,.3),to)
    for i in range(leaves): u=(.52,.78,.8,.66)[i]; blade(M@rot((l*u,0,.05),(0,-10,(38,-6,-44,60)[i]+q.uniform(-10,10)),1),l*.52,l*.17,to,('#177A2B','#4DB23C'),.18,.05,.35,seed*3+i)
def i_kangkung():
    q=random.Random(5)
    for i in range(11): kk(rot((-1.18+q.uniform(-.1,.1),lerp(-.62,.62,(i%6)/5)+.05*(i//6),-.12+.24*(i//6)),(0,-4,q.uniform(-7,7)),1),1.85,seed=i+1)
def nugget(p,k,q,to=None,cols=('#F4B65C','#A9581C')):
    me=melt([ball(V(p)+V((q.uniform(-.2,.2),q.uniform(-.16,.16),q.uniform(-.1,.12)))*k,k*q.uniform(.2,.3)) for _ in range(7)],None,None,.028*k,2,keep=True); o=V((q.uniform(0,40),0,0))
    for v in me.vertices: v.co+=v.normal*k*.03*noise.noise(v.co*9/k+o)
    tint(me,lambda co,i:mixc(*cols,.42+1.3*noise.noise(co*3.4/k+o))); put(me,vmat(.4,.35,.2),to)
def i_pork():
    q=random.Random(8)
    for x,y,z in ((-.86,.42,.04),(-.02,.5,.04),(.84,.42,.04),(-.84,-.34,.08),(.0,-.38,.1),(.86,-.36,.08),(-.42,.08,.46),(.44,.1,.46),(.0,-.02,.74)): nugget((x,y,z),1.3,q)
def pine(p,k,r,to=None,cols=('#FFDF45','#F2A516')):
    """A wedge of pineapple: fibres run out from the point."""
    bm=bmesh.new(); n=9; A=[(0,0)]+[(cos(rad(lerp(-32,32,i/(n-1)))),sin(rad(lerp(-32,32,i/(n-1))))) for i in range(n)]; lo=[bm.verts.new((x-.5,y,-.17)) for x,y in A]; hi=[bm.verts.new((x-.5,y,.17)) for x,y in A]; m=len(A); bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(m): bm.faces.new((lo[i],lo[(i+1)%m],hi[(i+1)%m],hi[i]))
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.045,segments=3,affect='EDGES'); bmesh.ops.triangulate(bm,faces=bm.faces[:]); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.16],cuts=3,use_grid_fill=True); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=mesh_of(bm)
    tint(me,lambda co,i:mixc(*cols,.3+.45*sin(math.atan2(co.y,co.x+.5)*46)*.5+max(0,co.x-.38)*4+.4*noise.noise(co*5))); me.transform(rot(p,r,k)); put(me,vmat(.18,.8,.3),to)
def pepper(p,k,r,to=None,c=('#2FA035','#79CB3F')):
    bm=bmesh.new(); N=10; g=[[bm.verts.new((i/N*2-1,(j/N*2-1)*.8,.28*(1-(i/N*2-1)**2)+.1*(1-(j/N*2-1)**2))) for j in range(N+1)] for i in range(N+1)]
    for i in range(N):
        for j in range(N): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
    for v in bm.verts: u=max(abs(v.co.x),abs(v.co.y)/.8); s_=math.hypot(v.co.x,v.co.y/.8); f=1-.16*max(0,s_-1)/.42; v.co.x*=f; v.co.y*=f
    me=mesh_of(bm); tint(me,lambda co,i:mixc(*c,.3+.6*noise.noise(co*2))); me.transform(rot(p,r,k)); o=put(me,vmat(.12,.9,.15),to); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.13*k; d=o.modifiers.new('b','BEVEL'); d.width=.05*k; d.segments=3
def i_pineapple():
    for x,y,z,a,t in ((-.92,.36,.06,20,8),(-.26,.52,.08,150,-8),(-.9,-.34,.12,-30,10),(-.2,-.36,.12,200,-6),(-.52,.06,.42,80,10)): pine((x,y,z),.98,(t,-t,a))
    for x,y,z,a,c in ((.52,.46,.08,20,0),(1.04,.34,.1,-30,0),(.5,-.2,.16,60,0),(1.02,-.42,.12,10,0),(.78,.06,.44,-15,1)): pepper((x,y,z),.44,(10,-14,a),c=('#2FA035','#79CB3F') if not c else ('#E3271B','#FF6A3A'))
def tomato(p,k,r,to=None):
    M=rot(p,r,k); put(move(cut(ball((0,0,0),(.5,.5,.45)),V((0,0,.02)),V((0,0,-1))),M),glossy('#E02A1C',.1,1,.2),to); put(move(ball((0,0,.02),(.47,.47,.03)),M),glossy('#F4573F',.12,.9,.3),to)
    for i in range(5): a=2*pi*i/5; put(move(ball((cos(a)*.26,sin(a)*.26,.045),(.13,.09,.02),(0,0,math.degrees(a)+90)),M),glossy('#FFB04A',.1,1,.3),to)
def i_sweetsour():
    bowl((-.26,.06,.16),1.12,band='#FFC832'); me=melt([ball((-.26,.06,.24),(.95,.95,.1))]+[ball((-.26+cos(a)*r,.06+sin(a)*r,.33),(w,w*.8,.05)) for a,r,w in ((.4,.4,.3),(2.2,.5,.26),(3.9,.42,.3),(5.2,.55,.22))],None,None,.03,8,keep=True); put(me,glossy('#EE3E1C',.03,1,.25)); spoon((-.42,-.02,.42),28,1.15,ry=-20); put(ball((-.42,-.02,.44),(.2,.15,.05)),glossy('#F2542C',.03,1,.25))
    tomato((.98,-.42,.12),.86,(0,-14,10)); tomato((1.02,.34,.16),.72,(18,-22,60))
def rib(p,k,r,to=None,cooked=False):
    M=rot(p,r,k); q=random.Random(int(p[0]*91)+3); c=('#F0808A','#C23A48') if not cooked else ('#B5673A','#6A3318'); f='#FFE0D2' if not cooked else '#E0A878'
    me=melt([ball((-.3+i*.15,.03*sin(i*2.2),.02*sin(i*3)),(.2,.3+.03*sin(i*1.7),.24)) for i in range(5)],None,None,.03,4,keep=True); tint(me,lambda co,i:mixc(c[0],c[1],.35+1.2*noise.noise(co*3+V((p[0]*4,0,0)))) if abs(sin(co.z*13+co.x*2))>.22 else mixc(f,c[0],.3)); put(move(me,M),vmat(.2,.8,.3),to)
    for s in (-1,1): put(move(melt([tube([V((s*.3,0,.02)),V((s*.62,0,.03))],[.1,.1],10),ball((s*.64,.06,.03),.1),ball((s*.64,-.06,.03),.1)],None,None,.02,3,keep=True),M),glossy('#FFF3E0',.3,.5,.3),to)
def i_ribs():
    for x,y,z,a in ((-.6,.42,.06,8),(.64,.42,.06,-10),(-.62,-.36,.1,-8),(.62,-.38,.1,12),(.0,.04,.46,4)): rib((x,y,z),1.0,(4,0,a))
def i_herbs():
    bowl((-.5,.14,.18),1.0,band='#8A5A2B'); liquid((-.5,.14,.24),.86,'#3A1A0A',None,rough=.03); staranise(rot((-.62,.02,.28),(0,0,10),1.05),1)
    for x,y in ((-.25,.36),(-.3,-.06),(-.75,.42),(-.12,.14)): goji((x,y,.3),1.3,None,x*200)
    garlic(rot((.72,.4,.06),(12,6,0),1.15)); garlic(rot((1.12,.02,.02),(-14,10,40),.9))
    for y,a in ((-.5,8),(-.3,-10)): put(tube([V((.2,y,-.02)),V((.62,y+.02,.06)),V((1.22,y+a*.012,.04))],.1,12),glossy('#9A5423',.45,.2,.05)); put(tube([V((.2,y,.03)),V((.62,y+.02,.13)),V((1.22,y+a*.012,.1))],.045,10),glossy('#6A3312',.5,.1,.05))
    staranise(rot((.42,-.78,.12),(0,0,30),1.1),1)
    for x,y in ((.9,-.72),(1.12,-.66),(.76,-.84),(-.1,-.78),(-.36,-.86)): goji((x,y,-.05),1.4,None,x*140)
def fishbody(M,to=None,cooked=False,k=1):
    """A whole fish on its side, its head at -x."""
    n=46; P=[];W=[];H=[]
    for i in range(n): u=i/(n-1); P.append(V((lerp(-1.18,.86,u),0,0))); f=(sin(pi*min(1,u*.93+.045))**.72); W.append(.46*f*(1-.12*u)+.03); H.append(.2*f+.03)
    me=sweep(P,W,H,[V((0,0,1))]*n,2.1,28); c=('#EAF3F3','#2C8E95','#125059') if not cooked else ('#F6EAD6','#9A9C8E','#4B4A44')
    def col(co,i):
        y=co.y/.46; t=max(0,min(1,(y+.35)/1.1)); sc=.16*sin(co.x*30+(1 if int((y+2)*11)%2 else 0)*pi)*sin((y+2)*34) if co.x>-.72 else 0; a=mixc(c[0],c[1],t*1.15+sc); return a if t<.86 else mixc(c[1],c[2],(t-.86)*7)
    tint(me,col); put(move(me,M),vmat(.16,.9,.2),to); d=c[1] if not cooked else '#8E9084'
    blade(M@rot((.78,.0,0),(0,0,34),1),.62,.36,to,(d,c[0]),.02,0,.05,3); blade(M@rot((.78,.0,0),(0,0,-34),1),.62,.36,to,(d,c[0]),.02,0,.05,4); blade(M@rot((-.42,.34,.02),(0,0,24),1),1.0,.3,to,(c[2],d),.02,0,.05,5); blade(M@rot((-.36,-.04,.2),(0,-16,-16),1),.42,.24,to,(d,c[0]),.05,0,.05,6)
    put(move(tube([V((-.7,.36,.09)),V((-.62,.1,.185)),V((-.68,-.3,.12))],.018,14),M),glossy(c[2],.3),to)
    put(move(ball((-.92,.09,.14),(.105,.105,.06)),M),glossy('#FFFFFF' if not cooked else '#FFFDF5',.06,1,.2),to); put(move(ball((-.93,.09,.185),(.055,.055,.03)),M),mat('#15151C' if not cooked else '#B9B4AA',.05,coat=1),to); put(move(tube([V((-1.2,-.06,.04)),V((-1.08,-.1,.1)),V((-.98,-.08,.13))],.016,8),M),glossy('#7A3A34',.3),to)
def i_fish(): fishbody(rot((.02,.24,.14),(0,0,-7),1.12)); fishbody(rot((.12,-.44,.26),(-6,0,-3),1.1))
def shreds(c,R,h,n,cols,seed=1,r=.028,l=.5,to=None):
    q=random.Random(seed); A=[[] for _ in cols]
    for i in range(n): a=i*2.4; d=R*math.sqrt((i%40+.5)/40); p=V(c)+V((cos(a)*d,sin(a)*d,h*(i/n)*(1-(d/R)**2*.7))); A[i%len(cols)].append(move(tube([V((-l/2,0,0)),V((0,q.uniform(-.09,.09),.05)),V((l/2,0,0))],r,8,.7,True,8),rot(p,(q.uniform(-16,16),q.uniform(-16,16),q.uniform(0,180)),1)))
    for L,c_ in zip(A,cols): put(joined(L),glossy(c_,.2,.7,.25),to)
def i_ginger():
    L=[ball((0,0,0),(.42,.26,.2)),ball((.36,.14,.02),(.28,.2,.17)),ball((-.36,-.1,.0),(.26,.2,.17)),ball((.1,.3,.04),(.17,.24,.15)),ball((.6,.3,.04),(.17,.14,.13)),ball((-.2,-.34,.02),(.15,.2,.14)),ball((-.58,.04,.03),(.16,.14,.13))]; me=melt(L,None,None,.026,4,keep=True); tint(me,lambda co,k:mixc('#F0CD8C','#B8813A',.3+.35*sin(co.x*26)*.5+.9*noise.noise(co*3))); me.transform(rot((-.66,.3,.14),(0,0,-8),1.14)); put(me,vmat(.45,.2,.25)); put(move(ball((.74,.36,.05),(.03,.11,.1)),rot((-.66,.3,.14),(0,0,-8),1.14)),glossy('#FFE680',.25,.5,.3))
    shreds((-.62,-.52,.0),.5,.26,60,['#FFE27A','#F7CE4E'],3,.034,.46)
    q=random.Random(2)
    for i in range(16): scallion(rot((.72+q.uniform(-.03,.03),lerp(-.62,.62,(i%8)/7),-.14+.2*(i//8)),(0,q.uniform(-3,3),q.uniform(-8,8)),1),1.15,.08)
    for i in range(6): y=lerp(-.56,.56,i/5); put(tube([V((.12,y,-.02)),V((.3,y,.02))],[.085,.08],6),glossy('#FBFBEF',.2,.7,.4))
# ------------------------------------------------------------------- its dishes
def d_friedrice(prawn_=False):
    plate('#1F46D8'); rice((0,0,.06),1.36,.74,1100,('#FFEFB8','#FFD070'),size=.13); q=random.Random(4); R,h=1.36,.74
    for i in range(13): a=i*2.4+.4; d=.9*math.sqrt((i+.5)/13); eggbit(V((cos(a)*d*R,sin(a)*d*R,.06+heap(R,h)(cos(a)*d*R,sin(a)*d*R)+.05)),.17,q)
    for i in range(26): a=i*2.4; d=.92*math.sqrt((i+.5)/26); x,y=cos(a)*d*R,sin(a)*d*R; ringo((x,y,.13+heap(R,h)(x,y)),1.15,(q.uniform(-50,50),q.uniform(-50,50),0)) if i%3 else put(ball((x,y,.13+heap(R,h)(x,y)),(.07,.07,.06)),glossy('#F27E22',.2,.7,.2))
    if prawn_:
        for x,y,a,s in ((-.34,.02,30,.98),(.36,.1,200,.95),(.02,-.46,100,.9)): shrimp(rot((x*R,y*R,heap(R,h)(x*R,y*R)+.3),lean(x,y,a),s))
def d_kangkung():
    plate('#F2A313'); q=random.Random(7); put(ball((0,0,.12),(1.15,1.0,.34)),glossy('#1C7A2C',.3,.5,.1))
    for i in range(22):
        a=(18,-24,196,152,40,-46,172,214,4,96,-88)[i%11]+q.uniform(-10,10); o=q.uniform(-.62,.62); d=V((cos(rad(a)),sin(rad(a)),0)); n=V((-d.y,d.x,0)); p=-d*q.uniform(.75,1.1)+n*o; kk(rot((p.x,p.y*.9,.2+.022*i+.1*(1-abs(o))),(0,q.uniform(-8,2),a),1.12),1.5,seed=i+20,leaves=3)
    for i in range(18): a=i*2.4; d=1.0*math.sqrt((i+.5)/18); put(melt([ball((cos(a)*d+q.uniform(-.08,.08),sin(a)*d+q.uniform(-.08,.08),.82-.3*d*d+.02*(i%3)),q.uniform(.05,.09)) for _ in range(4)],None,None,.018,2,keep=True),glossy('#D92412',.1,1,.15))
    for x,y,a in ((-.4,.4,20),(.56,-.2,70),(-.2,-.5,130),(.3,.5,10)): chiliring((x,y,.86),1.7,(18,10,a))
def glazed(col,n,R,seed=2,z=.1,r=.2):
    q=random.Random(seed); put(melt([ball((cos(i*2.4)*R*math.sqrt((i+.5)/n),sin(i*2.4)*R*math.sqrt((i+.5)/n),z),(r*q.uniform(.9,1.6),r*q.uniform(.9,1.5),.07)) for i in range(n)],None,None,.03,5,keep=True),glossy(col,.04,1,.25))
def d_gulurou():
    plate('#F2A313'); glazed('#EE4A1E',26,1.2,2,.1,.24); q=random.Random(6)
    for x,y,z in ((-.62,.5,.36),(.1,.7,.34),(.72,.3,.36),(-.8,-.18,.36),(.62,-.46,.36),(-.12,-.66,.36),(-.22,.1,.74),(.32,.06,.76)): nugget((x,y,z),1.06,q,cols=('#FF7A34','#D1300F'))
    for x,y,z,a in ((-.3,.58,.66,40),(.46,.62,.62,150),(-.62,.16,.7,-60),(.2,-.36,.78,20),(.94,-.08,.5,100)): pine((x,y,z),.66,(14,-10,a))
    for x,y,z,a,c in ((-.5,-.46,.62,20,0),(.02,.36,.98,-30,0),(.58,-.12,.76,60,0),(-.96,.3,.42,10,0),(.36,-.76,.46,-20,1)): pepper((x,y,z),.28,(14,-16,a),c=('#2FA035','#79CB3F') if not c else ('#E3271B','#FF6A3A'))
def d_sambalprawn():
    plate('#12927F'); glazed('#D3200F',26,1.2,4,.1,.24); q=random.Random(3)
    for x,y,z,a in ((-.62,.42,.34,30),(.12,.68,.34,190),(.74,.2,.34,250),(-.6,-.42,.36,120),(.16,-.56,.38,10),(.02,.1,.68,70),(.6,-.5,.36,300)): shrimp(rot((x,y,z),(6,-6,a),1.02))
    for i in range(26): a=i*2.4; d=1.08*math.sqrt((i+.5)/26); put(melt([ball((cos(a)*d+q.uniform(-.09,.09),sin(a)*d+q.uniform(-.09,.09),.48+.32*(1-d)+q.uniform(0,.08)),q.uniform(.05,.1)) for _ in range(5)],None,None,.018,2,keep=True),glossy('#E02814',.06,1,.2))
    curryleaf(rot((-.2,-.12,1.04),(0,0,30),1),.6,n=3,k=.9); 
    for x,y in ((.5,.3),(-.42,.62)): chiliring((x,y,.86),1.5,(20,10,30))
def clay_pot(k=1.0,to=None,liq='#4A2210',ears=True):
    e=empty((0,0,.36),(0,0,0),k,to); out=mat('#B5713C',.55,coat=.15,bump=.03); inn=mat('#4A2817',.18,coat=.9,bump=0); ware([(.02,-.62),(.86,-.62),(1.2,-.34),(1.42,.1),(1.46,.24),(1.4,.3),(1.32,.28),(1.24,.1),(.02,-.1)],out,e); ware([(1.3,.29),(1.41,.33),(1.5,.27),(1.46,.18),(1.38,.24)],inn,e,ring=True); ware([(.02,.0),(1.27,.0),(1.33,.27),(1.31,.28),(1.24,.03),(.02,.02)],inn,e,ring=True)
    if ears:
        for s in (-1,1): put(tube([V((s*1.38,-.3,.12)),V((s*1.76,-.22,.2)),V((s*1.76,.22,.2)),V((s*1.38,.3,.12))],.1,18),out,e)
    if liq: liquid((0,0,.12),1.29,liq,e,rough=.03)
    return e
def bkt_top(z):
    for x,y,a in ((-.5,.34,20),(.42,.46,-24),(-.1,-.3,6),(.74,-.2,60)): rib((x,y,z+.16),.8,(4,0,a),cooked=True)
    garlic(rot((-.78,-.3,z+.14),(14,8,0),.8),c='#F3D9B0'); 
    for x,y,a in ((.3,-.74,20),(-.3,.86,-14)): puff((x,y,z+.12),.4,(10,8,a))
    staranise(rot((.16,.1,z+.32),(8,6,10),.8),1)
    for x,y in ((-.86,.2),(.06,.86),(.92,.24),(-.42,-.72),(.72,-.6),(-.12,.2)): goji((x,y,z+.08),1.2,None,x*180)
    for x,y,a in ((-.16,.52,40),(.5,.06,-20)): blade(rot((x,y,z+.38),(0,-6,a),1),.4,.17,None,('#2C9A35','#66C046'),.1,.05,.2,a)
def d_bkt(): e=empty((0,0,0),(0,0,0),.9); clay_pot(1.0,e); bkt_top(.42)
def oval(rim,c='#F2F3F8'): plate(rim,c,1.0,.74)
def d_steamfish():
    e=empty((0,0,0),(0,0,0),(1.0,1,1)); ware([(.02,-.12),(.85,-.12),(1.25,-.03),(1.58,.2),(1.62,.27),(1.55,.29),(1.25,.1),(.92,.02),(.02,.01)],CHINA('#F2F3F8'),None,2,1.03,.82); ware([(1.52,.262),(1.57,.2),(1.66,.2),(1.7,.26),(1.67,.325),(1.57,.325),(1.52,.29)],CHINA('#1F46D8'),None,2,1.03,.82,ring=True); liquid((0,0,.1),1.24,'#6B3515',None,1.03,.8,.03)
    fishbody(rot((.0,.02,.3),(0,0,-6),1.2),cooked=True); shreds((.12,.02,.62),.62,.2,46,['#FFE27A','#F7CE4E'],5,.032,.5); shreds((.1,.05,.7),.6,.2,40,['#3FA83A','#86CC4E'],8,.034,.56); shreds((.05,.0,.8),.4,.12,14,['#E3271B'],9,.034,.5); parsley((-.36,.28,.86),.62)
# =================================================================== the banquet hall
def i_curryleaf():
    curryleaf(rot((-1.2,.42,.0),(0,-4,-6),1),1.9,n=7,k=1.5); curryleaf(rot((-1.15,-.5,.06),(0,-4,10),1),1.9,n=7,k=1.5); curryleaf(rot((-1.05,-.06,.3),(0,-2,2),1),1.8,n=7,k=1.6)
def crab(M,to=None,cooked=False):
    """A mud crab, its claws toward the cook."""
    c=('#8FB2A6','#4A716C','#E59A58') if not cooked else ('#FF8A3C','#D63D14','#FFC07A'); me=melt([ball((0,0,.06),(.62,.44,.26)),ball((-.34,-.06,.04),(.3,.3,.2)),ball((.34,-.06,.04),(.3,.3,.2)),ball((0,-.2,.08),(.4,.24,.2))],None,None,.03,3,keep=True)
    tint(me,lambda co,i:mixc(c[0],c[1],.3+1.3*noise.noise(co*3.2)+max(0,.02-co.z)*2)); put(move(me,M),vmat(.18,.85,.08),to)
    for sx in (-1,1):
        for i in range(5): put(move(ball((sx*(.12+.11*i),-.36+.05*i+.02*i*i*.5,.1),(.04,.06,.04)),M),glossy(c[1],.25),to)
        put(move(ball((sx*.12,-.42,.18),.06),M),glossy('#1C1C22',.06,1),to); put(move(tube([V((sx*.12,-.34,.12)),V((sx*.12,-.42,.17))],.03,5),M),glossy(c[1],.3),to)
        arm=[V((sx*.5,-.16,.04)),V((sx*.84,-.28,.08)),V((sx*.8,-.56,.1))]; put(move(tube(arm,[.12,.13,.12],14),M),glossy(c[0],.2,.8,.08),to)
        claw=melt([ball((sx*.72,-.74,.12),(.2,.24,.16)),ball((sx*.62,-.92,.12),(.09,.18,.08),(0,0,sx*24))],None,None,.022,3,keep=True); tint(claw,lambda co,i:mixc(c[0],c[2],(-.72-co.y)*4)); put(move(claw,M),vmat(.16,.9,.08),to); put(move(tube([V((sx*.8,-.82,.12)),V((sx*.8,-.98,.13)),V((sx*.68,-1.08,.13))],[.08,.065,.02],10),M),glossy(c[2],.2),to)
        for i in range(4): a=rad((12,34,58,82)[i]); b=V((sx*cos(a)*.5,sin(a)*.34,.02)); d=V((sx*cos(a),sin(a)*.9,0)); put(move(tube([b,b+d*.34+V((0,0,.12)),b+d*.6+V((0,0,-.06))],[.07,.06,.015],12),M),glossy(c[0] if i%2 else c[2],.25),to)
def i_crab(): crab(rot((-.0,.3,.2),(16,0,0),1.24))
def i_kamheong():
    bowl((-.24,.06,.16),1.14,band='#F0B429'); q=random.Random(6); me=melt([ball((-.24,.06,.24),(.96,.96,.24))]+[ball((-.24+cos(i*2.4)*.86*math.sqrt(i/80),.06+sin(i*2.4)*.86*math.sqrt(i/80),.3+.2*(1-i/80)+q.uniform(-.02,.04)),q.uniform(.09,.16)) for i in range(80)],None,None,.03,2,keep=True); tint(me,lambda co,k:mixc('#A8581C','#4A200A',.4+1.4*noise.noise(co*3.6))); put(me,vmat(.12,.9,.12))
    for x,y,a in ((-.5,.3,20),(.1,-.22,80),(-.1,.44,140)): chiliring((x,y,.56),1.7,(14,8,a))
    curryleaf(rot((-.62,-.2,.56),(0,0,14),1),.6,n=3,k=1.0); chili(rot((1.0,-.36,.08),(0,0,64),.95)); chili(rot((.98,.4,.08),(0,0,40),.8)); garlic(rot((1.12,.02,-.02),(10,6,0),.6))
def duckbody(M,to=None,cooked=False):
    c=('#FBE3C8','#EDB58E') if not cooked else ('#C4541A','#5E1E08'); L=[ball((0,0,0),(.86,.56,.44)),ball((-.45,0,.04),(.5,.5,.4)),ball((.62,0,.02),(.34,.34,.26))]
    for s in (-1,1): L+=[ball((.36,s*.42,-.02),(.4,.22,.24),(0,0,s*-24)),tube([V((.6,s*.5,.0)),V((.98,s*.4,.04))],[.13,.075],8)]
    me=melt(L,None,None,.03,4,keep=True); tint(me,lambda co,i:mixc(*c,.35+1.1*noise.noise(co*2.4)+(.3 if co.z<-.1 else 0)+max(0,abs(co.y)-.4)*.8)); put(move(me,M),vmat(.12 if cooked else .3,.95 if cooked else .5,.25),to)
    for s in (-1,1): put(move(melt([ball((-.2,s*.52,.06),(.36,.12,.18),(0,0,s*10)),ball((.12,s*.56,.02),(.2,.09,.11),(0,0,s*-16))],None,None,.025,3,keep=True),M),glossy(c[0] if not cooked else '#A53E10',.2 if cooked else .35,.8,.25),to); put(move(ball((1.02,s*.38,.04),(.08,.1,.08)),M),glossy('#FFF3E0',.3,.6,.2),to)
    neck=[V((-.8,0,.1)),V((-1.12,.08,.2)),V((-1.24,.36,.22)),V((-1.02,.56,.2))]; put(move(tube(neck,[.2,.15,.13,.13],24),M),glossy(c[0] if not cooked else '#B24612',.2 if cooked else .35,.8,.25),to); put(move(ball((-.92,.62,.2),(.2,.15,.15),(0,0,20)),M),glossy(c[0] if not cooked else '#A53E10',.2 if cooked else .35,.8,.25),to); put(move(ball((-.68,.68,.17),(.17,.08,.045),(0,0,16)),M),glossy('#F5A02A' if not cooked else '#7A3410',.25,.8,.1),to); put(move(ball((-.88,.6,.33),(.03,.03,.02)),M),mat('#1B1B20',.1,coat=1),to)
def i_duck(): duckbody(rot((.12,-.12,.2),(0,0,-6),1.08))
def strip(M,to=None,cooked=False,seed=1):
    n=40; P=[V((lerp(-1.1,1.1,i/(n-1)),.05*sin(i*.24+seed),.03*sin(i*.4+seed))) for i in range(n)]; me=sweep(P,rounded([.25+.03*sin(i*.5+seed) for i in range(n)],n,4),rounded([.2]*n,n,4),[V((0,0,1))]*n,2.6,24)
    def col(co,i):
        w=noise.noise(V((co.x*1.4,co.y*7,seed))); f=max(0,1-abs(sin(co.y*15+w*3+co.x*1.2))*2.4)
        return mixc('#E0525A','#FFE3DA',f*.95+.2*noise.noise(co*5)) if not cooked else mixc('#C8241A','#4E0C06',.3+1.2*noise.noise(co*2.8+V((seed*3,0,0)))+max(0,abs(co.x)-.85)*1.6)
    tint(me,col); put(move(me,M),vmat(.22 if not cooked else .12,.8,.3 if not cooked else .12),to)
def i_porkstrip():
    for i,(y,z,a) in enumerate(((.6,.04,3),(.08,.06,-2),(-.46,.08,2),(.32,.4,-5),(-.2,.42,5))): strip(rot((0,y,z),(6,0,a),1.1),seed=i+1)
def i_glaze():
    e=empty((-.42,.1,.24),(0,0,0),1.1); amber=mat('#F6A017',.03,coat=1,sss=.35,bump=0); G=mat('#D6E8F2',.05,coat=1,bump=0); ware([(.02,-.5),(.56,-.5),(.62,-.42),(.62,.3),(.52,.4),(.02,.4)],amber,e); ware([(.5,.38),(.56,.36),(.6,.42),(.6,.56),(.55,.6),(.5,.56)],G,e,ring=True); put(ball((0,0,.44),(.5,.5,.06)),glossy('#FFB92E',.03,1,.3),e); ware([(.63,-.24),(.645,-.22),(.645,.1),(.63,.12)],mat('#FFF1CF',.5),e,ring=True); put(ball((0,-.645,-.06),(.13,.02,.13)),glossy('#E23B2C',.3),e)
    for x in (-.4,): put(tube([V((x,-.5,-.36)),V((x-.02,-.5,-.05)),V((x+.02,-.48,.22))],[.012,.04,.012],10,.4),glowing('#FFF6DA',.9),e)
    M=rot((.6,-.18,.44),(0,-24,-26),1.12); w=wood('#C98B4E','#A8682F'); put(move(tube([V((.2,0,0)),V((1.0,0,0))],.05,8),M),w)
    for i in range(6): put(move(ball((-.22+i*.085,0,0),(.045,(.13,.18,.2,.2,.18,.13)[i],(.13,.18,.2,.2,.18,.13)[i])),M),w)
    put(melt([ball((.42,-.1,.36),(.24,.2,.2)),ball((.4,-.12,.12),(.1,.1,.16)),ball((.42,-.14,-.16),(.36,.26,.08)),ball((.66,-.3,-.19),(.2,.14,.06))],None,None,.022,5,keep=True),glossy('#FFAE20',.03,1,.4))
def peach(M,to=None,k=1):
    n=60; m_=56; bm=bmesh.new(); g=[]
    for j in range(m_+1):
        t=pi*j/m_; r=.46*sin(t)**.86; z=-.36*cos(t)+(.17*max(0,1-t/pi*1.0)*0)+(.2*max(0,(t/pi-.72)/.28)**1.7); row=[]
        for i in range(n): a=2*pi*i/n; f=1-.16*math.exp(-((math.atan2(sin(a+pi/2),cos(a+pi/2)))/.24)**2)*sin(t)**.5; row.append(bm.verts.new((cos(a)*r*f,sin(a)*r*f,z)))
        g.append(row)
    for a,b in zip(g,g[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=1e-4); me=mesh_of(bm); tint(me,lambda co,i:mixc('#FFF6EC','#FF5C86',max(0,(co.z+.12)/.62)**1.1)); put(move(me,M),vmat(.42,.15,.4),to)
    for s in (-1,1): blade(M@rot((s*.1,-.34,-.24),(0,-26,-90+s*58),1),.5,.26,to,('#2C9A35','#7CCB48'),.1,0,.3,s+3)
def i_buns():
    for x,y,z in ((-.86,.4,.1),(.0,.46,.1),(.86,.4,.1),(-.44,-.32,.2),(.46,-.32,.2)): peach(rot((x,y,z),(10,0,x*14),1.0))
VEG=[('#FF8A1F','#F26A0E'),('#FFFFFF','#EDF2F4'),('#4DB53A','#8AD155'),('#9A46C8','#6E2AA0'),('#FFD23C','#F6B91E')]
def i_veg():
    for i,c in enumerate((VEG[0],VEG[1],VEG[2],VEG[3])):
        x=-1.0+i*.67; q=random.Random(i+2); A=[[],[]]
        for n in range(46): A[n%2].append(move(tube([V((-.45,0,0)),V((-.1,q.uniform(-.1,.1),.05)),V((.45,0,0))],.036,8,.8,True,8),rot((x+q.uniform(-.17,.17),q.uniform(-.62,.62),-.2+.62*(n/46)*(1-.2*q.random())),(q.uniform(-10,10),q.uniform(-10,10),90+q.uniform(-34,34)),1)))
        for L,c_ in zip(A,c): put(joined(L),glossy(c_,.2,.7,.25))
def salmonslice(M,to=None,k=(.92,.56,.15)):
    n=26; P=[V((lerp(-k[0]/2,k[0]/2,i/(n-1)),0,.05*sin(i/(n-1)*pi))) for i in range(n)]; me=sweep(P,rounded([k[1]/2]*n,n,4),rounded([k[2]/2]*n,n,2),[V((0,0,1))]*n,3.2,26); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.06],cuts=3,use_grid_fill=True); me=mesh_of(bm); me=me
    tint(me,lambda co,i:mixc('#FF8A4A','#FFE9D8',max(0,1-abs(sin(co.x*13+abs(co.y)*7))*3.0)*.95)); put(move(me,M),vmat(.1,.95,.35),to)
def i_salmon():
    for i in range(6): salmonslice(rot((-.98+i*.39,.36,.08+.0*i),(0,-30,(-4,4)[i%2]),1),k=(.82,.92,.17))
    for i in range(6): salmonslice(rot((-.92+i*.37,-.44,.14),(0,-30,(4,-4)[i%2]),1),k=(.82,.9,.17))
def crisp(p,k,r,to=None,seed=1):
    bm=bmesh.new(); N=8; f=lambda x,y,s:V((x*(1+.06*sin(y*5+seed)),y*(1+.06*sin(x*4+seed)),s*(.24*(1-x*x)**.6*(1-y*y)**.6+.02)+.12*sin(x*2.4+seed)*.5)); T=[[bm.verts.new(f(i/N*2-1,j/N*2-1,1)) for j in range(N+1)] for i in range(N+1)]; B=[[bm.verts.new(f(i/N*2-1,j/N*2-1,-1)) for j in range(N+1)] for i in range(N+1)]
    for i in range(N):
        for j in range(N): bm.faces.new((T[i][j],T[i+1][j],T[i+1][j+1],T[i][j+1])); bm.faces.new((B[i][j],B[i][j+1],B[i+1][j+1],B[i+1][j]))
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.05); bmesh.ops.holes_fill(bm,edges=bm.edges[:]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=mesh_of(bm); tint(me,lambda co,i:mixc('#FFD876','#D98A24',.3+1.1*noise.noise(co*2.6+V((seed*5,0,0)))+max(0,max(abs(co.x),abs(co.y))-.8)*2)); me.transform(rot(p,r,k)); o=put(me,vmat(.34,.35,.2),to); d=o.modifiers.new('b','SUBSURF'); d.levels=d.render_levels=1
def i_crackers():
    q=random.Random(9)
    for i in range(30): a=i*2.4; r=1.12*math.sqrt((i%15+.5)/15); crisp((cos(a)*r,sin(a)*r*.7,.0+.34*(i//15)+.22*(1-r/1.12)),.36,(q.uniform(-24,24),q.uniform(-24,24),q.uniform(0,90)),seed=i)
# ------------------------------------------------------------------- its dishes
GOLD='#E2A92B'
def d_butterprawn(noleaf=False):
    plate(GOLD); q=random.Random(5)
    for x,y,z,a in ((-.66,.42,.34,30),(.08,.68,.34,190),(.74,.24,.34,250),(-.62,-.42,.36,120),(.12,-.58,.38,10),(.02,.08,.66,70),(.66,-.46,.36,300)): shrimp(rot((x,y,z),(6,-6,a),1.02))
    A=[[],[]]
    for i in range(420): a=i*2.4; d=1.28*math.sqrt((i+.5)/420); z=.12+.62*max(0,1-(d/1.3)**2)*q.uniform(.55,1.18); A[i%2].append(move(tube([V((-.13,0,0)),V((0,q.uniform(-.05,.05),.03)),V((.13,0,0))],.017,5,.8,True,6),rot((cos(a)*d,sin(a)*d,z),(q.uniform(-40,40),q.uniform(-40,40),q.uniform(0,360)),q.uniform(.8,1.3))))
    for L,c in zip(A,('#FFD24A','#F6AE22')): put(joined(L),glossy(c,.35,.4,.3))
    if not noleaf:
        curryleaf(rot((-.5,.0,.92),(0,-6,38),1),.72,n=3,k=1.15); curryleaf(rot((.2,-.3,.88),(0,-6,-28),1),.62,n=3,k=1.1)
        for x,y,a in ((-.7,.7,40),(.86,.46,-60),(-.34,-.76,20)): blade(rot((x,y,.5),(0,-10,a),1),.36,.17,None,('#1F6B22','#5FAE3A'),.15,0,.3,int(a))
def d_kamheongcrab():
    plate(GOLD); glazed('#7A3A12',26,1.26,4,.1,.24); crab(rot((0,.34,.5),(20,0,0),1.36),cooked=True); q=random.Random(4)
    for i in range(34): a=i*2.4; d=1.3*math.sqrt((i+.5)/34); y=sin(a)*d; z=(.62 if d<.7 and y>-.3 else .22)+.1*(1-d); put(melt([ball((cos(a)*d+q.uniform(-.1,.1),y+q.uniform(-.1,.1),z+q.uniform(0,.08)),q.uniform(.05,.1)) for _ in range(5)],None,None,.018,2,keep=True),glossy('#8A4516' if i%3 else '#5A270B',.1,.9,.1))
    curryleaf(rot((-.2,.5,.98),(0,-4,30),1),.6,n=3,k=1.05); curryleaf(rot((-1.0,-.52,.4),(0,-4,-20),1),.5,n=3,k=.9)
    for x,y in ((.5,.62),(-.62,.2),(.9,-.5)): chiliring((x,y,.8 if y>0 else .4),1.6,(24,10,40))
def duckpiece(M,to=None,k=(.6,.8,.3)):
    """A chopped piece: glossy brown skin over pale meat."""
    x,y,z=k; n=16; P=[V((0,lerp(-y/2,y/2,i/(n-1)),0)) for i in range(n)]; me=sweep(P,rounded([x/2]*n,n,2),rounded([z/2]*n,n,2),[V((0,0,1))]*n,2.7,28); tint(me,lambda co,i:mixc('#D8641C','#6A220A',.35+1.2*noise.noise(co*3+M.translation*3)) if co.z>-z*.12 else mixc('#F3C79C','#C98A5E',.4+1.2*noise.noise(co*5))); put(move(me,M),vmat(.08,1,.12),to)
def ducks(cx,n,w,y0=.0):
    for i in range(n): u=i/(n-1)*2-1; duckpiece(rot((cx+u*w,y0+.05*sin(i*2),.44-.14*u*u),(0,-26,(3,-3)[i%2]),1),k=(.5,1.24-.34*u*u,.34))
def cucumber(n,R,a0,a1,z=.18,sy=.8):
    for i in range(n): a=rad(lerp(a0,a1,i/max(1,n-1))); M=rot((cos(a)*R,sin(a)*R*sy,z),(16*sin(a),-16*cos(a),0),1); put(move(ball((0,0,0),(.2,.2,.04)),M),glossy('#2F8F35',.25,.6,.1)); put(move(ball((0,0,.02),(.17,.17,.035)),M),glossy('#DDF3B0',.15,.8,.35))
def d_roastduck():
    plate(GOLD); cucumber(9,1.2,200,340); glazed('#8A3A10',10,.8,3,.1,.2); ducks(.0,8,.92,.14); put(move(tube([V((-.12,0,0)),V((.1,.0,.0)),V((.42,.02,0))],[.15,.12,.05],10),rot((-1.0,-.5,.34),(0,-10,30),1)),glossy('#B24612',.08,1,.1)); parsley((1.05,-.42,.36),.62); parsley((-.86,.82,.34),.5)
def pieces(cx,n,w,y0=.0):
    for i in range(n): u=i/(n-1)*2-1; cs(rot((cx+u*w,y0+.04*sin(i*2),.42-.12*u*u),(0,-30,(3,-4)[i%2]),1),k=(.62,1.12-.3*u*u,.2))
def d_bbqpork():
    plate(GOLD); cucumber(9,1.2,200,340); glazed('#A81E10',14,.9,3,.1,.22); pieces(0,8,.92,.14); put(tube([V((-.8,.3,.62)),V((-.2,-.1,.74)),V((.3,.3,.74)),V((.86,.0,.62))],[.03,.06,.05,.03],24,.5),glossy('#E8431E',.03,1,.3)); parsley((1.05,-.42,.36),.62)
def d_roastcombo():
    plate(GOLD); cucumber(9,1.22,200,340); glazed('#93300F',14,.9,3,.1,.22); ducks(-.6,5,.5,.14); pieces(.66,5,.46,.14); parsley((.04,-.5,.46),.6)
def d_peachbuns():
    plate('#D92B2B','#FFF6EA'); 
    for i in range(4): a=rad(45+90*i); peach(rot((cos(a)*.68,sin(a)*.66,.42),(0,0,0),1.12))
    peach(rot((0,-.05,.98),(0,0,0),1.2))
def d_yeesang(nosalmon=False):
    plate('#D92B2B','#FFF8EC'); C=[VEG[0],VEG[1],VEG[2],VEG[3],VEG[4],VEG[1],VEG[0],VEG[2]]
    for i,c in enumerate(C):
        a0=2*pi*i/8; q=random.Random(i+3); A=[[],[]]
        for n in range(30): a=a0+q.uniform(-.34,.34); d=q.uniform(.62,1.08); A[n%2].append(move(tube([V((-.34,0,0)),V((0,q.uniform(-.08,.08),.05)),V((.34,0,0))],.034,8,.8,True,8),rot((cos(a)*d,sin(a)*d,.14+.36*(n/30)),(q.uniform(-10,10),q.uniform(-10,10),math.degrees(a)+q.uniform(-26,26)),1)))
        for L,c_ in zip(A,c): put(joined(L),glossy(c_,.2,.7,.25))
    if not nosalmon:
        for i in range(8): a=2*pi*i/8; salmonslice(rot((cos(a)*.34,sin(a)*.34,.66),(0,-44,math.degrees(a)),1),k=(.52,.46,.1))
        for i in range(5): a=2*pi*i/5+.3; salmonslice(rot((cos(a)*.14,sin(a)*.14,.8),(0,-60,math.degrees(a)),1),k=(.38,.32,.09))
    else: shreds((0,0,.5),.4,.4,50,['#FFD23C','#FFFFFF'],3,.034,.5)
    for i in range(9): a=2*pi*(i+.5)/9; crisp((cos(a)*1.12,sin(a)*1.12,.44),.19,(20*sin(a),-20*cos(a),i*40),seed=i)
    parsley((.0,.0,.98 if not nosalmon else .9),.42)
#MORE
if __name__=='__main__' and len(sys.argv)>4 and sys.argv[0].endswith('food2.py'):
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in sys.argv[4:]:
        try: shoot(n,sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
        except Exception as e: import traceback; traceback.print_exc(); print('FAILED',n,flush=True)
