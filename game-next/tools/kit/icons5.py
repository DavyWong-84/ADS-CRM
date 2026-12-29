# What an attack or a skill does, as clay things that differ in shape, not in colour. python icons5.py <outdir> <px> <samples> [name …]
import sys; _b=list(sys.argv); sys.argv=[_b[0],'/tmp/none',_b[2],_b[3]]
exec(open(__file__.replace('icons5','icons4')).read().split("ALL=dict(")[0])
OUT,PX,SA=_b[1],int(_b[2]),int(_b[3])
GO=lambda: mat('#FFC530',.2,.4,coat=.7,bump=0)
def arc(cx,cz,R,a0,a1,r=.1,n=14,y=0.): return tube([V((cx+R*cos(rad(a0+(a1-a0)*i/n)),y,cz+R*sin(rad(a0+(a1-a0)*i/n)))) for i in range(n+1)],[r]*(n+1),14)
def head(x,z,turn,k,m,q,y=0,th=.32):       # an arrow head that points along turn
    t=rad(turn); f=lambda a,b:(x+k*(a*cos(t)-b*sin(t)),z+k*(a*sin(t)+b*cos(t))); slab([f(1,0),f(-.55,.95),f(-.55,-.95)],th,m,(0,y,0),to=q,r=.09,round_=.1)
def back():
    q=empty((0,0,0),(8,-14,0)); m=G('#F7A21B',.22,.9); put(tube([V((-.95,0,-.55)),V((-.62,0,.3)),V((-.1,0,.86)),V((.42,0,.3)),V((.95,0,-.62))],[.2,.27,.32,.27,.2],22,.62),m,q)
    for x,z,a in ((-.78,-.1,64),(.68,-.1,-60)): slab(rect(.5,.12),.4,mat('#FFF3D0',.3,coat=.6,bump=0),(x,0,z),(0,-a,0),to=q,r=.03)
    w=mat('#8FD4F5',.25,coat=.9,bump=0); put(arc(0,-.42,.62,205,335,.07),w,q); put(arc(0,-.42,.94,212,328,.06),w,q)
def one():
    q=empty((-.06,0,-.06),(6,-16,0)); W=mat('#FFFBF2',.25,coat=.8,bump=0); R=G('#E5342B',.22,.9)
    for r_,m,y in ((1.02,R,0),(.74,W,-.13),(.47,R,-.24),(.2,W,-.34)): slab(circle(r_),.24,m,(0,y,0),to=q,r=.06)
    e=empty((.0,-.42,.0),(0,0,0),1,q); put(tube([V((.02,-.02,.02)),V((.5,-.34,.5)),V((.86,-.56,.86))],[.05,.07,.07],14),G('#8A5226',.35,.6),e)
    for s in (-1,1): slab([(0,0),(.36,.1),(.5,.32),(.14,.22)] if s>0 else [(0,0),(.1,.36),(.32,.5),(.22,.14)],.08,G('#3E9BEA',.25,.8),(.74,-.52,.74),to=e,r=.03,round_=.03)
def many():
    q=empty((0,0,0),(8,-10,6)); slab(star(1.12,.56,9),.34,G('#F0561E',.25,.8),to=q,r=.1,round_=.08); slab(star(.82,.56,9,turn=100),.2,G('#FFA41F',.22,.9),(0,-.2,0),to=q,r=.07,round_=.06); slab(star(.5,.6,9),.16,mat('#FFF0A0',.2,coat=.9,emit=.25,bump=0),(0,-.34,0),to=q,r=.05,round_=.04)
def hop():
    q=empty((.0,0,.06),(6,-10,0),1.12); m=G('#8A5BD6',.2,.95); put(ball((-.86,0,-.5),(.24,.24,.24)),m,q); put(ball((-.02,0,-.5),(.24,.24,.24)),m,q); w=mat('#FFFFFF',.3,coat=.6,bump=0)
    g=GO(); put(arc(-.44,-.34,.42,150,30,.075),g,q); put(arc(.42,-.34,.46,158,52,.085),g,q); put(ball((.8,-.1,.46),(.42,.42,.42)),m,q); put(ball((.66,-.44,.62),(.1,.06,.07)),w,q)
    for x in (-.86,-.02): put(ball((x-.08,-.2,-.41),(.055,.04,.045)),w,q); slab(rect(.42,.08,x,-.86),.2,G('#D9C7A0',.4,.4),to=q,r=.03)
