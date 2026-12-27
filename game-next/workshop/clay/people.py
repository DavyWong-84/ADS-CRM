def tailhair(meshes,p,soft=5,voxel=.032,color=None): return melt(meshes,clay(color or p['hair'],.5),F.H,voxel,soft)
def tail(path,r,p,a=.62,n=34,color='#FFB928',flat=1): put(tube(path,r,n,flat,dip=(clay(p['hair'],.5),clay(color,.35),a) if a else None),clay(p['hair'],.5),F.H)
HATS={1:0,2:0,3:0}
def hat(p,g,z=0):
    if g==1: band(p,clay('#1E8F63'),clay('#187A54'))
    M=hatM(p,z=-.02+z,k=1.16,tilt=(-10,8,0),x=.05)
    if g==2: papercap(p,M)
    if g==3: toque(p,hatM(p,z=-.04+z,k=1.1,tilt=(-10,8,0),x=.05))
def flower(q,n,k=1,c='#E1262B',c2='#FFC93A',m=None):
    n=n.normalized(); u=n.cross(V((0,0,1))).normalized(); w=u.cross(n)
    for i in range(5): a=2*pi*i/5+.3; put(ball(q+(u*cos(a)+w*sin(a))*.115*k,(.09*k,.06*k,.09*k)),m or clay(c,.45),F.H)
    put(ball(q+n*.05*k,.065*k),GOLD() if m is None else RUBY(),F.H)
def swept(L,p0=2,r=(.15,.21,.18,.07),end=6):
    for s in (-1,1): L.append(lock([(s*p0,62,.06),(s*30,56,.14),(s*62,34,.13),(s*84,end,.06)],list(r)))
def fringe(L,rows,r=.18,tip=.07,start=80):
    for a0,a1,e in rows: L.append(lock([(a0,start,.08),(lerp(a0,a1,.6),58,.15),(a1,e,.09)],[r,r,tip]))
def pearl(p,g,c='#FFF6EA'):
    for s in (-1,1):
        q=surf(s*1.02,-.34); 
        if g==4: put(ball(q+V((s*.03,-.03,-.06)),.06),GOLD(),F.H); put(tube([q+V((s*.03,-.03,-.1)),q+V((s*.03,-.03,-.36))],[.075,.02],10),RUBY(),F.H)
        else: put(ball(q+V((s*.03,-.03,-.05)),.075),mat(c,.2,coat=.8,bump=0),F.H)
def topcrown(p,z=.12,k=1,x=0): headpiece(p,z,k,x)
def beard(p,long=0,r=.13,a0=84):
    L=[]
    for row,(de,k) in enumerate(((0,1),(-13,1.2),(-27,1.25))):
        for a in range(-a0,a0+1,9): L.append(ball(at(a,-44+abs(a)*.42+de,-.02),(r*k,r*.9*k,r*k)))
    L.append(ball(surf(0,-.76)+V((0,.05,-.02)),(.36,.22,.16)))
    if long: b=surf(0,-.76); L.append(tube([b+V((0,.0,.02)),b+V((0,-.1,-.2-long*.2)),b+V((.05,-.12,-.35-long*.55))],[.3,.22,.02],20,.7))
    return L
def stache(p,w=.34,r=.1,up=.0,c=None):
    for s in (-1,1): put(tube([surf(s*.03,-.26,.05),surf(s*w*.5,-.285,.08),surf(s*w,-.275+up,.05),surf(s*(w+.13),-.2+up*1.6,.03)],[r*.8,r,r*.6,.012],18),clay(c or p.get('brow',p['hair']),.5),F.H)
