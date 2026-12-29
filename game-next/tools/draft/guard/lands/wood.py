# 5 · deep in an old wood: a hollow tree with light in it, trunks like towers with lianas between them, big leaves, ferns, giant flowers; the open ground is dark moss, blue rather than green
SLAB=lambda:stone('#7E9FB0','#5C7F94'); PALE=lambda:stone('#98B4BE','#73939F'); BARK=lambda:stone('#6A5674','#4C3D5C',.95,.8,.8); BARK2=lambda:stone('#5E5270','#433A58',.95,.8,.8)
LEAF=['#2E7A66','#37896C','#2A6C68','#458F62']; DARKL=['#1F5A5C','#245F56','#1D4F5A']
def leaf(E,L,W_,c,az,up,bend=1.0,cuts=False):
    """one big leaf from the ground, bent over, with a pale rib"""
    bm=bmesh.new(); n=16; a=rad(az); u=V((cos(a),sin(a),0)); s=V((-sin(a),cos(a),0)); rows=[]; mid=[]
    for i in range(n+1):
        t=i/n; p=u*(L*t*(.55+.45*t*bend))+V((0,0,L*up*(1.5*t-1.35*t*t*bend))); w=W_*(math.sin(pi*min(1,t*.93+.07))**.7)*(1 if not cuts or i%4 else .45)*(0 if i==n else 1); mid.append(p+V((0,0,.02))); rows.append([bm.verts.new(p+s*w*k+V((0,0,abs(k)*w*.32))) for k in(-1,-.5,0,.5,1)])
    for A,B in zip(rows,rows[1:]):
        for k in range(4): bm.faces.new((A[k],A[k+1],B[k+1],B[k]))
    o=put(mesh_of(bm),clay(c,.55),E); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.04; put(tube(mid[:-1],[.05*L/2]*(n-1)+[.02],n,1),clay('#8CC08A',.6),E)
def bush(E,k,c=None,cuts=None):
    n=q.randint(6,8); o=q.uniform(0,360)
    for i in range(n): leaf(E,k*q.uniform(.85,1.2),k*q.uniform(.24,.34),c or q.choice(LEAF),o+360*i/n+q.uniform(-14,14),q.uniform(.55,1.0),q.uniform(.85,1.1),q.random()<.4 if cuts is None else cuts)
def fern(E,k):
    m=clay(q.choice(LEAF),.7); n=7; o=q.uniform(0,6)
    for i in range(n):
        a=o+2*pi*i/n; L=k*q.uniform(.9,1.2); f=lambda t:V((cos(a)*L*t,sin(a)*L*t,L*(1.35*t-1.3*t*t))); put(tube([f(j/8) for j in range(9)],[.045*k]*8+[.01],10),m,E); s=V((-sin(a),cos(a),0))
        for j in range(2,9):
            t=j/9; w=.36*k*(1-t)*1.2+.05
            for d in(-1,1): put(tube([f(t),f(t)+s*d*w*.6+V((0,0,.02)),f(t)+s*d*w+V((cos(a),sin(a),-.12))*w*.5],[.06*k,.055*k,.01],6,.35),m,E)
def tufts(E,B,n):
    """bunches of leaves on the round crowns, lighter, turned to the light"""
    for i in range(n):
        x,y,z,r,h=q.choice(B); a=q.uniform(0,6.3); b=q.uniform(.05,1.35); p=V((x+r*cos(b)*cos(a),y+r*cos(b)*sin(a),z+h*sin(b))); c=clay(q.choice(['#2A6E62','#317A66','#265F62','#235A58','#3A866E']),.85); s=q.uniform(.75,1.2)
        for d in((0,0),(s*.8,.1),(-s*.7,.15),(.1,-s*.7)): put(ball(p+V((d[0],d[1],q.uniform(-.1,.16))),(s*.78,s*.7,s*.56),(q.uniform(-20,20),q.uniform(-20,20),0),seg=16),c,E)
