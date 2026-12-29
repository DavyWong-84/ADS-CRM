# 1 · the middle of KL at night: a round plaza, streets with zebra stripes, riders' scooters at the kerb, a park with a fountain, the elevated train, and two towers of our own (stacked tiffin carriers; no real building is copied)
SLAB=lambda:stone('#8E8FBE','#6D6FA6'); PALE=lambda:stone('#A7A3CC','#8482B4')
NEON=['#FF5FA8','#43E0FF','#FFC94A','#7CFFB0','#B98BFF','#FF7A4A']; WIN=['#FFD98A','#FFE9B8','#8FD8FF']
def windows(W,D,H,z0,dens,floor=1.05,bay=.95,sides=(0,1,2)):
    """lit windows on the front and both sides of a block"""
    Q={c:[] for c in WIN}; e=.03; nz=int((H-z0-.5)/floor)
    for s in sides:
        L=W if s==0 else D; n=max(1,int((L-.5)/bay)); g=(L-.5)/n
        for i in range(n):
            for j in range(nz):
                if q.random()>dens: continue
                a=-L/2+.25+g*i+g*.16; b=a+g*.68; z=z0+.3+j*floor; t=z+floor*.58; Y=D/2+e; X=W/2+e
                p=((a,-Y,z),(b,-Y,z),(b,-Y,t),(a,-Y,t)) if s==0 else ((X,a,z),(X,b,z),(X,b,t),(X,a,t)) if s==1 else ((-X,b,z),(-X,a,z),(-X,a,t),(-X,b,t)); Q[q.choice(WIN) if q.random()<.35 else WIN[0]].append(p)
    return Q
def lit(Q,to,k=1.0):
    for c,l in Q.items():
        if l: quads(l,glowing(c,1.25*k),to)
def block(x,y,W,D,H,c,dens=.5,crown=None,sign=None,rot=0):
    e=empty((x,y,G),(0,0,rot)); m=clay(c,.75); box((W,D,H),(0,0,H/2),m,e,.12); box((W+.24,D+.24,.3),(0,0,H),clay(darker(c,1.25) if 0 else c,.6),e,.08); lit(windows(W,D,H,1.6,dens),e)
    box((W+.1,.3,.7),(0,-D/2,1.0),clay(q.choice(['#E3372C','#2F9E86','#F2B632','#3F8FD9']),.6),e,.05); quads([((-W/2+.3,-D/2-.05,.05),(W/2-.3,-D/2-.05,.05),(W/2-.3,-D/2-.05,.62),(-W/2+.3,-D/2-.05,.62))],glowing('#FFC56A',1.3),e)
    for i in range(q.randint(1,3)): box((q.uniform(.5,.9),q.uniform(.5,.9),.5),(q.uniform(-W/3,W/3),q.uniform(-D/3,D/3),H+.36),clay('#6C6A96',.7),e,.05)
    if crown: box((W*.92,.08,.12),(0,-D/2-.02,H+.24),glowing(crown,1.8),e,.02); [box((.08,D*.92,.12),(k*(W/2+.02),0,H+.24),glowing(crown,1.8),e,.02) for k in(-1,1)]
    if sign: box((.5,.16,H*.42),(W/2-.55,-D/2-.2,H*.6),clay('#2A2450',.5),e,.06); [put(ball((W/2-.55,-D/2-.3,H*.6+(j-1.5)*H*.095),(.15,.05,.15)),glowing(sign,2.2),e) for j in range(4)]
    return e
