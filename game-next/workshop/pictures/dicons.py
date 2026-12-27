# Little things for 外卖中心. python dicons.py <outdir> <scale (1 = 224 px)> <samples> [name …]
import sys; _src=open('/tmp/claude-0/s/131350770848/scratchpad/key/icons3.py',encoding='utf-8').read(); _a=sys.argv[:]; sys.argv=[_a[0],_a[1],str(int(224*float(_a[2]))),_a[3]]; exec(_src[:_src.index("def hat():")])
def bowl(p,k,to,y=0):
    me=cut(ball((0,0,0),(.62*k,.08,.6*k)),V((0,0,0)),V((0,0,-1))); put(move(me,Matrix.Translation(p)),G(RED),to)
    for i in (-1,0,1): put(tube([V(p)+V((i*.28*k,0,.12*k)),V(p)+V((i*.28*k+.09*k,0,.28*k)),V(p)+V((i*.28*k-.06*k,0,.44*k)),V(p)+V((i*.28*k+.04*k,0,.6*k))],.05*k,10),G(RED),to)
def bag():
    q=empty((0,0,-.12),(8,0,24)); pap=clay('#DDA468',.75); box((1.45,.95,1.55),(0,0,-.15),pap,q,.07); box((1.49,.99,.24),(0,0,.56),clay('#C98F50',.75),q,.05)
    for y in (-.3,.3): put(tube([V((-.32,y,.62)),V((-.27,y,1.02)),V((.27,y,1.02)),V((.32,y,.62))],.055,16),clay('#B87B40',.7),q)
    put(lathe([(.02,0),(.5,0),(.5,.05),(.02,.05)],Matrix.Translation((0,-.49,-.2))@Euler((rad(90),0,0)).to_matrix().to_4x4(),n=48),G(CREAM,.4),q); bowl((0,-.56,-.2),.5,q)
def ticket():
    q=empty((0,0,0),(6,18,-14)); pts=[(-1.05,-.6),(1.05,-.6),(1.05,-.22)]+[(1.05-.22*sin(rad(a)),-.22*cos(rad(a))) for a in range(15,180,15)]+[(1.05,.22),(1.05,.6),(-1.05,.6),(-1.05,.22)]+[(-1.05+.22*sin(rad(a)),.22*cos(rad(a))) for a in range(15,180,15)]+[(-1.05,-.22)]
    slab(pts,.2,G('#1FA67A',.3,.7),to=q); slab(rect(1.2,.86,-.12),.06,G(CREAM,.4),(0,-.11,0),to=q,round_=.1); bowl((-.12,-.17,-.02),.42,q); [put(ball((.68,-.12,z),(.04,.03,.06)),G(CREAM),q) for z in (-.42,-.21,0,.21,.42)]
def helmet_():
    q=empty((0,0,-.1),(10,0,28)); c=mat('#FFC21C',.14,coat=1,bump=0); put(cut(ball((0,0,0),(1.0,1.05,.98)),V((0,0,-.38)),V((0,.22,1)).normalized()),c,q); put(torus((0,-.03,-.42),1.0,.075,(-12.4,0,0),(.98,1.03,1)),G('#C98A06',.3),q)
    put(cut(cut(ball((0,0,0),(1.03,1.08,1.01)),V((0,-.62,0)),V((0,-1,.35)).normalized()),V((0,0,-.3)),V((0,.2,1)).normalized()),mat('#2E2B3C',.08,coat=1,bump=0),q); put(ball((0,.02,.96),(.12,.5,.05)),G(CREAM,.3),q)
def sun_():
    q=empty((0,0,0),(0,8,0)); o=mat('#FFB81E',.3,coat=.7,emit=.35,bump=0); put(ball((0,0,0),(.66,.5,.66)),o,q)
    for i in range(10): a=2*pi*i/10; put(tube([V((cos(a)*.86,0,sin(a)*.86)),V((cos(a)*1.1,0,sin(a)*1.1))],[.105,.08],8),mat('#FF9A1E',.35,coat=.5,emit=.25,bump=0),q)
def cloud(c,q,z=.2): melt([ball((-.62,0,z-.06),(.42,.4,.4)),ball((-.1,-.05,z+.22),(.56,.5,.54)),ball((.52,0,z+.02),(.46,.42,.43)),ball((0,0,z-.18),(.86,.42,.3))],mat(c,.5,sss=.1,coat=.2,bump=.01),q,.035,8)
def drop(x,z,q,k=1,c='#4FB4F5'): put(lathe([(0,-.2),(.09,-.17),(.12,-.08),(.09,.05),(.03,.2),(0,.24)],Matrix.Translation((x,-.1,z))@Euler((0,rad(14),0)).to_matrix().to_4x4()@Matrix.Scale(k,4),n=24),mat(c,.12,coat=1,bump=0,emit=.12),q)
def drizzle(): q=empty(); cloud('#EEF3FF',q,.3); [drop(x,z,q,1.15) for x,z in ((-.48,-.42),(.02,-.62),(.5,-.42))]
def storm():
    q=empty(); cloud('#8E94C8',q,.36); [drop(x,z,q,1.1) for x,z in ((-.66,-.34),(-.42,-.78),(.62,-.36),(.42,-.82))]; slab([(.16,.12),(-.26,-.42),(-.02,-.42),(-.14,-.98),(.3,-.28),(.06,-.28),(.24,.12)],.16,mat('#FFD23C',.2,coat=.8,emit=.4,bump=0),(0,-.32,.0),to=q,round_=.04)
