# 6 · the goblins' camp in a clearing: a wall of pointed logs with a gate, tents of patched hide, big fires with pots, a watch tower, drums, and a heap of parcels they have taken. Dark violet earth, so that green goblins stand out.
SLAB=lambda:stone('#A48AA2','#80687F'); PALE=lambda:stone('#B8A0B2','#927A90')
LOG=lambda:clay(q.choice(['#7E5A58','#6E4E54','#8A6460','#75535A']),.85); CUT=lambda:clay('#C29A80',.8); ROPE=lambda:clay('#C8AE86',.8); HIDE=['#A8705E','#8A6A96','#6A7E96','#A88458','#7E6070']
def stake(x,y,h,r=.42,z=None,to=None):
    lx,ly=q.uniform(-.1,.1),q.uniform(-.06,.06); z=lift(x,y,2)-.2 if z is None else z; m=LOG(); put(tube([V((x,y,z)),V((x+lx*.5,y+ly,z+h*.5)),V((x+lx,y+ly,z+h))],[r*1.04,r,r*.96],8,1,False,14),m,to); put(lathe([(r*.98,0),(r*.6,r*1.2),(.03,r*2.3)],Matrix.Translation((x+lx,y+ly,z+h-.02)),14),CUT(),to)
def wall(P,h=2.8,gap=.86,skip=()):
    """logs side by side along a line, tied with rope"""
    P=[V((*p,0)) for p in P]; L=[]; d=0
    for a,b in zip(P,P[1:]):
        n=max(1,int((b-a).length/gap)); L+=[a.lerp(b,i/n) for i in range(n)]
    for i,p in enumerate(L):
        if q.random()<.035: stake(p.x,p.y,h*.45); continue
        stake(p.x,p.y,h*q.uniform(.86,1.12),q.uniform(.38,.46))
    for zz in(.32,.74):
        for a,b in zip(L,L[4:]): pass
        put(tube([V((p.x,p.y-.42,lift(p.x,p.y,2)-.2+h*zz)) for p in L],.13,len(L)*2),LOG(),None)
        for p in L[1::3]: put(torus((p.x,p.y-.2,lift(p.x,p.y,2)-.2+h*zz),.46,.06,(12,90,0)),ROPE(),None)
def torch(x,y,h=2.2,z=None,k=1.0,power=330,to=None):
    e=empty((x,y,lift(x,y,2) if z is None else z),(0,0,0),k,to); put(tube([V((0,0,-.2)),V((.04,0,h))],[.13,.11],6),LOG(),e); put(lathe([(.02,h-.1),(.2,h-.1),(.36,h+.3),(.3,h+.3),(.02,h+.12)],n=20),clay('#5A4A5E',.5),e); [flame((dx,dy,h+.1),hh,rr,(.05,0),e) for dx,dy,hh,rr in((0,0,1.0,.28),(-.16,-.06,.65,.18),(.16,.04,.7,.18))]
    if power: lamp((x,y-.8,(lift(x,y,2) if z is None else z)+h*k+.5),power,'#FF9A4A',.5)
def tent(x,y,k,c,turn=0,open_=True):
    """a cone of hides over poles, with patches and seams"""
    e=empty((x,y,lift(x,y,2)-.1),(0,0,turn),k); R=2.3; H_=4.0; m=clay(c,.85)
    fold=lambda a,z:.13*max(0,1-z/H_)*cos(9*a)
    put(lathe([(R,0),(R*.8,H_*.22),(R*.55,H_*.47),(R*.3,H_*.74),(R*.12,H_*.94)],n=90,wave=fold),m,e)
    for i in range(7): a=2*pi*i/7+.2; put(tube([V((R*.28*cos(a),R*.28*sin(a),H_*.76)),V((-R*.16*cos(a),-R*.16*sin(a),H_*1.2))],.075,4),LOG(),e)
    put(torus((0,0,H_*.86),R*.21,.09),ROPE(),e)
    if open_:
        f=lambda t,s_:V((s_*(1-t)*.92,-R*(1-.86*t)-.12+.05*abs(s_),H_*.62*t)); bm=bmesh.new(); bm.faces.new([bm.verts.new(v) for v in(f(0,-1),f(0,1),f(.5,.98),f(1,0),f(.5,-.98))]); put(mesh_of(bm),glowing('#E88A4A',.55),e,flat=True)
        for s_ in(-1,1): put(tube([f(0,s_*1.12),f(.5,s_*1.2),f(1,s_*.2)],[.16,.13,.08],8,.5),clay(darker(c,.8),.85),e)
    for i in range(4):
        a=q.choice([-2.7,-2.2,-.95,-.45])+q.uniform(-.15,.15); t=q.uniform(.12,.5); r=R*(1-.86*t)+.07; o=empty((r*cos(a),r*sin(a),H_*t),(0,0,math.degrees(a)+90),1,e); w=q.uniform(.34,.55); box((w,.05,w*1.1),(0,0,0),clay(q.choice(HIDE),.85),o,.02,(-28,0,q.uniform(-20,20)))
        [box((.035,.03,.16),(s_*w*.5,-.05,zz),ROPE(),o,.005,(-28,90,0)) for s_ in(-1,1) for zz in(-.14,.14)]
