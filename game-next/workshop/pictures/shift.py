# The picture over the shift page of 外卖中心: two of the staff behind the stall, a rider ready to go. python shift.py <out.png> <scale> <samples>
import os
import sys; _a=sys.argv; sys.argv=[_a[0],os.path.dirname(_a[1]) if False else '/tmp',_a[2],_a[3]]; _src=open('/tmp/claude-0/s/131350770848/scratchpad/key/rider.py',encoding='utf-8').read(); exec(_src[:_src.index("TURN={")]); OUTF=_a[1]
_t=open('/tmp/claude-0/s/131350770848/scratchpad/key/title.py',encoding='utf-8').read(); _keep=glowing; exec(_t[_t.index('def sky():'):_t.index('def bulb(p,to')]); 
def bulb(p,to,r=.17,k=26): put(ball(p,(r,r,r*1.2)),glowing('#FFDFA0',4),to); put(tube([V(p)+V((0,0,r*1.05)),V(p)+V((0,0,r*1.9))],r*.55,3),clay('#3A2A30'),to)
G=-3.55
def crew(i,g,to,p0,k,arms,shirt,apron,yaw=0,tilt=0,nod=0):
    p=dict(PEOPLE[i]); F.uneven=False; root=empty(p0,k=k,to=to); H=empty(to=root); B=empty(to=root); F.H,F.B=H,B; head(p); p['do'](p,g); face(p,g); w=p.get('wide',1)
    H.rotation_euler=Euler((rad(nod),rad(tilt),rad(yaw)),'YXZ'); B.rotation_euler=(0,0,rad(yaw*.4)); skn=mat(p['skin'],.5,sss=.22,bump=.035); cloth=clay(shirt,.62)
    me=melt([ball((0,.06,-2.02),(.84*w,.66,.98)),ball((0,.05,-1.4),(.64*w,.48,.52))]+[ball((s*.54*w,.05,-1.3),(.3,.31,.26)) for s in (-1,1)],None,None,.04,8,keep=True); bm=bmesh.new(); bm.from_mesh(me); bvh=BVHTree.FromBMesh(bm); bm.free(); put(me,cloth,B)
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    put(ball((0,.02,-1.02),(.34,.3,.2)),skn,B); put(torus((0,0,-1.03),.42,.075,(12,0,0),(1,.85,1)),clay(darker(shirt,.85)),B)
    put(patch([(-.4,-1.42),(0,-1.4),(.4,-1.42),(.5,-1.75),(.7*w,-2.1),(.74*w,-2.8),(0,-2.85),(-.74*w,-2.8),(-.7*w,-2.1),(-.5,-1.75)],.06,.1,on),clay(apron,.7),B)
    for s in (-1,1): put(tube([on(s*.36,-1.46,.06),on(s*.4,-1.25,.06),V((s*.36,-.02,-.96))],.06,12,.5),clay(apron,.7),B)
    for s in (-1,1):
        pts=[V((s*.58*w,.04,-1.34))]+[V(q) for q in arms[s]]; put(tube(pts,[.25,.225,.19,.175],26,1),skn,B); x=pts[0].lerp(pts[1],.82); put(tube([pts[0]+V((-s*.1,0,.05)),pts[0].lerp(pts[1],.4),x],[.31,.315,.31],14),cloth,B); put(torus(x,.29,.045,look_rot(pts[1]-pts[0])),clay(darker(shirt,.86)),B); hand(pts[-1],pts[-1]-pts[-2],skn,B,.25)
    return B
def bag(p,k,rot_=0,to=None):
    """A paper bag, ready to go: the shop's bowl on its front."""
    q=empty(p,(0,0,rot_),k,to); pap=clay('#D9A264',.75); box((.92,.6,1.06),(0,0,.53),pap,q,.05); box((.94,.62,.16),(0,0,1.02),clay('#C68C4E',.75),q,.04)
    for y in (-.2,.2): put(tube([V((-.2,y,1.08)),V((-.17,y,1.32)),V((.17,y,1.32)),V((.2,y,1.08))],.035,14),clay('#B87B40',.7),q)
    put(lathe([(.02,0),(.29,0),(.29,.03),(.02,.03)],Matrix.Translation((0,-.31,.5))@Euler((rad(90),0,0)).to_matrix().to_4x4(),n=40),clay('#FFF6E2',.5),q); me=cut(ball((0,0,0),(.19,.03,.18)),V((0,0,0)),V((0,0,-1))); put(move(me,Matrix.Translation((0,-.35,.52))),clay('#D9382F',.5),q)
    for i in (-1,0,1): put(tube([V((i*.09,-.36,.56)),V((i*.09+.03,-.36,.61)),V((i*.09-.02,-.36,.66)),V((i*.09+.01,-.36,.7))],.014,8),clay('#D9382F',.5),q)
