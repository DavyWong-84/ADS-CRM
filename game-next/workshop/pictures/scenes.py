# Figures and the stall for the pages around a level. python scenes.py <outdir> <scale> <samples> name …
#  hero-<who>-<point|good|try>   a 头家 from the hips up: shows the way to the stove / holds a dish up, thumb up / "come on, once more"
#  stall-<1|2|3>                 the stall with that many woks, a blank board under its awning
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/kitchen.py').read().split('# --------------------------------------------------------------------------- street')[0])
_g=open('/tmp/claude-0/s/131350770848/scratchpad/key/guests.py',encoding='utf-8').read(); exec(_g[_g.index('_s=open('):_g.index('def glass(')])
def rig(): area((-3.6,-5,4.6),(0,0,-.6),2.6,360,'#FFEFD8'); area((4.6,-4.2,.6),(0,0,-.6),4,105,'#FFDCC8'); area((2.6,3.6,3.6),(0,0,-.2),2.4,300,'#FFC4A0'); area((-3.5,3.2,1.5),(0,0,-.2),2.4,200,'#FFB7C4')
SKIN={}
def finger(p,d,m,to,r=.085,l=.34): d=V(d).normalized(); put(tube([V(p),V(p)+d*l*.6,V(p)+d*l],[r*1.15,r,r*.8],12),m,to)
def figure(who,kind):
    fresh(720,660,SA,('#9A7480','#FFF6EC',.62),True,SC); rig()
    if kind=='point':
        HERO[who]['mood']={2:('shut' if who in('chen','mei') else 'round','open')}
        P={'L':[(-1.2,-.5,-1.95),(-.62,-1.0,-1.72)],'R':[(1.32,-.45,-1.42),(2.1,-.75,-1.12)]}; r=person(who,P,None,False,15,7,-3); B=F.B; skin=mat(HERO[who]['skin'],.5,sss=.22,bump=.035); finger((2.18,-.8,-1.08),(.95,-.2,.12),skin,B)
        if who=='chen': fan((-.6,-1.22,-1.62),B,(4,-24,6),1.12)
        else: turner((-.6,-1.16,-1.6),B,(6,-20,0),1.05)
    elif kind=='good':
        HERO[who]['mood']={2:('shut','open')}
        P={'L':[(-1.35,-.4,-1.75),(-1.42,-.85,-.92)],'R':[(1.34,-.35,-1.8),(1.72,-.95,-1.24)]}; r=person(who,P,None,False,-6,-7,-4); B=F.B; skin=mat(HERO[who]['skin'],.5,sss=.22,bump=.035)
        put(tube([V((-1.42,-.9,-.78)),V((-1.40,-.93,-.5)),V((-1.43,-.92,-.3))],[.12,.105,.085],12),skin,B)
    else:
        HERO[who]['mood']={2:FACES['ok']}
        P={'L':[(-1.2,-.45,-1.95),(-.86,-.95,-1.22)],'R':[(1.2,-.45,-1.95),(.86,-.95,-1.22)]}; r=person(who,P,None,False,6,8,2)
    camera((.12 if kind!='point' else .47,0,-.62),20,4,0,4.0 if kind!='point' else 4.35)