def pot(x,y,k=1.0):
    """a cauldron over a fire on three poles"""
    e=empty((x,y,lift(x,y,2)),(0,0,q.uniform(0,40)),k)
    for i in range(3): a=2*pi*i/3+.5; put(tube([V((1.5*cos(a),1.5*sin(a),-.1)),V((-.12*cos(a),-.12*sin(a),3.0))],.09,4),LOG(),e)
    put(tube([V((0,0,2.8)),V((0,0,1.9))],.035,3),clay('#4A4458',.5),e); iron=mat('#4A4558',.4,.4,bump=.03)
    put(lathe([(.02,.62),(.5,.64),(.86,.95),(.92,1.3),(.78,1.62),(.88,1.72),(.8,1.76),(.68,1.6),(.02,1.55)],n=44),iron,e); put(ball((0,0,1.6),(.7,.7,.05)),glossy('#D8742E',.2),e); [put(ball((.36*cos(a),.36*sin(a),1.66),(.14,.14,.09)),clay(c,.5),e) for a,c in((.4,'#F2C98A'),(2.2,'#D84A3A'),(4,'#8FC078'),(5.2,'#F2C98A'))]
    for i in range(7): a=2*pi*i/7; put(tube([V((1.05*cos(a),1.05*sin(a),.1)),V((.1*cos(a),.1*sin(a),.3))],.14,4),LOG(),e); put(ball((1.35*cos(a+.4),1.35*sin(a+.4),.08),(.3,.26,.2)),stone('#8A7690','#665470',.9,1.2,.5),e)
    fire((0,0,.15),.55,.9,11,int(x*3+y)%50+1,e); lamp((x,y-1.4*k,G+1.7*k),760*k,'#FF8E3E',.8)
def crate_(E,k): m=LOG(); box((1.3*k,1.2*k,1.1*k),(0,0,.55*k),clay('#8A6458',.85),E,.05); [box((1.38*k,.12,.16),(0,-.61*k,z*k),CUT(),E,.02) for z in(.14,.96)]; box((.14,.1,1.5*k),(0,-.63*k,.55*k),CUT(),E,.02,(0,52,0))
def barrel(E,k):
    put(lathe([(.02,0),(.5*k,0),(.62*k,.4*k),(.64*k,.7*k),(.5*k,1.3*k),(.44*k,1.3*k),(.02,1.24*k)],n=36,wave=lambda a,z:-.02*(cos(a*14)>.9)),clay('#8E6656',.8),E); [put(torus((0,0,z*k),r*k+.01,.05*k),clay('#5E566E',.45),E) for z,r in((.22,.57),(1.06,.565))]
def drum(E,k): put(lathe([(.02,0),(.62*k,0),(.86*k,.5*k),(.86*k,.9*k),(.7*k,1.36*k),(.02,1.36*k)],n=44),clay('#A84A42',.6),E); put(lathe([(.02,1.4*k),(.68*k,1.38*k),(.74*k,1.3*k),(.72*k,1.2*k)],n=44),clay('#E2CDB0',.7),E); [put(ball((.76*k*cos(a),.76*k*sin(a),1.22*k),.06*k,seg=8),clay('#E8B84A',.4),E) for a in [2*pi*i/14 for i in range(14)]]; [put(tube([V((s*.2*k,-.4*k,1.5*k)),V((s*-.3*k,.5*k,1.56*k))],.06*k,4),CUT(),E) for s in(-1,1)]
def shield(E,k,c): put(lathe([(.02,.2*k),(.3*k,.18*k),(.34*k,.12*k),(.86*k,.08*k),(.95*k,.05*k),(.95*k,-.05*k),(.02,-.05*k)],Matrix.Rotation(pi/2,4,'X'),40),clay(c,.7),E); put(torus((0,0,0),.92*k,.08*k,(90,0,0)),clay('#8A8298',.45),E); put(ball((0,-.16*k,0),(.26*k,.14*k,.26*k)),clay('#B8B0C4',.4),E)
def rack(E,k):
    [put(tube([V((x,0,-.1)),V((x,.0,2.0*k))],.09,4),LOG(),E) for x in(-1.3*k,1.3*k)]; put(tube([V((-1.5*k,0,1.7*k)),V((1.5*k,0,1.7*k))],.09,4),LOG(),E)
    for i in range(4): x=(-.95+i*.62)*k; put(tube([V((x,-.5*k,0)),V((x+.1,.05,2.4*k))],.05,4),CUT(),E); put(lathe([(.02,0),(.15*k,.12*k),(.02,.55*k)],Matrix.Translation((x+.1,.05,2.38*k)),8),STEEL(),E)
    shield(empty((-.4*k,-.75*k,.75*k),(-22,0,0),1,E),.85*k,'#7A5A8E')
