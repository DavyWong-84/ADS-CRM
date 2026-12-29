# 2 · the lane behind the restaurants, late in the evening: wet paving, the open kitchen door at its end, towers of bamboo steamers, cartons, crates of vegetables, gas bottles, two cats asleep
SLAB=lambda:stone('#7FA3AE','#5E8290'); PALE=lambda:stone('#97B4BA','#73939E')
BAM=lambda:clay('#C99A5E',.6); BAM2=lambda:clay('#9A6E42',.65); CART=lambda:clay(q.choice(['#B98958','#AD7C4E','#C29566']),.8); TAPE=lambda:clay('#D9C29A',.6)
def carton(E,p,s,rot=0,open_=False):
    w,d,h=s; e=empty(p,(0,0,rot),1,E); box((w,d,h),(0,0,h/2),CART(),e,.04); box((w*1.005,.16,h*1.01),(0,0,h/2),TAPE(),e,.01)
    if open_: [box((w,.5*d,.05),(0,s_*d*.72,h+.12),clay('#C99C6C',.8),e,.02,(s_*28,0,0)) for s_ in(-1,1)]; box((w*.86,d*.86,.04),(0,0,h+.01),clay('#4A3A40',.9),e,.01)
    else: box((.3,.02,.3),(w*.28,-d/2-.012,h*.6),clay('#E3573C',.7),e,.004)
def cartons(E,n=3):
    z=0
    for i in range(n): w=1.5-.12*i; h=q.uniform(.8,1.05); carton(E,(q.uniform(-.12,.12),q.uniform(-.1,.1),z),(w*q.uniform(.95,1.15),w*.85,h),q.uniform(-14,14),i==n-1 and q.random()<.45); z+=h
    if q.random()<.6: carton(E,(1.45,-.25,0),(1.05,.95,.75),q.uniform(-25,25),q.random()<.5)
def steamers(E,k=1.0,n=5,steam=True):
    z=0; R=1.0*k; box((2.0*k,2.0*k,.7*k),(0,0,.35*k),clay('#8FA4AE',.4),E,.06); z=.7*k
    for i in range(n):
        h=.46*k; put(lathe([(.02,z),(R-.04,z),(R,z+.04),(R,z+h-.06),(R-.03,z+h),(.02,z+h)],n=40),BAM() if i%2 else clay('#BC8B50',.6),E); put(lathe([(R+.012,z+h*.3),(R+.045,z+h*.36),(R+.045,z+h*.52),(R+.012,z+h*.58)],n=40),BAM2(),E); z+=h
    put(lathe([(R,z),(R+.05,z+.08*k),(R*.8,z+.26*k),(R*.4,z+.4*k),(.02,z+.44*k)],n=40),BAM(),E); put(torus((0,0,z+.48*k),.17*k,.05*k,(90,0,0)),BAM2(),E)