def do_ming(p,g):
    L=[cap(MALE,.12)]
    if g<4:
        fringe(L,[(-24,-56,22),(-12,-28,33),(4,0,28),(16,30,34),(26,58,20)])
        for s in (-1,1): L.append(lock([(s*74,46,.03),(s*84,14,.07),(s*83,-12,.05)],[.12,.12,.05]))
    if g==0: t=at(0,90,.06); L+= [tube([t,t+V((-.12,0,.2)),t+V((-.34,0,.26))],[.09,.07,.02]),tube([t,t+V((.1,0,.22)),t+V((.32,0,.36))],[.09,.07,.02])]
    if g==4:
        swept(L); t=at(0,90,0); L.append(ball(t+V((0,.05,.12)),(.3,.28,.2)))
        for s in (-1,1): L.append(lock([(s*80,18,.1),(s*80,-14,.12),(s*70,-46,.14)],[.1,.085,.015]))
        tail([t+V((.12,.12,.12)),t+V((.55,.16,.36)),t+V((1.06,.1,.1)),t+V((1.16,.0,-.45)),t+V((1.02,-.08,-.95)),t+V((1.2,-.12,-1.3))],[.13,.2,.22,.21,.16,.02],p)
    tailhair(L,p)
    if g==4: topcrown(p,.32,1.0)
    hat(p,g,.06)
def do_fen(p,g):
    L=[cap(GIRL,.12)]
    if g<4: fringe(L,[(-6,-54,14),(4,-30,31),(14,-4,36),(24,24,32),(34,54,16)])
    else: swept(L)
    for s in (-1,1): L.append(lock([(s*66,46,.04),(s*80,10,.08),(s*82,-16,.06)],[.14,.13,.05]))
    if g==0: t=at(0,90,.08); L.append(tube([t,t+V((-.08,0,.2)),t+V((.14,0,.3)),t+V((.2,0,.16))],[.07,.06,.045,.02]))
    tailhair(L,p)
    for s in (-1,1):
        q=at(s*88,-6 if g<4 else 4,.1); put(ball(q+V((s*.02,0,0)),(.11,.14,.11)),clay('#F2705F') if g<4 else GOLD(),F.H)
        if g<4: tail([q+V((s*.04,.02,0)),q+V((s*.28,.02,.02)),q+V((s*.4,-.02,-.34)),q+V((s*.28,-.06,-.7)),q+V((s*.42,-.06,-.84))],[.09,.23,.25,.16,.025],p,0)
        else:
            tail([q+V((s*.03,.02,0)),q+V((s*.28,.02,-.06)),q+V((s*.34,-.04,-.5)),q+V((s*.24,-.14,-.95)),q+V((s*.42,-.2,-1.25))],[.09,.2,.22,.17,.02],p)
            c=at(s*46,56,.2); put(ball(c,(.31,.28,.3)),clay(p['hair'],.5),F.H); put(torus(c+V((0,-.03,0)),.28,.035,(78,0,s*25)),GOLD(),F.H); put(ball(c+V((s*.03,-.28,.02)),(.07,.04,.07)),RUBY(),F.H)
    if g==4: topcrown(p,.1,.95)
    hat(p,g,.06)
def do_qiang(p,g):
    L=[cap(MALE,.08)]; t=.34 if g<4 else .55
    if g<4:
        rows=[(0,48),(-26,46),(26,46),(-52,38),(52,38),(-14,66),(14,66),(-44,62),(44,62),(-74,34),(74,34),(-80,60),(80,60),(180,80),(0,84),(-120,50),(120,50)]
        for i,(a,e) in enumerate(rows): q=at(a,e,-.02); d=(q-V((0,.1,-.2))).normalized(); k=t*(1 if i%2 else .82); u=q+d*k+V((.1,-.02,.12)); L.append(tube([q,q.lerp(u,.5)+V((0,0,-.02)),u],[.18,.13,.03],12))
    else:
        for back,n,h,r in ((1,9,.86,.24),(0,8,.6,.2)):
            for i in range(n):
                a=lerp(-112,112,i/(n-1)) if back else lerp(-84,84,i/(n-1)); b=rad(a); q=V((sin(b)*.72,.12 if back else -.18,.3+cos(b)*.55)); d=V((sin(b),0,cos(b))); z=(-1 if a<0 else 1)*.12
                tail([q,q+d*h*.4+V((z*.3,0,0)),q+d*h*.75+V((z*.2,0,.02)),q+d*h+V((-z*.9,0,.06))],[r,r*1.05,r*.6,.012],p,.55,22,'#F08A24',.75)
    tailhair(L,p,3,.026)
    tailhair(beard(p,.35 if g==4 else 0,.14),p,14); stache(p,.27,.095,.05 if g==4 else 0)
    if g==4: headpiece(p,.02,.95,0,-.52)
    hat(p,g,.13)