def line():
    q=empty((0,0,0),(6,-10,-32),1.02); m=G('#2FA36B',.22,.9)
    for z,l,k in ((.62,.62,.3),(0,1.0,.38),(-.62,.62,.3)): slab(rect(l+.55,.24 if k<.35 else .3,-.35+.06*l,z),.3,m,to=q,r=.08,round_=.06); head(.12+l*.52,z,0,k*1.05,m,q)
def ice():
    q=empty((0,0,-.05),(6,-10,0)); c=lambda k:mat(('#8FE0FF','#5CC4F2','#C9F2FF')[k],.08,coat=1,sss=.1,bump=0)
    for i,(x,w,z0,z1,t) in enumerate(((0,.42,-.95,1.12,0),(-.55,.32,-.95,.52,-16),(.55,.34,-.95,.66,15),(-.92,.2,-.95,-.12,-30),(.94,.22,-.95,-.02,30))):
        e=empty((x*.72,-.06*i,0),(0,t,0),1,q); put(lathe([(.02,z0),(w*.86,z0),(w,z0+(z1-z0)*.62),(.03,z1)],n=6),c(i%3),e)
    slab(rect(1.7,.2,0,-.98),.6,mat('#E8FAFF',.3,coat=.8,bump=0),to=q,r=.09,round_=.08)
def bomb():
    q=empty((-.06,0,-.16),(6,-8,0)); put(ball((0,0,-.12),(.8,.8,.8)),mat('#3A3346',.18,coat=1,bump=0),q); put(ball((-.32,-.66,.2),(.17,.06,.12),(0,-30,0)),mat('#B9B2CC',.2,coat=1,emit=.15,bump=0),q)
    e=empty((.36,-.1,.56),(0,32,0),1,q); put(lathe([(.02,0),(.27,0),(.27,.2),(.02,.2)],n=32),G('#6A6180',.3,.7),e); put(tube([V((.38,-.1,.78)),V((.56,-.1,1.0)),V((.84,-.1,.98))],[.06]*3,10),G('#E8D2A0',.5,.2),q)
    for r_,c,y in ((.42,'#F0561E',-.1),(.27,'#FFC21F',-.2),(.14,'#FFF6C8',-.28)): slab(star(r_,.52,7),.12,mat(c,.2,coat=.8,emit=.3,bump=0),(.92,y,.98),to=q,r=.03,round_=.03)
def twist():
    q=empty((0,0,-.06),(12,0,0),.9); 
    for i in range(6): z=1.0-.38*i; r_=(.92,.76,.6,.44,.29,.15)[i]; put(torus((.12*sin(i*1.7),0,z),r_,.19-.017*i,(0,(-7,8,-6,7,-5,3)[i],0)),G(('#2F9E4F','#5CC46A')[i%2],.25,.8),q)
    for x,z,a in ((-1.0,.2,20),(.98,-.1,-30),(-.7,-.62,60)): slab([(0,-.2),(.13,0),(0,.2),(-.13,0)],.07,G('#A8D84A',.3,.6),(x,-.3,z),(0,a,0),to=q,r=.02,round_=.03)
def roll():
    q=empty((.2,0,0),(4,-8,0)); put(ball((0,0,0),(.8,.8,.8)),mat('#D8481F',.16,coat=1,bump=.03),q); put(ball((-.3,-.64,.36),(.19,.06,.12),(0,-30,0)),mat('#FFD9B8',.2,coat=1,emit=.2,bump=0),q)
    g=GO(); put(torus((0,0,0),.82,.075,(0,58,0)),g,q); w=mat('#FFC98A',.3,coat=.6,bump=0)
    for z,x0,x1,r_ in ((.52,-1.42,-.86,.085),(.06,-1.62,-1.0,.1),(-.42,-1.42,-.86,.085)): put(tube([V((x0,0,z)),V((x1,0,z))],[r_*.4,r_],12),w,q)
def bolt_(): q=empty((0,0,0),(4,-10,-10)); slab([(.24,1.14),(-.72,-.14),(-.1,-.14),(-.3,-1.14),(.74,.26),(.12,.26),(.5,1.14)],.42,mat('#FFC21F',.18,coat=1,bump=0),to=q,r=.08,round_=.12); slab([(.16,.8),(-.36,.02),(.06,.06)],.1,mat('#FFF3B0',.2,coat=.8,emit=.2,bump=0),(0,-.24,0),to=q,r=.03,round_=.05)
def stun():
    q=empty((0,0,.0),(26,0,0)); put(ball((0,0,-.38),(.6,.56,.56)),mat('#FFE3C2',.35,coat=.5,bump=0),q); d=mat('#3A2A20',.3,coat=.5,bump=0)
    for s in (-1,1):
        L=[]; 
        for i in range(60): a=i*.24; r_=.03+.0028*i; L.append(V((s*.24+r_*cos(a),-.56,-.3+r_*sin(a))))
        put(tube(L,[.026]*60,8),d,q)
    put(ball((0,-.56,-.66),(.1,.05,.07)),d,q); put(torus((0,0,.32),.86,.045),mat('#8FD4F5',.25,coat=.8,bump=0),q)
    for a in (250,10,130): e=empty((.86*cos(rad(a)),.86*sin(rad(a)),.36),(-20,0,0),1,q); slab(star(.38,.48,5),.18,GO(),to=e,r=.06,round_=.05)
