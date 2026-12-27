# The big customers (bosses) in clay. python bosses.py <outdir> <px> <samples> [name[:mood] …]
import sys; _src=open('/tmp/claude-0/s/131350770848/scratchpad/key/guests.py').read(); exec(_src[:_src.index("if len(sys.argv)>3 and")])
_d=_src[_src.index('def dress(p,mood):'):_src.index('p_lin=lambda')]
_d=_d.replace("    sleeve=clay(p['shirt'],.62)\n","    pose=dict(pose); pose.update(p.get('poses',{}).get(mood,{}))\n    if p.get('more'): p['more'](p,on,w,mood)\n    sleeve=clay(p.get('sleeve',p['shirt']),.62)\n").replace("hand(pts[-1],pts[-1]-pts[-2],skin,B,.235)","hand(pts[-1],pts[-1]-pts[-2],skin,B,.235); (p.get('hold',{}).get(s) or (lambda *a:None))(pts[-1],mood)")
exec(_d)
FACES={'joy':('shut','grin'),'ok':('proud','small'),'wait':('bored','flat'),'mad':('cross','frown')}
def petal(q,d,w,m,to,t=.05):
    d=V(d); put(tube([V(q),V(q)+d*.35,V(q)+d*.7,V(q)+d],[w*.45,w,w*.85,.012],16,t/w),m,to)
def spoon(q,k=1):
    m=mat('#E9EDF3',.16,.85,bump=0); put(tube([q+V((0,-.02,-.3)),q+V((0,-.04,.55*k))],[.05,.045],10),m,F.B); put(ball(q+V((0,-.05,.8*k)),(.2*k,.07,.27*k)),m,F.B)
def fork(q,k=1):
    m=mat('#E9EDF3',.16,.85,bump=0); put(tube([q+V((0,-.02,-.3)),q+V((0,-.04,.5*k))],[.05,.045],10),m,F.B); put(ball(q+V((0,-.05,.62*k)),(.17*k,.06,.13*k)),m,F.B)
    for x in (-.12,0,.12): put(tube([q+V((x*k,-.05,.64*k)),q+V((x*k,-.05,.98*k))],[.036,.03],8),m,F.B)
def do_piang(p):
    L=[cap(MALE,.08)]
    for a,e,l in [(-50,56,.26),(-26,70,.3),(0,76,.34),(26,70,.3),(50,56,.26),(-80,40,.2),(80,40,.2),(0,58,.2)]: L.append(lock([(a,e,.03),(a*1.04,e+4,l*.6),(a*1.12,e+8,l)],[.16,.12,.03]))
    tailhair(L,p); band(p,clay('#E5342B'),clay('#C4242E'))
    n=surf(.5,-.36,.0); put(ball(n,(.05,.03,.04)),clay('#FFFFFF'),F.H)            # a grain of rice on the cheek
def more_piang(p,on,w,mood):
    B=F.B; c=clay('#FFFDF6',.6); put(patch([(-.46,-1.16),(0,-1.12),(.46,-1.16),(.62,-1.6),(.5,-2.05),(0,-2.24),(-.5,-2.05),(-.62,-1.6)],.06,.09,on),c,B)
    for x,z,r in ((0,-1.62,.19),(.11,-1.55,.14)): put(ball(on(x-.05,z,.05),(r,.07,r*.86)),clay('#D9722B',.4),B)
    put(tube([on(.1,-1.72,.08),on(.3,-1.92,.08)],[.06,.045],8),clay('#FFF1DC'),B)
    for q in ((.3,-1.97),(.36,-1.9)): put(ball(on(*q,.08),(.06,.05,.06)),clay('#FFF1DC'),B)
    put(tube([V((-.44,-.2,-1.06)),V((-.6,.1,-1.0))],[.05,.05],8),c,B); put(tube([V((.44,-.2,-1.06)),V((.6,.1,-1.0))],[.05,.05],8),c,B)