def trunk(x,y,r,h,vines=True,crown=True):
    E=empty((x,y,lift(x,y,2)-.2)); m=BARK() if q.random()<.5 else BARK2(); lean=q.uniform(-.6,.6); f=lambda a,z:.09*r*cos(5*a+z*.35)+.05*r*cos(11*a-z*.5)
    put(tube([V((0,0,0)),V((lean*.3,0,h*.35)),V((lean*.8,.1,h*.7)),V((lean,.2,h))],[r*1.12,r*.88,r*.8,r*.86],26,1,False,28),m,E); put(lathe([(r*1.7,0),(r*1.32,.35*r),(r*1.08,1.0*r),(r*.95,2.0*r)],n=60,wave=lambda a,z:(.22*r*max(0,1-z/(2*r)))*cos(6*a)),m,E)
    for i in range(6): a=2*pi*i/6+q.uniform(-.25,.25); L=r*q.uniform(1.9,2.7); put(tube([V((r*.8*cos(a),r*.8*sin(a),.7*r)),V((L*.7*cos(a+.1),L*.7*sin(a+.1),.26*r)),V((L*cos(a+.2),L*sin(a+.2),-.05))],[.36*r,.24*r,.06*r],12),m,E)
    for i in range(5): a=q.uniform(-2.7,-.4); put(ball((r*1.0*cos(a),r*.95*sin(a),q.uniform(.5,h*.6)),(.4*r,.24*r,.3*r)),clay(q.choice(['#2F7A68','#3E8E70']),.9),E)
    if vines:
        for k in range(2):
            a0=q.uniform(0,6); P=[V(((r*1.02)*cos(a0+j*.42)+lean*.8*j/16,(r*1.02)*sin(a0+j*.42),.3+j*h/17)) for j in range(17)]; put(tube(P,.1*r+.03,50),clay('#3C7E5C',.8),E)
            for p in P[1::2]: put(ball(p+V((0,-.1,.05)),(.26,.16,.2)),clay(q.choice(LEAF),.7),E)
    if crown:
        for i in range(9): a=2*pi*i/9; d=r*q.uniform(1.2,2.4); put(ball((lean+d*cos(a),d*sin(a),h+q.uniform(-.4,1.2)),(r*1.35,r*1.3,r*.95)),clay(q.choice(DARKL),.85),E)
        put(ball((lean,0,h+1.4),(r*2.0,r*2.0,r*1.2)),clay(q.choice(DARKL),.85),E); tufts(E,[(lean,0,h+1.4,r*2.0,r*1.2)]+[(lean+r*1.8*cos(2*pi*i/9),r*1.8*sin(2*pi*i/9),h+.4,r*1.35,r*.95) for i in range(9)],int(17*r))
    return E
def liana(a,b,sag,leaves=9,r=.12):
    a,b=V(a),V(b); f=lambda t:a.lerp(b,t)-V((0,0,sag*4*t*(1-t))); put(tube([f(i/20) for i in range(21)],r,40),clay('#4A6E58',.85),None)
    for i in range(leaves):
        t=(i+.5)/leaves+q.uniform(-.03,.03); p=f(t); L=q.uniform(.5,1.5); put(tube([p,p-V((q.uniform(-.1,.1),0,L*.5)),p-V((0,0,L))],[.05,.045,.02],6),clay('#4A7A5C',.85),None); [put(ball(p-V((q.uniform(-.16,.16),.05,L*u)),(.17,.1,.2)),clay(q.choice(LEAF),.7),None) for u in(.25,.55,.85,1)]
