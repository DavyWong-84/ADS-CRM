# The last flat line drawings of the pages as clay things. python icons4.py <outdir> <px> <samples> [name …]
import sys; _a=list(sys.argv); sys.argv=[_a[0],'/tmp/none',_a[2],_a[3]]
_src=open('/tmp/claude-0/s/131350770848/scratchpad/key/icons3.py').read(); exec(_src.split("WIDE={")[0])
_d=open('/tmp/claude-0/s/131350770848/scratchpad/key/dicons.py').read(); exec(_d[_d.index('def rank():'):_d.index('def ride():')])
_o=open('/tmp/claude-0/s/131350770848/scratchpad/key/own3.py').read(); exec(_o[_o.index('def bighat('):_o.index('def hire():')])
OUT,PX,SA=_a[1],int(_a[2]),int(_a[3])
SKIN=lambda: mat('#F2B07E',.42,sss=.25,coat=.25,bump=.02)
def streaks(q,L,c='#8FD4F5'):
    for x0,x1,z,r in L: put(tube([V((x0,.05,z)),V(((x0+x1)/2,.05,z)),V((x1,.05,z))],[r*.35,r,r*.8],12),G(c,.25,.8),q)
def arm():
    q=empty((.12,0,.06),(4,-4,0),.92); m=SKIN()
    L=[tube([V((-.98,0,-.62)),V((-.45,0,-.72)),V((.2,0,-.62)),V((.62,0,-.4))],[.34,.36,.36,.3],20),ball((-.05,-.02,-.28),(.46,.38,.36),(0,-8,0)),ball((-.2,0,-.92),(.5,.3,.2)),tube([V((.62,0,-.42)),V((.66,0,0)),V((.5,0,.42))],[.3,.29,.22],18),ball((.62,0,-.42),(.34,.34,.34))]
    melt(L,m,q,.035,7); F=[ball((.36,-.02,.72),(.33,.3,.31))]+[ball((.16+.0*i,-.2+.14*i,.78-.02*i),(.15,.1,.2),(0,-24,0)) for i in range(4)]+[ball((.3,-.28,.62),(.22,.11,.12),(0,24,0))]; melt(F,m,q,.025,4)
    put(torus((-.78,0,-.66),.37,.11,(0,84,0)),G(RED,.35,.5),q)
def swift():
    q=empty((.1,0,.0),(6,0,0)); s=mat('#D7E2EC',.16,.55,coat=.6,bump=0); e=empty((0,0,0),(0,38,0),1,q)
    put(lathe([(.02,-.5),(.26,-.44),(.46,-.24),(.54,.02),(.58,.06),(.54,.1),(.47,.04),(.38,-.18),(.22,-.32),(.02,-.36)],Matrix.Translation((0,-.12,-.52))@Euler((rad(-30),0,0)).to_matrix().to_4x4(),n=56),s,e)
    put(tube([V((0,.32,-.42)),V((0,.3,.1)),V((0,.22,.5))],[.075,.07,.08],14),s,e); put(tube([V((0,.22,.44)),V((0,.18,.8)),V((0,.14,1.18))],[.12,.14,.13],16),G('#C9823E',.35,.6),e); put(torus((0,.22,.46),.125,.04),G(GOLD,.25,.8),e)
    streaks(q,((-1.2,-.62,.62,.09),(-1.28,-.86,.18,.09),(-1.22,-.98,-.26,.08)))
