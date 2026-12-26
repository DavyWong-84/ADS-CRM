# the twelve 厨神: each a theme of its own (robe, shoulders, headpiece, colour of the eyes)
def slab(poly,thick,bev=.018):
    bm=bmesh.new(); a=[bm.verts.new((x,-thick/2,z)) for x,z in poly]; b=[bm.verts.new((x,thick/2,z)) for x,z in poly]; n=len(poly)
    for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(a[::-1]); bm.faces.new(b); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    sharp=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1.2]; bmesh.ops.bevel(bm,geom=sharp,offset=bev,segments=3,affect='EDGES',profile=.6); return mesh_of(bm)
def starpoly(R,r=.48,n=5): return [((R if i%2==0 else R*r)*sin(pi*i/n),(R if i%2==0 else R*r)*cos(pi*i/n)) for i in range(2*n)]
def moonpoly(R,k=24):
    o=[(R*cos(a),R*sin(a)) for a in [rad(lerp(135,405,i/k)) for i in range(k+1)]]; c=(0,.34*R); e0,e1=o[-1],o[0]; r=math.hypot(e0[0]-c[0],e0[1]-c[1]); a0=math.atan2(e0[1]-c[1],e0[0]-c[0]); a1=math.atan2(e1[1]-c[1],e1[0]-c[0])-2*pi
    return o+[(c[0]+r*cos(a),c[1]+r*sin(a)) for a in [lerp(a0,a1,i/k) for i in range(1,k)]]
def ringband(M,c=None,r=.37): put(move(lathe([(r-.05,-.08),(r,-.08),(r+.015,0),(r,.08),(r-.05,.08)]),M),c or GOLD(),F.H)
def coin(M,k=1,to=None):
    to=to or F.H; put(move(ball((0,0,0),(.2*k,.05*k,.2*k)),M),GOLD(),to); put(move(torus((0,-.012,0),.185*k,.032*k,(90,0,0)),M),GOLD(),to); q=.055*k; put(move(slab([(-q,-q),(q,-q),(q,q),(-q,q)],.105*k,.004),M),clay('#5A2A10'),to,flat=True)
def leaf(q,d,w,m,to,t=.05,dip=None):
    """A feather or petal: a flat pointed drop from q along d."""
    d=V(d); L=d.length; put(tube([V(q),V(q)+d*.35,V(q)+d*.7,V(q)+d],[w*.45,w,w*.85,.012],16,t/w,True,14,dip),m,to)
