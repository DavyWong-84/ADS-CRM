# The customers in clay, from the chest up. python guests.py <outdir> <px> <samples> [kind-look[:mood] …]
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
from mathutils import noise
# the staff's face with two more moods: bored (wait) and cross (mad)
_s=open(os.path.join(CL,'clay.py'),encoding='utf-8').read(); _f=_s[_s.index('def face(p,g):'):_s.index('# ---------------------------------------------------------------- hats')]
_f=_f.replace("'round':(.148,.19),","'round':(.148,.19),'cross':(.14,.165),'bored':(.145,.16),").replace("b={'sleepy':","b={'cross':[(-.2,.17),(0,.265),(.19,.36)],'bored':[(-.17,.27),(0,.29),(.17,.27)],'sleepy':").replace("if e in('sleepy','sharp','proud'):","if e in('sleepy','sharp','proud','bored'):").replace("drop,sl={'sleepy':(.03,-.1),","drop,sl={'bored':(.05,.0),'sleepy':(.03,-.1),").replace("if e=='sleepy' else","if e in('sleepy','bored') else").replace("if mouth!='line':","if mouth not in('line','flat','frown'):")
exec(_f)
def lips(kind):
    if kind in('flat','frown'):
        y={'flat':(-.485,-.47,-.485,.13),'frown':(-.56,-.455,-.56,.17)}[kind]; w=y[3]; put(tube([surf(-w,y[0],.012),surf(-w*.45,(y[0]+y[1]*2)/3,.02),surf(0,y[1],.022),surf(w*.45,(y[2]+y[1]*2)/3,.02),surf(w,y[2],.012)],[.022,.034,.036,.034,.022],16),mat('#7C1420',.4,bump=0),F.H)
FACES={'joy':('shut','open'),'ok':('round','small'),'wait':('bored','flat'),'mad':('cross','frown')}
def glass(r,c,y=-.03,m=None):
    m=m or clay(c,.3)
    for s in (-1,1): put(torus(surf(s*.38,y,.1),r,.032,(90,0,s*18)),m,F.H); put(tube([surf(s*(.38+r),y+.03,.09),at(s*66,3,.07)],.022,8),m,F.H)
    put(tube([surf(-.38+r,y+.02,.1),surf(0,y+.05,.1),surf(.38-r,y+.02,.1)],.028,8),m,F.H)
def studs(c='#FFF6EA',r=.075):
    for s in (-1,1): q=surf(s*1.02,-.34); put(ball(q+V((s*.03,-.03,-.05)),r),mat(c,.2,coat=.8,bump=0),F.H)
def bow(q,c,k=1):
    for s in (-1,1): put(ball(q+V((s*.12*k,0,.02)),(.13*k,.07*k,.1*k),(0,s*18,0)),clay(c),F.H)
    put(ball(q+V((0,-.03,0)),(.06*k,.05*k,.06*k)),clay(c),F.H)
def visorcap(c,c2,back=False,k=1.0):
    M=Matrix.LocRotScale(V((0,.05,.40)),Euler((rad(-10),0,rad(180 if back else 0))),V((k,k,k))); m=clay(c)
    put(move(cut(ball((0,0,0),(1.1,1.04,.84)),V((0,0,.02)),V((0,0,1))),M),m,F.H); put(move(torus((0,0,.03),1.055,.06,(0,0,0),(1.02,.96,1)),M),clay(c2),F.H); put(move(ball((0,-1.02,.02),(.78,.62,.085),(10,0,0)),M),clay(c2),F.H); put(move(ball((0,0,.85),.09),M),clay(c2),F.H)