def slow():
    q=empty((0,0,-.05),(6,-16,0)); b=mat('#F6C98A',.4,coat=.4,sss=.2,bump=0); melt([tube([V((-1.02,0,-.72)),V((-.2,0,-.72)),V((.5,0,-.7)),V((.78,0,-.3)),V((.86,0,.12))],[.1,.26,.28,.25,.2],18),ball((.9,0,.2),(.27,.26,.25))],b,q,.03,6)
    for s in (-.1,.12): put(tube([V((.9,s,.38)),V((1.0,s*2,.74))],[.045,.04],8),b,q); put(ball((1.0,s*2,.8),(.1,.1,.1)),mat('#3A2A20',.2,coat=.8,bump=0),q)
    put(ball((-.22,0,.0),(.74,.5,.72)),G('#3E8FE0',.2,.95),q); L=[]
    for i in range(90): a=i*.17; r_=.05+.0056*i; L.append(V((-.22+r_*cos(a),-.53*(1-(r_/.76)**2)**.5-.01,r_*sin(a))))
    put(tube(L,[.055]*90,8),mat('#D6ECFF',.25,coat=.8,bump=0),q)
def push():
    q=empty((-.1,0,-.04),(6,-14,-8),.9); m=mat('#E5342B',.18,coat=1,bump=0); melt([ball((.2,0,.12),(.76,.56,.66)),ball((-.3,0,.1),(.46,.46,.5)),tube([V((-.12,-.34,.5)),V((.2,-.44,.6)),V((.44,-.44,.4))],[.24,.26,.2],16)],m,q,.035,6)
    put(tube([V((-.62,0,.02)),V((-.98,0,-.02))],[.42,.46],28),mat('#FFFBF2',.35,coat=.6,bump=0),q); put(ball((.42,-.52,.36),(.16,.05,.09),(0,24,0)),mat('#FFC9C0',.2,coat=1,emit=.2,bump=0),q)
    w=GO()
    for a in (38,2,-34): put(tube([V((.2+.98*cos(rad(a)),0,.1+.98*sin(rad(a)))),V((.2+1.3*cos(rad(a)),0,.1+1.3*sin(rad(a))))],[.075,.05],10),w,q)
def twice():
    q=empty((0,0,0),(8,4,0)); c=bpy.data.curves.new('n','FONT'); c.body='×2'; c.size=1.72; c.extrude=.17; c.bevel_depth=.075; c.bevel_resolution=4; c.offset=.05; c.align_x='CENTER'; c.align_y='CENTER'; o=bpy.data.objects.new('n',c); bpy.context.scene.collection.objects.link(o); c.materials.append(G('#F07A1A',.2,.95)); o.parent=q; o.rotation_euler=(rad(90),0,0); o.location=(0,0,.05)
def heal():
    q=empty((0,0,0),(6,-14,-6)); m=G('#22A85E',.2,.95); slab([(-.34,1.0),(.34,1.0),(.34,.34),(1.0,.34),(1.0,-.34),(.34,-.34),(.34,-1.0),(-.34,-1.0),(-.34,-.34),(-1.0,-.34),(-1.0,.34),(-.34,.34)],.42,m,to=q,r=.12,round_=.1); slab(rect(.1,.5,-.17,.6),.06,mat('#C9F7DA',.2,coat=1,emit=.2,bump=0),(0,-.24,0),to=q,r=.03,round_=.04)
def crown():
    q=empty((0,0,-.05),(16,0,0)); g=GO(); n=60; put(lathe([(.74,-.62),(.86,-.62),(.9,-.5),(.86,-.4),(.74,-.4)],n=n),g,q)
    for i in range(8):
        a=rad(i*45+22.5); e=empty((.8*cos(a),.8*sin(a),-.42),(0,0,i*45+22.5+90),1,q); slab([(-.33,0),(.33,0),(.0,.98 if i%2 else .98)],.12,g,to=e,r=.04,round_=.05); put(ball((.86*cos(a),.86*sin(a),.6),(.115,.115,.115)),G('#E5342B',.15,1),q)
    for a in (-90,-45,-135): put(ball((.9*cos(rad(a)),.9*sin(rad(a)),-.5),(.12,.08,.1),(0,0,a+90)),G(('#3E8FE0','#E5342B','#E5342B')[(-90,-45,-135).index(a)],.12,1),q)