def tilted(q,rot): return Matrix.LocRotScale(V(q),Euler([rad(a) for a in rot]),V((1,1,1)))
def headpiece(p,z,k=1,x=0,fwd=0):
    kind=p['god']['head']; M=Matrix.Translation((0,fwd,0))@hatM(p,z=z,k=k,tilt=(9,0,0),x=x); H=F.H; T=lambda v:M@V(v); D=lambda v:M.to_3x3()@V(v)
    if kind=='crown': crown(p,M)
    if kind=='flame':
        ringband(M)
        for a,h,w,s in ((-78,.46,.12,-1),(78,.46,.12,1),(-46,.66,.15,-1),(46,.66,.15,1),(-12,.86,.17,-1),(16,.7,.15,1)):
            b=rad(a); q=V((.3*sin(b),-.28*cos(b),.02)); o=sin(b)*.2
            put(move(tube([q,q+V((o+s*.05,-.03,h*.3)),q+V((o*1.5+s*.03,-.03,h*.6)),q+V((o*1.7-s*.05,-.03,h*.82)),q+V((o*1.8+s*.07,-.03,h))],[w*.75,w*1.1,w*.75,w*.36,.01],26,.55,dip=(clay('#EE5A1A',.35),clay('#FFB02A',.3),.5)),M),RUBY(),H)
        put(move(ball((0,-.39,.03),(.09,.05,.1)),M),RUBY(),H)
    if kind=='blossom':
        ringband(M)
        for a,k2 in ((-88,.9),(-46,1.15),(0,1.6),(46,1.15),(88,.9)):
            b=rad(a); q=T((.42*sin(b),-.42*cos(b),.1+.12*cos(b))); flower(q,D((sin(b),-cos(b),.35)),k2,'#FF9DB4')
        for s in (-1,1):
            for u in (.0,.16): leaf(T((s*.42,-.1,.12+u)),D((s*.24,0,.2)),.07,clay('#7CC27A'),H,.03)
    if kind=='butterfly':
        ringband(M,r=.34); c=T((0,-.34,.3)); G=GOLD()
        for s in (-1,1):
            for d,rr in ((V((s*.34,.02,.2)),(.3,.045,.24)),(V((s*.25,.0,-.14)),(.2,.04,.16))):
                r=(0,s*-32 if d.z>0 else s*38,0); put(ball(c+d,rr,r),clay('#B04FC0',.35),H); put(torus(c+d,1,.1,r,(rr[0],.32,rr[2]) if 0 else (rr[0],rr[2],.35)) if 0 else move(torus((0,0,0),1,.09),Matrix.LocRotScale(c+d,Euler((rad(90),rad(r[1]),0)),V((rr[0],rr[2],.4)))),G,H); put(ball(c+d*1.12+V((0,-.045,0)),(rr[0]*.4,.03,rr[2]*.4),r),clay('#FFC2EE',.35),H)
            put(tube([c+V((s*.03,-.03,.12)),c+V((s*.1,-.04,.34)),c+V((s*.24,-.04,.42))],[.02,.016,.016],10),G,H); put(ball(c+V((s*.25,-.04,.42)),.035),G,H)
        put(ball(c+V((0,-.04,0)),(.055,.055,.18)),G,H); put(ball(c+V((0,-.09,.02)),(.04,.03,.06)),RUBY(),H)
    if kind=='peach':
        c=T((0,-.02,.2)); q=.3; bl=clay('#FF9E96',.4); me=melt([ball(c+V((-.09,0,0)),(.24,.24,.25)),ball(c+V((.09,0,0)),(.24,.24,.25)),tube([c+V((0,0,.12)),c+V((.02,-.02,.36))],[.16,.015],10)],None,None,.02,4,keep=True); put(me,bl,H)
        for s in (-1,1): leaf(c+V((s*.1,-.14,-.2)),(s*.36,-.03,.12),.11,clay('#4FA86A'),H,.03)
        put(tube([c+V((-.62,-.06,-.27)),c+V((.62,-.06,-.27))],[.035,.035],10),GOLD(),H)
        for s in (-1,1): put(ball(c+V((s*.66,-.06,-.27)),.065),mat('#2FB08C',.12,coat=1,bump=0),H)
    if kind=='fortune':
        put(move(lathe([(.5,-.08),(.53,-.06),(.53,.1),(.5,.12)]),M),GOLD(),H); put(move(melt([lathe([(.5,.06),(.53,.3),(.5,.38)]),ball((0,.17,.46),(.44,.24,.3))],None,None,.03,8,keep=True),M),clay('#E9A71F'),H)
        put(move(slab([(.2*cos(a)*(1+.12*abs(cos(2.5*a))),.18+.2*sin(a)*(1+.12*abs(cos(2.5*a)))) for a in [2*pi*i/40 for i in range(40)]],.08),M@Matrix.Translation((0,-.52,0))),GOLD(),H); put(move(ball((0,-.575,.18),(.09,.04,.09)),M),RUBY(),H)
        for s in (-1,1):
            put(move(tube([(s*.4,.1,.14),(s*.6,.08,.16)],[.03,.03],6),M),GOLD(),H); put(move(ball((s*.88,.06,.2),(.32,.035,.12),(0,s*-10,0)),M),clay('#2B2029'),H); put(move(torus((0,0,0),1,.1),M@Matrix.LocRotScale(V((s*.88,.06,.2)),Euler((rad(90),rad(s*-10),0)),V((.32,.12,.35)))),GOLD(),H); put(move(ball((s*.9,.02,.2),(.05,.03,.05)),M),RUBY(),H)
        put(move(ball((0,.16,.8),.09),M),RUBY(),H)
    if kind=='dragon':
        ringband(M,r=.4); G=GOLD(); put(move(ball((0,-.44,.03),(.1,.05,.12)),M),mat('#1E9BD8',.1,coat=1,bump=0),H)
        for s in (-1,1):
            put(move(tube([(s*.3,-.12,.02),(s*.42,-.14,.3),(s*.62,-.1,.52),(s*.66,-.06,.86)],[.085,.08,.06,.018],20),M),G,H); put(move(tube([(s*.43,-.14,.32),(s*.36,-.16,.52),(s*.38,-.16,.66)],[.055,.045,.014],12),M),G,H); put(move(tube([(s*.61,-.1,.52),(s*.8,-.1,.62),(s*.9,-.1,.76)],[.05,.04,.014],12),M),G,H)
    if kind=='coin':
        ringband(M); coin(M@tilted((0,-.36,.22),(0,0,0)),1.35)
        for s in (-1,1): coin(M@tilted((s*.34,-.24,.12),(0,0,s*42)),.85)
    if kind=='star':
        ringband(M)
        for a,k2,h in ((-84,.8,.2),(-44,1.05,.24),(0,1.6,.36),(44,1.05,.24),(84,.8,.2)): b=rad(a); put(move(slab(starpoly(.17*k2),.07),M@tilted((.4*sin(b),-.4*cos(b),h-.04),(0,0,a))),GOLD(),H)
        put(move(ball((0,-.46,.32),(.055,.035,.055)),M),mat('#6A4BE0',.1,coat=1,bump=0),H)
    if kind=='phoenix':
        ringband(M)
        for i,a in enumerate((-66,-44,-22,0,22,44,66)):
            b=rad(a); h=.72 if a==0 else .74-.003*abs(a); h*=1.25; q=T((.16*sin(b),.06,.05)); d=D((sin(b)*h,.04,cos(b)*h)); leaf(q,d,.155,None,H,.045,(clay('#F0681E',.4),clay('#FFC63A',.35),.52)); put(ball(q+d*.68+V((0,-.05,0)),(.05,.025,.065),(0,a,0)),mat('#1F9E93',.15,coat=1,bump=0),H)
        put(move(tube([(0,-.36,.0),(0,-.46,.2),(0,-.44,.34)],[.09,.07,.06],12),M),GOLD(),H); put(move(ball((0,-.46,.38),(.075,.085,.075)),M),GOLD(),H); put(move(tube([(0,-.52,.38),(0,-.62,.34)],[.035,.008],6),M),RUBY(),H)
    if kind=='scholar':
        ink=clay('#23242B',.5); put(move(melt([lathe([(.5,-.08),(.53,.05),(.52,.26)]),ball((0,.19,.32),(.43,.24,.32))],None,None,.03,8,keep=True),M),ink,H); put(move(torus((0,0,-.05),.51,.04),M),GOLD(),H)
        put(move(ball((0,-.52,.08),(.1,.05,.12)),M),mat('#2FB08C',.12,coat=1,bump=0),H); put(move(torus((0,0,0),.12,.03),M@Matrix.LocRotScale(V((0,-.52,.08)),Euler((rad(90),0,0)),V((1,1.2,1)))),GOLD(),H)
        for s in (-1,1): put(move(tube([(s*.44,.14,.1),(s*.62,.12,.12)],[.03,.03],6),M),GOLD(),H); put(move(ball((s*.86,.1,.13),(.28,.035,.1),(0,s*-6,0)),M),ink,H); put(move(torus((0,0,0),1,.09),M@Matrix.LocRotScale(V((s*.86,.1,.13)),Euler((rad(90),rad(s*-6),0)),V((.28,.1,.35)))),GOLD(),H)
    if kind=='moon':
        ringband(M,mat('#DDE6F5',.2,.8,bump=0)); put(move(slab(moonpoly(.52),.14,.035),M@tilted((0,-.1,.56),(0,25,0))),mat('#F4F8FF',.25,.1,bump=.02,emit=.15),H); put(move(ball((0,-.4,.02),(.08,.045,.1)),M),mat('#3D7FE0',.1,coat=1,bump=0),H); put(move(slab(starpoly(.16),.07),M@tilted((.02,-.14,.66),(0,0,0))),GOLD(),H)
    if kind=='lion':
        crown(p,M)
    if kind=='tanjak':
        cl,G=clay('#2B2530',.5),GOLD(); songket=clay('#F08A24',.45)
        put(move(lathe([(.5,-.12),(.55,-.04),(.56,.1),(.5,.24),(.3,.3)]),M),cl,H)
        for z,r in ((-.1,.525),(.17,.55)): put(move(torus((0,0,z),r,.026,(7 if z>0 else 0,0,0)),M),G,H)
        for i in range(9):
            a=rad(-100+25*i); put(move(slab([(0,.075),(.05,0),(0,-.075),(-.05,0)],.03,.006),M@tilted((.57*sin(a),-.57*cos(a),.03),(0,0,math.degrees(a)))),G if i%2 else songket,H)
        for dx,dy,k2,m,rot in ((.36,.1,.6,cl,34),(.2,-.04,.86,songket,17),(.0,-.1,.66,cl,-2)):      # the folded peaks of the cloth
            o=[(-.34,.0),(.3,.0),(.4,.26),(.44,.54),(.5,.92),(.18,.74),(-.1,.5),(-.3,.24)]; N=M@tilted((dx,dy-.3,.1),(12,rot,0))@Matrix.Scale(k2,4)
            put(move(slab(o,.09,.03),N),m,H); put(move(tube([(x,-.055,z) for x,z in o[1:]],.026,30),N),G,H)
        put(move(ball((0,-.57,.05),(.12,.05,.13)),M),G,H); put(move(ball((0,-.61,.05),(.075,.04,.085)),M),mat('#F2A21C',.1,coat=1,bump=0),H)
    if kind=='bowl':
        w,bl,G=clay('#FBFDFF',.25),clay('#2F6BC4',.3),GOLD()
        put(move(lathe([(.2,-.1),(.24,-.04),(.23,.0),(.4,.12),(.5,.3),(.53,.44),(.49,.44),(.44,.34)]),M),w,H)
        put(move(torus((0,0,.44),.515,.032),M),G,H); put(move(torus((0,0,-.06),.235,.03),M),G,H); put(move(torus((0,0,.35),.512,.014),M),bl,H)
        for i in range(12):
            a=rad(30*i); n=V((sin(a),-cos(a),0)); q=n*.437+V((0,0,.19)); put(move(torus((0,0,0),.05,.02,(52,0,math.degrees(a)),(1,1,1)),M@Matrix.Translation(q)),bl,H)
        import random; R=random.Random(4); rice=[ball((0,0,.44),(.45,.45,.2))]
        for i in range(90):
            a=R.uniform(0,2*pi); e=R.uniform(.12,1.5); q=V((.44*cos(a)*cos(e),.44*sin(a)*cos(e),.47+.2*sin(e))); rice.append(ball(q,(.028,.028,.05),(R.uniform(0,180),R.uniform(0,180),0),10))
        put([move(x,M) for x in rice],clay('#FFFEF8',.35),H)
        for dx in (0,.1): put(move(tube([(.1+dx,-.12,.5),(.56+dx*1.3,-.02,.9)],[.022,.036],10),M),G,H); put(move(ball((.56+dx*1.3,-.02,.9),.045),M),bl,H)
        put(move(ball((-.17,-.2,.63),(.15,.13,.075)),M),clay('#FFFDF6',.3),H); put(move(ball((-.17,-.23,.68),(.085,.08,.06)),M),clay('#FFB21E',.2),H)      # a fried egg