def helmet(c,c2):
    m=mat(c,.16,coat=1,bump=0); M=Matrix.LocRotScale(V((0,.08,.18)),Euler((rad(-6),0,0)),V((1,1,1)))
    me=ball((0,0,0),(1.2,1.17,1.12)); put(move(cut(me,V((0,-.35,.0)),V((0,.55,1)).normalized()),M),m,F.H); put(move(torus((0,-.02,-.17),1.17,.07,(-28.8,0,0),(1.0,1.02,1)),M),clay(c2,.4),F.H); put(move(cut(ball((0,0,0),(1.225,1.19,1.145)),V((0,-.72,.55)),V((0,-1,.75)).normalized()),M),mat('#30303E',.06,coat=1,bump=0),F.H)
    for s in (-1,1): put(tube([at(s*84,2,.05),surf(s*.72,-.62,.04),surf(0,-.93,.03)],.05,14,.5),clay('#3A3440'),F.H)
def brim(c,c2,k=1):
    M=Matrix.LocRotScale(V((0,.06,.52)),Euler((rad(-11),rad(4),0)),V((k,k,k))); straw=clay(c,.75)
    put(move(lathe([(.02,.62),(.45,.6),(.72,.5),(.86,.2),(.9,.0),(1.2,-.04),(1.52,-.12),(1.55,-.17),(1.5,-.2),(1.1,-.12),(.02,-.1)]),M),straw,F.H); put(move(torus((0,0,.08),.9,.075,(0,0,0),(1,1,1.4)),M),clay(c2),F.H)
# ------------------------------------------------------------------------------- hair and what is on the head
def uncle_a(p):
    L=[]
    for s in (-1,1):
        for a,e,r in [(76,20,.1),(84,10,.13),(92,22,.14),(96,2,.15),(108,14,.18),(112,-8,.18),(124,18,.2),(128,-14,.2),(146,4,.23),(160,-16,.23)]: L.append(ball(at(s*a,e,-.02),r))
    tailhair(L,p,7); glass(.27,'#3B3140')
def uncle_b(p):
    L=[cap([(0,64),(40,52),(66,26),(82,0),(100,-10),(130,-28),(180,-36)],.07)]
    for i in range(5): L.append(lock([(-66,40+i*7,.05),(-20,66+i*3,.09),(34,60+i*3,.07)],[.07,.08,.03]))
    tailhair(L,p,4); stache(p,.3,.085,.01)
def auntie_a(p): tailhair([cap([(0,46),(50,32),(74,0),(180,-30)],.12)]+curls(p,2,.27,-32,.08,5,44),p,3,.028); glass(.29,'#A04BB5'); studs('#FFD25A')
def auntie_b(p): tailhair([cap([(0,48),(50,34),(74,4),(180,-30)],.1)]+curls(p,2,.2,-14,.12,8,46),p,2,.026); studs('#3FBF8F',.09)
def office_a(p):
    L=[cap(MALE,.1)]
    for a0,a1,e in [(34,-54,26),(36,-30,38),(38,-4,44),(40,20,43)]: L.append(lock([(a0,74,.06),(lerp(a0,a1,.55),58,.15),(a1,e,.08)],[.14,.17,.06]))
    L.append(lock([(42,72,.06),(58,48,.11),(76,16,.05)],[.12,.14,.06])); tailhair(L,p); glass(.25,'#2A2A34')
def office_b(p):
    L=[cap([(0,48),(35,40),(60,20),(76,-20),(100,-48),(180,-58)],.13)]; fringe(L,[(-6,-52,16),(4,-28,28),(14,-4,31),(24,22,28),(34,52,16)])
    for s in (-1,1): L.append(lock([(s*70,46,.08),(s*84,6,.15),(s*82,-34,.13),(s*70,-54,.06)],[.17,.2,.2,.08]))
    tailhair(L,p); studs('#FFF6EA')
def student_a(p):
    L=[cap(MALE,.12)]; 
    for a0,a1,e in [(-30,-58,30),(-14,-34,30),(2,-10,28),(16,14,30),(28,38,32)]: L.append(lock([(a0,76,.08),(lerp(a0,a1,.6),56,.15),(a1,e,.09)],[.16,.17,.05]))
    for a,e in ((0,88),(40,74),(-50,72)): L.append(lock([(a,e,.05),(a+8,e+3,.22),(a+22,e-2,.3)],[.11,.09,.02]))
    tailhair(L,p)
