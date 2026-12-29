# 7 · an old graveyard under the moon: rounded stones with a bowl carved into them, bare trees, stone lanterns with a green flame, mist. No signs of any faith.
SLAB=lambda:stone('#9A9CBE','#787AA6'); PALE=lambda:stone('#B0AECB','#8B8AB4')
ST=lambda:stone('#9AA4C6','#707AA2',.9,1.4,.5); ST2=lambda:stone('#828DB2','#5D6790',.9,1.4,.5); MOSS=lambda:clay('#3E7A6C',.9); GHOST='#7CFFC8'
def carve(e,z,k):
    """a bowl, a pair of chopsticks and steam, cut into the stone"""
    d=clay('#3C4468',.9); y=-.2*k
    put(tube([V((-.3*k,y,z)),V((-.24*k,y,z-.2*k)),V((0,y,z-.29*k)),V((.24*k,y,z-.2*k)),V((.3*k,y,z))],.034*k,14),d,e); put(tube([V((-.36*k,y,z)),V((.36*k,y,z))],.034*k,4),d,e)
    for x in (-.13,.0,.13): put(tube([V((x*k,y,z+.1*k)),V((x*k+.05*k,y,z+.18*k)),V((x*k-.03*k,y,z+.27*k)),V((x*k+.02*k,y,z+.35*k))],.022*k,8),d,e)
def tomb_(E,k,kind=None,carved=True):
    kind=q.randint(0,2) if kind is None else kind; m=ST() if q.random()<.6 else ST2(); e=empty((0,0,0),(q.uniform(-9,5),q.uniform(-8,8),q.uniform(-16,16)),1,E); w=.62*k; h=1.5*k
    if kind==0: P_=[(-w,0),(w,0)]+[(w*cos(a),h-w+w*sin(a)) for a in [pi*i/14 for i in range(15)]]
    elif kind==1: P_=[(-w,0),(w,0),(w,h*.86),(w*.62,h),(-w*.62,h),(-w,h*.86)]
    else: P_=[(-w*1.1,0),(w*1.1,0),(w*1.1,h*.62)]+[(w*1.1*cos(a),h*.62+w*.62*sin(a)) for a in [pi*i/12 for i in range(13)]]
    bm=bmesh.new(); A=[bm.verts.new((x,-.17*k,z-.1)) for x,z in P_]; B=[bm.verts.new((x,.17*k,z-.1)) for x,z in P_]; bm.faces.new(A); bm.faces.new(B[::-1]); n=len(P_)
    for i in range(n): bm.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bev(put(mesh_of(bm),m,e,flat=True),.05*k); box((w*2.6,.62*k,.24*k),(0,0,.06*k),ST2(),E,.05)
    if carved: carve(e,h*.55,k*.85)
    for i in range(3): put(ball((q.uniform(-w,w),-.26*k,.12*k),(.22*k,.16*k,.12*k)),MOSS(),E)
    if q.random()<.5: put(ball((q.uniform(-.3,.3)*k,-.02,h-.12*k),(.3*k,.24*k,.09*k)),MOSS(),e)
def bare(E,k):
    c=clay(q.choice(['#4C4468','#544A70','#463F62']),.9); T=[V((0,0,-.1)),V((q.uniform(-.15,.15)*k,0,.9*k)),V((q.uniform(-.3,.3)*k,.05,1.8*k)),V((q.uniform(-.2,.2)*k,.0,2.6*k))]; put(tube(T,[.26*k,.19*k,.14*k,.08*k],14),c,E)
    for i in range(6):
        t=q.uniform(.5,1); p=T[1].lerp(T[2],t) if i<3 else T[2].lerp(T[3],t); a=q.uniform(0,6.3); u=q.uniform(.6,1.05)*k; p1=p+V((u*.55*cos(a),u*.4*sin(a),.22*k)); p2=p1+V((u*.5*cos(a+.5),u*.35*sin(a+.5),.5*k)); put(tube([p,p1,p2],[.09*k,.065*k,.012],10),c,E); put(tube([p1,p1+V((u*.35*cos(a-.7),u*.3*sin(a-.7),.3*k))],[.055*k,.01],5),c,E)
    for i in range(4): a=2*pi*i/4+.4; put(tube([V((0,0,.12*k)),V((.3*k*cos(a),.3*k*sin(a),.06*k)),V((.55*k*cos(a),.55*k*sin(a),-.05))],[.13*k,.09*k,.02],8),c,E)