def shoulders(p,on,w):
    t=p['god']; kind=t['wing']; B=F.B; G=GOLD(); c=clay(t['c'])
    for s in (-1,1):
        q=V((s*.6*w,-.02,-1.17))
        if kind=='plate' or kind=='star' or kind=='moon' or kind=='coin':
            put(ball(q,(.42,.36,.085),(0,s*-20,0)),c,B); put(torus(q,1,.085,(0,s*-20,0),(.42,.36,.5)),G,B); f=on(s*.62*w,-1.34,.1); M=tilted(f,(-12,0,s*26))
            if kind=='star': put(move(slab(starpoly(.15),.06),M),G,B)
            if kind=='moon': put(move(slab(moonpoly(.17),.07,.012),M),mat('#F4F8FF',.3,bump=0),B)
            if kind=='coin': coin(M,.8,B)
        if kind=='flame':
            for j,(dx,dz,l) in enumerate(((.62,.06,1),(.56,.3,1),(.36,.44,.9))): a=q+V((s*(-.06-.1*j),0,.0)); put(tube([a,a+V((s*dx*.4,-.02,dz*.2)),a+V((s*dx*.8,-.02,dz*.62)),a+V((s*dx*.86,-.02,dz*1.35+.1))],[.14,.15,.1,.012],18,.7,dip=(clay('#EE5A1A',.4),clay('#FFC23A',.35),.6)),c,B)
        if kind=='petal':
            for j,(a,l) in enumerate(((-6,.46),(-30,.44),(22,.42))): d=V((s*cos(rad(a))*l,-.06,-sin(rad(a))*l*.8)); leaf(q+V((s*-.1,-.12+.04*j,.02)),d,.17,clay(['#FF9DB4','#FFB9C9','#F77F9C'][j]),B,.06)
        if kind=='wave':
            for j in range(3): a=q+V((s*(-.1+.12*j),-.1,.04-.06*j)); put(tube([a,a+V((s*.22,-.04,.16)),a+V((s*.4,-.04,.12)),a+V((s*.38,-.04,-.02)),a+V((s*.28,-.04,.02))],[.12,.12,.085,.055,.03],18,.8,dip=(clay('#1F86B8',.35),clay('#EAF7FF',.4),.55)),c,B)
        if kind=='feather':
            f=t['feather']
            for j,a in enumerate((-34,-12,10,32)): d=V((s*cos(rad(a))*.62,-.02,-sin(rad(a))*.62)); leaf(q+V((s*-.14,-.1+.05*j,.0)),d,.12,None,B,.045,(clay(f[0]),clay(f[1],.4),.58))
        if kind=='cloud':
            wc=clay('#FFFDF6'); put(melt([ball(q+V((s*x,-.04,z)),r) for x,z,r in ((-.12,.02,.17),(.08,.08,.19),(.28,.0,.16),(.42,-.08,.11),(.1,-.1,.15))],None,None,.025,3,keep=True),wc,B); put(tube([q+V((s*(.1+.1*cos(a)*(1-a/9)),-.24,.0+.1*sin(a)*(1-a/9))) for a in [i*.5 for i in range(12)]],.02,30),G,B)
        if kind=='tiger':
            for j in range(5): a=rad(-44+j*30); d=V((s*cos(a)*.46,-.04,sin(a)*.3)); leaf(q+V((s*-.12,-.08+.03*j,0)),d,.14,None,B,.09,(clay('#F08A24'),clay('#2A2024') if j%2 else clay('#FFF1DC'),.56))
        if kind=='bun':
            wh=clay('#FFFDF7',.5); c0=q+V((s*.12,-.04,.03)); put(melt([ball(c0,(.3,.28,.21)),tube([c0+V((0,0,.1)),c0+V((.0,-.01,.27))],[.13,.03],10)],None,None,.02,3,keep=True),wh,B)
            for i in range(9): a=2*pi*i/9; put(tube([c0+V((.05*cos(a),.05*sin(a),.235)),c0+V((.17*cos(a+.35),.16*sin(a+.35),.17)),c0+V((.27*cos(a+.6),.25*sin(a+.6),.07))],[.012,.026,.008],10),clay('#F3E6D2'),B)
            put(torus(c0+V((0,0,-.13)),1,.09,(0,s*-14,0),(.32,.3,.4)),GOLD(),B)
        if kind=='fur':
            for j in range(5): a=rad(-40+j*30); d=V((s*cos(a)*.42,-.04,sin(a)*.3)); leaf(q+V((s*-.12,-.08+.03*j,0)),d,.13,None,B,.09,(clay('#F0A03A'),clay('#FFE2A6'),.55))