def stand(who):
    """The whole 头家 on a round red platform."""
    fresh(760,900,SA,('#9A7480','#FFF6EC',.62),True,SC); area((-4.2,-7,4.2),(0,0,-1.4),3.2,720,'#FFEFD8'); area((5.2,-6,.4),(0,0,-1.6),4.5,240,'#FFDCC8'); area((3.2,4.6,3.6),(0,0,-1.2),2.8,560,'#FFB48C'); area((-4.2,4.2,1.8),(0,0,-1.2),2.8,420,'#FFA9C4')
    HERO[who]['mood']={2:('shut' if who in('chen','mei') else 'round','open')}
    if who=='chen': P={'L':[(-1.42,-.42,-1.62),(-1.62,-.95,-.72)],'R':[(1.55,.0,-1.95),(.98,-.36,-2.42)]}
    elif who=='lin': P={'L':[(-1.02,-.5,-1.95),(-.3,-.92,-1.72)],'R':[(1.0,-.5,-1.95),(.32,-1.0,-1.86)]}
    elif who=='mei': P={'L':[(-1.35,-.05,-1.95),(-.92,-.42,-2.4)],'R':[(1.28,-.42,-1.7),(1.42,-.98,-.92)]}
    else: P={'L':[(-1.2,-.4,-1.7),(-1.32,-.92,-.86)],'R':[(1.1,-.2,-2.0),(1.25,-.45,-2.62)]}
    person(who,P,None,True,4,3,-3); B=F.B; skin=mat(HERO[who]['skin'],.5,sss=.22,bump=.035)
    if who=='chen': fan((-1.68,-1.1,-.3),B,(4,-16,0),1.12)
    if who=='mei': turner((1.44,-1.1,-.62),B,(6,12,0),1.05)
    if who=='hui':
        for i,a in enumerate((-10,16)): put(tube([V((-1.34+i*.12,-1.02,-.66)),V((-1.36+i*.22+sin(rad(a))*.4,-1.1,-.2))],[.085,.07],10),skin,B)
    red=mat('#D9382F',.3,coat=.6); gold=mat('#F0B53A',.25,.6); Z=-4.32
    put(lathe([(.02,-.62),(1.95,-.62),(2.0,-.56),(2.0,-.14),(1.94,-.06),(1.8,-.0),(.02,.0)],Matrix.Translation((0,.05,Z)),n=96),red); put(lathe([(1.99,-.5),(2.05,-.48),(2.05,-.4),(1.99,-.38)],Matrix.Translation((0,.05,Z)),n=96),gold); put(lathe([(.02,.012),(1.62,.012),(1.66,.0),(.02,.0)],Matrix.Translation((0,.05,Z)),n=96),mat('#B72620',.35,coat=.5))
    camera((0,0,-1.86),24,7,0,7.1)