def student_b(p):
    L=[cap(GIRL,.11)]; swept(L); 
    for s in (-1,1): L.append(lock([(s*68,44,.03),(s*82,8,.07),(s*83,-18,.05)],[.12,.12,.05]))
    tailhair(L,p)
    for s in (-1,1): q=at(s*86,-6,.1); put(ball(q,(.11,.13,.11)),clay('#1FA6A6'),F.H); tail([q+V((s*.04,.02,0)),q+V((s*.24,.0,-.1)),q+V((s*.3,-.04,-.46)),q+V((s*.2,-.1,-.86)),q+V((s*.26,-.12,-1.02))],[.09,.17,.18,.14,.03],p,0)
def grandma_a(p):
    L=[cap([(0,52),(35,44),(60,20),(80,-8),(110,-30),(180,-46)],.1)]
    for s in (-1,1): L.append(lock([(s*3,66,.05),(s*34,56,.12),(s*66,30,.1),(s*86,0,.05)],[.12,.17,.15,.06]))
    L.append(ball(at(0,88,.3)+V((0,.18,.1)),(.38,.36,.33))); tailhair(L,p); q=at(0,88,.3)+V((0,.18,.1)); put(tube([q+V((-.52,-.1,.16)),q+V((.52,-.1,-.06))],.035,6),clay('#1FA67A',.3),F.H); studs('#1FA67A'); glass(.24,'#C99A3A',m=GOLD())
def grandma_b(p): tailhair([cap([(0,50),(50,36),(74,4),(180,-34)],.1)]+curls(p,2,.18,-24,.04,11,47),p,3,.026); studs('#FFD25A')
def rider_a(p): L=[cap(MALE,.06)]; fringe(L,[(-10,-36,26),(8,0,28)],.13); tailhair(L,p); helmet('#1FA67A','#0E6B4C')
def rider_b(p): L=[cap(GIRL,.06)]; fringe(L,[(-6,-46,20),(6,-20,28),(20,16,28)],.13); tailhair(L,p); helmet('#FF8A1F','#C85A0A')
def tourist_a(p):
    L=[cap(MALE,.03)]
    for a0,a1,e in [(-32,-60,20),(-18,-38,24),(0,-10,24),(16,16,24),(30,42,20)]: L.append(lock([(a0,50,.02),(lerp(a0,a1,.6),42,.08),(a1,e,.09)],[.12,.15,.05]))
    for s in (-1,1): L.append(lock([(s*74,36,.05),(s*86,6,.1),(s*82,-22,.06)],[.14,.14,.05]))
    tailhair(L,p); brim('#F4DFA6','#D9483B',1.05)
def tourist_b(p):
    L=[cap(GIRL,.12)]; swept(L)
    for s in (-1,1): L.append(lock([(s*72,44,.06),(s*86,2,.14),(s*80,-40,.14),(s*66,-62,.05)],[.16,.2,.19,.05]))
    tailhair(L,p); M=Matrix.LocRotScale(V((0,0,0)),Euler((0,0,0)),V((1,1,1)))
    for s in (-1,1): q=at(s*24,52,.2); put(ball(q,(.27,.09,.2),(-38,0,s*22)),mat('#2B2440',.06,coat=1,bump=0),F.H)
    put(tube([at(-60,50,.17),at(-24,56,.24),at(24,56,.24),at(60,50,.17)],.035,16),clay('#E8697C',.3),F.H)
def kid_a(p):
    L=[cap([(0,30),(35,28),(60,16),(80,-2),(110,-14),(180,-24)],.15)]; fringe(L,[(-8,-48,17),(0,-22,19),(6,4,20),(14,30,18),(22,54,14)],.19); tailhair(L,p,8)