def giant(E,k,c='#C24A54'):
    """a flower as wide as a cart wheel"""
    m=mat(c,.6,sss=.1,bump=.1); sp=clay('#F0C0B0',.7)
    for i in range(5):
        a=2*pi*i/5+.3; e=empty((.78*k*cos(a),.78*k*sin(a),.2*k),(0,-14,math.degrees(a)),1,E); put(ball((0,0,0),(.66*k,.58*k,.16*k)),m,e); [put(ball((q.uniform(-.4,.45)*k,q.uniform(-.36,.36)*k,.15*k),(.09*k,.08*k,.04*k)),sp,e) for _ in range(6)]
    put(lathe([(.36*k,.16*k),(.6*k,.22*k),(.62*k,.4*k),(.44*k,.5*k),(.34*k,.36*k),(.02,.2*k)],n=44),mat(darker(c,.8),.6,bump=.1),E); [put(lathe([(.02,.46*k),(.035*k,.4*k),(.05*k,.2*k),(.02,.2*k)],Matrix.Translation((.16*k*cos(a),.16*k*sin(a),0)),8),clay('#F2C98A',.6),E) for a in(0,1.3,2.5,3.8,5)]
def shroom_(E,k,c):
    put(tube([V((0,0,-.05)),V((.05*k,0,.5*k)),V((0,0,.8*k))],[.15*k,.1*k,.09*k],8),clay('#CFE0DC',.6),E); m=mat(c,.4,coat=.4,bump=0); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=.35; put(lathe([(.02,.68*k),(.55*k,.66*k),(.6*k,.74*k),(.42*k,1.02*k),(.02,1.16*k)],n=30),m,E)
def oldtree(x,y,k=1.0):
    """the oldest tree, hollow; somebody lives in there"""
    E=empty((x,y,G+.2),(0,0,0),k); m=BARK(); R=3.4
    put(lathe([(R*1.75,-.3),(R*1.38,.5),(R*1.14,1.7),(R*1.0,3.4),(R*.94,6.0),(R*1.0,8.6),(R*1.1,10)],n=96,wave=lambda a,z:(.34*max(.25,1-z/6))*cos(8*a+.6)+.1*cos(17*a+z*.4)-1.9*max(0,-sin(a))**8*max(0,1-z/2.6)),m,E)
    for i in range(11): a=-pi/2+(i-5)*.42+(.24 if i>5 else -.24 if i<5 else 9); L=R*q.uniform(1.9,2.5); a=(a if i!=5 else pi/2); put(tube([V((R*.9*cos(a),R*.9*sin(a),1.7)),V((L*.72*cos(a),L*.72*sin(a),.75)),V((L*cos(a+.12),L*sin(a+.12),-.1))],[.85,.6,.14],16),m,E)
    # the hollow: an arch of bark with light behind
    A=[(1.35*cos(t),2.1+1.7*sin(t)) for t in [pi*i/14 for i in range(15)]]; bm=bmesh.new(); bm.faces.new([bm.verts.new((x_,-R*1.32,z)) for x_,z in [(-1.35,.1)]+A[::-1]+[(1.35,.1)]][::-1]); put(mesh_of(bm),glowing('#FFD27A',1.25),E,flat=True)
    put(tube([V((-1.55,-R*1.34,-.1))]+[V((x_*1.14,-R*1.34,z*1.02)) for x_,z in A[::-1]]+[V((1.55,-R*1.34,-.1))],.34,44),stone('#7E6888','#5A4A6C',.95,.8,.8),E); box((2.8,.5,.3),(0,-R*1.42,.12),SLAB(),E,.08); box((3.4,1.1,.2),(0,-R*1.6,-.05),PALE(),E,.08)
    for s in(-1,1): put(ball((s*1.95,-R*1.12,4.4),(.34,.16,.4)),glowing('#FFC86A',1.0),E); put(torus((s*1.95,-R*1.14,4.4),.42,.12,(90,0,0)),BARK2(),E)
    for i in range(16): a=2*pi*i/16; d=R*q.uniform(1.0,2.0); put(ball((d*cos(a),d*sin(a)+.6,10+q.uniform(-.6,1.6)),(2.3,2.2,1.6)),clay(q.choice(DARKL+LEAF[:2]),.85),E)
    put(ball((0,1,11.6),(5,4.6,2.4)),clay(DARKL[1],.85),E); tufts(E,[(0,1,11.6,5,2.4)]*3+[(5*cos(2*pi*i/16),5*sin(2*pi*i/16)+.6,10.5,2.3,1.6) for i in range(16)],80)
    for i in range(12): a=-pi*(i+.5)/12; p=V((R*1.7*cos(a),R*1.5*sin(a),10)); L=q.uniform(2.4,5.2); put(tube([p,p-V((0,0,L*.5)),p-V((.1,0,L))],[.07,.06,.02],8),clay('#4A7A5C',.85),E); [put(ball(p-V((q.uniform(-.14,.14),.06,L*u)),(.2,.12,.24)),clay(q.choice(LEAF),.7),E) for u in(.3,.5,.7,.85,1)]
    lamp((x,y-(R*1.32+2.6)*k,G+2.2*k),900,'#FFC46A',1.0)