def stall(n):
    fresh(1000,1000,SA,('#C99A90','#FFF0E0',.6),True,SC); st=STEEL(); dark=mat('#2A2629',.42,.5,bump=.02); red=mat('#D62D25',.35,coat=.5); gold=clay('#F2B632',.4); e=empty((0,0,0))
    W=5.4; box((W,2.5,.2),(0,0,0),st,e,.07); box((W,.12,.5),(0,-1.2,-.3),st,e,.05); box((W-.2,2.3,.12),(0,0,-2.35),st,e,.05); box((W,.1,1.5),(0,1.15,.75),st,e,.05)
    for s in (-1,1):
        for y in (-1.1,1.1): put(tube([V((s*(W/2-.12),y,-3.4)),V((s*(W/2-.12),y,-.1))],.09,4),st,e)
        for y in (-1.15,1.05): put(tube([V((s*(W/2-.05),y,0)),V((s*(W/2-.05),y,4.7))],.085,6),st,e)
    # burners, blue flames, woks, knobs, and a gas bottle for each
    R={1:1.25,2:1.08,3:.84}[n]; gap={1:0,2:2.5,3:1.75}[n]
    for i in range(n):
        x=(i-(n-1)/2)*gap; put(lathe([(.02,0),(R*.8,0),(R*.84,.05),(R*.78,.24),(R*.6,.28),(.02,.26)],Matrix.Translation((x,-.05,.1))),dark,e)
        for k in range(14): a=2*pi*k/14; flame(V((x+cos(a)*R*.5,-.05+sin(a)*R*.5,.34)),.3,.075,(cos(a)*.08,sin(a)*.03),e)
        for k in range(4): a=pi/4+k*pi/2; put(tube([V((x+cos(a)*R*.86,-.05+sin(a)*R*.86,.12)),V((x+cos(a)*R*.8,-.05+sin(a)*R*.8,.56)),V((x+cos(a)*R*.55,-.05+sin(a)*R*.55,.6))],.05,8),dark,e)
        w=wok((x,-.05,.62+R*.5),R,e)
        for s in (-1,1): put(tube([V((s*R*.98,-R*.24,.03)),V((s*R*1.2,-R*.2,.14)),V((s*R*1.27,0,.18)),V((s*R*1.2,R*.2,.14)),V((s*R*.98,R*.24,.03))],.055,16),dark,w)
        put(lathe([(.02,0),(.13,0),(.13,.12),(.02,.14)],Matrix.Translation((x,-1.27,-.3))@Euler((rad(90),0,0)).to_matrix().to_4x4()),dark,e); box((.045,.08,.2),(x,-1.42,-.3),mat('#D8D8DE',.3,.6),e,.02)
        put(lathe([(.02,0),(.5,0),(.56,.08),(.56,.95),(.46,1.16),(.2,1.28),(.02,1.28)],Matrix.Translation((x,-.35,-2.28))),mat('#F2741C',.35,coat=.5),e); put(lathe([(.02,0),(.12,0),(.12,.18),(.02,.2)],Matrix.Translation((x,-.35,-1.0))),st,e); put(torus((x,-.35,-.92),.26,.04),mat('#F2741C',.35,coat=.5),e)
        put(tube([V((x,-.5,-.86)),V((x+.3,-.95,-.95)),V((x+.18,-1.2,-.62)),V((x,-1.22,-.4))],.045,14),clay('#2B2B33'),e)
    # the awning, its board and bulbs
    T=-.35; N=11; w=6.6/N
    for i in range(N):
        x=-3.3+w*(i+.5); m=mat(['#DE2F27','#FFF4E2'][i%2],.55,bump=.02); bm=bmesh.new(); L=[]
        for (y,z) in ((1.5,T+6.05),(.2,T+5.95),(-1.0,T+5.5),(-1.9,T+4.95),(-1.95,T+4.9)): L.append([bm.verts.new((x-w/2,y,z)),bm.verts.new((x+w/2,y,z))])
        for a,b in zip(L,L[1:]): bm.faces.new((a[0],a[1],b[1],b[0]))
        low=[bm.verts.new((x-w/2*cos(pi*k/8),-1.97,T+4.55-.2*sin(pi*k/8))) for k in range(9)]; bm.faces.new([L[-1][0]]+low+[L[-1][1]])
        o=put(mesh_of(bm),m,e,True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.07
    box((3.7,.14,1.02),(.2,-1.55,3.42),mat('#B5281F',.45,coat=.3),e,.1); box((3.46,.16,.8),(.2,-1.57,3.42),clay('#FFF3DA',.6),e,.06)
    for s in (-1,1): put(tube([V((.2+s*1.5,-1.55,3.9)),V((.2+s*1.5,-1.55,4.5))],.03,4),dark,e)
    bulb((-2.15,-1.4,3.3),e,.2); put(tube([V((-2.15,-1.4,3.6)),V((-2.15,-1.4,4.4))],.025,3),clay('#3A2A30'),e)
    put(lathe([(.02,0),(.3,0),(.3,.62),(.26,.62),(.26,.05),(.02,.05)],Matrix.Translation((2.3 if n>1 else 2.05,.55,.1))),st,e)
    for i,(a,l) in enumerate(((-.12,1.0),(.05,1.2),(.16,1.05))): X=2.3 if n>1 else 2.05; put(tube([V((X+a*.6,.55,.3)),V((X+a*1.6,.5,.3+l))],.04,6),wood() if i%2 else st,e)
    area((-4,-8,5),(0,0,1),3,520,'#FFE6C4'); area((5,-7,1),(0,0,0),4,190,'#FFC8AC'); area((4,5,5),(0,0,1),3,380,'#FF9FB8'); lamp((-2.0,-2.6,3.0),70,'#FFC070',.3)
    camera((0,0,1.05),26,7,0,8.0)

def awn(c1,c2,T=-.35,N=11,e=None):
    w=6.6/N
    for i in range(N):
        x=-3.3+w*(i+.5); m=mat([c1,c2][i%2],.55,bump=.02); bm=bmesh.new(); L=[]
        for (y,z) in ((1.5,T+6.05),(.2,T+5.95),(-1.0,T+5.5),(-1.9,T+4.95),(-1.95,T+4.9)): L.append([bm.verts.new((x-w/2,y,z)),bm.verts.new((x+w/2,y,z))])
        for a,b in zip(L,L[1:]): bm.faces.new((a[0],a[1],b[1],b[0]))
        low=[bm.verts.new((x-w/2*cos(pi*k/8),-1.97,T+4.55-.2*sin(pi*k/8))) for k in range(9)]; bm.faces.new([L[-1][0]]+low+[L[-1][1]])
        o=put(mesh_of(bm),m,e,True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.07
def board(frame,ground,e): box((3.7,.14,1.02),(.2,-1.55,3.42),frame,e,.1); box((3.46,.16,.8),(.2,-1.57,3.42),ground,e,.06)
def ring_at(x,y,z,R,e,m,n=14,h=.3):
    put(lathe([(.02,0),(R*.8,0),(R*.84,.05),(R*.78,.24),(R*.6,.28),(.02,.26)],Matrix.Translation((x,y,z))),m,e)
    for k in range(n): a=2*pi*k/n; flame(V((x+cos(a)*R*.5,y+sin(a)*R*.5,z+.24)),h,.08*R+.01,(cos(a)*.08,sin(a)*.03),e)
def steamer(x,y,z,R,n,e):
    b=clay('#DDB077',.65); d=clay('#B98548',.65)
    for i in range(n):
        put(lathe([(.02,0),(R,0),(R*1.02,.04),(R*1.02,.34),(R*.96,.36),(R*.94,.06),(.02,.06)],Matrix.Translation((x,y,z+i*.36))),b,e); put(torus((x,y,z+i*.36+.08),R*1.02,.03),d,e); put(torus((x,y,z+i*.36+.3),R*1.02,.03),d,e)
    put(lathe([(.02,.14),(R*.6,.1),(R*1.0,.0),(R*1.02,-.05),(.02,-.05)],Matrix.Translation((x,y,z+n*.36+.05))),b,e); put(ball((x,y,z+n*.36+.22),.09),d,e)
def lantern(x,y,z,k,e):
    put(ball((x,y,z),(.36*k,.36*k,.32*k)),glowing('#F0402E',1.3),e); 
    for s in (-1,1): put(lathe([(.02,0),(.17*k,0),(.17*k,.07*k),(.02,.07*k)],Matrix.Translation((x,y,z+s*.32*k-.035*k))),clay('#F2B632',.4),e)
    put(tube([V((x,y,z-.33*k)),V((x,y,z-.72*k))],[.05*k,.03*k],6),clay('#F2B632',.5),e); put(tube([V((x,y,z+.33*k)),V((x,y,z+.9*k))],.02,4),clay('#3A2A30'),e)
def cup(x,y,z,k,e,drink='#6B3A1E'):
    put(lathe([(.02,0),(.3,.0),(.34,.05),(.02,.03)],Matrix.Translation((x,y,z))@Matrix.Scale(k,4)),clay('#FFFDF5',.3),e); put(lathe([(.02,.04),(.13,.04),(.21,.26),(.23,.36),(.2,.36),(.18,.27),(.02,.24)],Matrix.Translation((x,y,z))@Matrix.Scale(k,4)),clay('#FFFDF5',.25),e)
    put(lathe([(.02,.0),(.19,.0),(.02,.015)],Matrix.Translation((x,y,z+.31*k))@Matrix.Scale(k,4)),mat(drink,.15,coat=.7),e); put(torus((x+.23*k,y,z+.2*k),.08*k,.025*k,(90,0,0)),clay('#FFFDF5',.3),e); put(torus((x,y,z+.18*k),.187*k,.012*k),clay('#2C8C5A',.4),e)
def house(kind):
    fresh(1000,1000,SA,('#C99A90','#FFF0E0',.6),True,SC); st=STEEL(); dark=mat('#2A2629',.42,.5,bump=.02); e=empty((0,0,0)); W=5.4; gold=clay('#F2B632',.4)
    def posts(m,r=.12,sq=True):
        for s in (-1,1):
            if sq: box((r*2,r*2,8.4),(s*(W/2-.05),1.0,.4),m,e,.04)
            else: put(tube([V((s*(W/2-.02),-1.0,-3.6)),V((s*(W/2-.02),-1.0,4.9))],r,6),m,e)
    if kind=='kopitiam':
        wd=wood('#A8652F','#7B4520'); green=clay('#2F8F6A',.45); cream=clay('#F7ECD2',.45)
        box((W,2.4,.22),(0,0,0),mat('#F2EEE9',.25,coat=.6),e,.08); box((W-.1,2.2,3.3),(0,.05,-1.76),wd,e,.05); box((W,2.3,.16),(0,0,-.2),wd,e,.05); box((W-.05,2.35,.3),(0,.02,-3.3),clay('#5F3517',.6),e,.05)
        for i in range(9):
            for j in range(4): box((.5,.07,.5),((i-4)*.54,-1.08,-.78-j*.54),[green,cream][(i+j)%2],e,.05)
        posts(wd,.13); awn('#2F8F6A','#FFF4E2',e=e); board(wd,clay('#FFF3DA',.6),e)
        # charcoal toaster with bread, tall coffee pots, cups, jars
        box((1.7,1.0,.42),(-1.15,-.1,.33),dark,e,.06); q=random.Random(4)
        for i in range(12): put(ball((-1.85+i*.13,-.4+q.uniform(-.05,.5),.55),(.1,.1,.07)),glowing('#FF7A2A',1.6) if i%2 else dark,e)
        for i in range(8): put(tube([V((-1.9+i*.21,-.65,.62)),V((-1.9+i*.21,.4,.62))],.018,4),st,e)
        for i in range(3): box((.42,.42,.13),(-1.68+i*.52,-.2,.72),clay('#E2A255',.6),e,.07,(0,0,q.uniform(-14,14))); box((.33,.33,.05),(-1.68+i*.52,-.21,.785),clay('#C67A34',.6),e,.03)
        for x,h,r in ((.35,1.35,.3),(1.05,1.6,.33)):
            put(lathe([(.02,0),(r,0),(r*1.02,.06),(r*.86,h*.86),(r*.6,h),(.02,h)],Matrix.Translation((x,.2,.12))),st,e); put(tube([V((x+r*.8,.2,h*.45)),V((x+r*1.6,.05,h*.72)),V((x+r*1.95,.0,h*.95))],[.09,.07,.05],8),st,e); put(tube([V((x-r*.85,.2,h*.8)),V((x-r*1.75,.2,h*.72)),V((x-r*1.65,.2,h*.36)),V((x-r*.95,.2,h*.3))],.045,12),wd,e); put(ball((x,.2,h+.2),.08),wd,e)
        for i,(x,y) in enumerate(((.15,-.75),(.85,-.8),(1.55,-.72))): cup(x,y,.11,1.15,e,['#6B3A1E','#B4743F','#2E1810'][i])
        for x,c in ((1.95,'#7FAE3A'),(2.3,'#E9C24A')): put(lathe([(.02,0),(.17,0),(.19,.05),(.19,.42),(.15,.5),(.02,.5)],Matrix.Translation((x,.35,.12))),mat(c,.2,coat=.7),e); put(lathe([(.02,.5),(.17,.5),(.17,.6),(.02,.62)],Matrix.Translation((x,.35,.12))),clay('#D8363A',.4),e)
        bulb((-2.15,-1.4,3.3),e,.2)
    elif kind=='daichow':
        zinc=mat('#A9B4BD',.4,.7,bump=.02); wd=wood('#8A5630','#6E4022'); red=clay('#E3352B',.4)
        box((W,2.5,.2),(0,0,0),st,e,.07); box((W,.12,.5),(0,-1.2,-.3),st,e,.05); box((W-.2,2.3,.12),(0,0,-2.35),st,e,.05); box((W,.1,1.5),(0,1.15,.75),st,e,.05)
        for s in (-1,1): put(tube([V((s*(W/2-.12),-1.1,-3.5)),V((s*(W/2-.12),-1.1,-.1))],.09,4),st,e)
        posts(wd,.12); n=22
        for i in range(n): x=-3.3+6.6*(i+.5)/n; put(tube([V((x,1.6,5.75)),V((x,-1.9,4.75))],.16,6),zinc,e)
        box((6.7,.1,.16),(0,-1.86,4.62),wd,e,.03); board(clay('#D8362B',.45),clay('#FFD54A',.5),e)
        ring_at(-1.05,-.05,.1,1.35,e,dark,18,.55); w=wok((-1.05,-.05,.62+.75),1.36,e,(-1,.15,.12))
        q=random.Random(3)
        for i in range(26): a=i*2.4; r=1.0*math.sqrt((i+.5)/26); M=rot((-1.05+cos(a)*r,-.05+sin(a)*r,1.42-r*.18),(q.uniform(-20,20),q.uniform(-20,20),q.uniform(0,360)),.9); leaf(M.translation,.3,(q.uniform(-30,30),q.uniform(-30,30),q.uniform(0,360)),e) if i%2 else scallion(M,.8,.09,e)
        ring_at(.95,-.1,.1,.62,e,dark,10,.28); put(lathe([(.02,.62),(.42,.62),(.62,.8),(.66,1.12),(.6,1.2),(.02,1.2)],Matrix.Translation((.95,-.1,0))),clay('#B0652F',.6),e); put(lathe([(.02,1.5),(.1,1.5),(.12,1.4),(.5,1.28),(.62,1.18),(.02,1.18)],Matrix.Translation((.95,-.1,0))),clay('#8E4A22',.6),e); put(tube([V((.95+.6,-.15,1.0)),V((1.5+.45,-.2,1.12))],[.1,.08],6),clay('#B0652F',.6),e)
        steamer(2.05,.25,.1,.44,3,e)
        for x in (-1.3,.1): put(lathe([(.02,0),(.5,0),(.56,.08),(.56,.95),(.46,1.16),(.2,1.28),(.02,1.28)],Matrix.Translation((x,-.35,-2.28))),mat('#3E8FD0',.35,coat=.5),e); put(lathe([(.02,0),(.12,0),(.12,.18),(.02,.2)],Matrix.Translation((x,-.35,-1.0))),st,e)
        for k in range(3): put(lathe([(.02,.0),(.5,.0),(.44,.1),(.37,.75),(.45,.82),(.02,.86)],Matrix.Translation((1.65,-.6,-2.29+k*.34))),red,e)
        bulb((-2.15,-1.4,3.3),e,.2)
    else:
        lac=mat('#A81F1C',.3,coat=.6); jade=mat('#2C7F6B',.35,coat=.5); blk=mat('#2A1512',.3,coat=.6)
        box((W,2.4,.2),(0,0,0),mat('#3A1D16',.25,coat=.6),e,.08); box((W-.1,2.2,3.3),(0,.05,-1.76),lac,e,.05); box((W,2.3,.12),(0,-.02,-.2),gold,e,.04); box((W,2.34,.22),(0,0,-3.3),gold,e,.05)
        for i in range(4):
            x=(i-1.5)*1.28; box((1.1,.08,2.1),(x,-1.08,-1.72),blk,e,.05); put(torus((x,-1.14,-1.72),.36,.035,(90,0,0)),gold,e)
            for a in range(4): r=rad(45+90*a); put(tube([V((x+cos(r)*.36,-1.14,-1.72+sin(r)*.36)),V((x+cos(r)*.62,-1.14,-1.72+sin(r)*1.1))],.03,4),gold,e)
            box((.42,.06,.42),(x,-1.15,-1.72),gold,e,.04,(0,45,0))
        posts(lac,.17,False)
        n=17; w=6.7/n
        for i in range(n): x=-3.35+w*(i+.5); put(tube([V((x,1.7,6.1)),V((x,.2,5.55)),V((x,-1.6,4.95))],.17,10),jade,e); put(lathe([(.02,0),(.17,0),(.17,.06),(.02,.08)],Matrix.Translation((x,-1.66,4.95))@Euler((rad(90),0,0)).to_matrix().to_4x4()),gold,e)
        box((6.6,.3,.3),(0,-1.2,4.62),lac,e,.06); box((6.6,.32,.07),(0,-1.2,4.5),gold,e,.02); board(gold,mat('#8E1512',.35,coat=.4),e)
        # a glass case with roast ducks, steamers, a platter under a silver dome
        box((2.3,.9,.1),(-1.2,.2,.16),gold,e,.03); 
        for s in (-1,1):
            for y in (-.22,.62): put(tube([V((-1.2+s*1.1,y,.1)),V((-1.2+s*1.1,y,2.35))],.045,4),gold,e)
        box((2.35,.95,.1),(-1.2,.2,2.38),gold,e,.03); put(tube([V((-2.25,.1,2.15)),V((-.15,.1,2.15))],.035,4),st,e)
        for i in range(3):
            x=-1.9+i*.7; duck=mat('#B4541C',.22,coat=.8,sss=.15); put(melt([ball((x,.08,1.0),(.27,.22,.42)),ball((x,.08,1.36),(.19,.17,.28)),tube([V((x,.08,1.5)),V((x+.02,.05,1.86))],[.1,.075],8),ball((x+.03,.0,1.92),(.1,.13,.09))],None,None,.03,4,keep=True),duck,e); put(tube([V((x+.02,.08,1.95)),V((x,.1,2.18))],.02,4),st,e)
            for s in (-1,1): put(tube([V((x+s*.2,-.05,.78)),V((x+s*.24,-.16,.52))],[.09,.05],6),duck,e)
        steamer(.75,.15,.1,.5,3,e); put(lathe([(.02,0),(.75,0),(.85,.08),(.02,.05)],Matrix.Translation((1.85,-.3,.11))),clay('#FFFDF5',.25),e); put(lathe([(.02,.66),(.2,.63),(.45,.46),(.62,.1),(.62,.05),(.02,.05)],Matrix.Translation((1.85,-.3,.12))),st,e); put(ball((1.85,-.3,.86),.09),gold,e)
        lantern(-2.15,-1.5,3.35,1.0,e); lantern(2.2,-1.5,2.0,.8,e)
    area((-4,-8,5),(0,0,1),3,520,'#FFE6C4'); area((5,-7,1),(0,0,0),4,190,'#FFC8AC'); area((4,5,5),(0,0,1),3,380,'#FF9FB8'); lamp((-2.0,-2.6,3.0),70,'#FFC070',.3)
    camera((0,0,1.05),26,7,0,8.0)
for n in sys.argv[4:]:
    k=n.split('-'); stand(k[1]) if k[-1]=='stand' else figure(k[1],k[2]) if k[0]=='hero' else stall(int(k[1])) if k[1].isdigit() else house(k[1]); done(os.path.join(OUT,n+'.png')); print('DONE',n,flush=True)