def do_li(p,g):
    L=[cap(GIRL,.13)]; low=-52 if g<4 else -62
    if g<4: fringe(L,[(-20,-52,20),(-14,-34,25),(-6,-12,27),(6,12,27),(14,34,25),(20,52,20)],.19,.12)
    else: swept(L,0,end=10)
    for s in (-1,1):
        for a in (76,94,112,132,154): L.append(lock([(s*a,44,.08),(s*a,0,.2),(s*(a-2),low*.7,.26),(s*(a-9),low,.14)],[.2,.22,.2,.08]))
    if g==0: L+=[lock([(-60,30,.1),(-88,0,.4),(-96,-24,.62)],[.1,.09,.02]),tube([at(0,90,.06),at(0,90,.06)+V((.1,0,.16)),at(0,90,.06)+V((.3,0,.12))],[.07,.055,.02])]
    tailhair(L,p,4)
    if g==4:
        for s in (-1,1): q=at(s*64,30,.3); flower(q,q,1.0,m=GOLD()); put(tube([q+V((s*.06,-.05,-.08)),q+V((s*.12,-.08,-.42))],[.03,.03],8),GOLD(),F.H); put(ball(q+V((s*.12,-.08,-.5)),(.06,.06,.09)),RUBY(),F.H)
        topcrown(p,.1,1)
    else: q=at(58,34,.24); put(tube([q+V((-.12,-.02,.05)),q+V((.12,.02,-.05))],.045,8),GOLD() if g>1 else clay('#FFD36A'),F.H)
    hat(p,g,.06)
def do_fu(p,g):
    H=F.H; L=[]
    for s in (-1,1):
        for a,e,r in [(78,20,.19),(88,0,.19),(100,26,.24),(104,-6,.24),(126,14,.26),(128,-20,.24),(150,0,.26)]: L.append(ball(at(s*a,e,.02),r))
        if g==4: L+= [lock([(s*4,64,.02),(s*34,58,.1),(s*66,38,.11),(s*88,16,.08)],[.14,.2,.18,.1])]
    if g==0:
        for x in (-.1,0,.1): q=at(0,90,-.03); put(tube([q,q+V((x,0,.14)),q+V((x*2.6,0,.24))],[.035,.03,.014],10),clay(p['hair']),H)
    if g==4: L+=[cap([(0,58),(60,40),(90,10),(180,-20)],.08),ball(at(0,88,.12),(.27,.25,.24))]
    tailhair(L,p,6); tailhair(beard(p,{0:0,4:1}.get(g,.3),.13),p,9); stache(p,.32,.105,.06 if g==4 else 0)
    if g==4: topcrown(p,.22,1.05)
    hat(p,g,-.04)
def curls(p,g,r,low,top=0,seed=3,front=40):
    import random; R=random.Random(seed); L=[]
    for e,n in ((90,1),(66,7),(43,11),(20,13),(-4,14),(-26,14)):
        for i in range(n):
            a=-180+360*(i+.5*(e%2))/n+R.uniform(-5,5); lim=spline_line([(0,front),(44,front-8),(66,low+16),(80,low),(180,low)],a if abs(a)<=180 else 180)
            if e<lim-6: continue
            q=at(a,e,.08); k=1+R.uniform(-.12,.14); L.append(ball(q+V((0,0,top*max(0,q.z))),(r*k,r*k,r*k*1.02)))
    return L
def do_zhen(p,g):
    L=[cap([(0,46),(50,32),(74,0),(180,-30)],.1)]+curls(p,g,.245 if g<4 else .27,-30,{0:.05,4:.32}.get(g,.05),5,43)
    if g==0: L.append(tube([at(20,80,.2),at(20,80,.2)+V((.1,0,.2)),at(20,80,.2)+V((.3,0,.12)),at(20,80,.2)+V((.26,0,0))],[.07,.06,.05,.02]))
    tailhair(L,p,3,.028)
    if g==4:
        topcrown(p,.26,1.22)
    else: pearl(p,g,'#F2705F')
    if g==4: pearl(p,g)
    hat(p,g,.2)
