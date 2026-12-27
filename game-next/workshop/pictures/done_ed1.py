s=open('food2.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
r("def slab(M,s,face,edge,to=None,r=.09,rough=.28,coat=.6,rim=.075,mottle=.5):","def slab(M,s,face,edge,to=None,r=.09,rough=.28,coat=.6,rim=.12,mottle=.5,marks=0):")
r("d=max(abs(co.x)-x/2+rim,abs(co.y)-y/2+rim)/rim; top=abs(co.z)>z*.3; return mixc(face,edge,(min(1,max(0,d))*.95 if top else 1)+mottle*.5*noise.noise(co*6+o))","d=max(abs(co.x)-x/2+rim,abs(co.y)-y/2+rim)/rim; side=d>.8 or abs(co.z)<z*.3; g=marks*max(0,1-abs(((co.x+co.y)/(x*.3))%1-.5)*5) if marks else 0; return mixc(face,edge,1+.25*noise.noise(co*6+o) if side else max(0,d)**2*.9+g+mottle*.5*noise.noise(co*6+o))")
r("cuts=3,use_grid_fill=True)\n    me=mesh_of(bm); o=V((M","cuts=5,use_grid_fill=True)\n    me=mesh_of(bm); o=V((M")
r("BREAD[1] if not toasted else '#8E4A1C',to,.1,.55,.1,.09,.35 if not toasted else .9)","BREAD[1] if not toasted else '#8E4A1C',to,.1,.55,.1,.13,.35 if not toasted else .5,0 if not toasted else .75)")
r("BREAD=('#FFF1CF','#C07A34')","BREAD=('#FFF4D8','#B5682A')")
r("if z>=.1: w=(z-.1)/.42; r=.18+.3*w**1.3","if z>=.1: w=(z-.1)/.42; r=.17+.17*w**1.2")
r("f=1+ruf*(.34*sin(a*5+seed)+.16*sin(a*9+seed*2))","f=1+ruf*(.2*sin(a*6+seed)+.12*sin(a*11+seed*2))"); r("z=-.26+.78*u;","z=-.26+.68*u;"); r("z+ruf*.1*sin(a*7+seed)","z+ruf*.06*sin(a*7+seed)")
r("put(me,vmat(.1,1,.12))\n    for i in range(6): cs","put(me,vmat(.2,.6,.12))\n    for i in range(6): cs")
i=s.index("def mug(layers"); j=s.index("def d_teh()")
s=s[:i]+'''def mug(layers,foam,p=(0,0,.72),k=1.5,to=None,handle=True):
    """A thick glass: layers = [(from, to, colour)] of its height 0..1. The drink is the body; the glass shows as foot, rim and handle."""
    e=empty(p,(0,0,0),k,to); R=.6; z=lambda u:-.5+1.0*u; G=mat('#D6E8F2',.05,coat=1,sss=.2,bump=0); ware([(.02,-.6),(.55,-.6),(R,-.54),(R,-.49),(.02,-.49)],G,e); ware([(R-.07,z(layers[-1][1])-.02),(R,z(layers[-1][1])-.02),(R+.02,.52),(R-.02,.55),(R-.07,.5)],G,e,ring=True)
    n=len(layers)
    for i,(a,b,c) in enumerate(layers): ware([(.02,z(a)),(R-.005,z(a)),(R+.002,z(b)),(.02,z(b))],mat(c,.05,coat=1,sss=.12,bump=0),e)
    for x in (-.42,): put(tube([V((x,-.455,-.36)),V((x-.005,-.46,.0)),V((x,-.455,.24))],[.012,.03,.012],12,.4),glowing('#FFFFFF',.9),e)
    if handle: put(tube([V((R-.02,0,.28)),V((R+.34,0,.28)),V((R+.36,0,-.26)),V((R-.02,0,-.3))],[.08,.085,.085,.075],20),G,e)
    if foam: top=z(layers[-1][1]); q=random.Random(5); L=[ball((0,0,top+.03),(R-.08,R-.08,.09))]+[ball((cos(i*2.4)*(R-.16)*math.sqrt(i/30),sin(i*2.4)*(R-.16)*math.sqrt(i/30),top+.09),(q.uniform(.06,.11),)*2+(.05,)) for i in range(30)]; put(melt(L,None,None,.018,2,keep=True),glossy(foam,.25,.6,.4),e)
    return e
'''+s[j:]
r("if foam: put(joined([ball((cos(i*2.4)*.5*math.sqrt(i/16),sin(i*2.4)*.5*math.sqrt(i/16),.19),(.1,.1,.03)) for i in range(16)]),glossy(foam,.3,.5,.4),e)","if foam: put(joined([torus((0,0,.185),.505,.02)]+[ball((cos(a)*r_,sin(a)*r_,.19),(w,w,.022)) for a,r_,w in ((2.2,.42,.055),(2.45,.36,.035),(2.0,.35,.03),(5.4,.43,.045),(5.65,.38,.03),(.5,.44,.03))]),glossy(foam,.25,.6,.4),e)")
r("(((-.72,.3,20),(-.3,.68,-18),(.78,-.42,30)): puff((x,y,.72),.46,(12,6,a))" if False else "((-.72,.3,20),(-.3,.68,-18),(.78,-.42,30)): puff((x,y,.72),.46,(12,6,a))","((-.74,.2,20),(-.36,.62,-18),(-.3,.18,40)): puff((x,y,.98 if x>-.35 else .86),.52,(12,6,a))")
r("cs(rot((.16+i*.2,.5-.14*i,.86),(-6,-26,-30),1),k=(.56,.7,.13))","cs(rot((.2+i*.21,.52-.13*i,1.0),(-6,-26,-30),1),k=(.62,.78,.14))")
r("else: puff((.42,.42,.78),.48,(6,14,-34))","else: puff((.5,.42,.92),.54,(6,14,-34)); puff((.84,.02,.84),.46,(6,14,10))")
r("curryleaf(rot((-.52,-.34,.84),(0,0,24),1),.62,n=3,k=.9); chili(rot((.28,-.62,.8),(0,0,12),.52))","curryleaf(rot((-.62,-.42,.98),(0,0,18),1),.7,n=3,k=1.0); chili(rot((.36,-.56,.94),(0,0,12),.6))")
r("((.5,-.12,1),(.1,-.52,2),(-.32,-.28,3)): wonton(rot(at_heap(C0,R,h,x,y,.22),(8,-4,s*70),1.0),seed=s)","((.62,.12,1),(.36,-.42,2),(-.2,-.5,3)): wonton(rot(at_heap(C0,R,h,x,y,.2),(8,-4,s*70),1.05),seed=s)")
r("cs(rot(at_heap(C0,R,h,-.42+i*.2,.44-.05*i,.13),(-10,-26,-24),1),k=(.58,.72,.13))","cs(rot(at_heap(C0,R,h,-.42+i*.19,.4-.03*i,.16),(-10,-26,-14),1),k=(.66,.84,.15))")
r("#MORE\n",r'''# =================================================================== under the zinc roof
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
    plate('#1F46D8'); rice((0,0,.06),1.36,.74,1100,('#FFE9A8','#F6CE6C'),size=.13); q=random.Random(4); R,h=1.36,.74
    for i in range(13): a=i*2.4+.4; d=.9*math.sqrt((i+.5)/13); eggbit(V((cos(a)*d*R,sin(a)*d*R,.06+heap(R,h)(cos(a)*d*R,sin(a)*d*R)+.05)),.17,q)
    for i in range(26): a=i*2.4; d=.92*math.sqrt((i+.5)/26); x,y=cos(a)*d*R,sin(a)*d*R; ringo((x,y,.13+heap(R,h)(x,y)),1.15,(q.uniform(-50,50),q.uniform(-50,50),0)) if i%3 else put(ball((x,y,.13+heap(R,h)(x,y)),(.07,.07,.06)),glossy('#F27E22',.2,.7,.2))
    if prawn_:
        for x,y,a,s in ((-.34,.02,30,.98),(.36,.1,200,.95),(.02,-.46,100,.9)): shrimp(rot((x*R,y*R,heap(R,h)(x*R,y*R)+.3),lean(x,y,a),s))
def d_kangkung():
    plate('#F2A313'); q=random.Random(7)
    for i in range(15): a=i*24+q.uniform(-14,14); r=.25+.2*(i%3); kk(rot((-cos(rad(a))*(.95-r*.5),-sin(rad(a))*(.95-r*.5)*.92,.12+.045*i),(0,-6,a),1),1.45,seed=i+20,leaves=4 if i%2 else 3)
    for i in range(16): a=i*2.4; d=1.05*math.sqrt((i+.5)/16); put(melt([ball((cos(a)*d+q.uniform(-.07,.07),sin(a)*d+q.uniform(-.07,.07),.62+.36*(1-d)+.02*(i%3)),q.uniform(.05,.085)) for _ in range(4)],None,None,.018,2,keep=True),glossy('#D92412',.1,1,.15))
    for x,y,a in ((-.3,.4,20),(.5,-.2,70),(-.2,-.5,130)): chiliring((x,y,.98),1.5,(18,10,a))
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
def d_bkt(): clay_pot(1.0); bkt_top(.48)
def oval(rim,c='#F2F3F8'): plate(rim,c,1.0,.74)
def d_steamfish():
    e=empty((0,0,0),(0,0,0),(1.0,1,1)); ware([(.02,-.12),(.85,-.12),(1.25,-.03),(1.58,.2),(1.62,.27),(1.55,.29),(1.25,.1),(.92,.02),(.02,.01)],CHINA('#F2F3F8'),None,2,1.03,.82); ware([(1.52,.262),(1.57,.2),(1.66,.2),(1.7,.26),(1.67,.325),(1.57,.325),(1.52,.29)],CHINA('#1F46D8'),None,2,1.03,.82,ring=True); liquid((0,0,.1),1.24,'#6B3515',None,1.03,.8,.03)
    fishbody(rot((.06,.02,.3),(0,0,-6),1.34),cooked=True); shreds((.12,.02,.62),.62,.2,46,['#FFE27A','#F7CE4E'],5,.032,.5); shreds((.1,.05,.7),.6,.2,40,['#3FA83A','#86CC4E'],8,.034,.56); shreds((.05,.0,.8),.4,.12,14,['#E3271B'],9,.034,.5); parsley((-.36,.28,.86),.62)
#MORE
''')
open('food2.py','w').write(s)
