s=open('food2.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
r("def MX(p,","""def glowing(c,power=1):
    k=('gl',c,power)
    if k in MATS: return MATS[k]
    m=mat(c,.5,bump=0).copy(); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=power; MATS[k]=m; return m
def MX(p,""")
r("cols=('#FFFFFF','#F1E9DA'),seed=1,to=None,size=.13)","cols=('#FFFFFF','#FFF6E6'),seed=1,to=None,size=.13)")
r("mat(b,.32,coat=.35,sss=.45,bump=0),to)","mat(b,.4,coat=.2,sss=.08,bump=0),to)")
r("('#FFE9A8','#F6CE6C'),size=.13)","('#FFEFB8','#FFD070'),size=.13)")
r("d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.035\ndef i_wonton","d=o.modifiers.new('s','SOLIDIFY'); d.thickness=.035; put(move(ball((0,0,.13),(.17,.17,.09)),M),glossy(cols[1],.3,.5,.4),to)\ndef i_wonton")
i=s.index("def d_kangkung():"); j=s.index("def glazed(")
s=s[:i]+'''def d_kangkung():
    plate('#F2A313'); q=random.Random(7); put(ball((0,0,.12),(1.15,1.0,.34)),glossy('#1C7A2C',.3,.5,.1))
    for i in range(22):
        a=(18,-24,196,152,40,-46,172,214,4,96,-88)[i%11]+q.uniform(-10,10); o=q.uniform(-.62,.62); d=V((cos(rad(a)),sin(rad(a)),0)); n=V((-d.y,d.x,0)); p=-d*q.uniform(.75,1.1)+n*o; kk(rot((p.x,p.y*.9,.2+.022*i+.1*(1-abs(o))),(0,q.uniform(-8,2),a),1.12),1.5,seed=i+20,leaves=3)
    for i in range(18): a=i*2.4; d=1.0*math.sqrt((i+.5)/18); put(melt([ball((cos(a)*d+q.uniform(-.08,.08),sin(a)*d+q.uniform(-.08,.08),.82-.3*d*d+.02*(i%3)),q.uniform(.05,.09)) for _ in range(4)],None,None,.018,2,keep=True),glossy('#D92412',.1,1,.15))
    for x,y,a in ((-.4,.4,20),(.56,-.2,70),(-.2,-.5,130),(.3,.5,10)): chiliring((x,y,.86),1.7,(18,10,a))
'''+s[j:]
r("def d_bkt(): clay_pot(1.0); bkt_top(.48)","def d_bkt(): e=empty((0,0,0),(0,0,0),.9); clay_pot(1.0,e); bkt_top(.42)")
r("fishbody(rot((.06,.02,.3),(0,0,-6),1.34),cooked=True)","fishbody(rot((.0,.02,.3),(0,0,-6),1.2),cooked=True)")
r("#MORE\n",r'''# =================================================================== the banquet hall
def i_curryleaf():
    curryleaf(rot((-1.2,.42,.0),(0,-4,-6),1),1.9,n=7,k=1.5); curryleaf(rot((-1.15,-.5,.06),(0,-4,10),1),1.9,n=7,k=1.5); curryleaf(rot((-1.05,-.06,.3),(0,-2,2),1),1.8,n=7,k=1.6)
def crab(M,to=None,cooked=False):
    """A mud crab, its claws toward the cook."""
    c=('#6E8C84','#33504E','#D98A4A') if not cooked else ('#FF8A3C','#D63D14','#FFC07A'); me=melt([ball((0,0,.06),(.62,.44,.26)),ball((-.34,-.06,.04),(.3,.3,.2)),ball((.34,-.06,.04),(.3,.3,.2)),ball((0,-.2,.08),(.4,.24,.2))],None,None,.03,3,keep=True)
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
''')
open('food2.py','w').write(s)