def banner(x,y,c,h=4.6,k=1.0):
    """a cloth with a cooking pot sewn on it"""
    e=empty((x,y,lift(x,y,2)),(0,0,q.uniform(-10,10)),k); put(tube([V((0,0,-.2)),V((.06,0,h))],[.13,.1],6),LOG(),e); put(tube([V((-.95,0,h-.35)),V((.95,0,h-.35))],.08,4),LOG(),e); bm=bmesh.new(); L=[]
    for i in range(9): z=h-.42-i*.29; y_=-.1-.12*math.sin(i*.8); L.append([bm.verts.new((s_*(.8-.02*i)+.05*math.sin(i*.9),y_,z+(.0 if i<8 else (.32 if abs(s_)<.4 else -.05)))) for s_ in(-1,-.5,0,.5,1)])
    for A,B in zip(L,L[1:]): [bm.faces.new((A[j],A[j+1],B[j+1],B[j])) for j in range(4)]
    o=put(mesh_of(bm),clay(c,.8),e); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.05; w=clay('#EBD9B8',.7); z=h-1.6; put(lathe([(.02,-.24),(.3,-.2),(.42,0),(.38,.16),(.02,.16)],Matrix.Translation((0,-.26,z)),20),w,e).scale=(1,.35,1); put(tube([V((-.36,-.3,z+.24)),V((.36,-.3,z+.24))],.06,3),w,e); [put(tube([V((s_*.36,-.28,z+.08)),V((s_*.56,-.28,z+.16)),V((s_*.42,-.28,z-.06))],.05,6),w,e) for s_ in(-1,1)]
def tower(x,y,k=1.0,h=5.2):
    e=empty((x,y,lift(x,y,2)-.1),(0,0,0),k)
    for sx in(-1,1):
        for sy in(-1,1): put(tube([V((sx*1.45,sy*1.3,0)),V((sx*1.1,sy*1.0,h))],.2,6),LOG(),e)
    for zz in(1.5,3.2): [put(tube([V((-1.35,sy*1.2,zz-.7)),V((1.25,sy*1.1,zz+.8))],.1,4),LOG(),e) for sy in(-1,1)]
    for i in range(7): box((2.9,.4,.16),(0,-1.25+i*.42,h),LOG(),e,.03)
    for i in range(8): stake(-1.45+i*.415,-1.4,.75,.2,h,e)
    for sx in(-1.4,1.4): [stake(sx,-1.0+i*.42,.75,.2,h,e) for i in range(6)]
    for sx in(-1,1): put(tube([V((sx*1.15,1.1,h)),V((sx*1.1,1.1,h+2.5))],.12,4),LOG(),e); put(tube([V((sx*1.15,-1.1,h)),V((sx*1.1,-1.1,h+1.9))],.12,4),LOG(),e)
    for r,(R0,z0,c) in enumerate(((2.3,h+1.75,'#A8845C'),(1.6,h+2.4,'#97744F'),(.9,h+3.05,'#A8845C'))): put(lathe([(R0,z0),(R0*.62,z0+.62),(.05,z0+1.25)],n=60,wave=lambda a,z,R0=R0:.1*cos(16*a)*R0/2),clay(c,.95),e)
    put(ball((0,-1.0,h+1.35),(.2,.2,.26)),glowing('#FFB45A',2.6),e); lamp((x,y-2.6*k,G+(h+1.2)*k),420,'#FF9E4E',.6)