def kid_b(p):
    L=[cap(GIRL,.11)]; fringe(L,[(-6,-50,18),(4,-26,27),(14,0,30),(24,26,26)]); tailhair(L,p)
    for s in (-1,1): c=at(s*52,50,.18); put(ball(c+V((s*.16,.02,.12)),(.3,.28,.29)),clay(p['hair'],.5),F.H); bow(c+V((s*.03,-.18,-.02)),'#FF5D8F',1.1)
P=lambda **k:k
G={
'uncle-a':P(sex='m',skin='#EDB48A',hair='#B7B2B8',brow='#99959E',browW=.075,do=uncle_a,shirt='#A8653A',print='#F0C27A',collar=True,wide=1.2,chub=1.08),
'uncle-b':P(sex='m',skin='#9A6240',hair='#241C22',do=uncle_b,shirt='#2F6FC0',collar=True,wide=1.22,chub=1.08,rosy='#C2503E'),
'auntie-a':P(sex='f',skin='#F5BE95',hair='#2E2329',do=auntie_a,shirt='#8E3E9C',print='#FFB7D5',wide=1.14,chub=1.06,cheer='both'),
'auntie-b':P(sex='f',skin='#E2A273',hair='#7A3E2A',do=auntie_b,shirt='#1E9A78',print='#FFE28A',wide=1.12,chub=1.05,cheer='both'),
'office-a':P(sex='m',skin='#F3BD92',hair='#241E26',do=office_a,shirt='#FFFFFF',collar=True,tie='#D5372F',wide=1.0),
'office-b':P(sex='f',skin='#EDB085',hair='#3A2622',do=office_b,shirt='#A9CDF2',collar=True,card='#1FA67A',wide=.96),
'student-a':P(sex='m',skin='#F2B78A',hair='#2B2228',do=student_a,shirt='#FFFFFF',collar=True,bag='#F2A21C',wide=.96,cheer='fist'),
'student-b':P(sex='f',skin='#8E5A3A',hair='#1E171C',do=student_b,shirt='#FFFFFF',collar=True,pinafore='#1FA0A8',wide=.94,rosy='#B84A3C'),
'grandma-a':P(sex='f',skin='#F4C7A0',hair='#D9D6DC',brow='#B9B4BC',do=grandma_a,shirt='#5E8FD0',print='#FFFFFF',wide=1.06,cheer='both'),
'grandma-b':P(sex='f',skin='#C98D62',hair='#C7C2C8',brow='#A7A2AA',do=grandma_b,shirt='#B23A56',print='#FFD98A',wide=1.12,cheer='both'),
'rider-a':P(sex='m',skin='#B97E55',hair='#221A1E',do=rider_a,shirt='#1FA67A',zip='#E9F6EF',wide=1.06,cheer='fist'),
'rider-b':P(sex='f',skin='#EDB085',hair='#2A1F24',do=rider_b,shirt='#FF8A1F',zip='#FFF1DC',wide=1.0,cheer='fist'),
'tourist-a':P(sex='m',skin='#FFC9AC',hair='#E3B04B',brow='#C48F34',do=tourist_a,shirt='#E8573F',print='#FFE28A',collar=True,wide=1.1,rosy='#FF6A55',cheer='fist'),
'tourist-b':P(sex='f',skin='#FFD3B8',hair='#A4562E',do=tourist_b,shirt='#FFD23C',print='#FF7A59',wide=1.0,rosy='#FF7A68'),
'kid-a':P(sex='m',skin='#F5BE95',hair='#2A2126',do=kid_a,shirt='#E5342B',stripe='#FFFFFF',wide=.92,chub=1.06,kid=True,cheer='fist'),
'kid-b':P(sex='f',skin='#B97E55',hair='#241A1E',do=kid_b,shirt='#FF8FB8',stripe='#FFFFFF',wide=.92,chub=1.06,kid=True,cheer='both')}
for v in G.values(): v.setdefault('god',{'iris':'#F2A21C'})
def dress(p,mood):
    B=F.B; w=p['wide']; skin=mat(p['skin'],.5,sss=.22,bump=.035); parts=[ball((0,.06,-2.02),(.84*w,.66,.98)),ball((0,.05,-1.4),(.64*w,.48,.52))]+[ball((s*.54*w,.05,-1.3),(.3,.31,.26)) for s in (-1,1)]
    me=melt(parts,None,None,.04,8,keep=True); bm=bmesh.new(); bm.from_mesh(me); bvh=BVHTree.FromBMesh(bm); bm.free(); cloth=clay(p['shirt'],.62)
    if p.get('stripe'): tint(me,lambda co,k:(p_lin(p['stripe']) if int((co.z+4)/.17)%2 else p_lin(p['shirt']))); put(me,vmat(.62,0,.05),B)
    else: put(me,cloth,B)
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    put(ball((0,.02,-1.02),(.34,.3,.2)),skin,B)
    if p.get('collar'):
        for s in (-1,1): put(patch([(s*.02,-1.13),(s*.36,-1.02),(s*.5,-1.16),(s*.3,-1.4)] if s>0 else [(-.3,-1.4),(-.5,-1.16),(-.36,-1.02),(-.02,-1.13)],.05,.07,on),clay(darker(p['shirt'],.93)),B)
    else: put(torus((0,0,-1.03),.42,.075,(12,0,0),(1,.85,1)),clay(darker(p['shirt'],.85)),B)
    if p.get('print'):
        q=random.Random(5)
        for x,z in ((-.5,-1.5),(-.12,-1.62),(.36,-1.5),(-.36,-1.86),(.1,-1.98),(.52,-1.82),(-.6,-2.1),(.36,-2.2)):
            c=on(x*w,z,.01)
            for i in range(5): a=2*pi*i/5+x; put(ball(c+V((cos(a)*.075,0,sin(a)*.075)),(.05,.025,.05)),clay(p['print']),B)
            put(ball(c+V((0,-.012,0)),(.035,.025,.035)),clay(darker(p['print'],.7)),B)
    if p.get('tie'): put(patch([(-.06,-1.16),(.06,-1.16),(.045,-1.28),(.12,-1.8),(0,-1.95),(-.12,-1.8),(-.045,-1.28)],.06,.06,on),clay(p['tie']),B)
    if p.get('card'):
        for s in (-1,1): put(tube([V((s*.36,-.1,-1.04)),on(s*.2,-1.35,.03),on(0,-1.66,.04)],.025,14),clay(p['card']),B)
        put(patch([(-.16,-1.66),(.16,-1.66),(.16,-2.02),(-.16,-2.02)],.05,.04,on),clay('#FFFFFF'),B); put(patch([(-.16,-1.66),(.16,-1.66),(.16,-1.76),(-.16,-1.76)],.07,.04,on),clay(p['card']),B)
    if p.get('bag'):
        for s in (-1,1): put(tube([V((s*.5*w,.1,-1.02)),on(s*.46*w,-1.25,.05),on(s*.5*w,-1.6,.05),on(s*.62*w,-2.1,.04)],.09,16,.45),clay(p['bag']),B)
        put(ball((0,.62,-1.7),(.62,.34,.66)),clay(p['bag']),B)
    if p.get('pinafore'):
        put(patch([(-.42,-1.62),(0,-1.58),(.42,-1.62),(.66*w,-2.0),(.7*w,-2.6),(0,-2.7),(-.7*w,-2.6),(-.66*w,-2.0)],.05,.09,on),clay(p['pinafore']),B)
        for s in (-1,1): put(tube([on(s*.34,-1.66,.05),on(s*.38,-1.35,.05),V((s*.34,.0,-1.02))],.08,12,.45),clay(p['pinafore']),B)
    if p.get('zip'):
        put(tube([on(0,-1.12,.02),on(0,-1.6,.03),on(0,-2.3,.03)],.026,14),clay(p['zip']),B)
        put(tube([on(-.6*w,-1.72,.02),on(-.3,-1.72,.03),on(0,-1.72,.03),on(.3,-1.72,.03),on(.6*w,-1.72,.02)],.06,18,.35),clay(p['zip']),B)
    # arms: by the cheeks or up in the air when glad, folded on the counter while waiting, on the hips when cross
    ch=p.get('cheer','rest')
    if mood=='joy' and ch=='both': pose={-1:[(-1.0,-.42,-1.78),(-.72,-.86,-1.12)],1:[(1.0,-.42,-1.78),(.72,-.86,-1.12)]}
    elif mood=='joy' and ch=='fist': pose={-1:[(-.98,-.38,-1.9),(-.62,-.86,-1.72)],1:[(1.24,-.28,-1.5),(1.2,-.42,-.72)]}
    elif mood=='mad': pose={-1:[(-.98,-.3,-1.86),(-.24,-.86,-1.66)],1:[(.98,-.3,-1.86),(.24,-.92,-1.56)]}
    elif mood=='wait': pose={-1:[(-.96,-.4,-1.94),(-.42,-.92,-1.78)],1:[(1.0,-.5,-1.86),(.68,-.9,-1.02)]}
    else: pose={-1:[(-.96,-.4,-1.94),(-.5,-.94,-1.78)],1:[(.96,-.4,-1.94),(.5,-.94,-1.78)]}
    sleeve=clay(p['shirt'],.62)
    for s in (-1,1):
        pts=[V((s*.58*w,.04,-1.34))]+[V(q) for q in pose[s]]; put(tube(pts,[.24,.215,.18,.165],26,1),skin,B); e=pts[0].lerp(pts[1],.82); put(tube([pts[0]+V((-s*.1,0,.05)),pts[0].lerp(pts[1],.4),e],[.3,.305,.3],14),sleeve,B); put(torus(e,.28,.045,look_rot(pts[1]-pts[0])),clay(darker(p['shirt'],.88)),B); hand(pts[-1],pts[-1]-pts[-2],skin,B,.235)