def craft():
    q=empty((0,0,-.18),(26,0,0),1.02); put(lathe([(.02,-.42),(.5,-.42),(.56,-.36),(.6,-.3),(1.02,-.08),(1.1,-.02),(1.08,.04),(.98,.02),(.6,-.14),(.02,-.16)],n=80),mat('#FFFDF6',.18,coat=.9,bump=0),q); put(torus((0,0,-.0),1.0,.035),G('#E23A30',.3,.6),q)
    r=random.Random(3); L=[]
    for i in range(40): a=i*2.4; d=.6*((i+.5)/40)**.5; put(ball((d*cos(a),d*sin(a),-.06+.46*(1-(d/.66)**2)),(.15,.12,.1),(r.uniform(-30,30),r.uniform(-30,30),r.uniform(0,360)),14),G(('#FF9F2E','#FFB84A','#F08A1E','#FFD063')[i%4],.35,.6),q)
    for a,d,c in ((.5,.3,'#3DA64B'),(2.2,.35,'#E23A30'),(3.6,.3,'#3DA64B'),(4.8,.42,'#E23A30'),(1.3,.46,'#3DA64B'),(5.6,.18,'#FFF4DE')): put(ball((d*cos(a),d*sin(a),.06+.42*(1-(d/.66)**2)),(.12,.1,.08),(0,0,a*57),14),G(c,.3,.7),q)
    e=empty((0,-.1,.0),(0,0,0))
    for x,h in ((-.34,.2),(0,.34),(.34,.2)): put(tube([V((x+.08*sin(t*2.1*pi),0,.42+h*.4+t*.62)) for t in [i/10 for i in range(11)]],[.02]+[.062]*8+[.045,.015],10),mat('#FFFFFF',.5,coat=.3,emit=.12,bump=0),e)
def heart():
    q=empty((0,0,.02),(6,-8,-8)); L=[ball((s*.43,0,.32),(.52,.36,.5)) for s in (-1,1)]+[tube([V((s*.5,0,.2)),V((s*.34,0,-.3)),V((0,0,-.82))],[.46,.36,.07],20,.72) for s in (-1,1)]+[ball((0,0,-.1),(.5,.34,.45))]
    melt(L,mat('#F2508E',.16,coat=1,sss=.1,bump=0),q,.03,9); put(ball((-.46,-.36,.42),(.2,.05,.12),(0,-30,0)),mat('#FFD6E6',.2,coat=1,emit=.2,bump=0),q); put(ball((-.7,-.33,.14),(.07,.04,.07)),mat('#FFD6E6',.2,coat=1,emit=.2,bump=0),q)
def broom():
    q=empty((.0,0,.02),(6,34,0),1.02); put(tube([V((0,0,1.2)),V((0,0,.4)),V((0,0,-.2))],[.085,.09,.09],14),G('#B9773A',.4,.5),q); put(ball((0,0,1.2),(.12,.12,.12)),G('#8A5226',.4,.5),q)
    put(lathe([(.02,-.06),(.2,-.06),(.3,-.22),(.32,-.34),(.02,-.34)],n=40),G(RED,.3,.7),q); r=random.Random(5); m=[G(c,.5,.3) for c in ('#F4C04A','#E3A32C','#FFD774')]
    for i in range(46): a=i*2.4; d=((i+.5)/46)**.5; put(tube([V((.25*d*cos(a),.2*d*sin(a),-.3)),V((.42*d*cos(a),.28*d*sin(a),-.66)),V((.62*d*cos(a),.34*d*sin(a),-1.06+r.uniform(-.05,.05)))],[.055,.06,.045],8),m[i%3],q)
    put(torus((0,0,-.46),.35,.04,(0,0,0),(1,.8,1)),G(RED,.3,.7),q)
    for x,z,k in ((-.85,-.5,.17),(-.72,.02,.12),(.98,.5,.14)): slab(star(k,.4,4),.06,G('#FFE79A',.2,.8),(x,-.3,z),r=.02)
def tick(x,z,q,k=1,c='#2E9E5B'): put(tube([V((x-.15*k,-.2,z+.02*k)),V((x-.03*k,-.2,z-.12*k)),V((x+.2*k,-.2,z+.18*k))],[.05*k]*3,10),G(c,.25,.8),q)
def board():
    q=empty((0,0,-.04),(6,-14,-6)); slab(rect(1.5,1.94),.2,G('#C07B3B',.4,.6),to=q,round_=.18); slab(rect(1.2,1.56,0,-.06),.08,G(CREAM,.5,.2),(0,-.12,0),to=q,r=.025,round_=.06)
    slab(rect(.66,.26,0,.94),.24,G('#8FA3BF',.2,.8),(0,-.1,0),to=q,round_=.1); put(torus((0,-.12,1.08),.12,.05,(90,0,0)),G('#8FA3BF',.2,.8),q)
    for z in (.44,-.04,-.52): tick(-.34,z,q,.95); slab(rect(.56,.1,.2,z),.05,G('#B99B78',.5,.2),(0,-.18,0),to=q,r=.02,round_=.04)