fresh(1000,760,SA,('#E08A7A','#7A66C8',.62),False,SC); sky(); skyline(); q=random.Random(2); put_box((70,200,.1),(0,95,G-.05),mat('#7A6080',.5,bump=.12))
game('street',(-9.2,13.5,G),52,1.8,glow=1.6); game('street2',(9.6,20,G),-62,1.8,glow=1.6)
for p,r,h in (((8.4,13,G),10,2.7),((-10.4,8,G),70,2.6)): game('palm',p,r,h)
game('lamp',(3.2,12,G),-90,1.6,glow=5); lamp((3.5,6,1),700,'#FFB870',1); lamp((-7,6.5,1.5),700,'#FFB870',1.2)
# the stall
e=empty((-1.75,0,0)); W=8.2; red=mat('#D62D25',.35,coat=.5); cream=clay('#FFF1D8',.45); green=clay('#2F9C72',.45); st=STEEL(); wd=wood('#A8652F','#7B4520'); dark=mat('#2A2629',.42,.5,bump=.02); gold=clay('#F2B632',.4)
box((W,2.5,.22),(0,0,0),mat('#F6EFE6',.25,coat=.6),e,.08); box((W-.2,2.2,3.3),(0,.05,-1.76),red,e,.06); box((W-.1,2.34,.18),(0,0,-3.32),dark,e,.05); box((W-.12,2.3,.14),(0,0,-.2),gold,e,.04)
for i in range(12): box((.62,.07,.62),((i-5.5)*.66,-1.09,-.68),[green,cream][i%2],e,.05); box((.62,.07,.62),((i-5.5)*.66,-1.09,-1.32),[cream,green][i%2],e,.05)
for s in (-1,1): put(tube([V((s*(W/2-.12),1.0,-3.4)),V((s*(W/2-.12),1.0,5.6))],.11,6),wd,e); put(tube([V((s*(W/2-.12),-1.05,0)),V((s*(W/2-.12),-1.05,5.4))],.1,6),wd,e)
top=empty((0,0,.95),k=(1.28,1,1),to=e); awn('#DE2F27','#FFF4E2',e=top); box((5.6,.16,1.24),(0,-1.75,4.42),mat('#B5281F',.45,coat=.3),e,.1); box((5.3,.18,.98),(0,-1.78,4.42),clay('#FFE9B8',.6),e,.07); picture('tex-wm.png',(4.75,1.02),(0,-1.89,4.42),e,rough=.6,alpha=True)
for i in range(7): bulb((-3.3+i*1.1,-1.45,3.62),e,.15)
lantern(-3.65,-1.75,3.1,1.25,e); lantern(3.65,-1.75,3.1,1.25,e); lamp((-3.4,-3,3),150,'#FFC070',.5); lamp((0,-3.2,3.2),170,'#FFC070',.5)
# what stands on the counter: the wok on its fire, steamers, bags
ring_at(-2.5,-.1,.1,1.2,e,dark,16,.5); wc=V((-2.5,-.15,1.32)); wok(wc,1.2,e,V((-.98,.1,.12)),(4,6,0)); ckt(V((-2.5,-.15,1.12)),1.0,.62,e)
for i in range(9):
    a=lerp(1.2,3.0,i/8); p=V((-2.45+cos(a)*.95,-.5,1.75+sin(a)*1.0)); (scallion(rot(p,(i*70,i*40,i*90),.6),.8,.1,e) if i%3==0 else prawn(p,.62,(i*50,20,i*80),e) if i%3==1 else put(tube([p+V((-.24,0,0)),p+V((0,0,.14)),p+V((.24,0,-.05))],.075,10,.4),glossy('#E99A3E',.25),e))
bag((1.15,-.55,.1),1.05,-10,e); bag((2.35,-.35,.1),1.05,8,e); bag((3.3,-.6,.1),.95,-6,e)
for x,c in ((-.55,'#D92A20'),(-.2,'#F2B01E')): put(lathe([(.02,0),(.16,0),(.17,.05),(.17,.5),(.1,.62),(.07,.7),(.03,.86),(.02,.86)],Matrix.Translation((x,-.8,.1))),mat(c,.25,coat=.6),e)
B=crew(0,2,e,(-.95,1.75,2.5),1.0,{-1:[(-1.0,-.7,-1.85),(-1.05,-1.5,-1.25)],1:[(1.35,-.25,-1.35),(1.5,-.55,-.55)]},'#E5342B','#3B3142',yaw=6,tilt=-8,nod=-4); turner((1.52,-.66,-.4),B,(6,18,0),1.15)
B=crew(1,1,e,(1.95,1.65,2.35),.94,{-1:[(-.95,-.6,-1.95),(-.55,-1.45,-1.95)],1:[(.95,-.6,-1.95),(.5,-1.45,-1.95)]},'#2FA5A0','#F5B82E',yaw=8,tilt=7,nod=4)
# the rider in front
r=empty((4.05,-4.6,G+5.2*.8),(0,0,-30),.8); scooter(r); on_seat(r,'yellow',yaw=16,tilt=-7,nod=-5,shirt='#1FA67A',arms={-1:[(-.98,-.5,-1.86),(-.98,-1.42,-2.02)],1:[(1.2,-.35,-1.7),(1.42,-1.0,-1.05)]}); skn=mat('#F2BE94',.5,sss=.22,bump=.035); put(tube([V((1.42,-1.04,-.86)),V((1.44,-1.06,-.58)),V((1.41,-1.04,-.42))],[.125,.11,.09],10),skn,F.B)
area((-7,-15,9),(-1,-1,1),6,2600,'#FFE3C4'); area((10,-13,5),(3,-3,0),6,1100,'#E9BCFF'); area((6,5,8),(2,0,2),4,900,'#FF9FB8')
camera((.35,0,.55),32,5,0,10.2,(.5,-1.5,1),.6 if False else 0); done(OUTF); print('DONE',flush=True)