def fast():
    q=empty((.2,0,-.08),(6,-14,8),.94); slab(circle(.88),.4,G('#3E8FE0',.2,.95),to=q,r=.12); slab(circle(.68),.1,mat('#FFFDF6',.3,coat=.6,bump=0),(0,-.2,0),to=q,r=.03)
    slab(rect(.26,.24,0,1.02),.26,GO(),to=q,r=.05); slab(rect(.5,.16,0,1.2),.3,GO(),to=q,r=.06,round_=.05); d=mat('#E5342B',.25,coat=.8,bump=0); put(tube([V((0,-.3,0)),V((.3,-.3,.36))],[.075,.045],12),d,q); put(ball((0,-.3,0),(.11,.07,.11)),d,q)
    for a in range(0,360,90): put(ball((.54*cos(rad(a)),-.28,.54*sin(rad(a))),(.05,.03,.05)),mat('#3A2A20',.3,bump=0),q)
    streaks(q,((-1.62,-1.02,.42,.08),(-1.72,-1.08,0,.095),(-1.62,-1.02,-.42,.08)))
def hit():
    q=empty((.0,0,.0),(6,-14,-28)); s=mat('#DCE6EF',.14,.5,coat=.7,bump=0); slab([(-.56,-.28),(.52,-.28),(.56,1.02),(-.5,1.12),(-.62,.6)],.13,s,to=q,r=.045,round_=.1); slab([(-.6,-.26),(-.44,-.26),(-.4,1.05),(-.5,1.08),(-.62,.6)],.15,mat('#FFFFFF',.1,.3,coat=.8,bump=0),to=q,r=.03,round_=.03)
    slab(circle(.1,cx=.34,cz=.82),.17,mat('#6B7686',.4,bump=0),to=q,r=.02); slab(rect(.34,.18,.3,-.34),.24,GO(),to=q,r=.05); put(tube([V((.3,0,-.4)),V((.3,0,-1.12))],[.15,.17],18),G('#A8622C',.35,.6),q); put(ball((.3,0,-1.14),(.19,.19,.14)),G('#8A4A1E',.35,.6),q)
def far():
    q=empty((0,0,-.06),(6,-10,0)); g=G('#C9B48A',.4,.4)
    for i in range(5): t=i/4; put(ball((-1.0+1.36*t,0,-.86+1.0*sin(pi*t*.5)*0+.96*(4*t*(1-t))*.62),(.105,.105,.105)),mat('#FFC530',.2,.3,coat=.7,bump=0),q)
    put(tube([V((.62,0,-.98)),V((.62,0,.98))],[.07,.07],12),G('#8A5226',.35,.6),q); put(ball((.62,0,1.02),(.12,.12,.12)),GO(),q); slab([(.62,.9),(-.42,.52),(.62,.12)],.12,G('#E5342B',.22,.9),to=q,r=.04,round_=.05); slab(rect(.9,.16,.62,-1.0),.6,g,to=q,r=.07,round_=.06); put(ball((-1.1,0,-.9),(.2,.2,.2)),G('#3E8FE0',.2,.9),q)
def shield():
    q=empty((0,0,0),(6,-14,0)); P=lambda k:[(-.92*k,.72*k),(0,1.04*k),(.92*k,.72*k),(.86*k,-.14*k),(.5*k,-.76*k),(0,-1.1*k),(-.5*k,-.76*k),(-.86*k,-.14*k)]
    slab(P(1),.32,GO(),to=q,r=.1,round_=.14); slab(P(.78),.16,G('#3E8FE0',.2,.95),(0,-.18,0),to=q,r=.05,round_=.1); slab(star(.4,.48,5),.12,mat('#FFF3C2',.2,.2,coat=.8,bump=0),(0,-.3,0),to=q,r=.04,round_=.04)
ALL=dict(back=back,one=one,many=many,hop=hop,line=line,ice=ice,bomb=bomb,twist=twist,roll=roll,bolt=bolt_,stun=stun,slow=slow,push=push,twice=twice,heal=heal,crown=crown,fast=fast,hit=hit,far=far,shield=shield)
os.makedirs(OUT,exist_ok=True)
for n in _b[4:] or ALL:
    fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
    ALL[n](); camera((0,0,0),16,12,0,2.7); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