def tiffin(x,y,k=1.0):
    """a tower like a tiffin carrier: round tins one upon the other, smaller towards the top, a handle over them"""
    e=empty((x,y,G),(0,0,0),k); st=mat('#8FA6D8',.28,.55,coat=.4,bump=.02); z=0; r=2.35
    put(lathe([(.02,0),(3.0,0),(3.0,.5),(2.7,.7),(.02,.7)],n=64),clay('#5A5F9A',.6),e); z=.7
    for i in range(5):
        h=2.05-.12*i; R=r-.2*i
        put(lathe([(.02,z),(R-.12,z),(R,z+.14),(R,z+h-.32),(R+.1,z+h-.26),(R+.1,z+h-.1),(R-.1,z+h),(.02,z+h)],n=64),st,e); put(lathe([(R+.115,z+h-.24),(R+.125,z+h-.18),(R+.115,z+h-.12)],n=64),glowing('#FFB84A' if i%2 else '#7CE6FF',2.4),e); n=int(17-i)
        for lv in range(2):
            Q=[]
            for j in range(n*2):
                if q.random()<.2: continue
                a=2*pi*j/(n*2); b=a+2*pi/(n*2)*.62; z0=z+.3+lv*.68; z1=z0+.44; X=R+.02; Q.append(((X*cos(a),X*sin(a),z0),(X*cos(b),X*sin(b),z0),(X*cos(b),X*sin(b),z1),(X*cos(a),X*sin(a),z1)))
            quads(Q,glowing('#FFE2A0',1.35),e)
        z+=h
    R=r-1.0; put(lathe([(R+.05,z),(R,z+.2),(R*.6,z+.5),(.02,z+.62)],n=48),st,e); g=mat('#F2B23A',.3,.7,coat=.4,bump=.02)
    put(tube([V((-r-.12,0,z*.45)),V((-r+.62,0,z+.5)),V((-.55,0,z+1.5)),V((.55,0,z+1.5)),V((r-.62,0,z+.5)),V((r+.12,0,z*.45))],[.13,.13,.13,.13,.13,.13],30),g,e); put(ball((0,0,z+1.62),(.3,.3,.3)),glowing('#FF6A5A',2.6),e); lamp((x,y-4.6,G+2.6),500,'#FFB866',.8)
def palm(E,k):
    put(tube([V((0,0,-.1)),V((.1*k,0,1.3*k)),V((.02,0,2.6*k))],[.16*k,.12*k,.1*k],10),clay('#7A6388',.8),E)
    for i in range(9):
        a=2*pi*i/9+.2; u=1.25*k; put(tube([V((.02,0,2.6*k)),V((u*.5*cos(a),u*.5*sin(a),2.98*k)),V((u*cos(a),u*sin(a),2.62*k)),V((u*1.25*cos(a),u*1.25*sin(a),2.1*k))],[.05*k,.2*k,.17*k,.02*k],14,.24),clay('#2F8A78' if i%2 else '#3AA287',.7),E)
def leafy(E,k,lights=True):
    put(tube([V((0,0,-.1)),V((.06,0,.7*k)),V((0,.04,1.3*k))],[.17*k,.12*k,.1*k],10),clay('#6A5578',.8),E); c=q.choice(['#2C7C74','#35897C','#2A6E7C'])
    for x,y,z,r in ((0,0,1.95,.78),(-.55,.1,1.65,.52),(.56,-.1,1.7,.54),(.1,-.45,1.6,.52),(.05,.1,2.4,.5)): put(ball((x*k,y*k,z*k),(r*k,r*k,r*.88*k)),clay(c,.8),E)
    if lights:
        for i in range(16): a=q.uniform(-3.0,-.1); t=q.uniform(-.2,1.2); R=.86*k; put(ball((R*cos(a)*cos(t),R*sin(a)*cos(t),(1.95+.75*sin(t))*k),.06*k,seg=8),glowing(q.choice(['#FFD98A','#FFC06A','#FFF0C0']),2.4),E)
def street_lamp(x,y,turn=0):
    e=empty((x,y,G),(0,0,turn),1.0); d=clay('#4A4678',.5); put(lathe([(.02,0),(.24,0),(.2,.16),(.08,.3),(.06,3.3),(.02,3.3)],n=16),d,e); put(tube([V((0,0,3.2)),V((.3,0,3.62)),V((.95,0,3.6))],[.06,.06,.05],10),d,e); put(ball((1.0,0,3.5),(.3,.16,.1)),glowing('#FFE3A8',3.2),e); lamp((x+cos(rad(turn)),y+sin(rad(turn)),G+2.6),520,'#FFB766',.5)