def gas(E,c,k=1.0): put(lathe([(.02,0),(.5*k,0),(.56*k,.1*k),(.56*k,1.3*k),(.42*k,1.6*k),(.16*k,1.68*k),(.14*k,1.85*k),(.02,1.86*k)],n=32),mat(c,.35,coat=.4,bump=.02),E); put(torus((0,0,1.9*k),.3*k,.05*k),mat(c,.35,coat=.4,bump=.02),E); put(ball((0,0,1.9*k),(.1*k,.1*k,.14*k)),clay('#D9B24A',.4),E)
def crate(E,c,what,k=1.0):
    w,d,h=1.5*k,1.1*k,.62*k; m=clay(c,.5)
    for y in(-d/2,d/2): [box((w,.07,.15*k),(0,y,z),m,E,.02) for z in(.12*k,.34*k,.56*k)]
    for x in(-w/2,w/2): [box((.07,d,.15*k),(x,0,z),m,E,.02) for z in(.12*k,.34*k,.56*k)]
    for x in(-w/2,w/2): [box((.12,.12,h),(x,y,h/2),m,E,.02) for y in(-d/2,d/2)]
    for i in range(9):
        x,y=(-.5+(i%3)*.5)*k,(-.32+(i//3)*.32)*k
        if what=='kai': put(ball((x,y,.56*k),(.27*k,.24*k,.22*k)),clay(['#5FA86A','#7BBE78'][i%2],.7),E); put(ball((x,y-.08,.68*k),(.14*k,.12*k,.1*k)),clay('#D6E8B0',.7),E)
        elif what=='chi': put(tube([V((x-.2*k,y,.6*k)),V((x,y+.05,.7*k)),V((x+.24*k,y,.62*k))],[.09*k,.08*k,.02],8),mat('#D8402F',.3,coat=.5,bump=.01),E)
        elif what=='egg': put(ball((x,y,.6*k),(.17*k,.17*k,.21*k)),clay('#EBC9A0',.5),E)
        else: put(ball((x,y,.58*k),(.23*k,.23*k,.2*k)),mat('#E8862F',.35,coat=.4,bump=.02),E)
def bin_(E,c):
    put(lathe([(.02,0),(.6,0),(.72,1.5),(.02,1.5)],n=4,M=Matrix.Rotation(pi/4,4,'Z')),clay(c,.6),E,flat=True); box((1.15,1.2,.14),(0,0,1.56),clay(darker(c,.85),.6),E,.05,(6,0,0)); [put(torus((s*.4,.45,.14),.14,.07,(0,90,0)),clay('#2A3040',.7),E) for s in(-1,1)]
def sack(E,k=1.0): c=clay(q.choice(['#D8CDB4','#C9BFA9']),.9); put(ball((0,0,.55*k),(.72*k,.55*k,.62*k)),c,E); put(ball((0,0,1.12*k),(.2*k,.18*k,.2*k)),c,E); put(torus((0,0,1.05*k),.16*k,.045*k),clay('#B5452F',.7),E)
def basin(E): put(lathe([(.02,0),(.62,0),(.95,.42),(1.0,.44),(.95,.5),(.88,.42),(.58,.08),(.02,.08)],n=40),clay(q.choice(['#D8566A','#4FA6C8']),.4),E); [put(move(lathe([(.02,0),(.34,.02),(.4,.07),(.02,.05)],n=28),Matrix.Translation((q.uniform(-.25,.25),q.uniform(-.25,.25),.2+.09*i))@Euler((rad(q.uniform(-16,16)),rad(q.uniform(-16,16)),0)).to_matrix().to_4x4()),clay('#EDE6DC',.25),E) for i in range(5)]
def stool(E,c): put(lathe([(.02,.62),(.34,.62),(.38,.56),(.46,0),(.4,0),(.32,.5),(.02,.52)],n=28),clay(c,.4),E)
def cat(E,c,c2):
    m=clay(c,.8); put(ball((0,0,.3),(.72,.5,.36)),m,E); put(ball((-.55,-.28,.34),(.32,.29,.26)),m,E); put(tube([V((.6,.1,.2)),V((.55,-.42,.16)),V((.0,-.62,.14)),V((-.35,-.6,.14))],[.12,.11,.1,.07],12),clay(c2,.8),E)
    for s in(-1,1): put(lathe([(.02,.2),(.1,0),(.02,0)],Matrix.Translation((-.55+s*.17,-.24,.54)),10),m,E); put(tube([V((-.55+s*.15-.05,-.56,.36)),V((-.55+s*.15,-.575,.33)),V((-.55+s*.15+.05,-.56,.36))],.014,6),clay('#33283A',.8),E)
    for x in(-.1,.2,.48): put(ball((x,.0,.58-.1*abs(x)),(.07,.36,.06)),clay(c2,.8),E)
def lantern_(p,k=1.0,on=True): e=empty(p,(0,q.uniform(-4,4),0),k); put(lathe([(.02,-.42),(.2,-.42),(.44,-.22),(.5,0),(.44,.22),(.2,.42),(.02,.42)],n=32,wave=lambda a,z:.04*cos(a*10)),glowing('#F2573A',1.15),e); [put(ball((0,0,s*.44),(.2,.2,.06)),clay('#D9A53A',.4),e) for s in(-1,1)]; put(tube([V((0,0,-.48)),V((0,0,-.85))],[.05,.02],4),clay('#D9A53A',.6),e)
def aircon(e,x,y,z): box((1.5,.6,1.0),(x,y,z),clay('#9FB2BA',.5),e,.06); put(torus((x-.2,y-.31,z),.33,.04,(90,0,0)),clay('#5A6E7C',.5),e); [box((.62,.03,.05),(x-.2,y-.33,z),clay('#5A6E7C',.5),e,.005,(0,a,0)) for a in(0,60,120)]
def house(x,W_,H_,c,door=True,win=(),y=33.5):
    """the back of a shop house: a door with light behind it, shutters, pipes, an air conditioner"""
    e=empty((x,y,G)); D=6; box((W_,D,H_),(0,D/2,H_/2),stone(c,darker(c,.86),.85,.7,.2),e,.06); box((W_+.3,.5,.4),(0,-.05,H_),clay(darker(c,1.1) if 0 else c,.8),e,.06); box((W_+.02,.12,1.0),(0,-.04,.5),clay(darker(c,.7),.85),e,.02)
    if door is not None:
        box((2.3,.2,3.5),(door,-.04,1.75),clay('#3A4656',.7),e,.04); quads([((door-.95,-.16,.05),(door+.95,-.16,.05),(door+.95,-.16,3.2),(door-.95,-.16,3.2))],glowing('#FFC878',1.15),e); box((.9,.1,3.1),(door-1.35,-.55,1.6),clay('#7A5668',.7),e,.03,(0,0,62)); lamp((x+door,y-2.2,G+1.7),420,'#FFB45E',.7)
        for i in range(8): w=3.6/8; put(tube([V((door-1.8+w*(i+.5),-.05,4.5)),V((door-1.8+w*(i+.5),-1.0,4.15)),V((door-1.8+w*(i+.5),-1.5,3.75))],w*.54,6,.35),clay(['#C2483C','#D9CDB8'][i%2],.7),e)
    for wx,wz,on in win:
        box((1.7,.16,1.8),(wx,-.03,wz),clay('#46566A',.7),e,.03); quads([((wx-.68,-.13,wz-.75),(wx+.68,-.13,wz-.75),(wx+.68,-.13,wz+.75),(wx-.68,-.13,wz+.75))],glowing('#FFD08A',.95) if on else clay('#2B3C50',.3),e); [box((.07,.08,1.6),(wx+d,-.17,wz),clay('#46566A',.7),e,.01) for d in(-.25,.25)]
    return e
def pipe(e,pts,r=.16,c='#7C94A0'): put(tube([V(p) for p in pts],r,max(8,6*len(pts))),mat(c,.4,.5,bump=.03),e)
def puddle(x,y,rx,ry):
    m=mat('#335F78',.05,coat=1,bump=0); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin('#3F7A96'); b.inputs['Emission Strength'].default_value=.07; bm=bmesh.new(); s=q.uniform(0,9); from mathutils import noise
    bm.faces.new([bm.verts.new((x+rx*(1+.25*noise.noise(V((cos(a)*1.4,sin(a)*1.4,s))))*cos(a),y+ry*(1+.25*noise.noise(V((cos(a)*1.4,sin(a)*1.4,s))))*sin(a),G+.125)) for a in [2*pi*i/40 for i in range(40)]]); put(mesh_of(bm),m,None)
def world():
    field(ground_mat(['#2A4A60','#2F5066','#34566C'],.14,.3,3,.8),0,0,.02)
    # paving: long slabs, laid like bricks, damp
    T=[stone(a,b,.5,1.5,.2) for a,b in(('#39607A','#30536C'),('#3D667E','#335870'),('#375D76','#2F5069'),('#416A80','#365B72'))]
    for j in range(-26,24):
        y=j*1.5
        for i in range(-10,11):
            x=i*2.6+(1.3 if j%2 else 0)
            if math.hypot(x,y)<6.6 or abs(x)>25: continue
            box((2.57,1.47,.3),(x,y,G-.06+q.uniform(-.02,.02)),q.choice(T),None,.05)
    reach(SLAB(),PALE())
    # the drains along both sides
    for x in(-16.9,16.9):
        for i in range(-9,14):
            y=i*2.6
            if abs(math.hypot(x,y)-REACH)<1.2: continue
            box((.9,2.4,.08),(x,y,G+.12),clay('#22384A',.6),None,.03); [box((.72,.1,.04),(x,y-1.0+.33*k,G+.17),clay('#5E7F8C',.5),None,.01) for k in range(7)]
    for x,y,a,b in((-11.5,-3.5,2.2,1.4),(12.2,6.4,1.8,1.3),(7.6,-12.0,2.4,1.3),(-9.2,14.2,2.0,1.2),(3.6,21.5,2.4,1.1),(-4.6,-18.2,2.2,1.2),(18.8,-7.5,1.3,2.0)): puddle(x,y,a,b)
    # the end of the lane: the open kitchen in the middle, houses on both sides
    k_=house(0,11,8.6,'#4C7080',None,()); 
    box((7.6,.3,4.7),(0,-.05,2.35),clay('#33485A',.7),k_,.06); quads([((-3.5,-.22,.05),(3.5,-.22,.05),(3.5,-.22,4.3),(-3.5,-.22,4.3))],glowing('#FFC26A',1.1),k_)
    for i in range(2):      # shadows of the cooks: woks hung up, a hood
        for x in(-2.6,-1.6,1.6,2.6): put(torus((x,-.3,3.4),.36,.07,(90,0,0)),clay('#7A4A34',.7),k_); put(ball((x,-.3,3.4),(.34,.05,.34)),clay('#8E5A3E',.7),k_)
    box((5.4,1.0,1.3),(0,-.85,.65),STEEL(),k_,.06); 
    for x in(-1.5,0,1.5): wok((x,-.9,1.5),.62,k_); fire((x,-.9,1.28),.42,.7,10,int(x*2)+5,k_)
    n=14
    for i in range(n): w=8.4/n; put(tube([V((-4.2+w*(i+.5),-.05,5.7)),V((-4.2+w*(i+.5),-1.5,5.2)),V((-4.2+w*(i+.5),-2.1,4.6))],w*.54,8,.35),clay(['#C2483C','#E2D6C0'][i%2],.7),k_)
    box((3.4,.3,1.3),(0,-.3,7.0),clay('#A83A30',.5),k_,.1); put(ball((0,-.5,6.85),(.75,.1,.36)),clay('#F2C45A',.4),k_); [put(tube([V((x,-.5,7.25)),V((x+.1,-.5,7.4)),V((x-.05,-.5,7.55))],.05,6),clay('#F2C45A',.4),k_) for x in(-.35,0,.35)]
    lamp((0,29.5,G+2.4),1500,'#FFB45E',1.4); lamp((0,25,G+3.4),520,'#FFB866',1.2)
    a=house(-10.4,9.4,9.6,'#5A6488',-1.6,((2.2,2.6,1),(-1.6,7.2,0),(2.2,7.2,1))); aircon(a,4.0,-.35,5.2); pipe(a,[(-4.2,-.25,0),(-4.2,-.25,9.6)]); pipe(a,[(.4,-.3,3.9),(.4,-.3,8.9),(.4,-.3,10.8)],.3,'#8FA4AE')
    b=house(10.4,9.4,8.2,'#6A5C80',1.6,((-2.2,2.6,0),(1.6,6.6,1),(-2.2,6.6,0))); aircon(b,-4.0,-.35,4.8); pipe(b,[(4.2,-.25,0),(4.2,-.25,8.2)]); pipe(b,[(-.4,-.3,3.9),(-.4,-.3,7.8),(-.4,-.3,9.6)],.3,'#8FA4AE')
    c=house(-19.9,9.2,7.6,'#4E7478',1.4,((-2.0,2.6,1),(1.4,6.0,1),(-2.0,6.0,0))); pipe(c,[(4.2,-.25,0),(4.2,-.25,7.6)]); d=house(19.9,9.2,9.4,'#4F6A8C',-1.4,((2.0,2.6,1),(-1.4,7.0,1),(2.0,7.0,0))); aircon(d,-4.0,-.35,5.4)
    # roofs further back
    for r,(yy,cs) in enumerate(((42.5,('#6E4C62','#5C6C84','#74525E','#54667E','#6A4A66','#5A7080')),(50.5,('#5A6A82','#6A4A60','#4E6278','#6E5062','#556A80','#604860')))):
        for i,c in enumerate(cs):
            x=-25+i*10+(4 if r else 0); e=empty((x,yy,G+5.8)); box((9.4,7.4,1.2),(0,0,-.2),clay('#3E5266',.8),e,.05)
            for j in range(18): [put(tube([V((-4.5+j*.53,0,2.3)),V((-4.5+j*.53,t*3.9,.5))],.27,4,.5),clay(c,.8),e) for t in(-1,1)]
            put(tube([V((-4.7,0,2.4)),V((4.7,0,2.4))],.22,4),clay(darker(c,.85),.75),e)
            if (i+r)%3==0: put(lathe([(.02,0),(1.0,0),(1.0,1.5),(.02,1.8)],Matrix.Translation((2.4,-1.4,1.4)),28),clay('#6FA0B4',.5),e)
    # lines of lanterns across the lane
    for z,y,n,k in((8.2,31.0,9,1.0),(7.2,25.8,7,.9)):
        P0,P1=V((-21,y,z)),V((21,y,z)); f=lambda t:P0.lerp(P1,t)-V((0,0,1.6*math.sin(pi*t))); put(tube([f(i/24) for i in range(25)],.035,30),clay('#24303E',.7),None); [lantern_(tuple(f((i+.5)/n)-V((0,0,.62*k))),k) for i in range(n)]
    # what stands about: more at the edges, the middle is free
    def put_(kind,x,y,rot=0,k=1.0):
        E=empty((x,y,G+.1),(0,0,rot),k); w=kind.split(':')
        {'cart':lambda:cartons(E,int(w[1])),'steam':lambda:steamers(E,1.0,int(w[1])),'gas':lambda:(gas(E,w[1]),gas(empty((1.25,.1,0),to=E),w[1])),'crate':lambda:([crate(empty((0,0,.72*i),(0,0,q.uniform(-6,6)),1,E),w[1],w[2]) for i in range(int(w[3]))]),'bin':lambda:bin_(E,w[1]),'sack':lambda:[sack(empty(((i-1)*1.15,q.uniform(-.2,.2),0),to=E)) for i in range(3)],'basin':lambda:basin(E),'stool':lambda:stool(E,w[1])}[w[0]]()
        taken.append((x,y,1.6))
    for a in (('steam:6',-6.6,30.4,0,1.1),('steam:5',6.6,30.6,0,1.1),('steam:4',-8.9,29.6,8,.95),('crate:#3F8FB0:kai:2',9.2,29.4,-8,1.1),('sack',13.8,29.6,-6,1.05),('cart:3',-15.2,30.2,10,1.1),('gas:#5E8E86',18.2,29.8,0,1.1),('bin:#3C7A72',-19.4,29.6,6,1.15),
        ('crate:#C25A44:org:2',-18.6,23.6,16,1.15),('cart:3',19.4,23.4,-14,1.2),('cart:2',-20.0,17.8,24,1.25),('steam:4',20.0,17.2,0,1.15),('basin',-17.6,13.4,0,1.0),('crate:#4F9A72:egg:1',18.8,12.6,-20,1.1),
        ('bin:#4A6A8C',-18.4,5.4,80,1.1),('gas:#B4584A',18.2,3.6,80,1.1),('crate:#4F9A72:chi:1',18.3,-1.6,84,1.0),('stool:#D8566A',-17.6,-1.6),('stool:#4FA6C8',-18.4,-3.4),('basin',-17.4,-5.2,0,.9),('sack',17.6,-12.0,30,1.0),('cart:2',-17.2,-12.2,-20,1.15),
        ('crate:#3F8FB0:kai:1',-15.6,-19.6,18,1.1),('cart:2',15.4,-20.4,14,1.1),('steam:3',-10.8,-26.2,0,1.05),('bin:#3C7A72',10.4,-26.4,-10,1.1),('gas:#5E8E86',-16.8,-25.8,20,1.1),('crate:#C25A44:chi:1',4.4,-27.2,8,1.1),('sack',-4.6,-28.2,-4,1.0),('cart:3',17.6,-28.4,-8,1.15)): put_(*a)
    cat(empty((-14.6,21.8,G+.12),(0,0,20),1.25),'#D98A4E','#B8683A'); cat(empty((13.8,-15.4,G+.12),(0,0,200),1.2),'#C9CBD8','#8F95AC')
    game('bike',(14.4,23.4,G+.1),205,1.2)
    # lamps on brackets at both sides: pools of warm light
    for x,y,s in((-19.4,9.6,1),(19.6,8.6,-1),(-18.6,-8.6,1),(18.8,-7.6,-1),(-17.2,-22.6,1),(17.4,-23.6,-1)):
        e=empty((x,y,G)); d=clay('#33485A',.5); put(lathe([(.02,0),(.26,0),(.2,.2),(.08,.34),(.07,3.6),(.02,3.6)],n=16),d,e); put(tube([V((0,0,3.5)),V((s*.4,0,3.95)),V((s*1.1,0,3.8))],[.06,.06,.05],10),d,e); put(lathe([(.02,.3),(.12,.28),(.42,0),(.02,.04)],Matrix.Translation((s*1.1,0,3.5)),24),clay('#3F8F86',.5),e); put(ball((s*1.1,0,3.46),(.2,.2,.14)),glowing('#FFE0A0',3.2),e); lamp((x+s*1.1,y-.2,G+2.9),560,'#FFB45E',.4)
    # in front, under the keys: a low wall and the roofs of the next row
    box((60,.8,1.5),(0,-32.6,G+.7),stone('#4C6C7C','#3C5A6A',.85,.8,.2),None,.08)
    for r,yy in enumerate((-37.5,-46,-54.5)):
        for i in range(6):
            x=-25+i*10+(4 if r%2 else 0); c=['#6E4C62','#4F6A80','#74525E','#54667E','#6A4A66','#5A7080'][(i+2*r)%6]; e=empty((x,yy,G+.6)); box((9.4,7.4,1.2),(0,0,-.2),clay('#3E5266',.8),e,.05)
            for j in range(18): [put(tube([V((-4.5+j*.53,0,1.9)),V((-4.5+j*.53,t*3.9,.5))],.27,4,.5),clay(c,.8),e) for t in(-1,1)]
            put(tube([V((-4.7,0,2.0)),V((4.7,0,2.0))],.22,4),clay(darker(c,.85),.75),e)
    # steam over the towers and out of the kitchen
    for i,(x,y,z,w,d,s) in enumerate(((-6.6,31.6,4.4,2.6,2.6,.75),(6.6,31.8,4.0,2.6,2.6,.75),(-8.9,30.8,3.2,2.2,2.2,.6),(20,18.4,3.2,2.6,2.6,.6),(-10.8,-25,2.4,2.4,2.4,.5),(0,29.4,1.0,7,3.4,.4),(-15,12,.6,6,5,.22),(15,-4,.6,6,6,.2))): mist((x,y,G+z),(w,d),'#E4F0F2',s,.45 if w<4 else .22,i+2)
def light():
    sun((.42,.5,-.76),1.75,'#D8E6FF',5); sun((-.6,.25,-.6),.6,'#6FB8D0',30); area((0,16,13),(0,0,0),12,900,'#A8E0E8'); lamp((0,-5,5.5),260,'#FFC48A',1.0)