def sheet123():
    q=empty((0,0,0),(6,-12,-8)); slab([(-.74,-1.0),(.74,-1.0),(.74,.58),(.32,1.0),(-.74,1.0)],.16,G(CREAM,.45,.3),to=q,round_=.1); slab([(.34,.98),(.72,.6),(.34,.6)],.08,G('#E8CF9C',.45,.3),(0,-.11,0),to=q,r=.03,round_=.05)
    B=G('#3E7FE0',.25,.8); W=mat('#FFFFFF',.4,bump=0)
    for i,z in enumerate((.5,-.04,-.58)):
        put(ball((-.38,-.12,z),(.22,.09,.22)),B,q); slab(rect(.62,.13,.24,z),.06,G('#B99B78',.5,.2),(0,-.1,0),to=q,r=.02,round_=.05)
        c=bpy.data.curves.new('n','FONT'); c.body=str(i+1); c.size=.32; c.extrude=.02; c.align_x='CENTER'; c.align_y='CENTER'; c.offset=.012; o=bpy.data.objects.new('n',c); bpy.context.scene.collection.objects.link(o); c.materials.append(W); o.parent=q; o.location=(-.38,-.215,z); o.rotation_euler=(pi/2,0,0)
def packet():
    q=empty((0,0,0),(8,-16,-8)); m=G('#D92B22',.32,.6); slab(rect(1.24,1.96),.22,m,to=q,round_=.12); slab([(-.62,.98),(.62,.98),(.62,.52),(0,.12),(-.62,.52)],.07,G('#F04A3A',.32,.6),(0,-.13,0),to=q,r=.03,round_=.1)
    g=G(GOLD,.22,.8); put(tube([V((-.56,-.17,.5)),V((0,-.18,.1)),V((.56,-.17,.5))],.028,8),g,q); slab(circle(.34),.12,g,(0,-.2,.08),to=q,r=.04); slab(rect(.17,.17),.05,G('#D92B22',.32,.6),(0,-.27,.08),(0,45,0),to=q,r=.01)
    for z in (-.5,-.68): slab(rect(.5,.07,0,z),.05,g,(0,-.11,0),to=q,r=.02)
    e=empty((.62,-.42,-.72),(74,0,0),.42); 
    for k,(x,y) in enumerate(((0,0),(.12,.2))): put(lathe([(0,-.12),(.62,-.12),(.68,-.06),(.68,.06),(.62,.12),(.5,.12),(.47,.08),(0,.08)],Matrix.Translation((x,y,.26*k)),n=48),mat('#FFC530',.25,.35,coat=.6),e)
def medal(q,disc):
    g=mat('#FFC530',.18,.5,coat=.7,bump=0); slab([(( .98+.1*(i%2))*cos(2*pi*i/24),(.98+.1*(i%2))*sin(2*pi*i/24)) for i in range(24)],.34,g,to=q,r=.09,round_=.05); slab(circle(.8),.12,G('#E09A12',.3,.6),(0,-.16,0),to=q,r=.03); slab(circle(.72),.12,disc,(0,-.2,0),to=q,r=.03)
def m_life():
    q=empty((0,0,0),(8,-12,0)); medal(q,mat('#3A2A20',.25,coat=.8,bump=0)); bighat(empty((0,-.36,-.0),(8,0,0),.6,q),'#FFFBF2','#FFC530')
def m_month():
    q=empty((0,0,0),(8,-12,0)); medal(q,mat('#D7382C',.25,coat=.8,bump=0))
    c=bpy.data.curves.new('n','FONT'); c.body='30'; c.size=.92; c.extrude=.07; c.bevel_depth=.03; c.bevel_resolution=3; c.offset=.03; c.align_x='CENTER'; c.align_y='CENTER'; o=bpy.data.objects.new('n',c); bpy.context.scene.collection.objects.link(o); c.materials.append(mat('#FFE9A8',.2,coat=.9,bump=0,emit=.06)); o.parent=q; o.location=(0,-.32,0); o.rotation_euler=(pi/2,0,0)