def lantern(x,y,z=None,k=1.0):
    E=empty((x,y,lift(x,y,2) if z is None else z),(0,0,q.uniform(-10,10)),k); m=PALE(); box((.95,.95,.22),(0,0,.1),SLAB(),E,.05); put(lathe([(.02,.2),(.24,.2),(.18,.4),(.17,1.15),(.3,1.32),(.02,1.32)],n=24),m,E); box((.86,.86,.14),(0,0,1.38),SLAB(),E,.04)
    for a in (-1,1):
        for b in (-1,1): box((.12,.12,.55),(a*.3,b*.3,1.7),m,E,.02)
    put(ball((0,0,1.68),(.2,.2,.26)),glowing(GHOST,3.2),E); put(lathe([(.02,1.96),(.72,1.96),(.66,2.06),(.24,2.34),(.1,2.44),(.02,2.5)],n=6),SLAB(),E,flat=True); lamp((x,y-.7*k,E.location.z+1.5*k),300*k,'#5CF0B4',.4)
def bones(E,i):
    m=clay('#CFCBDD',.7); k=q.uniform(.5,.75); a=q.uniform(0,180); e=empty((0,0,.08),(0,0,a),k,E)
    if i%3==0:
        put(ball((0,0,.26),(.36,.4,.33)),m,e); put(ball((0,-.24,.1),(.22,.2,.16)),m,e); [put(ball((s*.14,-.36,.27),(.095,.06,.11)),clay('#2C2A48',.8),e) for s in(-1,1)]
    else: put(tube([V((-.5,0,.08)),V((.5,0,.08))],.075,4),m,e); [put(ball((s*.52,t*.08,.09),.11),m,e) for s in(-1,1) for t in(-1,1)]
def glowshroom(E,k,c):
    put(tube([V((0,0,-.05)),V((.04*k,0,.5*k))],[.1*k,.07*k],6),clay('#CFE8E4',.6),E); m=mat(c,.4,coat=.4,bump=0); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=.8; put(lathe([(.02,.42*k),(.4*k,.42*k),(.42*k,.5*k),(.3*k,.72*k),(.02,.82*k)],n=28),m,E)
def fence(x0,y0,x1,y1):
    m=clay('#3A3A5E',.6); a,b=V((x0,y0,0)),V((x1,y1,0)); n=max(2,int((b-a).length/.72))
    z=lambda p:lift(p.x,p.y,2)
    for i in range(n+1):
        p=a.lerp(b,i/n)
        if q.random()<.12 and 0<i<n: continue
        put(tube([V((p.x,p.y,z(p)-.1)),V((p.x+q.uniform(-.06,.06),p.y,z(p)+1.35))],.05,4),m,None); put(lathe([(.02,0),(.09,.05),(.02,.24)],Matrix.Translation((p.x,p.y,z(p)+1.35)),8),m,None)
    for h in (.45,1.1): put(tube([V((a.x,a.y,z(a)+h)),V((b.x,b.y,z(b)+h))],.045,6),m,None)
