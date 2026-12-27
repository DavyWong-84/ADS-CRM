import re
R='/tmp/claude-0/s/131350770848/scratchpad/clay/'
def ed(f,pairs):
    s=open(R+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(R+f,'w').write(s)
# ---- colours: B blue, A purple, red kept free
ed('clay.py',[
("clay('#F0A21E'),H)\ndef toque","clay('#3F86D6'),H)\ndef toque"),
("clay('#C4242E'),H)","clay('#7B4CC0'),H)"),
("'#B21E2B',p['god']['base']]","'#6A3FB0',p['god']['base']]"),
("sc=clay('#F0A21E') if g==2 else clay('#FFC93A')","sc=clay('#3F86D6') if g==2 else clay('#F1E6FF')"),
("clay('#F0A21E',.35) if g==2 else GOLD()","clay('#3F86D6',.35) if g==2 else GOLD()"),
("    if g==0:\n        ring(.4,-1.03,clay(p['tee2']),.06)\n","""    if g==0 and not p.get('kebaya'):
        ring(.4,-1.03,clay(p['tee2']),.06)
    if g==0 and p.get('kebaya'):
        lace=clay('#FFF3DF'); put(patch([(-.24,-1.08),(0,-1.04),(.24,-1.08),(.1,-1.42),(0,-1.6),(-.1,-1.42)],.02,.05,on),clay(p['skin']),B)
        for s in (-1,1):
            line=[on(s*.34,-1.02,.03),on(s*.24,-1.22,.04),on(s*.1,-1.46,.04),on(s*.02,-1.7,.04),on(s*.03,-2.1,.04)]; put(tube(line,.045,20,.6),lace,B)
            for i,v in enumerate(smooth_path(line,11)): put(ball(v+V((s*.035,-.01,0)),(.045,.028,.045)),lace,B)
        for z in (-1.62,-1.86): put(ball(on(0,z,.07),(.06,.03,.06)),GOLD(),B)
"""),
])
# ---- the three new people
ed('people.py',[
("P=dict\nPEOPLE={",'''def do_ani(p,g):
    L=[cap(GIRL,.12)]; swept(L,-4,(.15,.21,.19,.1),-6); t=at(0,90,0)
    for s in (-1,1): L.append(lock([(s*72,30,.06),(s*88,2,.1),(s*100,-24,.08)],[.14,.15,.08]))
    if g<4: q=at(112,2,.3); L+=[ball(q,(.36,.34,.36)),ball(at(140,-8,.1),(.4,.3,.3))]
    if g==0: L+=[lock([(-14,58,.08),(-20,36,.15),(-10,18,.1)],[.055,.05,.015]),tube([t+V((.05,0,.08)),t+V((.12,0,.26)),t+V((.32,0,.3))],[.07,.055,.02])]
    if g==4:
        L+=[ball(t+V((0,.12,.14)),(.46,.38,.26))]
        for s in (-1,1): L.append(ball(at(s*104,8,.22),(.32,.32,.36)))
    tailhair(L,p)
    if g<4: q=at(80,22,.26); flower(q,q+V((0,-.35,0)),1.25,'#EE5468'); put(tube([q+V((0,-.06,0)),q+V((.05,-.3,.05))],[.025,.03],8),clay('#FFD25A'),F.H)
    else:
        for s in (-1,1): q=at(s*76,34,.3); flower(q,q+V((0,-.4,0)),1.05,'#F7A6E4'); put(tube([q+V((s*.06,-.05,-.08)),q+V((s*.12,-.08,-.42))],[.03,.03],8),GOLD(),F.H); put(ball(q+V((s*.12,-.08,-.5)),(.06,.06,.09)),mat('#8E3FD0',.12,coat=1,bump=0),F.H)
        topcrown(p,.14,1)
    pearl(p,g,'#F6B73C') if g<4 else None
    hat(p,g,.05)
def do_din(p,g):
    L=[cap([(0,52),(40,46),(62,28),(80,4),(100,-6),(130,-26),(180,-34)],.09)]
    for s in (-1,1): L.append(lock([(s*74,44,.03),(s*83,12,.06),(s*83,-20,.05)],[.11,.11,.07]))
    if g<4:
        for i,(a,e) in enumerate(((-44,56),(-22,60),(0,62),(22,60),(44,56),(-30,76),(0,80),(30,76))): q=at(a,e,.0); L.append(tube([q,q+V((.02,-.05,.14)),q+V((.09,-.04,.24 if g==0 else .2))],[.17,.13,.04],10))
    tailhair(L,p,4,.028)
    chin=[tube([surf(s*.3,-.62,.02),surf(s*.16,-.76,.03),surf(0,-.8,.02)],[.05,.1,.12],14,.8) for s in (-1,1)]
    if g>0: chin+=[lock([(s*82,-20,.02),(s*70,-46,.03),(s*44,-62,.03)],[.07,.075,.06],.6) for s in (-1,1)]
    if g==4: b=surf(0,-.76); chin.append(tube([b,b+V((0,-.08,-.2)),b+V((.03,-.08,-.42))],[.2,.15,.015],14,.8))
    tailhair(chin,p,5,.024); stache(p,.27,.085,.03 if g==4 else 0)
    if g==4:
        fur,wh,bk=clay('#F08A24'),clay('#FFF1DC'),clay('#2A2024')
        for s in (-1,1): q=at(s*52,50,.34); put(ball(q,(.23,.11,.23),(0,s*22,s*24)),fur,F.H); put(ball(q+V((s*-.01,-.075,-.02)),(.14,.07,.14),(0,s*22,s*24)),wh,F.H); put(ball(q+V((s*.07,.03,.12)),(.13,.1,.1),(0,s*22,s*24)),bk,F.H)
        topcrown(p,.02,1.2)
    hat(p,g,.05)
def do_rong(p,g):
    L=[cap([(0,58),(40,50),(64,30),(82,4),(100,-6),(130,-28),(180,-36)],.09)]
    for s in (-1,1): L.append(lock([(s*72,42,.03),(s*83,12,.06),(s*82,-10,.04)],[.12,.12,.05]))
    if g<4:
        for a,e,b in ((-30,60,-52),(-10,64,-20),(12,64,14),(32,60,46)): L.append(lock([(a,80,.06),(lerp(a,b,.5),66,.14),(b,e-14,.08)],[.15,.16,.06]))
        t=at(0,90,.04); L+=[tube([t,t+V((-.03,-.04,.2)),t+V((-.2,-.04,.3))],[.1,.075,.02],12),tube([t,t+V((.06,-.04,.2)),t+V((.2,-.04,.24))],[.1,.07,.02],12)]
    else:
        swept(L,0,(.13,.18,.16,.08),12); t=at(0,90,0); L.append(ball(t+V((0,.06,.06)),(.34,.32,.2)))
    tailhair(L,p,6)
    put(tube([surf(-.34,-.83,-.01),surf(0,-.9,.02),surf(.34,-.83,-.01)],[.03,.055,.03],14),mat(p['skin'],.5,sss=.22,bump=.035),F.H)
    if g<4: put(ball(surf(.4,-.4,.01),(.035,.025,.055),(0,30,0)),clay('#FFFDF4',.4),F.H)      # a grain of rice on the cheek
    if g==4: topcrown(p,.16,1.1)
    hat(p,g,.06)
P=dict
PEOPLE={'''),
])
s=open(R+'people.py').read()
def line(i,new):
    global s; s,n=re.subn(r"(?m)^%d:P\(name=.*$"%i,lambda m:new,s); assert n==1,i
line(3,"3:P(name='Kak Ani',sex='f',skin='#C98C5E',hair='#2B1D20',brow='#3A2524',tee='#D98CB3',tee2='#B96A95',do=do_ani,top=1.02,kebaya=1,rosy='#D8553F',nose='#C07F52',mood={2:('shut','open'),3:('proud','grin')}),")
line(10,"10:P(name='Abang Din',sex='m',skin='#B8794B',hair='#241A1C',brow='#241A1C',tee='#8DB7A0',tee2='#6C9A82',do=do_din,top=1.0,wide=1.16,browW=.075,rosy='#C9483A',nose='#AE6F43',mood={1:('round','open'),2:('shut','open'),3:('proud','grin')}),")
line(11,"11:P(name='肥荣',sex='m',skin='#FBCFA8',hair='#2F2527',tee='#F0C36A',tee2='#D0A24A',do=do_rong,top=1.0,wide=1.24,chub=1.13,mood={1:('round','open'),2:('shut','open'),3:('wink','grin')}),")
for i,n in ((1,'阿May'),(4,'老林'),(5,'莲姐'),(6,'阿Boy'),(7,'美玲'),(8,'Raju'),(9,'小美')):
    s,k=re.subn(r"(?m)^(%d:P\(name=)'[^']*'"%i,lambda m:m.group(1)+"'"+n+"'",s); assert k==1,i
def rep(a,b):
    global s; assert s.count(a)==1,a; s=s.replace(a,b)
rep("base='#2B2029',c='#D3222B',gem='#D8202A',head='flame'","base='#2B2029',c='#F2701C',gem='#F2701C',head='flame'")
rep("base='#C81E26',c='#8E1018',gem='#D8202A',head='fortune'","base='#E9A71F',c='#7A3414',gem='#2FB08C',head='fortune'")
rep("base='#B31217',c='#F58A1F',gem='#1F9E93',head='phoenix',wing='feather',feather=('#D8202A','#FFB21E')","base='#0F7F80',c='#F58A1F',gem='#F2701C',head='phoenix',wing='feather',feather=('#F0681E','#FFC63A')")
s,k=re.subn(r"(?m)^10:P\(t='鹤仙'.*$",lambda m:"10:P(t='虎王',base='#26232A',c='#F08A24',gem='#F2A21C',head='tanjak',wing='tiger',iris='#F2B21C',mark='#F08A24'),",s); assert k==1
s,k=re.subn(r"(?m)^11:P\(t='月神'.*$",lambda m:"11:P(t='食神',base='#F7FAFF',c='#2F6BC4',gem='#2F6BC4',head='bowl',wing='bun',iris='#4F9BF0',mark='#2F6BC4')}",s); assert k==1
open(R+'people.py','w').write(s)
# ---- headpieces and shoulders
ed('gods.py',[
("    if kind=='lion':\n        crown(p,M)\n","""    if kind=='lion':
        crown(p,M)
    if kind=='tanjak':
        cl,G=clay('#2B2530',.5),GOLD(); songket=clay('#F08A24',.45)
        put(move(lathe([(.5,-.12),(.55,-.04),(.56,.1),(.5,.24),(.3,.3)]),M),cl,H)
        for z,r in ((-.1,.525),(.17,.55)): put(move(torus((0,0,z),r,.026,(7 if z>0 else 0,0,0)),M),G,H)
        for i in range(9):
            a=rad(-100+25*i); put(move(slab([(0,.075),(.05,0),(0,-.075),(-.05,0)],.03,.006),M@tilted((.57*sin(a),-.57*cos(a),.03),(0,0,math.degrees(a)))),G if i%2 else songket,H)
        for dx,dy,k2,m,rot in ((.3,.02,.86,cl,16),(.1,-.12,1.12,songket,-4),(-.12,-.02,.74,cl,-22)):      # the folded peaks of the cloth
            o=[(-.2,.0),(.2,.0),(.27,.3),(.2,.62),(.06,.98),(-.06,.66),(-.2,.34)]; N=M@tilted((dx,dy-.3,.14),(10,rot,0))@Matrix.Scale(k2,4)
            put(move(slab(o,.09,.03),N),m,H); put(move(tube([(x,-.055,z) for x,z in o[1:]],.022,30),N),G,H)
        put(move(ball((0,-.57,.05),(.12,.05,.13)),M),G,H); put(move(ball((0,-.61,.05),(.075,.04,.085)),M),mat('#F2A21C',.1,coat=1,bump=0),H)
    if kind=='bowl':
        w,bl,G=clay('#FBFDFF',.25),clay('#2F6BC4',.3),GOLD()
        put(move(lathe([(.2,-.1),(.24,-.04),(.23,.0),(.4,.12),(.5,.3),(.53,.44),(.49,.44),(.44,.34)]),M),w,H)
        put(move(torus((0,0,.44),.515,.032),M),G,H); put(move(torus((0,0,-.06),.235,.03),M),G,H); put(move(torus((0,0,.35),.512,.014),M),bl,H)
        for i in range(12):
            a=rad(30*i); n=V((sin(a),-cos(a),0)); q=n*.462+V((0,0,.2)); put(move(torus((0,0,0),.055,.017,(62,0,math.degrees(a)),(1,1,1)),M@Matrix.Translation(q)),bl,H)
        import random; R=random.Random(4); rice=[ball((0,0,.44),(.45,.45,.2))]
        for i in range(90):
            a=R.uniform(0,2*pi); e=R.uniform(.12,1.5); q=V((.44*cos(a)*cos(e),.44*sin(a)*cos(e),.47+.2*sin(e))); rice.append(ball(q,(.028,.028,.05),(R.uniform(0,180),R.uniform(0,180),0),10))
        put([move(x,M) for x in rice],clay('#FFFEF8',.35),H)
        for dx in (0,.1): put(move(tube([(.12+dx,-.1,.5),(.62+dx*1.2,.06,1.12)],[.02,.036],10),M),G,H); put(move(ball((.62+dx*1.2,.06,1.12),.045),M),bl,H)
        put(move(ball((-.17,-.2,.63),(.15,.13,.075)),M),clay('#FFFDF6',.3),H); put(move(ball((-.17,-.23,.68),(.085,.08,.06)),M),clay('#FFB21E',.2),H)      # a fried egg
"""),
("        if kind=='fur':\n            for j in range(5):","""        if kind=='tiger':
            for j in range(5): a=rad(-44+j*30); d=V((s*cos(a)*.46,-.04,sin(a)*.3)); leaf(q+V((s*-.12,-.08+.03*j,0)),d,.14,None,B,.09,(clay('#F08A24'),clay('#2A2024') if j%2 else clay('#FFF1DC'),.56))
        if kind=='bun':
            wh=clay('#FFFDF7',.5); c0=q+V((s*.12,-.04,.03)); put(melt([ball(c0,(.3,.28,.21)),tube([c0+V((0,0,.1)),c0+V((.0,-.01,.27))],[.13,.03],10)],None,None,.02,3,keep=True),wh,B)
            for i in range(9): a=2*pi*i/9; put(tube([c0+V((.05*cos(a),.05*sin(a),.235)),c0+V((.17*cos(a+.35),.16*sin(a+.35),.17)),c0+V((.27*cos(a+.6),.25*sin(a+.6),.07))],[.012,.026,.008],10),clay('#F3E6D2'),B)
            put(torus(c0+V((0,0,-.13)),1,.09,(0,s*-14,0),(.32,.3,.4)),GOLD(),B)
        if kind=='fur':
            for j in range(5):"""),
("    if t['wing']=='fur': put(melt([ball((.5*cos(a)","    if t['wing'] in('fur','tiger'): put(melt([ball((.5*cos(a)"),
("None,None,.03,3,keep=True),clay('#F6C56E'),B)","None,None,.03,3,keep=True),clay('#F6C56E' if t['wing']=='fur' else '#F39A3C'),B)"),
("if t['wing']!='fur' else .2)","if t['wing'] not in('fur','tiger') else .2)"),
])
s=open(R+'gods.py').read(); s=s.replace("clay('#C81E26'),H); put(move(slab","clay('#7A3414'),H); put(move(slab"); s=s.replace("dip=(clay('#E23A1C',.35),clay('#FF9A1E',.3),.5)","dip=(clay('#EE5A1A',.35),clay('#FFB02A',.3),.5)"); s=s.replace("(clay('#D8202A',.4),clay('#FFA21E',.35),.52)","(clay('#F0681E',.4),clay('#FFC63A',.35),.52)"); open(R+'gods.py','w').write(s)