def do_long(p,g):
    L=[cap(MALE,.1)]
    for s in (-1,1): L.append(lock([(s*74,46,.03),(s*84,14,.06),(s*83,-8,.04)],[.12,.11,.05]))
    big={2:.55,3:.55,4:1.15}.get(g,1); back=.0 if g not in (2,3) else -.12
    if g<4: rows=[(-46,38,-.1,.3,.17),(-20,46,-.04,.42,.2),(8,48,.08,.48,.21),(36,42,.24,.36,.18)]
    else: rows=[]
    for a,e,dx,h,r in rows:
        q=at(a,e-(8 if g in (2,3) else 0),.0); path=[q,q+V((dx*.3-.03,-.15,h*.5*big)),q+V((dx*.8,.02,h*.92*big)),q+V((dx*1.5+(.22 if g<4 else 0),.16,h*1.12*big))]
        if g==4: tail(path,[r,r*1.1,r*.8,.01],p,.66,26)
        else: L.append(tube(path,[r,r*1.12,r*.8,.02],20))
    for a in (-60,-20,20,60): q=at(a,72,.02); L.append(tube([q,q+V((.03,.08,.16)),q+V((.12,.32,.14))],[.24,.22,.04],14))
    if g==0: L.append(tube([at(-10,44,.12),at(-14,30,.2),at(-6,18,.16)],[.1,.08,.02]))
    tailhair(L,p,7,.028)
    if g==4:
        for back in (1,0):
            for i in range(6):
                u=i/5; q=at(lerp(-58,54,u),(52 if back else 40)+8*sin(pi*u),.0); h=(.62 if back else .46)*(.7+.45*sin(pi*(u*.8+.1))); d=V((.16+.3*u,.12+.12*back,h)); r=.2 if back else .19
                tail([q,q+V((-.05+.1*u,-.14+.1*back,h*.45)),q+d*.8,q+d+V((.3,.1,-.04+.08*u))],[r,r*1.08,r*.6,.008],p,.7,26)
        for s in (-1,1): tail([at(s*80,18,.08),at(s*82,-12,.12),at(s*74,-40,.12),at(s*66,-52,.2)],[.12,.12,.09,.015],p,.62,20)
        topcrown(p,.16,1.12)
    hat(p,g,.12)
def do_liang(p,g):
    L=[cap(GIRL,.12)]; swept(L,1,(.15,.2,.18,.09),-4); t=at(0,90,0)
    for s in (-1,1): L.append(lock([(s*70,30,.06),(s*86,0,.1),(s*96,-26,.08)],[.14,.15,.08]))
    if g==0: L+=[ball(t+V((.08,.1,.2)),(.36,.33,.29)),tube([t+V((.2,.0,.36)),t+V((.34,.0,.52)),t+V((.5,.0,.46))],[.06,.05,.015]),lock([(12,56,.08),(16,34,.14),(9,16,.1)],[.06,.05,.015])]
    elif g<4: L+=[ball(t+V((0,.5,.0)),(.34,.3,.3))]
    else:
        L+=[ball(t+V((0,.12,.2)),(.42,.36,.27)),ball(t+V((0,.16,.52)),(.3,.27,.22))]
        for s in (-1,1): put(torus(at(s*74,40,.24),.2,.085,(80,0,s*50),(1,1.25,1)),clay(p['hair'],.5),F.H)
    tailhair(L,p)
    if g==4:
        for s in (-1,1): put(tube([t+V((-s*.2,.02,.3)),t+V((s*.66,-.06,.6))],[.035,.04],10),GOLD(),F.H); put(ball(t+V((s*.7,-.06,.63)),.085),mat('#2FB08C',.12,coat=1,bump=0),F.H)
        topcrown(p,.1,1.05); pearl(p,g)
    else: pearl(p,g)
    hat(p,g,.04)
