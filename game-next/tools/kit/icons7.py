# What 飞贼 carries away: a sack of coins. python icons7.py <outdir> <px> <samples>
import sys; _b=list(sys.argv); MINE=list(_b); sys.argv=[_b[0],'/tmp/none',_b[2],_b[3]]
src=open(__file__.replace('icons7','icons5')).read().split("\nALL=dict(")[0].replace("__file__.replace('icons5','icons4')","__file__.replace('icons7','icons4')"); exec(src)
_b=MINE; OUT,PX,SA=_b[1],int(_b[2]),int(_b[3])
def loot():
    q=empty((0,0,-.04),(6,-8,-8),1.0); s=mat('#C98A45',.55,coat=.15,sss=.08,bump=0); d=mat('#A5652C',.5,coat=.15,bump=0); g=GO()
    body=[(.02,-.98),(.46,-.98),(.74,-.88),(.92,-.62),(.94,-.3),(.82,.02),(.6,.26),(.38,.42),(.3,.52),(.32,.62),(.02,.62)]
    put(lathe(body,n=48),s,q)
    L=[]                                     # the mouth, gathered in folds
    for i in range(16):
        a=i/16*2*pi; put(tube([V((.24*cos(a),.24*sin(a),.5)),V((.36*cos(a),.36*sin(a),.72)),V((.5*cos(a),.5*sin(a),.92))],[.1,.11,.09],10),s if i%2 else d,q)
    put(torus((0,0,.52),.32,.09),mat('#E5342B',.25,coat=.8,bump=0),q)
    put(tube([V((.2,-.3,.52)),V((.44,-.42,.4)),V((.5,-.44,.16))],[.07,.07,.05],12),mat('#E5342B',.25,coat=.8,bump=0),q)
    slab(circle(.46),.13,g,(0,-.9,-.34),to=q,r=.05); slab(circle(.32),.05,mat('#FFF0A8',.2,.6,coat=.8,bump=0),(0,-.99,-.34),to=q,r=.02)
    slab(rect(.12,.34,0,0),.06,mat('#D88A12',.25,.6,coat=.6,bump=0),(0,-1.03,-.34),to=q,r=.02,round_=.03)
    for x,z,a in ((-.92,-.84,18),(1.0,-.86,-14)): slab(circle(.26),.12,g,(x,-.5,z),(0,a,0),to=q,r=.04)
os.makedirs(OUT,exist_ok=True)
fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
loot(); camera((0,0,0),16,12,0,2.7); done(f'{OUT}/loot.png'); print('DONE',flush=True)