def scooter(x,y,turn,k=1.15): game('bike',(x,y,G+.02),turn,k); 
def stall(x,y,turn,c):
    e=empty((x,y,G),(0,0,turn),1.25); box((1.8,.8,.8),(0,0,.5),clay(c,.6),e,.06); box((1.95,.95,.08),(0,0,.94),STEEL(),e,.03); put(tube([V((0,.2,.9)),V((0,.2,2.3))],.05,4),clay('#E8E2F0',.5),e); n=10
    for i in range(n):
        a,b=2*pi*i/n,2*pi*(i+1)/n; R=1.35; bm=bmesh.new(); bm.faces.new([bm.verts.new(v) for v in((0,.2,2.6),(R*cos(a),.2+R*sin(a),2.05),(R*cos(b),.2+R*sin(b),2.05))]); put(mesh_of(bm),clay([c,'#FFF1DC'][i%2],.7),e,flat=True)
    for i in range(3): put(ball((-.5+i*.5,-.15,1.1),(.2,.2,.13)),clay(['#FFD27A','#FF9A5C','#FFF1DC'][i],.4),e)
    put(ball((0,-.35,1.75),(.13,.13,.17)),glowing('#FFC76A',3),e); lamp((x,y-.9,G+1.9),260,'#FFB05A',.4)
def train(y,z):
    c=clay('#6E6CA6',.7)
    for x in range(-36,37,8): put(lathe([(.02,0),(.5,0),(.5,z-.8),(1.0,z-.2),(.02,z-.2)],Matrix.Translation((x,y,G)),20),c,None)
    box((90,2.1,.34),(0,y,G+z),c,None,.05); box((90,.14,.42),(0,y-1.02,G+z+.3),clay('#8583BC',.7),None,.03); box((90,.04,.07),(0,y-1.1,G+z+.12),glowing('#43E0FF',1.8),None,.01)
    for i in range(4):
        x=-12.2+i*6.1; e=empty((x,y,G+z+.2)); box((5.8,1.6,1.7),(0,0,1.0),clay('#F1ECFA',.35),e,.28); box((5.82,1.63,.2),(0,0,.42),clay('#FF7A3A',.4),e,.05); quads([((-2.55+j*.88,-.83,.86),(-1.87+j*.88,-.83,.86),(-1.87+j*.88,-.83,1.5),(-2.55+j*.88,-.83,1.5)) for j in range(6)],glowing('#FFE9AE',1.7),e)
def fountain(x,y,rx,ry):
    e=empty((x,y,G)); n=80
    ell=lambda k,z:[(rx*k*cos(2*pi*i/n),ry*k*sin(2*pi*i/n),z) for i in range(n)]
    def band(a,b,m): 
        bm=bmesh.new(); A=[bm.verts.new(v) for v in a]; B=[bm.verts.new(v) for v in b]
        for i in range(n): bm.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return put(mesh_of(bm),m,e)
    s=stone('#B9B6DC','#9592C2'); band(ell(1.1,-.2),ell(1.1,.42),s); band(ell(1.1,.42),ell(1.0,.42),s); band(ell(1.0,.42),ell(1.0,.1),s)
    w=mat('#1F86C8',.08,coat=1,bump=.12); b=w.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin('#2FB6F0'); b.inputs['Emission Strength'].default_value=.55; bm=bmesh.new(); bm.faces.new([bm.verts.new(v) for v in ell(1.0,.26)]); put(mesh_of(bm),w,e)
    J=[(0,0,3.0,'#EAFBFF')]+[(rx*.5*cos(a),ry*.55*sin(a),1.9,c) for a,c in zip([2*pi*i/6 for i in range(6)],['#FFB3DA','#BFF3FF']*3)]+[(rx*.82*cos(a),ry*.82*sin(a),1.15,'#D9F6FF') for a in [2*pi*i/12 for i in range(12)]]
    for jx,jy,h,c in J:
        put(tube([V((jx,jy,.2)),V((jx,jy,h))],[.09,.05],6),glowing(c,1.6),e)
        for i in range(6): a=2*pi*i/6; u=h*.2; put(tube([V((jx,jy,h)),V((jx+u*.6*cos(a),jy+u*.6*sin(a),h+.12)),V((jx+u*1.2*cos(a),jy+u*1.2*sin(a),h*.55))],[.05,.045,.015],8),glowing(c,1.25),e)
    lamp((x,y-3.4,G+1.4),420,'#5FD6FF',1.0)