def do_jie(p,g):
    L=[cap([(0,48),(50,34),(74,4),(180,-30)],.1)]+curls(p,g,.225 if g<4 else .235,-14,{0:.14,4:.34}.get(g,.08),8,42)
    tailhair(L,p,2,.026)
    if g==4:
        for a,e in ((-60,34),(60,34),(-84,8),(84,8)): q=at(a,e,.4); put(move(slab(starpoly(.15),.08),tilted(q+V((0,-.1,0)),(0,0,a*.3))),GOLD(),F.H)
        topcrown(p,.44,1.1)
    hat(p,g,.2)
def do_feng(p,g):
    L=[cap(GIRL,.12)]; t=at(0,90,0)
    if g<4:
        for a1,e,r in ((-58,12,.18),(-34,28,.19),(-8,36,.19)): L.append(lock([(26,68,.06),(lerp(26,a1,.55),56,.16),(a1,e,.1)],[.12,r,.08]))
        L.append(lock([(28,68,.06),(52,46,.14),(74,14,.1)],[.12,.19,.1]))
    else: swept(L,0)
    for s in (-1,1): L.append(lock([(s*68,44,.04),(s*82,8,.08),(s*84,-20,.08)],[.14,.14,.09]))
    if g==0: L.append(lock([(-20,60,.12),(-14,30,.18),(-4,6,.13)],[.05,.045,.015]))
    for s in (-1,1):
        q=at(s*98,-4,.04); path=[q,q+V((s*.12,.0,-.45)),q+V((s*.02,-.16,-.95)),q+V((s*.04,-.36,-1.4)),q+V((s*.0,-.4,-1.75))]
        if g==4: tail(path,[.24,.27,.23,.18,.03],p,.66)
        else: L.append(tube(path,[.24,.27,.23,.19,.05],28))
    L.append(ball((0,.55,-.7),(.8,.3,.8))); tailhair(L,p)
    if g==4:
        for s in (-1,1):
            q=at(s*62,34,.26); flower(q,q,1.0,'#FFA21E')
        topcrown(p,.1,1); pearl(p,g)
    elif g>0: q=at(60,32,.26); flower(q,q,1.25,'#E1262B' if g!=3 else '#FFF6EA')
    hat(p,g,.06)
def do_zhong(p,g):
    H=F.H; L=[cap([(0,66),(40,56),(66,30),(82,2),(100,-6),(130,-26),(180,-34)],.09)]
    for s in (-1,1): L.append(lock([(s*70,40,.03),(s*82,14,.07),(s*83,-14,.05)],[.12,.12,.06]))
    if g<4:
        for i,(e0,e1) in enumerate(((60,50),(70,58),(80,68))): L.append(lock([(-66,e0-14,.04),(-20,e0+4,.1),(24,e0+2,.1),(66,e1-18,.05)],[.09,.12,.12,.07]))
        if g==0: L+=[tube([at(60,60,.05),at(60,60,.05)+V((.2,0,.22)),at(60,60,.05)+V((.46,0,.2))],[.07,.055,.02]),tube([at(30,78,.05),at(30,78,.05)+V((.08,0,.24)),at(30,78,.05)+V((.28,0,.36))],[.07,.055,.02])]
    else:
        for a in (-48,-24,0,24,48): L.append(lock([(a,56 if abs(a)<30 else 46,.0),(a*1.2,70,.12),(a*1.6,84,.1)],[.08,.17,.16]))
        for s in (-1,1): L.append(lock([(s*78,20,.06),(s*82,-10,.1),(s*76,-34,.1)],[.12,.1,.02]))
    tailhair(L,p); stache(p,.3,.115,.09 if g==4 else 0)
    if g==4: tailhair([tube([surf(0,-.7,.0),surf(0,-.78)+V((0,-.08,-.14)),surf(0,-.78)+V((.03,-.1,-.36))],[.1,.1,.015],14)],p); topcrown(p,.08,1.22)
    hat(p,g,.0)
