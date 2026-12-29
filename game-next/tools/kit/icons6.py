# What a monster can do besides walking, as clay things that differ in shape. python icons6.py <outdir> <px> <samples> [name …]
import sys; _b=list(sys.argv); MINE=list(_b); sys.argv=[_b[0],'/tmp/none',_b[2],_b[3]]
src=open(__file__.replace('icons6','icons5')).read().split("\nALL=dict(")[0].replace("__file__.replace('icons5','icons4')","__file__.replace('icons6','icons4')"); exec(src)
_b=MINE; OUT,PX,SA=_b[1],int(_b[2]),int(_b[3])
WH=lambda: mat('#FFFFFF',.3,coat=.7,bump=0,sss=.1)
def wing():
    q=empty((.1,0,.0),(6,-12,-8),1.02); c=mat('#8CCBF5',.25,coat=.8,bump=0); b=mat('#4FA3E8',.25,coat=.8,bump=0)
    for i,(x,z,a,l,w) in enumerate(((.42,.52,150,1.5,.27),(.42,.22,166,1.36,.26),(.42,-.06,182,1.12,.25),(.42,-.32,200,.84,.23))):
        t=rad(a); put(tube([V((x+l*k*cos(t),.05*i,z+l*k*sin(t)+.16*sin(pi*k))) for k in (0,.25,.5,.75,1)],[w,w*1.05,w,w*.8,w*.42],20,.55),(c,b)[i%2],q)
    put(tube([V((.92,-.1,-.66)),V((.86,-.12,.0)),V((.66,-.12,.52)),V((.2,-.1,.86)),V((-.3,-.08,.98))],[.2,.27,.3,.26,.14],22,.8),WH(),q)
def boom():
    q=empty((-.04,0,-.12),(6,-10,8),.96); r=G('#E5342B',.2,.95); g=GO()
    for x,z,a in ((-.62,-.16,14),(0,-.3,0),(.62,-.16,-14)):
        e=empty((x,0,z),(0,a,0),1,q); put(lathe([(.02,-.62),(.27,-.62),(.29,-.56),(.29,.5),(.27,.56),(.02,.56)],n=32),r,e)
        for k in (-.5,.44): put(torus((0,0,k),.285,.06),g,e)
        put(tube([V((0,0,.56)),V((-.02*a/14 if a else 0,0,.76)),V((-x*.35,0,.94))],[.05]*3,10),G('#E8D2A0',.5,.2),e)
    for r_,c,y in ((.52,'#F0561E',-.1),(.34,'#FFC21F',-.2),(.17,'#FFF6C8',-.28)): slab(star(r_,.52,8),.12,mat(c,.2,coat=.8,emit=.3,bump=0),(0,y,.86),to=q,r=.03,round_=.03)
def call():      # a whistle
    q=empty((-.05,0,-.04),(6,-12,-10),1.02); m=mat('#3E8FE0',.18,coat=1,bump=0); put(lathe([(.02,-.3),(.6,-.3),(.66,-.22),(.66,.22),(.6,.3),(.02,.3)],Matrix.Rotation(rad(90),4,'X'),n=48),m,q); slab(rect(1.36,.4,.62,.46),.56,m,to=q,r=.07,round_=.06); slab(rect(.26,.2,.32,.66),.4,mat('#1D3E66',.4,bump=0),(0,0,.0),to=q,r=.03,round_=.03)
    slab(circle(.36),.1,GO(),(0,-.3,-.02),to=q,r=.04); put(torus((-.72,0,.0),.17,.06,(90,0,0)),GO(),q); w=mat('#FFC530',.2,.3,coat=.7,bump=0)
    for x,z,a in ((-.62,.86,125),(-.22,1.02,100),(-.98,.5,150)): put(tube([V((x,0,z)),V((x+.34*cos(rad(a)),0,z+.34*sin(rad(a))))],[.08,.05],10),w,q)
def drop(x,z,k,m,q,y=0):
    put(ball((x,y,z),(.62*k,.5*k,.54*k)),m,q); put(ball((x-.24*k,y-.44*k,z+.2*k),(.13*k,.05*k,.09*k),(0,-30,0)),mat('#FFFFFF',.2,coat=1,emit=.2,bump=0),q)
    for s in (-1,1): put(ball((x+s*.17*k,y-.47*k,z-.02*k),(.06*k,.04*k,.09*k)),mat('#2A1A14',.3,coat=.6,bump=0),q)