def loot(x,y,k=1.0):
    """the parcels they took from the riders"""
    e=empty((x,y,lift(x,y,2)),(0,0,0),k); C=['#E3573C','#F2E4CC','#3F9E8E','#F0B83E','#F2E4CC']
    for i in range(20):
        a=q.uniform(0,6.3); r=1.7*math.sqrt(q.random()); z=max(0,(1.5-r)*.75); w=q.uniform(.55,.85); o=empty((r*cos(a),r*sin(a)*.8,z),(q.uniform(-14,14),q.uniform(-14,14),q.uniform(0,90)),1,e); c=q.choice(C); box((w,w*.8,w*.6),(0,0,w*.3),clay(c,.6),o,.05); box((w*1.04,w*.84,w*.12),(0,0,w*.6),clay('#C9402F' if c!='#E3573C' else '#F2E4CC',.6),o,.03)
def dark(E,k):
    """a tree of the wood outside"""
    put(tube([V((0,0,-.2)),V((.08*k,0,1.0*k)),V((0,0,1.9*k))],[.22*k,.17*k,.14*k],8),clay('#5A445E',.9),E); c=q.choice(['#3E4E70','#4A4A74','#38536E']); [put(ball((x*k,y*k,z*k),(r*k,r*k,r*.9*k)),clay(c,.85),E) for x,y,z,r in((0,0,2.3,.85),(-.6,.1,1.95,.55),(.6,-.1,2.0,.58),(.1,-.45,1.85,.55),(.05,.1,2.9,.55))]