def vault(x,y,k=1.0):
    """the house of stone at the back, somebody has left the light on"""
    E=empty((x,y,lift(x,y,2)),(0,0,0),k); m=ST(); p=PALE(); box((7.4,4.6,.5),(0,0,.1),ST2(),E,.08); box((6.4,3.8,.4),(0,0,.5),m,E,.08); box((5.0,3.0,3.0),(0,.3,2.1),m,E,.1)
    for s in (-2.3,-1.25,1.25,2.3): put(lathe([(.02,.7),(.34,.7),(.34,.84),(.24,.95),(.21,3.2),(.32,3.4),(.02,3.4)],Matrix.Translation((s,-1.5,0)),24),p,E)
    box((5.8,3.9,.34),(0,-.1,3.62),p,E,.06); bm=bmesh.new(); A=[bm.verts.new(v) for v in((-3.0,-2.0,3.8),(3.0,-2.0,3.8),(0,-2.0,5.0))]; B=[bm.verts.new(v) for v in((-3.0,1.9,3.8),(3.0,1.9,3.8),(0,1.9,5.0))]; bm.faces.new(A); bm.faces.new(B[::-1]); [bm.faces.new((A[i],B[i],B[(i+1)%3],A[(i+1)%3])) for i in range(3)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bev(put(mesh_of(bm),ST2(),E,flat=True),.08)
    e=empty((0,-2.1,4.22),to=E); carve(e,.12,1.05); box((1.5,.1,2.2),(0,-1.24,1.8),clay('#16243A',.8),E,.04); quads([((-.5,-1.31,.75),(.5,-1.31,.75),(.5,-1.31,2.5),(-.5,-1.31,2.5))],glowing(GHOST,1.5),E); [box((.09,.05,1.8),(d,-1.33,1.62),clay('#2A3352',.7),E,.01) for d in(-.25,0,.25)]; lamp((x,y-3.4*k,E.location.z+1.4*k),650,'#5CF0B4',.6)
def world():
    from mathutils import noise
    field(ground_mat(['#2A4560','#34586A','#3F4680'],.17,.6),.5,2,.16); stones(ST(),ST2(),.8); reach(SLAB(),PALE())
    t_=[clay('#4C7F78',.9),clay('#5A9486',.9),clay('#5A5A94',.9)]
    for i in range(420):
        x,y=q.uniform(-24,24),q.uniform(-34,44); d=math.hypot(x,y)
        if d<8.3 or abs(d-REACH)<.7: continue
        c=q.choice(t_); u=q.uniform(1.0,1.8)
        for k in range(4): a=q.uniform(0,6.3); put(tube([V((x,y,G)),V((x+.09*u*cos(a),y+.09*u*sin(a),G+.2*u)),V((x+.24*u*cos(a),y+.24*u*sin(a),G+.34*u))],[.05*u,.045*u,.01],5,1,True,6),c,None)
    vault(0,36.5,1.25); taken.append((0,36,6.5)); [taken.append((x,31,1.6)) for x in(-6.6,6.6)]; lantern(-6.6,30.6,None,1.25); lantern(6.6,30.6,None,1.25)
    for x,y in ((-18.4,12.5),(18.4,12.5),(-17.6,-14.5),(17.6,-14.5),(-10.5,25.6),(10.5,25.6),(-11.5,-24.5),(11.5,-24.5)): lantern(x,y); taken.append((x,y,1.3))
    for a in ((-24,28.5,-13,31.5),(13,31.5,24,28.5),(-26,-27,-16,-29.5),(16,-29.5,26,-27)): fence(*a)
    rows=[]
    for i in range(2600):
        x,y=q.uniform(-34,34),q.uniform(-56,62); e=far(x,y)
        if e<1.0 or e>2.2: continue
        z=1.0 if e<1.2 else 1.32
        if not free(x,y,1.32*z,.86): continue
        rows.append((x,y,z))
    for i,(x,y,z) in enumerate(rows):
        E=empty((x,y,lift(x,y,2)-.05),k=z); w=q.random()
        if w<.56: tomb_(E,q.uniform(1.25,1.75))
        elif w<.82: bare(E,q.uniform(1.7,2.5))
        elif w<.9: [glowshroom(empty((q.uniform(-.7,.7),q.uniform(-.5,.5),0),to=E),q.uniform(.8,1.5),q.choice(['#5CE8D0','#8C7CFF'])) for _ in range(3)]
        else: put(ball((0,0,.0),(1.3,.9,.5)),clay('#4A4468',.95),E); tomb_(empty((0,.9,0),to=E),1.2)
    for x,y,k,kd in ((-9.6,12.8,.95,0),(12.0,9.4,.9,2),(-12.8,-9.4,.9,1),(9.8,-13.2,.95,0),(4.6,20.4,1.0,2),(-6.2,20.8,.95,0),(-4.4,-19.4,.95,1)): tomb_(empty((x,y,G)),k,kd)
    strewn(22,lambda e,i:bones(e,i) if i%2 else glowshroom(e,q.uniform(.55,.8),q.choice(['#5CE8D0','#8C7CFF'])))
    for i,(x,y,w,d) in enumerate(((-15,24,15,8),(16,20,14,8),(0,33,20,6),(-19,-2,9,10),(20,-6,9,10),(-12,-25,17,8),(14,-28,17,8),(0,46,34,9),(4,10,14,6))): mist((x,y,G+1.0+.12*i),(w,d),'#9FC4E8',.5 if i<8 else .0,.2,i+1)
def light():
    sun((.42,.5,-.76),2.15,'#D6E2FF',5); sun((-.6,.25,-.6),.6,'#8FA0FF',30); area((0,16,13),(0,0,0),12,1000,'#A8C8FF'); lamp((0,-5,5.5),260,'#FFC48A',1.0)