def do_jojo(p):
    L=[cap(GIRL,.12)]; fringe(L,[(-8,-52,18),(2,-28,28),(12,-2,30),(22,24,27),(32,52,18)])
    for s in (-1,1): L.append(lock([(s*70,46,.06),(s*88,4,.15),(s*86,-38,.16),(s*74,-66,.14)],[.18,.22,.2,.1]))
    tailhair(L,p)
    for s in (-1,1): tail([at(s*80,-10,.1),at(s*84,-44,.16),V((s*.86,-.1,-1.3)),V((s*.78,-.26,-1.75)),V((s*.86,-.3,-1.95))],[.2,.21,.19,.12,.02],p,.62,30,'#8FD8FF')
    m=clay('#FFFFFF',.35); pink=clay('#FF5D8F',.35); 
    arc=[V((1.2*sin(rad(a)),.0,.1+1.2*cos(rad(a)))) for a in range(-86,87,8)]; put(tube(arc,.075,44,.7),m,F.H)
    for s in (-1,1): put(ball(V((s*1.2,-.02,.04)),(.17,.3,.32)),pink,F.H); put(ball(V((s*1.32,-.04,.04)),(.08,.19,.2)),m,F.H)
    for s,a in ((-1,-36),(1,36)): q=V((1.2*sin(rad(a)),-.02,.12+1.2*cos(rad(a)))); put(tube([q+V((-s*.12,0,-.03)),q+V((s*.1,-.02,.34)),q+V((s*.2,0,-.05))],[.12,.03,.12],14),pink,F.H)
def phone(q,mood):
    B=F.B; M=Matrix.LocRotScale(q+V((0,-.14,.34)),Euler((rad(-8),rad(-10),rad(12))),V((1,1,1)))
    put(move(slab([(-.27,-.46),(.27,-.46),(.27,.46),(-.27,.46)],.09,.04),M),clay('#FF8FB8',.35),B)
    for x,z in ((-.13,.3),(-.13,.14),(.02,.3)): put(move(ball((x,-.055,z),(.06,.03,.06)),M),mat('#20202B',.08,coat=1,bump=0),B)
    put(move(slab(starpoly(.13),.04,.01),M@Matrix.Translation((.05,-.06,-.16))),clay('#FFE28A',.35),B)
def more_jojo(p,on,w,mood):
    B=F.B
    k=on(0,-1.24,.1)
    for s in (-1,1): put(ball(k+V((s*.17,0,.0)),(.17,.09,.12),(0,s*-16,0)),clay('#FF5D8F'),B); put(tube([k,k+V((s*.09,.02,-.2)),k+V((s*.15,.03,-.36))],[.04,.06,.03],10,.5),clay('#FF5D8F'),B)
    put(ball(k+V((0,-.04,0)),(.07,.06,.075)),clay('#FFFFFF'),B)
def do_master(p):
    L=[cap([(0,46),(35,42),(60,24),(80,2),(100,-8),(130,-28),(180,-36)],.1)]
    for s in (-1,1): L.append(lock([(s*6,48,.05),(s*20,70,.16),(s*10,86,.18)],[.16,.18,.12])); L.append(lock([(s*44,38,.05),(s*60,58,.14),(s*20,84,.18)],[.15,.18,.1]))
    q=at(0,88,.2); L.append(ball(q+V((0,.05,.16)),(.3,.28,.3))); tailhair(L,p); put(torus(q+V((0,.05,-.02)),.24,.07),GOLD(),F.H); put(tube([q+V((-.5,-.05,.1)),q+V((.5,-.05,.2))],[.035,.035],8),GOLD(),F.H); put(ball(q+V((.54,-.05,.21)),.075),RUBY(),F.H)
    stache(p,.3,.1,-.05); bd=clay(p['hair'],.55)
    put(melt([tube([surf(x,-.62,.03),surf(x*.9,-.78,.08)+V((0,-.06,-.02)),V((x*.6,-.86,-1.2)),V((x*.2+.03,-.86,-1.55))],[.13,.15,.12,.02],20) for x in (-.24,-.08,.08,.24)]+[tube([surf(s*.68,-.3,.0),surf(s*.52,-.56,.05),surf(s*.26,-.72,.08)],[.05,.12,.14],14) for s in (-1,1)],None,None,.03,5,keep=True),bd,F.H)
def more_master(p,on,w,mood): godbody(p,on,w)
def wokspoon(q,mood):
    B=F.B; m=mat('#C9CFDA',.2,.85,bump=0); put(tube([q+V((0,-.02,-.5)),q+V((.02,-.05,.75))],[.055,.05],12),clay('#6B3A1E',.5),B); put(tube([q+V((.02,-.05,.75)),q+V((.03,-.08,1.0))],[.04,.05],8),m,B); c=q+V((.03,-.08,1.2)); put(ball(c+V((0,.05,0)),(.3,.16,.28)),m,B); put(move(torus((0,0,0),1,.09,(90,0,0)),Matrix.LocRotScale(c+V((0,-.06,0)),Euler((0,0,0)),V((.28,.5,.26)))),m,B); put(ball(c+V((0,-.03,-.01)),(.245,.075,.225)),mat('#8C93A3',.22,.8,bump=0),B)