def do_su(p,g):
    L=[cap(GIRL,.14)]; t=at(0,90,0)
    if g<4:
        for a0,a1,e,r in ((24,-14,42,.2),(26,-44,24,.21),(30,-74,0,.19),(30,56,24,.21),(34,80,-2,.18)): L.append(lock([(a0,70,.08),(lerp(a0,a1,.5),58,.18),(a1,e,.12)],[.14,r,.13]))
        for s in (-1,1):
            for a,e in ((92,-14),(104,12),(116,-22),(140,-20),(160,-24)): L.append(ball(at(s*a,e,.12),.23))
        if g==0: L+=[tube([t+V((.1,0,.12)),t+V((.2,0,.32)),t+V((.42,0,.34))],[.07,.055,.02]),lock([(-10,54,.12),(-4,34,.18),(4,18,.12)],[.06,.05,.015])]
    else:
        swept(L,0,(.16,.23,.21,.12),0)
        L+=[ball(t+V((0,.08,.16)),(.52,.42,.3)),ball(t+V((0,.1,.42)),(.36,.32,.2))]
        for s in (-1,1): L.append(lock([(s*80,10,.1),(s*92,-14,.18),(s*88,-34,.14)],[.13,.15,.08]))
    tailhair(L,p,9)
    if g==4 and 0:
        for i in range(-3,4): a=i*.3; q=t+V((sin(a)*.36,-.16,.4+cos(a)*.1)); put(tube([q,q+V((sin(a)*.42,-.02,cos(a)*.42))],[.05,.075],8,.5),GOLD(),F.H); put(ball(q+V((sin(a)*.47,-.03,cos(a)*.47)),.06),RUBY() if i%2 else GOLD(),F.H)
    if g==4: topcrown(p,.5,.95)
    pearl(p,g); hat(p,g,.1)
def do_ani(p,g):
    L=[cap(GIRL,.12)]; swept(L,-4,(.15,.21,.19,.1),-6); t=at(0,90,0)
    for s in (-1,1): L.append(lock([(s*72,30,.06),(s*88,2,.1),(s*100,-24,.08)],[.14,.15,.08]))
    if g<4: q=at(112,2,.3); L+=[ball(q,(.36,.34,.36)),ball(at(140,-8,.1),(.4,.3,.3))]
    if g==0: L+=[lock([(-14,58,.08),(-20,36,.15),(-10,18,.1)],[.055,.05,.015]),tube([t+V((.05,0,.08)),t+V((.12,0,.26)),t+V((.32,0,.3))],[.07,.055,.02])]
    if g==4:
        L+=[ball(t+V((0,.12,.14)),(.46,.38,.26))]
        for s in (-1,1): L.append(ball(at(s*104,8,.22),(.32,.32,.36)))
    tailhair(L,p)
    if g<4: q=at(80,22,.26); flower(q,q+V((0,-.35,0)),1.25,'#EE5468'); put(tube([q+V((0,-.06,0)),q+V((.05,-.3,.05))],[.025,.03],8),clay('#FFD25A'),F.H)
    else:
        for s in (-1,1): q=at(s*76,34,.3); flower(q,q+V((0,-.4,0)),1.05,'#F7A6E4'); put(tube([q+V((s*.06,-.05,-.08)),q+V((s*.12,-.08,-.42))],[.03,.03],8),GOLD(),F.H); put(ball(q+V((s*.12,-.08,-.5)),(.06,.06,.09)),mat('#8E3FD0',.12,coat=1,bump=0),F.H)
        topcrown(p,.14,1)
    pearl(p,g,'#F6B73C') if g<4 else None
    hat(p,g,.05)