def split():
    q=empty((0,0,.02),(6,-6,0),1.0); m=lambda: mat('#35B86B',.16,coat=1,sss=.15,bump=0); drop(0,.56,1.02,m(),q); g=GO()
    for x,z in ((-.84,-.66),(0,-.78),(.84,-.66)): drop(x,z,.56,m(),q,-.1)
    for x,a in ((-.5,-122),(.5,-58)): head(x*1.12,-.14,a,.17,g,q,-.1,.18)
def rise():
    q=empty((0,0,-.04),(6,-10,0),1.0); r=mat('#F0406E',.16,coat=1,sss=.1,bump=0); melt([ball((-.36,0,.12),(.48,.34,.46)),ball((.36,0,.12),(.48,.34,.46)),ball((0,0,-.3),(.5,.32,.5)),ball((0,0,-.66),(.2,.2,.24))],r,q,.03,10); g=GO()
    slab(rect(.3,.72,0,-.12),.2,g,(0,-.4,0),to=q,r=.05,round_=.06); head(0,.44,90,.42,g,q,-.4,.2); put(ball((-.56,-.3,.32),(.12,.05,.08),(0,-30,0)),mat('#FFFFFF',.2,coat=1,emit=.2,bump=0),q); w=mat('#FFE48A',.2,coat=.8,emit=.2,bump=0)
    for a in (28,62,118,152): put(tube([V((1.0*cos(rad(a)),0,.1+.98*sin(rad(a)))),V((1.26*cos(rad(a)),0,.1+1.22*sin(rad(a))))],[.075,.045],10),w,q)
def hide():
    q=empty((0,0,0),(6,-10,0),1.0); L=[(1.12*cos(rad(a)),.66*sin(rad(a))*(1-.18*abs(cos(rad(a))))) for a in range(0,360,12)]; slab(L,.26,WH(),to=q,r=.1); slab(circle(.44),.12,G('#8A5BD6',.2,.95),(0,-.18,0),to=q,r=.04); slab(circle(.22),.1,mat('#2A1A34',.25,coat=.8,bump=0),(0,-.27,0),to=q,r=.03); put(ball((-.12,-.36,.14),(.08,.04,.07)),mat('#FFFFFF',.2,coat=1,emit=.2,bump=0),q)
    put(tube([V((-.92,-.42,-.86)),V((.92,-.42,.86))],[.13,.13],16),G('#E5342B',.2,.95),q)
def leap():      # a spring
    q=empty((0,0,-.06),(10,-8,14),.98); s=mat('#C9D4E0',.12,.7,coat=.6,bump=0); L=[]
    for i in range(97): a=i/96; L.append(V((.46*cos(a*2*pi*4),.46*sin(a*2*pi*4),-.72+1.1*a)))
    put(tube(L,[.085]*97,12),s,q); put(lathe([(.02,0),(.66,0),(.7,.06),(.66,.16),(.02,.16)],Matrix.Translation((0,0,-.94)),n=40),G('#E5342B',.2,.95),q); put(lathe([(.02,0),(.66,0),(.7,.08),(.66,.18),(.02,.18)],Matrix.Translation((0,0,.42)),n=40),G('#E5342B',.2,.95),q); g=GO(); slab(rect(.26,.3,0,.82),.2,g,(0,-.1,0),to=q,r=.05,round_=.05); head(0,1.06,90,.3,g,q,-.1,.2)
def film():
    q=empty((0,0,0),(4,-8,0),1.0); put(ball((0,0,0),(.98,.98,.98),seg=64),mat('#8FD8F8',.05,coat=1,sss=.25,bump=0),q); w=mat('#FFFFFF',.15,coat=1,emit=.35,bump=0)
    put(tube([V((.99*cos(rad(a))*cos(rad(28))*.86,-.99*sin(rad(62)),.86*.99*sin(rad(a))*.86)) for a in range(108,176,8)],[.07]*9,10),w,q); put(ball((.5,-.8,-.42),(.1,.06,.08),(0,30,0)),w,q); put(torus((0,-.02,0),1.0,.05,(90,0,0)),mat('#E8F8FF',.15,coat=1,bump=0),q)
    put(ball((.98,-.5,.78),(.2,.2,.2)),mat('#8FD8F8',.05,coat=1,sss=.25,bump=0),q); put(ball((-1.0,-.4,-.74),(.14,.14,.14)),mat('#8FD8F8',.05,coat=1,sss=.25,bump=0),q)
ALL=dict(wing=wing,boom=boom,call=call,split=split,rise=rise,hide=hide,leap=leap,film=film)
os.makedirs(OUT,exist_ok=True)
for n in _b[4:] or ALL:
    fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
    ALL[n](); camera((0,0,0),16,12,0,2.7); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