def world():
    field(ground_mat(['#1E4152','#26505A','#33456C'],.17,.6),.5,2,.18); stones(SLAB(),PALE(),.6); reach(SLAB(),PALE())
    t_=[clay('#2F6E68',.9),clay('#3A7E70',.9),clay('#46588C',.9)]
    for i in range(460):
        x,y=q.uniform(-24,24),q.uniform(-34,44); d=math.hypot(x,y)
        if d<8.3 or abs(d-REACH)<.7: continue
        c=q.choice(t_); u=q.uniform(1.0,1.8)
        for k in range(4): a=q.uniform(0,6.3); put(tube([V((x,y,G)),V((x+.09*u*cos(a),y+.09*u*sin(a),G+.2*u)),V((x+.24*u*cos(a),y+.24*u*sin(a),G+.34*u))],[.05*u,.045*u,.01],5,1,True,6),c,None)
    oldtree(0,37.5,1.05); taken.append((0,37,7.4))
    # the big trunks: tall ones only where they hide nothing
    for x,y,r,h in((-11.8,34.5,1.7,10.5),(11.6,35.0,1.6,10),(-20.5,31.5,1.9,10),(20.2,31.0,1.8,10.5),(-16.6,41,1.6,10),(16.8,42,1.7,10),(-25,24,1.9,8.5),(25,23.5,1.9,8.5),(-24.8,40,1.8,9),(24.8,40,1.7,9),(-7.5,48,1.6,9),(7.8,49,1.7,9),(-23.5,8.5,1.7,6.5),(23.8,6.5,1.7,6.5),(-13,52,1.7,8),(14,53,1.7,8),(0,56,1.8,8),(-22,53,1.8,8),(23,53,1.8,8)): trunk(x,y,r,h); taken.append((x,y,r*2.0))
    for a,b,s,n in(((-20.5,30,8.4),(-11.8,33,9.4),2.6,8),((-11.8,33,9.0),(-4.2,33.6,9.8),2.0,6),((4.2,33.6,9.8),(11.6,33.4,8.8),2.0,6),((11.6,33.4,9.2),(20.2,29.6,8.6),2.6,8),((-25,23,7.2),(-20.5,30,7.4),1.8,5),((25,22.4,7.2),(20.2,29.6,7.4),1.8,5)): liana(a,b,s,n)
    # stumps and trunks in front stay low
    for x,y,r in((-20.4,-17.5,1.5),(19.8,-20.5,1.6),(-9.5,-31.5,1.5),(9.0,-33,1.5)):
        E=empty((x,y,lift(x,y,2)-.1)); put(lathe([(r*1.6,0),(r*1.2,.4),(r,1.1),(r*.98,1.6),(.02,1.55)],n=60,wave=lambda a,z:.16*max(0,1-z)*cos(6*a)),BARK(),E); put(lathe([(.02,1.6),(r*.86,1.58)],n=40),clay('#9A7E86',.8),E); [put(torus((0,0,1.61),r*u,.03),clay('#7A6270',.8),E) for u in(.25,.5,.72)]; [shroom_(empty((r*1.2*cos(a),r*1.2*sin(a),.1),to=E),q.uniform(.7,1.1),'#6FD8C0') for a in(-2.2,-1.3,-.5)]; taken.append((x,y,r*1.7))
    for x,y,k,c in((-15.8,20.5,1.35,'#B8505C'),(17.2,16.5,1.2,'#8C5AA8'),(16.4,-14.8,1.15,'#B8505C'),(-17.2,-9.0,1.0,'#8C5AA8'),(-12.4,-24.6,1.4,'#B8505C')): giant(empty((x,y,G)),k,c); taken.append((x,y,k*1.7))
    for i in range(1900):
        x,y=q.uniform(-34,34),q.uniform(-56,64); e=far(x,y)
        if e<1.03 or e>2.2: continue
        k=q.uniform(1.0,1.4) if e<1.16 else q.uniform(1.5,2.3)
        if not free(x,y,k*1.0): continue
        E=empty((x,y,lift(x,y,2)-.1)); w=q.random()
        if w<.5: bush(E,k*1.25)
        elif w<.76: fern(E,k*1.15)
        elif w<.88: [shroom_(empty((q.uniform(-.8,.8)*k*.7,q.uniform(-.5,.5)*k*.7,0),to=E),k*q.uniform(.55,1.0),q.choice(['#6FD8C0','#A98CF0','#6FD8C0'])) for _ in range(3)]
        else: put(ball((0,0,.1),(k*.75,k*.62,k*.5)),stone('#5E7690','#435A78',.9,1.0,.6),E); put(ball((0,.05,k*.34),(k*.6,k*.5,k*.26)),clay('#2F7466',.95),E)
    # creepers on the ground, from the rim inwards
    for a0,r0,r1 in((.35,24,17.2),(1.1,25,17.6),(2.0,26,18),(2.75,23,17),(3.5,23,17.2),(4.3,25,18),(5.1,25,18.4),(5.9,23,17)):
        P=[V(((lerp(r0,r1,j/10))*cos(a0+.05*math.sin(j*1.3)+.03*j),(lerp(r0,r1,j/10))*sin(a0+.05*math.sin(j*1.3)+.03*j),G+.1)) for j in range(11)]; put(tube(P,[.15-.011*j for j in range(11)],40),clay('#4A6E5C',.85),None)
        for j,p in enumerate(P[1:]): [put(ball(p+V((s*.3,.2*s,.06)),(.27,.18,.06),(0,0,q.uniform(0,90))),clay(q.choice(LEAF),.7),None) for s in(-1,1)]
    strewn(20,lambda e,i:shroom_(e,q.uniform(.4,.6),q.choice(['#6FD8C0','#A98CF0'])) if i%2 else fern(e,q.uniform(.5,.7)))
    for i in range(46): a=q.uniform(0,6.3); r=q.uniform(12,34); put(ball((r*cos(a),r*sin(a),G+q.uniform(1,4)),q.uniform(.05,.09),seg=8),glowing('#FFE59A',2.4),None).visible_shadow=False
    for i,(x,y,w,d) in enumerate(((-15,25,14,8),(16,23,14,8),(-19,-3,8,10),(20,-6,8,10),(-10,-26,16,8),(14,-28,16,8),(0,31,12,5))): mist((x,y,G+.9+.12*i),(w,d),'#A8DCD0',.42,.2,i+1)
def light():
    sun((.42,.5,-.76),2.0,'#E8F2DC',5); sun((-.6,.25,-.6),.6,'#7FB0FF',30); area((0,16,13),(0,0,0),12,900,'#A8F0D0'); lamp((0,-5,5.5),260,'#FFC48A',1.0)