def do_din(p,g):
    L=[cap([(0,52),(40,46),(62,28),(80,4),(100,-6),(130,-26),(180,-34)],.09)]
    for s in (-1,1): L.append(lock([(s*74,44,.03),(s*83,12,.06),(s*83,-20,.05)],[.11,.11,.07]))
    if g<4:
        for i,(a,e) in enumerate(((-44,56),(-22,60),(0,62),(22,60),(44,56),(-30,76),(0,80),(30,76))): q=at(a,e,.0); L.append(tube([q,q+V((.02,-.05,.14)),q+V((.09,-.04,.24 if g==0 else .2))],[.17,.13,.04],10))
    tailhair(L,p,4,.028)
    chin=[tube([surf(s*.3,-.62,.02),surf(s*.16,-.76,.03),surf(0,-.8,.02)],[.05,.1,.12],14,.8) for s in (-1,1)]
    if g>0: chin+=[lock([(s*82,-20,.02),(s*70,-46,.03),(s*44,-62,.03)],[.07,.075,.06],.6) for s in (-1,1)]
    if g==4: b=surf(0,-.76); chin.append(tube([b,b+V((0,-.08,-.2)),b+V((.03,-.08,-.42))],[.2,.15,.015],14,.8))
    tailhair(chin,p,5,.024); stache(p,.27,.085,.03 if g==4 else 0)
    if g==4:
        fur,wh,bk=clay('#F08A24'),clay('#FFF1DC'),clay('#2A2024')
        for s in (-1,1): q=at(s*78,46,.16); put(ball(q,(.3,.13,.3),(0,s*30,s*12)),fur,F.H); put(ball(q+V((s*-.01,-.1,-.03)),(.19,.06,.18),(0,s*30,s*12)),wh,F.H); put(ball(q+V((s*.13,.02,.14)),(.17,.12,.13),(0,s*30,s*12)),bk,F.H)
        topcrown(p,.0,1.28)
    hat(p,g,.05)
def do_rong(p,g):
    L=[cap([(0,58),(40,50),(64,30),(82,4),(100,-6),(130,-28),(180,-36)],.09)]
    for s in (-1,1): L.append(lock([(s*72,42,.03),(s*83,12,.06),(s*82,-10,.04)],[.12,.12,.05]))
    if g<4:
        for a,e,b in ((-30,60,-52),(-10,64,-20),(12,64,14),(32,60,46)): L.append(lock([(a,80,.06),(lerp(a,b,.5),66,.14),(b,e-14,.08)],[.15,.16,.06]))
        t=at(0,90,.04); L+=[tube([t,t+V((-.03,-.04,.2)),t+V((-.2,-.04,.3))],[.1,.075,.02],12),tube([t,t+V((.06,-.04,.2)),t+V((.2,-.04,.24))],[.1,.07,.02],12)]
    else:
        swept(L,0,(.13,.18,.16,.08),12); t=at(0,90,0); L.append(ball(t+V((0,.06,.06)),(.34,.32,.2)))
    tailhair(L,p,6)
    put(tube([surf(-.34,-.83,-.01),surf(0,-.9,.02),surf(.34,-.83,-.01)],[.03,.055,.03],14),mat(p['skin'],.5,sss=.22,bump=.035),F.H)
    if g<4: put(ball(surf(.4,-.4,.01),(.035,.025,.055),(0,30,0)),clay('#FFFDF4',.4),F.H)      # a grain of rice on the cheek
    if g==4: topcrown(p,.12,1.34)
    hat(p,g,.06)