p_lin=lambda h:lin(h)
def guest(name,mood,out,px,samples):
    fresh(px,px,samples,('#9A7480','#FFF6EC',.62),True); area((-3.6,-5,4.6),(0,0,-.2),2.6,330,'#FFEFD8'); area((4.6,-4.2,.6),(0,0,-.2),4,95,'#FFDCC8'); area((2.6,3.6,3.6),(0,0,-.2),2.4,260,'#FFC4A0'); area((-3.5,3.2,1.5),(0,0,-.2),2.4,170,'#FFB7C4')
    p=dict(G[name]); p['mood']={2:FACES[mood]}; k=.86 if p.get('kid') else 1; root=empty((0,0,-.3 if p.get('kid') else 0),k=k); H=empty(to=root); B=empty(to=root); F.H,F.B=H,B; F.uneven=False
    head(p); p['do'](p); face(p,2); lips(FACES[mood][1]); dress(p,mood)
    side=1 if name.endswith('a') else -1; yaw,tilt,nod={'joy':(9,7,-5),'ok':(9,4,2),'wait':(12,9,4),'mad':(8,-4,7)}[mood]; H.rotation_euler=Euler((rad(nod),rad(tilt*side),rad(yaw*side)),'YXZ'); B.rotation_euler=(0,0,rad(yaw*side*.4))
    camera((0,0,-.03),18,4,0,3.2); done(os.path.join(out,f'guest-{name}-{mood}.png')); print('DONE',name,mood,flush=True)
if len(sys.argv)>3 and sys.argv[0].endswith('guests.py'):
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in (sys.argv[4:] or [f'{g}:{m}' for g in G for m in FACES]): a,_,m=n.partition(':'); guest(a,m or 'joy',sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
