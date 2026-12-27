# The three tickets for draws. python tickets3.py <outdir> <scale> <samples> [hire hiretop shardticket]
import sys; _s=open('/tmp/claude-0/s/131350770848/scratchpad/key/dicons.py',encoding='utf-8').read(); exec(_s[:_s.index("ALL=dict(")])
def base(col,panel=CREAM,rot=-14,metal=0):
    q=empty((0,0,0),(6,18,rot)); pts=[(-1.05,-.6),(1.05,-.6),(1.05,-.22)]+[(1.05-.22*sin(rad(a)),-.22*cos(rad(a))) for a in range(15,180,15)]+[(1.05,.22),(1.05,.6),(-1.05,.6),(-1.05,.22)]+[(-1.05+.22*sin(rad(a)),.22*cos(rad(a))) for a in range(15,180,15)]+[(-1.05,-.22)]
    slab(pts,.2,mat(col,.25,metal,coat=.8,bump=.01) if metal else G(col,.3,.7),to=q); slab(rect(1.2,.92,-.12),.06,G(panel,.4),(0,-.11,0),to=q,round_=.1); [put(ball((.68,-.12,z),(.04,.03,.06)),G(CREAM),q) for z in (-.42,-.21,0,.21,.42)]; return q
def hat_(q,c,band):
    m=G(c,.35,.5); put(cut(ball((-.12,-.17,.0),(.27,.07,.3)),V((0,0,-.12)),V((0,0,-1))),m,q)
    for x,z,r in ((-.34,.1,.17),(-.12,.2,.2),(.1,.1,.17)): put(ball((x,-.18,z),(r,.08,r)),m,q)
    slab([(-.36,-.3),(.12,-.3),(.12,.06),(-.36,.06)],.1,m,(0,-.17,0),to=q,round_=.03); slab([(-.38,-.34),(.14,-.34),(.14,-.2),(-.38,-.2)],.13,G(band,.3),(0,-.18,0),to=q,round_=.04)
def hire(): q=base('#E8553A'); hat_(q,'#E8553A','#FFC530')
def hiretop():
    q=base('#F2B01E',metal=.45); hat_(q,'#8A3FD0','#FFC530'); slab(star(.2,.45),.1,G('#E23A30',.25),(.24,-.2,.26),(0,0,0),to=q,round_=.02)
def shardticket():
    q=base('#7A55E0'); slab([(-.12,.4),(.14,.14),(.08,-.22),(-.12,-.4),(-.32,-.22),(-.38,.14)],.16,mat('#4FB4F5',.12,coat=1,bump=0,emit=.12),(0,-.18,0),to=q,round_=.02); slab([(-.12,.3),(.02,.12),(-.12,-.02),(-.27,.12)],.06,mat('#C8ECFF',.12,coat=1,bump=0,emit=.2),(0,-.29,0),to=q,round_=.01)
ALL=dict(hire=hire,hiretop=hiretop,shardticket=shardticket)
os.makedirs(OUT,exist_ok=True)
for n in _a[4:] or ALL:
    fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
    ALL[n](); camera((0,0,0),16,12,0,2.7); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