def ads():
    q=empty((-.18,0,.02),(0,-16,20),.88); put(lathe([(.02,0),(.3,0),(.36,.3),(.78,1.05),(.84,1.08),(.84,1.14),(.72,1.12),(.3,.36),(.02,.34)],Matrix.Translation((-.3,0,.1))@Euler((0,rad(90),0)).to_matrix().to_4x4(),n=64),G(RED,.25,.8),q); put(torus((.82,0,.1),.8,.07,(0,90,0)),G(GOLD,.25,.7),q)
    put(tube([V((-.75,0,.1)),V((-.28,0,.1))],[.31,.3],16),G(CREAM,.3),q); put(tube([V((-.45,0,-.12)),V((-.36,0,-.55)),V((-.3,0,-.9))],[.15,.14,.13],12),G('#3A3450',.4),q); [put(tube([V((1.12,-.2,.1+z)),V((1.36,-.24,.1+z*1.35))],.06,6),G(GOLD),q) for z in (-.5,0,.5)]
def rank():
    q=empty((0,0,-.02),(6,0,-10)); g=mat('#FFC530',.18,.55,coat=.6,bump=0); put(lathe([(.02,-.95),(.52,-.95),(.52,-.8),(.2,-.68),(.12,-.4),(.2,-.24),(.62,.1),(.72,.6),(.72,.86),(.64,.86),(.6,.5),(.02,.3)],n=64),g,q); box((1.0,.8,.26),(0,0,-1.0),G(RED),q,.06)
    for s in (-1,1): put(tube([V((s*.66,0,.68)),V((s*1.05,0,.62)),V((s*1.02,0,.2)),V((s*.5,0,-.02))],.075,16),g,q)
    slab(star(.3,.45),.1,G(CREAM,.3),(0,-.72,.42),(-6,0,0),to=q,round_=.03)
def ride():
    q=empty((-.18,.1,.12),(10,0,28),.86); c=mat('#1FA67A',.14,coat=1,bump=0); put(cut(ball((0,0,0),(1.0,1.05,.98)),V((0,0,-.38)),V((0,.22,1)).normalized()),c,q); put(torus((0,-.03,-.42),1.0,.075,(-12.4,0,0),(.98,1.03,1)),G('#0E6B4C',.3),q)
    put(cut(cut(ball((0,0,0),(1.03,1.08,1.01)),V((0,-.62,0)),V((0,-1,.35)).normalized()),V((0,0,-.3)),V((0,.2,1)).normalized()),mat('#2E2B3C',.08,coat=1,bump=0),q)
    e=empty((.62,-1.1,-.55),(0,0,-10)); g=mat('#FFC530',.2,.4,coat=.6,bump=0); put(lathe([(.02,-.08),(.44,-.08),(.48,-.03),(.48,.03),(.44,.08),(.02,.08)],Euler((rad(90),0,0)).to_matrix().to_4x4(),n=56),g,e); put(torus((0,-.09,0),.36,.035,(90,0,0)),G('#E09A12',.3),e)
    for a,b in (((0,-.26),(0,.26)),((-.2,0),(.2,0))): put(tube([V((a[0],-.12,a[1])),V((b[0],-.12,b[1]))],.065,8),G('#B5700A',.3),e)
def deal():
    q=empty((0,0,0),(4,24,-8)); slab([(-.72,-.95),(.72,-.95),(.72,.45),(.36,.98),(-.36,.98),(-.72,.45)],.24,G('#FF6A3C',.3,.7),to=q,round_=.2); put(torus((0,-.14,.62),.15,.045,(90,0,0)),G(CREAM,.3),q)
    for x,z in ((-.28,.12),(.28,-.5)): put(torus((x,-.14,z),.15,.06,(90,0,0)),G(CREAM,.3),q)
    put(tube([V((-.34,-.15,-.58)),V((.34,-.15,.2))],.065,8),G(CREAM,.3),q); put(tube([V((0,-.12,.72)),V((.1,-.2,1.05)),V((.36,-.1,1.18))],.035,12),G('#7A4A2A',.6),q)
ALL=dict(bag=bag,ticket=ticket,helmet=helmet_,sun=sun_,drizzle=drizzle,storm=storm,ads=ads,rank=rank,ride=ride,deal=deal)
os.makedirs(OUT,exist_ok=True)
for n in _a[4:] or ALL:
    fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
    ALL[n](); camera((0,0,0),16,12,0,2.7); done(f'{OUT}/i-{n}.png'); print('DONE',n,flush=True)