def again():
    q=empty((0,0,0),(8,-10,0)); m=G('#F08A1E',.22,.9)
    for s in (0,180):
        A=[rad(s+a) for a in range(28,152,8)]; put(tube([V((.72*cos(a),0,.72*sin(a))) for a in A],[.17]*len(A),16),m,q); a=rad(s+160); c=(.72*cos(a),.72*sin(a)); t=a+pi/2+.18; n_=(cos(a),sin(a))
        slab([(c[0]+.46*cos(t),c[1]+.46*sin(t)),(c[0]+.4*n_[0]-.12*cos(t),c[1]+.4*n_[1]-.12*sin(t)),(c[0]-.4*n_[0]-.12*cos(t),c[1]-.4*n_[1]-.12*sin(t))],.34,m,to=q,r=.1,round_=.08)
def golds():
    q=empty((0,0,-.02),(6,18,-14),1.06); g=mat('#FFC530',.2,.4,coat=.7,bump=0); P=[]
    S5=star(1.02,.5,5); slab(S5,.42,g,to=q,r=.15,round_=.12); slab(star(.62,.5,5),.16,mat('#FFE28A',.2,.3,coat=.8,bump=0),(0,-.18,0),to=q,r=.05,round_=.05)
def horn():
    q=empty((0,0,0),(8,-20,0)); m=G('#E8542C',.25,.8); g=mat('#FFC530',.2,.4,coat=.7,bump=0)
    e=empty((-.18,0,0),(0,90,0),1,q); put(lathe([(0,-.62),(.3,-.62),(.36,-.56),(.36,-.2),(.3,-.14),(.34,-.05),(.86,.5),(.9,.6),(.8,.62),(.3,.12),(0,.1)],Matrix(),n=48),m,e); put(lathe([(.8,.56),(.9,.52),(.97,.58),(.95,.66),(.86,.7),(.78,.64)],Matrix(),n=48),g,e); put(lathe([(0,.1),(.26,.12),(.3,.2),(.2,.34),(0,.38)],Matrix(),n=32),G('#FFF3DC',.3,.4),e)
    for r in (.42,.68): put(tube([V((.5+r*cos(rad(a)),-.1,r*sin(rad(a)))) for a in range(-34,35,6)],[.075]*12,12),g,q)
def note():
    q=empty((0,0,0),(8,-12,-4)); m=G('#8A5BD6',.22,.9)
    for x,z in ((-.52,-.62),(.5,-.44)):
        put(ball((x,0,z),(.36,.26,.27)),m,q); put(tube([V((x+.27,0,z)),V((x+.27,0,z+1.3))],[.09,.09],12),m,q)
    slab([(-.34,.52),(.86,.72),(.86,1.06),(-.34,.86)],.26,m,to=q,r=.07,round_=.05)
def bulb():
    q=empty((0,0,.04),(6,-10,8)); put(lathe([(0,-.62),(.3,-.62),(.33,-.52),(.35,-.42)]+[(.35+.39*sin(pi/2*k/8)**1.4,-.42+.74*k/8) for k in range(1,9)]+[(.74*cos(pi/2*k/12),.32+.74*sin(pi/2*k/12)) for k in range(1,13)],Matrix(),n=64),mat('#FFD94A',.12,.3,coat=1,bump=0,emit=.22),q)
    g=G('#B9BFC9',.28,.6)
    for i,z in enumerate((-.6,-.74,-.88)): put(lathe([(0,z-.07),(.3-.03*i,z-.07),(.34-.03*i,z),(.3-.03*i,z+.07),(0,z+.07)],Matrix(),n=32),g,q)
    put(lathe([(0,-1.06),(.14,-1.04),(.18,-.94),(0,-.92)],Matrix(),n=24),G('#5B4636',.4),q)
    put(tube([V((-.2,-.62,.16)),V((-.1,-.7,.42)),V((0,-.72,.2)),V((.1,-.7,.42)),V((.2,-.62,.16))],[.045]*5,10),G('#F08A1E',.3),q)
ALL=dict(sound=horn,music=note,bulb=bulb,arm=arm,swift=swift,craft=craft,heart=heart,broom=broom,board=board,sheet=sheet123,packet=packet,life=m_life,month=m_month,again=again,cup=rank,star=golds)
os.makedirs(OUT,exist_ok=True)
for n in _a[4:] or ALL:
    fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
    ALL[n](); camera((0,0,0),16,12,0,2.7); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