def do_kopi(p):
    L=[cap(MALE,.09)]
    for s in (-1,1): L.append(lock([(s*4,54,.05),(s*24,62,.14),(s*60,46,.1),(s*82,14,.05)],[.14,.18,.16,.06]))
    tailhair(L,p,4); stache(p,.36,.105,.08); M=hatM(p,z=.02,k=1.22,tilt=(-8,6,0)); crown(p,M); 
def cup(q,mood):
    B=F.B; c=q+V((0,-.2,.18)); w=clay('#FFFDF6',.25); put(move(lathe([(.02,-.24),(.2,-.24),(.24,-.18),(.32,.12),(.34,.2),(.3,.2),(.27,.12),(.02,.1)]),Matrix.Translation(c)),w,B)
    put(torus(c+V((0,0,.05)),.315,.022),clay('#1E8F63'),B); put(torus(c+V((0,0,-.03)),.29,.016),clay('#1E8F63'),B); put(move(lathe([(.02,.0),(.285,.0),(.285,.02),(.02,.02)]),Matrix.Translation(c+V((0,0,.13)))),clay('#4A2413',.2),B)
    put(move(torus((0,0,0),.12,.035,(90,0,0)),Matrix.Translation(c+V((.4,0,.0)))),w,B); put(move(lathe([(.02,0),(.4,.02),(.48,.07),(.46,.1),(.02,.05)]),Matrix.Translation(c+V((0,0,-.3)))),w,B)
def cape(c,fur='#FFF6E6'):
    B=F.B
    for s in (-1,1): put(tube([V((s*.3,.12,-1.08)),V((s*.78,.1,-1.28)),V((s*1.06,.12,-1.8)),V((s*1.16,.14,-2.5))],[.2,.3,.34,.36],22,.6),clay(c),B)
    f=clay(fur,.8); put(melt([ball((.56*cos(a),-.02+.46*sin(a),-1.1+.03*(i%2)),(.17,.17,.15)) for i,a in enumerate([2*pi*i/18 for i in range(18)])],None,None,.03,3,keep=True),f,B)
def more_kopi(p,on,w,mood):
    B=F.B; cape('#B3202C'); 
    for a in range(-60,61,30): q=V((.6*sin(rad(a)),-.62*cos(rad(a)),-1.12)); put(ball(q,(.035,.03,.05)),clay('#3A2418'),B)
    for z in (-1.5,-1.76,-2.02): put(ball(on(0,z,.02),(.055,.035,.055)),GOLD(),B)
    b=on(.0,-1.3,.1); put(ball(b,(.13,.07,.13)),GOLD(),B); put(ball(b+V((-.03,-.05,0)),(.045,.03,.075),(0,24,0)),clay('#4A2413',.3),B); put(ball(b+V((.035,-.05,0)),(.045,.03,.075),(0,24,0)),clay('#4A2413',.3),B)
def do_sambal(p):
    L=[cap(GIRL,.12)]; swept(L)
    for s in (-1,1): L.append(lock([(s*70,44,.06),(s*88,2,.16),(s*86,-40,.17),(s*70,-64,.1)],[.18,.23,.22,.08]))
    tailhair(L,p); M=hatM(p,z=-.02,k=1.25,tilt=(-8,0,0)); ringband(M,r=.42)
    for a,h,t in ((-74,.36,-1),(-38,.5,-1),(0,.62,1),(38,.5,1),(74,.36,1)):
        b=rad(a); q=V((.4*sin(b),-.38*cos(b)+.02,.1)); o=sin(b)*.26
        put(move(tube([q,q+V((o*.5,-.05,h*.3)),q+V((o*1.05,-.05,h*.68)),q+V((o*1.1+t*.05,-.02,h*.95)),q+V((o*1.0+t*.17,.0,h*1.12))],[.1,.145,.115,.06,.012],22),M),mat('#E0241E',.16,coat=1,bump=0),F.H)
        put(move(ball(q+V((0,-.01,.0)),(.13,.12,.08)),M),clay('#3E9A4B',.4),F.H)
    put(move(ball((0,-.46,.02),(.09,.05,.1)),M),mat('#1FA67A',.12,coat=1,bump=0),F.H)
    for s in (-1,1): q=surf(s*1.02,-.32); put(ball(q+V((s*.03,-.03,-.06)),.07),GOLD(),F.H); put(tube([q+V((s*.03,-.03,-.1)),q+V((s*.05,-.04,-.26)),q+V((s*.02,-.04,-.42))],[.05,.075,.01],12),mat('#E0241E',.16,coat=1,bump=0),F.H)