def godbody(p,on,w):
    t=p['god']; B=F.B; G=GOLD(); R=clay(t['c'])
    put(patch([(-.3,-1.1),(0,-1.06),(.3,-1.1),(.17,-1.6),(.0,-2.1),(-.17,-1.6)],.03,.06,on),R,B)
    for s in (-1,1):
        put(tube([on(s*.36,-1.06,.05),on(s*.27,-1.3,.05),on(s*.12,-1.65,.05),on(-s*.02,-2.1,.05)],.045,18,.7),G,B); put(tube([on(s*x,z,.03) for x,z in ((.42,-1.62),(.36,-1.56),(.42,-1.49),(.5,-1.53),(.5,-1.62),(.42,-1.67),(.32,-1.66))],.02,26),G,B)
    shoulders(p,on,w)
    if t['wing'] in('fur','tiger'): put(melt([ball((.5*cos(a),-.02+.4*sin(a),-1.06+.02*(i%2)),(.17,.17,.16)) for i,a in enumerate([2*pi*i/16 for i in range(16)])],None,None,.03,3,keep=True),clay('#F6C56E' if t['wing']=='fur' else '#F39A3C'),B)
    else: put(torus((0,-.02,-1.02),.42,.09,(14,0,0),(1,.84,1)),R,B); put(torus((0,-.03,-.96),.42,.035,(14,0,0),(1,.84,1)),G,B); put(torus((0,-.03,-1.1),.44,.035,(14,0,0),(1,.84,1)),G,B)
    k=on(0,-1.14,.14 if t['wing'] not in('fur','tiger') else .2); put(ball(k,(.12,.06,.12)),G,B); put(ball(k+V((0,-.045,0)),(.06,.035,.06)),mat(t['gem'],.12,coat=1,bump=0),B)