def world():
    field(ground_mat(['#363B6B','#3F4577','#4A4A84'],.12,.18,3.2,.8),0,0,.03)
    tar=stone('#34375F','#2B2E54',.9,3,.25); kerb=clay('#8A88BC',.8); white=clay('#C9C6E6',.8)
    # the plaza: rings of big flat tiles, only a little lighter than the ground
    for r0,r1,n in ((7.9,10.2,28),(10.3,12.6,34),(12.7,14.6,40),(16.4,18.6,46)):
        for i in range(n): a=2*pi*i/n; sector(r0,r1,a+.012,a+2*pi/n-.012,G-.5,G+.04+q.uniform(-.008,.008),stone(*(('#454B80','#3E4377') if (i%2) else ('#4D5189','#454A80')),.8,1.6,.12),None,.03)
    reach(SLAB(),PALE())
    for i in range(16):
        t=2*pi*(i+.5)/16; R0=11.45
        for k in range(6): a=2*pi*k/6; put(ball((R0*cos(t)+.34*cos(a),R0*sin(t)+.34*sin(a),G+.05),(.2,.2,.012),seg=12),clay(['#6E63B4','#4E7FB4'][i%2],.8),None)
        put(ball((R0*cos(t),R0*sin(t),G+.055),(.15,.15,.014),seg=12),clay('#C9A05A',.7),None)
    for x,y,t in ((-19.2,-13.5,90),(19.2,-13.5,-90),(-7.4,19.8,0),(7.4,19.8,0),(-6.8,-20.2,180),(6.8,-20.2,180)):
        e=empty((x,y,G),(0,0,t)); box((2.3,.8,.5),(0,0,.25),clay('#7774AC',.8),e,.08); [put(ball((-0.85+.42*j,q.uniform(-.12,.12),.62),(.3,.27,.24)),clay(['#2F8A78','#3AA287'][j%2],.8),e) for j in range(5)]; [put(ball((-0.8+.4*j,-.18,.78),.09,seg=8),clay(q.choice(['#FF8FB8','#FFD27A','#FFB3DA']),.6),e) for j in range(5)]
    # streets: one runs across in front, one behind; they lead up to the plaza from both sides
    def road(x0,x1,y0,y1): quads([((x0,y0,G+.06),(x1,y0,G+.06),(x1,y1,G+.06),(x0,y1,G+.06))],tar)
    for y0,y1 in ((21.2,26.6),(-27.6,-21.6)):
        road(-60,60,y0,y1); [box((120,.34,.2),(0,y,G+.08),kerb,None,.04) for y in (y0-.15,y1+.15)]
        quads([((x,(y0+y1)/2-.09,G+.08),(x+1.7,(y0+y1)/2-.09,G+.08),(x+1.7,(y0+y1)/2+.09,G+.08),(x,(y0+y1)/2+.09,G+.08)) for x in range(-34,34,4) if abs(x+.8)>4.5],clay('#E8C46A',.7))
        quads([((-3.2+i*.95,y0+.5,G+.085),(-2.7+i*.95,y0+.5,G+.085),(-2.7+i*.95,y1-.5,G+.085),(-3.2+i*.95,y1-.5,G+.085)) for i in range(7)],white)
    # behind the street: the park with its fountain, the train, the towers and the houses of the town
    fountain(0,30.6,6.2,2.5); train(40.5,3.4)
    for x,k in ((-4.3,.76),(4.3,.76)): tiffin(x,35.4,k)
    for x,y,W_,D_,H_,c,dn,cr,sg in ((-11.5,42,5.2,4.6,9.5,'#4B4C8E',.62,'#43E0FF','#FF5FA8'),(-18.2,41,5.8,4.6,6.8,'#5A4A90',.55,None,'#43E0FF'),(-25,42,5.5,4.6,11,'#43488A',.55,'#FF5FA8',None),(11.6,42,5.2,4.6,8.2,'#54498F',.62,'#FFC94A','#7CFFB0'),(18.4,41,5.6,4.6,11.5,'#454A8C',.55,'#B98BFF',None),(25.2,42,5.4,4.6,7,'#5A4C94',.55,None,'#FF7A4A'),
        (-8.8,51,4.8,4.4,8.5,'#3F4384',.5,None,None),(9.2,52,5,4.4,9,'#40447F',.5,None,None),(-15.8,50.5,5,4.4,11.5,'#474486',.5,'#FFC94A',None),(15.4,50.5,5,4.4,8,'#3F4482',.5,None,None),(-23,51,5,4.4,9,'#40427F',.45,None,None),(22.6,51,5,4.4,10.5,'#474888',.45,'#43E0FF',None),(0,53,6,4.4,7,'#3D417E',.5,None,None),(-30,47,5,4.4,8,'#40447F',.5,None,None),(30.6,47,5,4.4,9,'#40447F',.5,None,None)): block(x,y+3.5,W_,D_,H_,c,dn,cr,sg)
    for i,x in enumerate((-20,-14.6,-9.6,9.8,14.9,20.4)): (palm if i%2 else leafy)(empty((x,29.4+(i%3)*.7,G)),1.55)
    for x,y in ((-17,33.2),(-11.8,33),(12.4,33.2),(17.6,33),(23.6,31),(-23.5,31)): leafy(empty((x,y,G)),1.35)
    for x,y,t in ((-12.5,20.4,90),(12.5,20.4,90),(-22.4,20.4,90),(22.4,20.4,90),(-18.2,-6.5,0),(18.2,-6.5,180),(-18.6,9.5,0),(18.6,9.5,180),(-9,-20.6,-90),(9,-20.6,-90)): street_lamp(x,y,t)
    # riders' scooters at the kerb, a stall on either side
    for x,y,t in ((-17.6,19.4,150),(-15.8,19.7,150),(15.2,19.7,208),(17.0,19.4,208),(-16.4,-19.6,40),(-14.6,-20,40),(-12.8,-20.2,40),(13.2,-20.2,-40),(15.0,-19.9,-40),(6.6,24.6,92),(-9.5,23.2,-88),(10.5,-24.0,90),(-8.5,-25.6,-90)): scooter(x,y,t)
    stall(-19.6,15.4,24,'#E3372C'); stall(19.8,14.6,-24,'#2F9E86')
    # in front: trees along the street, and the roofs of shop houses
    for i,x in enumerate(range(-22,23,4)): (leafy if i%3 else palm)(empty((x+q.uniform(-.5,.5),-29.6+q.uniform(-.4,.4),G)),1.35)
    for row,(yy,n0) in enumerate(((-37.4,0),(-47.4,1),(-57,2))):
        for i in range(9):
            x=-21.6+i*5.4+(row%2)*2.1; k=(i+n0)%3; H_=[3.2,4.2,2.8][k]; e=empty((x,yy,G)); W_=5.1; box((W_,7.6,H_),(0,0,H_/2),clay(['#55508E','#4A5C92','#5C4E8A'][k],.75),e,.08)
            if (i+row)%2:
                tl=['#6E4468','#74486A','#7A4C62'][k]
                for j in range(14):
                    for t in (-1,1): put(tube([V((-2.45+j*.377,0,H_+1.3)),V((-2.45+j*.377,t*4.0,H_+.05))],.2,4,.55),clay(tl,.8),e)
                put(tube([V((-2.6,0,H_+1.36)),V((2.6,0,H_+1.36))],.17,4),clay(darker(tl,.85),.75),e)
            else:
                box((W_-.5,7.0,.12),(0,0,H_+.02),clay('#4A4880',.85),e,.04)
                for a,b,c_ in ((0,3.72,.24),(0,-3.72,.24)): box((W_,c_,.5),(a,b,H_+.2),clay('#66629E',.75),e,.05)
                for a in (-1,1): box((.24,7.4,.5),(a*2.43,0,H_+.2),clay('#66629E',.75),e,.05)
                put(lathe([(.02,0),(.72,0),(.72,1.0),(.6,1.14),(.02,1.2)],Matrix.Translation((-1.2,1.7,H_+.1)),32),clay('#4E8FB8',.5),e)
                for a,b in ((1.1,-1.6),(1.1,.1)): box((1.1,.9,.62),(a,b,H_+.4),clay('#8D8BB8',.6),e,.06); put(torus((a,b,H_+.74),.28,.035),clay('#3A3868',.6),e)
                P0=[V((-2.3,-2.9,H_+1.4)),V((0,-2.95,H_+1.0)),V((2.3,-2.9,H_+1.4))]; [put(ball(P0[0].lerp(P0[2],u)-V((0,0,.4*math.sin(pi*u))),.075,seg=8),glowing(q.choice(['#FFD98A','#FFB347','#FFF0C0']),2.4),e) for u in [t/9 for t in range(10)]]; [put(tube([V((a,-2.9,H_)),V((a,-2.9,H_+1.45))],.03,3),clay('#3A3868',.6),e) for a in(-2.3,2.3)]
def light():
    sun((.5,.55,-.72),1.9,'#FFDDBB',7); sun((-.6,.25,-.6),.8,'#9FB0FF',30); area((0,16,13),(0,0,0),12,1100,'#D9A8FF')