def more_sambal(p,on,w,mood):
    B=F.B
    put(torus((0,-.02,-1.04),.42,.05,(14,0,0),(1,.86,1)),GOLD(),B)
    for i,x in enumerate((-.3,-.15,0,.15,.3)): q=on(x,-1.24-.1*(1-abs(x)/.3),.05); put(ball(q,(.06,.045,.075)),RUBY() if i%2==0 else GOLD(),B)
    for s in (-1,1): petal(V((s*.52*w,-.16,-1.16)),V((s*.5,-.05,.12)),.17,clay('#FF8A1F',.4),B,.07); petal(V((s*.5*w,-.2,-1.22)),V((s*.52,-.05,-.12)),.16,clay('#FFC93A',.4),B,.06)
def fan(q,mood):
    B=F.B; c=q+V((-.02,-.12,.08))
    for i in range(9):
        a=rad(-64+16*i); d=V((sin(a),0,cos(a))); put(tube([c,c+d*.32,c+d*.68,c+d*.74],[.03,.09,.135,.03],8,.22),clay('#E5342B' if i%2 else '#FFB21E',.45),B)
    put(ball(c,.07),GOLD(),B)
def do_dato(p):
    L=[cap(MALE,.1)]
    for a0,a1,e in [(-30,-66,34),(-20,-40,48),(-8,-12,56),(6,18,56),(20,48,48),(32,70,34)]: L.append(lock([(a0,46,.06),(lerp(a0,a1,.5),62,.18),(a1,e+16,.12)],[.13,.17,.08]))
    tailhair(L,p,4); G=GOLD(); dk=mat('#2A1D2E',.05,coat=1,bump=0)
    if p['shades']:
        for s in (-1,1): q=surf(s*.38,-.0,.12); put(ball(q,(.29,.07,.22),(4,0,s*18)),dk,F.H); put(torus(q,1,.13,(94,0,s*18),(.29,.22,.35)),G,F.H) if 0 else put(move(torus((0,0,0),1,.12),Matrix.LocRotScale(q,Euler((rad(92),0,rad(s*18))),V((.29,.22,.3)))),G,F.H); put(tube([surf(s*.66,.02,.1),at(s*66,3,.07)],.03,8),G,F.H)
        put(tube([surf(-.12,.03,.12),surf(0,.06,.13),surf(.12,.03,.12)],.03,8),G,F.H)
def more_dato(p,on,w,mood):
    B=F.B; G=GOLD(); lap=clay('#C88A12',.5)
    put(patch([(-.2,-1.14),(0,-1.1),(.2,-1.14),(.2,-1.6),(0,-2.0),(-.2,-1.6)],.03,.05,on),clay('#FFFDF6'),B); put(patch([(-.05,-1.18),(.05,-1.18),(.04,-1.28),(.1,-1.66),(0,-1.8),(-.1,-1.66),(-.04,-1.28)],.08,.06,on),clay('#C81E26'),B)
    for s in (-1,1): put(patch([(s*.16,-1.1),(s*.44,-1.06),(s*.52,-1.34),(s*.36,-1.4),(s*.42,-1.5),(s*.06,-2.0)][::s],.07,.07,on),lap,B)
    pts=[on(x,z,.12) for x,z in ((-.48,-1.12),(-.42,-1.4),(-.22,-1.62),(0,-1.7),(.22,-1.62),(.42,-1.4),(.48,-1.12))]; L=smooth_path(pts,26)
    for i,q in enumerate(L): put(torus(q,.055,.022,(90 if i%2 else 20,0,i*14)),G,B)
    coin(tilted(on(0,-1.84,.16),(0,0,0)),1.1,B)