P=dict
PEOPLE={
0:P(name='阿明',sex='m',skin='#F7C294',hair='#352A33',tee='#8FB4D6',tee2='#6C93B8',do=do_ming,top=1.02),
1:P(name='阿May',sex='f',skin='#FFD0AE',hair='#A64A26',brow='#8A3B1E',tee='#F3B6A6',tee2='#DD9483',do=do_fen,top=1.02,dots=[(s*(.5+a),b) for s in (-1,1) for a,b in ((0,-.24),(.11,-.2),(.06,-.31))]),
2:P(name='阿强',sex='m',skin='#D9955F',hair='#3B2620',tee='#B9C4A0',tee2='#97A47C',do=do_qiang,top=1.0,wide=1.1,browW=.07,rosy='#D8553F',mood={2:('shut','open'),3:('proud','grin')}),
3:P(name='Kak Ani',sex='f',skin='#DBA175',hair='#2B1D20',brow='#3A2524',tee='#D98CB3',tee2='#B96A95',do=do_ani,top=1.02,kebaya=1,rosy='#D8553F',nose='#D29466',mood={2:('shut','open'),3:('proud','grin')}),
4:P(name='老林',sex='m',skin='#F2B78C',hair='#F2EDE4',brow='#F2EDE4',tee='#D9CDB6',tee2='#BBAA8A',do=do_fu,top=.94,bandLift=.05,browW=.07,mood={1:('round','small'),2:('shut','open')}),
5:P(name='莲姐',sex='f',skin='#F6C49A',hair='#4B2E2C',tee='#F2C6CE',tee2='#D99AA6',do=do_zhen,top=1.02,bandLift=.3,mood={2:('shut','open'),3:('proud','grin')}),
6:P(name='阿Boy',sex='m',skin='#FACFA6',hair='#C98535',brow='#96601F',tee='#A6D0CB',tee2='#7DB0AA',do=do_long,top=1.0),
7:P(name='美玲',sex='f',skin='#FBD0AE',hair='#5E3A2A',tee='#D8C2A0',tee2='#B99E76',do=do_liang,top=1.02,glasses=(.25,'#B3323A'),mood={3:('proud','small')}),
8:P(name='Raju',sex='m',skin='#A8683F',hair='#2E2226',tee='#F0D9A8',tee2='#CFB47C',do=do_jie,top=1.02,bandLift=.28,rosy='#C9483A',nose='#A05F38'),
9:P(name='小美',sex='f',skin='#FFDCC4',hair='#2F2430',tee='#F0B9B3',tee2='#D68F88',do=do_feng,top=1.02,mood={3:('wink','small')}),
10:P(name='Abang Din',sex='m',skin='#CB8E60',hair='#241A1C',brow='#241A1C',tee='#8DB7A0',tee2='#6C9A82',do=do_din,top=1.0,wide=1.16,browW=.075,rosy='#C9483A',nose='#C18253',mood={1:('round','open'),2:('shut','open'),3:('proud','grin')}),
11:P(name='肥荣',sex='m',skin='#FBCFA8',hair='#2F2527',tee='#F0C36A',tee2='#D0A24A',do=do_rong,top=1.0,wide=1.26,chub=1.17,mood={1:('round','open'),2:('shut','open'),3:('wink','grin')}),
}

G4={0:P(t='火神',base='#2B2029',c='#F2701C',gem='#F2701C',head='flame',wing='flame'),
1:P(t='花仙',base='#F08CA4',c='#FFF1E6',gem='#F2557C',head='blossom',wing='petal',iris='#F2708F',mark='#F2557C'),
2:P(t='狮王',base='#5B2F1E',c='#E07A1E',gem='#D8202A',head='lion',wing='fur'),
3:P(t='蝶后',base='#4B2570',c='#D978C8',gem='#8E3FD0',head='butterfly',wing='plate',iris='#C07BF0',mark='#B04FC0'),
4:P(t='仙翁',base='#F3EEDF',c='#2E9E82',gem='#2FB08C',head='peach',wing='cloud',iris='#3FB592',mark='#2FB08C'),
5:P(t='财神',base='#E9A71F',c='#7A3414',gem='#2FB08C',head='fortune',wing='plate'),
6:P(t='龙王',base='#174E78',c='#2FB5B0',gem='#1E9BD8',head='dragon',wing='wave',iris='#38B6F0',mark='#1E9BD8'),
7:P(t='算神',base='#17604A',c='#F3E2B5',gem='#2FB08C',head='coin',wing='coin'),
8:P(t='星君',base='#251C55',c='#5B43C9',gem='#6A4BE0',head='star',wing='star',iris='#FFD23A',mark='#FFD23A'),
9:P(t='凤凰',base='#0F7F80',c='#F58A1F',gem='#F2701C',head='phoenix',wing='feather',feather=('#F0681E','#FFC63A')),
10:P(t='虎王',base='#26232A',c='#F08A24',gem='#F2A21C',head='tanjak',wing='tiger',iris='#F2B21C',mark='#F08A24'),
11:P(t='食神',base='#F7FAFF',c='#2F6BC4',gem='#2F6BC4',head='bowl',wing='bun',iris='#4F9BF0',mark='#2F6BC4')}
for k,v in G4.items(): PEOPLE[k]['god']=v