def world():
    field(ground_mat(['#46395A','#54435F','#5F4C62'],.17,.75,2.6),.5,2,.2); stones(SLAB(),PALE(),.62); reach(SLAB(),PALE())
    # trodden paths: lighter earth, and pebbles
    for i in range(150):
        a=q.uniform(0,6.3); r=q.uniform(8.8,30); x,y=r*cos(a),r*sin(a)
        if abs(r-REACH)>.9: put(ball((x,y,lift(x,y,2)+.02),(q.uniform(.12,.34),q.uniform(.1,.26),q.uniform(.08,.16))),stone(*q.choice((('#8A7690','#665470'),('#9A8496','#74607A'))),.9,1.2,.4),None)
    t_=[clay('#5E6E78',.9),clay('#7A6A8A',.9),clay('#6E7A70',.9)]
    for i in range(230):
        x,y=q.uniform(-24,24),q.uniform(-34,44); d=math.hypot(x,y)
        if d<8.3 or abs(d-REACH)<.7: continue
        c=q.choice(t_); u=q.uniform(.9,1.6)
        for k in range(4): a=q.uniform(0,6.3); put(tube([V((x,y,G)),V((x+.09*u*cos(a),y+.09*u*sin(a),G+.2*u)),V((x+.24*u*cos(a),y+.24*u*sin(a),G+.34*u))],[.05*u,.045*u,.01],5,1,True,6),c,None)
    # the wall with its gate at the far side
    ell=lambda a,k=1.2:(F1*k*cos(a),F2*k*sin(a)); wall([ell(rad(t)) for t in range(14,76,6)]+[(4.6,33.6)],3.0); wall([(-4.6,33.6)]+[ell(rad(t)) for t in range(106,170,6)],3.0)
    wall([ell(rad(t),1.12) for t in range(-162,-104,8)],1.5); wall([ell(rad(t),1.12) for t in range(-76,-16,8)],1.5)
    tower(-6.9,35.6,1.05); tower(6.9,35.6,1.05)
    g=empty((0,34.2,G)); [put(tube([V((s*3.5,0,-.2)),V((s*3.35,0,6.2))],[.5,.42],8),LOG(),g) for s in(-1,1)]; put(tube([V((-4.6,-.1,5.5)),V((4.6,-.1,5.5))],.42,8),LOG(),g); put(tube([V((-4.2,0,4.6)),V((4.2,0,4.6))],.26,8),LOG(),g); [put(torus((s*3.4,-.05,5.5),.62,.12,(0,90,20*s)),ROPE(),g) for s in(-1,1)]
    for s in(-1,1): put(tube([V((s*.5,-.4,6.1)),V((s*1.7,-.4,6.5)),V((s*2.5,-.4,7.7)),V((s*2.2,-.4,8.6))],[.34,.3,.2,.04],20),clay('#E6D6BE',.5),g)
    shield(empty((0,-.62,5.6),(-10,0,0),1,g),1.45,'#8E3F48'); ww=empty((0,-1.05,5.5),(-10,0,0),1.35,g); w_=clay('#F0DCB4',.5); put(lathe([(.02,-.26),(.32,-.2),(.5,.04),(.44,.1),(.02,.1)],n=24),w_,ww).scale=(1,.35,1); [put(tube([V((x,0,.2)),V((x+.07,0,.32)),V((x-.04,0,.46))],.045,6),w_,ww) for x in(-.22,0,.22)]
    quads([((-3.0,34.6,G+.05),(3.0,34.6,G+.05),(3.0,34.6,G+4.4),(-3.0,34.6,G+4.4))],clay('#2C2440',.9)); [torch(s*4.3,32.6,2.8,None,1.15,560) for s in(-1,1)]; taken.extend([(0,34,6),(-6.9,35,3.2),(6.9,35,3.2),(-4.3,32,1),(4.3,32,1)])
    for x,y,k,c,t in((-14.2,28.4,1.25,HIDE[0],14),(14.4,28.0,1.3,HIDE[1],-14),(-20.3,21.0,1.25,HIDE[2],34),(20.6,20.2,1.2,HIDE[3],-34),(-21.6,8.5,1.1,HIDE[4],60),(21.8,-6.5,1.1,HIDE[0],-70)): tent(x,y,k,c,t); taken.append((x,y,2.6*k))
    for x,y,k in((-9.6,25.4,1.05),(17.6,11.4,1.0),(-18.6,-13.6,1.0)): pot(x,y,k); taken.append((x,y,2.0*k))
    loot(9.2,25.6,1.15); taken.append((9.2,25.6,2.4)); loot(-20.0,1.0,.9); taken.append((-20,1,1.9))
    rack(empty((-17.0,15.0,G),(0,0,28)),1.0); taken.append((-17,15,1.6)); rack(empty((15.8,23.4,G),(0,0,-22)),.95); taken.append((15.8,23.4,1.6))
    for x,y,k in((-5.6,29.8,1.0),(5.8,30.2,.85),(19.4,3.2,1.0),(-15.6,-20.2,1.0)): drum(empty((x,y,lift(x,y,2))),k); taken.append((x,y,k))
    for x,y,c in((-12.2,31.2,'#A8433E'),(12.0,31.4,'#7A4E94'),(19.6,-13.6,'#A8433E'),(-20.8,-6.4,'#7A4E94')): banner(x,y,c); taken.append((x,y,1.1))
    for x,y in((18.8,15.6),(-19.0,11.6),(17.0,-17.6),(-12.0,-24.6),(12.4,-24.8)): torch(x,y); taken.append((x,y,.9))
    for i,(x,y) in enumerate(((-18.6,17.6),(20.2,8.4),(-20.6,-10.0),(17.8,-20.6),(-8.0,-28.6),(8.4,-28.4),(13.2,25.4),(-6.6,27.0))):
        E=empty((x,y,lift(x,y,2)),(0,0,q.uniform(-20,20))); (crate_ if i%2 else barrel)(E,1.05); (barrel if i%2 else crate_)(empty((1.4,.25,0),(0,0,12),1,E),.9); taken.append((x,y,1.7))
    for i in range(1700):       # the wood outside the wall
        x,y=q.uniform(-34,34),q.uniform(-56,64); e=far(x,y)
        if e<1.3 or e>2.3 or (abs(x)<5 and 0<y<44): continue
        if y<0 and e<1.2: continue
        k=q.uniform(1.5,2.3)
        if free(x,y,k*1.05): dark(empty((x,y,lift(x,y,2)-.1)),k)
    for i in range(500):        # stumps and rocks at the foot of the wall
        x,y=q.uniform(-24,24),q.uniform(-34,34); e=far(x,y)
        if e<1.0 or e>1.12: continue
        k=q.uniform(.6,.95)
        if free(x,y,k*1.6):
            E=empty((x,y,lift(x,y,2)-.1))
            if q.random()<.5: put(ball((0,0,.1),(k,k*.8,k*.6)),stone('#7E6C8C','#5E4E6E',.9,1.0,.6),E)
            else: put(lathe([(k*.8,0),(k*.6,.2),(k*.55,.75),(.02,.74)],n=30,wave=lambda a,z:.05*cos(5*a)),LOG(),E); put(lathe([(.02,.78),(k*.5,.76)],n=24),CUT(),E)
    for i,(x,y,w,d) in enumerate(((-9.6,26.6,4,4),(17.6,12.6,4,4),(-18.6,-12.4,4,4),(-15,33,13,6),(16,33,13,6))): mist((x,y,G+(3.2 if i<3 else 1.0)+.1*i),(w,d),'#D8C4E0',.45,.4 if i<3 else .2,i+1)
def light():
    sun((.42,.5,-.76),1.95,'#FFD9C4',6); sun((-.6,.25,-.6),.7,'#8F9CFF',30); area((0,16,13),(0,0,0),12,950,'#E0A8F0'); lamp((0,-5,5.5),260,'#FFC48A',1.0)