def notes(q,mood):
    B=F.B
    for i in range(5): a=-34+17*i; M=Matrix.LocRotScale(q+V((0,-.1-.012*i,.02)),Euler((0,rad(a),0)),V((1,1,1))); put(move(slab([(-.15,.1),(.15,.1),(.15,.72),(-.15,.72)],.022,.006),M),clay('#7CC98F' if i%2 else '#F29A86',.55),B); put(move(ball((0,-.014,.5),(.08,.012,.08)),M),clay('#FFF6E0'),B)
UP={1:[(1.3,-.26,-1.55),(1.28,-.5,-.98)]}; UPL={-1:[(-1.3,-.26,-1.55),(-1.28,-.5,-.98)]}
def every(d,**k): return {m:{**d,**k.get(m,{})} for m in ('joy','ok','wait','mad')}
G={
'piang':P(sex='m',skin='#F2B487',hair='#2B2025',do=do_piang,more=more_piang,shirt='#FF9A2E',wide=1.42,chub=1.17,rosy='#F2553F',hold={1:lambda q,m:spoon(q),-1:lambda q,m:fork(q)},poses=every({**UP,**UPL})),
'jojo':P(sex='f',skin='#F8C9A4',hair='#F27BB0',brow='#B8527F',do=do_jojo,more=more_jojo,shirt='#A98BE8',zip=None,collar=True,wide=1.0,hold={1:phone},poses=every(UP)),
'master':P(sex='m',skin='#D99A6C',hair='#EDEAF0',brow='#D9D5DD',browW=.085,do=do_master,more=more_master,shirt='#2A2430',wide=1.24,chub=1.02,hold={1:wokspoon},poses=every(UP),god=dict(iris='#FF7A1E',c='#C4242E',wing='flame',base='#2A2430',gem='#FF7A1E')),
'kopi':P(sex='m',skin='#9A6240',hair='#2A1A16',do=do_kopi,more=more_kopi,shirt='#6B3E26',wide=1.22,chub=1.08,rosy='#C2503E',hold={1:cup},poses=every({1:[(1.24,-.36,-1.72),(1.02,-.86,-1.3)]})),
'sambal':P(sex='f',skin='#E2A273',hair='#5A1A1C',brow='#5A1A1C',do=do_sambal,more=more_sambal,shirt='#D8202A',wide=1.08,rosy='#F2453F',hold={1:fan},poses=every({1:[(1.12,-.3,-1.6),(1.12,-.62,-1.12)]})),
'dato':P(sex='m',skin='#EDB48A',hair='#1E181C',do=do_dato,more=more_dato,shirt='#F2B32E',wide=1.4,chub=1.14,shades=True,hold={1:notes},poses=every(UP)),
}
for v in G.values(): v.setdefault('god',{'iris':'#F2A21C'})
SIZE=4.1
def boss(name,mood,out,px,samples):
    fresh(px,px,samples,('#9A7480','#FFF6EC',.62),True); area((-3.6,-5,4.6),(0,0,-.2),2.6,330,'#FFEFD8'); area((4.6,-4.2,.6),(0,0,-.2),4,95,'#FFDCC8'); area((2.6,3.6,3.6),(0,0,-.2),2.4,260,'#FFC4A0'); area((-3.5,3.2,1.5),(0,0,-.2),2.4,170,'#FFB7C4')
    p=dict(G[name]); p['mood']={2:FACES[mood]}; root=empty((0,0,0)); H=empty(to=root); B=empty(to=root); F.H,F.B=H,B; F.uneven=False
    head(p); p['do'](p); face(p,2); lips(FACES[mood][1]); dress(p,mood)
    yaw,tilt,nod={'joy':(7,6,-4),'ok':(8,4,1),'wait':(10,8,4),'mad':(6,-4,7)}[mood]; H.rotation_euler=Euler((rad(nod),rad(-tilt),rad(yaw)),'YXZ'); B.rotation_euler=(0,0,rad(yaw*.4))
    camera((0,0,.12),18,4,0,SIZE); done(os.path.join(out,f'boss-{name}-{mood}.png')); print('DONE',name,mood,flush=True)
if sys.argv[0].endswith('bosses.py'):
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in (sys.argv[4:] or [f'{g}:{m}' for g in G for m in FACES]):
        a,_,m=n.partition(':'); t=time.time()
        try: boss(a,m or 'ok',sys.argv[1],int(sys.argv[2]),int(sys.argv[3])); print(round(time.time()-t,1),flush=True)
        except Exception as e: import traceback; traceback.print_exc()
