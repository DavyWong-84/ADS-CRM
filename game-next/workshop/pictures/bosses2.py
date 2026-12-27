# Six more big customers. python bosses2.py <outdir> <px> <samples> [name[:mood] …]
import sys; _b=open('/tmp/claude-0/s/131350770848/scratchpad/key/bosses.py').read(); exec(_b[:_b.index("if sys.argv[0].endswith('bosses.py')")])
# ---- 棋王: thin grey hair, long beard tip, singlet with an open shirt, a round chess piece in his hand
def do_chess(p):
    L=[cap([(0,64),(40,52),(66,26),(82,0),(100,-10),(130,-28),(180,-36)],.06)]
    for s in (-1,1):
        for a,e,r in [(78,18,.12),(86,6,.14),(94,20,.16),(100,-2,.17),(114,12,.19),(120,-12,.19),(134,12,.21),(150,-6,.22)]: L.append(ball(at(s*a,e,-.01),r))
    tailhair(L,p,7); glass(.27,'#4A3328'); stache(p,.26,.075,.0); put(melt([tube([surf(0,-.7,.04),V((0,-.92,-1.0)),V((.03,-.94,-1.24))],[.12,.09,.015],18),ball(surf(0,-.72,.03),(.13,.09,.09))],None,None,.03,4,keep=True),clay(p['hair'],.6),F.H)
def more_chess(p,on,w,mood):
    B=F.B; c=clay('#7FA7A0',.7)
    for s in (-1,1): put(patch([(s*.2,-1.08),(s*.5,-1.04),(s*.7,-1.28),(s*.74,-2.3),(s*.34,-2.3),(s*.3,-1.6)][::s],.06,.08,on),c,B)
def piece(q,mood):
    B=F.B; c=q+V((0,-.2,.12)); M=Matrix.LocRotScale(c,Euler((rad(84),0,rad(-8))),V((1,1,1)))
    put(move(lathe([(.02,-.1),(.3,-.1),(.36,-.04),(.36,.05),(.3,.1),(.02,.1)]),M),clay('#F0CF98',.45),B); put(move(torus((0,0,.1),.24,.018),M),clay('#C4242E',.5),B)
    for a,b in (((-.1,.02),(.1,.02)),((-.1,-.05),(.1,-.05)),((0,.1),(0,-.12)),((-.07,.09),(-.1,.05)),((.07,.09),(.1,.05))): put(move(tube([V((a[0],a[1],.115)),V((b[0],b[1],.115))],[.017,.017],6),M),clay('#C4242E',.5),B)
# ---- 包租婆: big round perm, cat-eye glasses, flowered dress, jade, a ring full of keys
def do_landlady(p):
    L=[cap([(0,46),(50,32),(74,0),(180,-30)],.14)]+curls(p,3,.29,-30,.12,5,46); tailhair(L,p,3,.028)
    m=clay('#E5342B',.25)
    for s in (-1,1): put(torus(surf(s*.4,-.02,.1),.28,.045,(90,0,s*18)),m,F.H); put(ball(surf(s*.72,.2,.1),(.1,.045,.06),(0,s*-32,0)),m,F.H); put(tube([surf(s*.68,.06,.09),at(s*66,4,.07)],.025,8),m,F.H)
    put(tube([surf(-.13,.02,.1),surf(0,.05,.1),surf(.13,.02,.1)],.032,8),m,F.H); studs('#1FA67A',.1)
def more_landlady(p,on,w,mood):
    B=F.B; j=mat('#2FBF86',.12,coat=1,bump=0)
    for a in range(-64,65,16): q=V((.52*sin(rad(a)),-.5*cos(rad(a))-.02,-1.1-.1*cos(rad(a)))); put(ball(q,.075),j,B)
def keys(q,mood):
    B=F.B; m=mat('#E2B24A',.2,.85,bump=0); s=mat('#C9CFDA',.2,.85,bump=0); c=q+V((0,-.16,.34)); put(torus(c,.27,.035,(84,0,8)),m,B)
    for i,a in enumerate((-155,-120,-88,-55,-22)):
        b=rad(a); r=c+V((.27*cos(b),-.03-.02*i,.27*sin(b))); d=V((cos(b)*.4,0,sin(b)-.35)).normalized(); k=m if i%2 else s
        put(torus(r+d*.1,.085,.035,(88,0,0)),k,B); put(tube([r+d*.17,r+d*.5],[.034,.034],8),k,B); n=V((d.z,0,-d.x))
        for t in (.38,.47): put(tube([r+d*t,r+d*t+n*.1],[.03,.03],6),k,B)
# ---- 包工头: yellow helmet, orange vest with light bands, a towel round the neck, rolled plan
def do_foreman(p):
    L=[cap(MALE,.05)]; tailhair(L,p); stache(p,.3,.1,.02)
    m=mat('#FFC21E',.2,coat=1,bump=0); M=Matrix.LocRotScale(V((0,.06,.34)),Euler((rad(-9),0,0)),V((1,1,1)))
    put(move(cut(ball((0,0,0),(1.16,1.13,.98)),V((0,0,.02)),V((0,0,1))),M),m,F.H); put(move(lathe([(1.0,.0),(1.2,-.02),(1.32,-.05),(1.33,-.1),(1.2,-.08),(1.0,-.06)]),M),m,F.H); put(move(ball((0,-1.02,-.04),(.62,.42,.06),(8,0,0)),M),m,F.H)
    for x in (-.3,0,.3): put(move(tube([V((x,-1.05*cos(math.asin(x/1.16)) ,.18)),V((x*.9,-.72,.72)),V((x*.8,0,.99)),V((x*.8,.6,.8))],[.05,.075,.08,.06],20,.7),M),m,F.H)
    put(move(ball((0,-1.08,.3),(.17,.06,.15)),M),clay('#E5342B',.4),F.H)
def more_foreman(p,on,w,mood):
    B=F.B; o=clay('#FF7A1E',.55); y=clay('#F6F9C8',.35)
    for s in (-1,1):
        put(patch([(s*.1,-1.3),(s*.36,-1.08),(s*.62,-1.14),(s*.8,-1.5),(s*.84,-2.35),(s*.08,-2.35)][::s],.05,.08,on),o,B)
        put(patch([(s*.1,-1.78),(s*.8,-1.78),(s*.8,-1.94),(s*.1,-1.94)][::s],.1,.05,on),y,B); put(patch([(s*.42,-1.06),(s*.58,-1.08),(s*.62,-1.78),(s*.46,-1.78)][::s],.1,.05,on),y,B)
    t=clay('#FFFFFF',.85); put(tube([V((-.34,-.52,-1.62)),V((-.44,-.34,-1.12)),V((0,.36,-.98)),V((.44,-.34,-1.12)),V((.3,-.56,-1.78))],[.1,.13,.13,.13,.1],30,.55),t,B)
def plan(q,mood):
    B=F.B; m=clay('#5FA8E0',.6); d=V((.32,-.05,.95)).normalized(); a=q-d*.42+V((0,-.12,0)); b=q+d*.95+V((0,-.12,0)); put(tube([a,b],[.13,.13],16),m,B); put(tube([b-d*.02,b+d*.015],[.1,.1],8),clay('#FFFFFF',.7),B); put(torus(q+d*.55+V((0,-.12,0)),.135,.025,look_rot(d)),clay('#E5342B'),B)
# ---- Auntie Rosie: hair set in waves with a big rose, red lips, rose blouse, a folding fan of petals
def rose(c,k,to,col='#E5284B'):
    m=clay(col,.45); put(ball(c,(.1*k,.09*k,.1*k)),m,to)
    for r,n,z in ((.13,3,.1),(.22,5,.13),(.3,6,.15)):
        for i in range(n): a=2*pi*i/n+r*9; put(ball(c+V((cos(a)*r*k,.03*k+r*.18*k,sin(a)*r*k)),(z*k,.07*k,z*k),(0,-math.degrees(a),0)),m,to)
def do_rosie(p):
    L=[cap([(0,50),(40,38),(66,14),(84,-14),(110,-34),(180,-46)],.12)]
    for s in (-1,1): L.append(lock([(s*2,64,.06),(s*30,58,.17),(s*62,34,.17),(s*84,2,.16),(s*80,-30,.12)],[.13,.2,.2,.19,.08]))
    L+=[ball(at(s*a,e,.1),r) for s in (-1,1) for a,e,r in ((104,-22,.24),(128,-30,.26),(156,-32,.27),(92,-34,.18))]; tailhair(L,p,3,.02); rose(at(54,46,.3),1.25,F.H); 
    for a in (-40,200): q=at(54,46,.24); put(ball(q+V((cos(rad(a))*.42,.06,sin(rad(a))*.3)),(.2,.05,.1),(0,-a,0)),clay('#3E9A4B',.5),F.H)
    put(ball(surf(-.52,-.46,.0),(.032,.02,.032)),clay('#3A2418'),F.H); studs('#FFD25A',.1)
def more_rosie(p,on,w,mood):
    B=F.B; G=GOLD()
    for s in (-1,1): put(patch([(s*.02,-1.16),(s*.34,-1.04),(s*.44,-1.2),(s*.1,-2.3),(s*.0,-2.3)][::s],.07,.06,on),clay('#FFF1F4',.6),B)
    for z in (-1.42,-1.72,-2.02): put(ball(on(0,z,.09),(.07,.04,.07)),G,B)
def petals(q,mood):
    B=F.B; c=q+V((-.02,-.12,.08))
    for i in range(9): a=rad(-64+16*i); d=V((sin(a),0,cos(a))); put(tube([c,c+d*.32,c+d*.7,c+d*.78],[.03,.09,.13,.05],8,.22),clay('#FF7FA0' if i%2 else '#FFFFFF',.45),B)
    put(ball(c,.07),GOLD(),B)
# ---- 美食家: silver hair swept back, monocle, pointed moustache, bow tie, a notebook and a pen
def do_critic(p):
    L=[cap(MALE,.09)]
    for a0,a1,e in [(-34,-70,30),(-22,-46,44),(-8,-16,52),(8,20,52),(22,50,44),(34,72,30)]: L.append(lock([(a0,48,.05),(lerp(a0,a1,.5),64,.14),(a1,e+16,.1)],[.13,.16,.07]))
    tailhair(L,p,4); stache(p,.34,.075,.1); put(melt([ball(surf(0,-.72,.02),(.09,.07,.1)),tube([surf(0,-.78,.03),V((0,-.9,-1.0))],[.07,.012],10)],None,None,.03,4,keep=True),clay(p['hair'],.55),F.H)
    G=GOLD(); q=surf(.38,-.03,.1); put(torus(q,.29,.04,(90,0,18)),G,F.H); put(ball(q,(.27,.03,.27),(0,0,18)),mat('#DDF1FF',.03,coat=1,bump=0,alpha=.22) if 'alpha' in mat.__code__.co_varnames else mat('#FFFFFF',.03,coat=1,bump=0),F.H) if 0 else None
    put(tube([surf(.66,-.14,.12),surf(.62,-.6,.06),V((.5,-.6,-1.12))],[.014,.014],18),G,F.H)
def more_critic(p,on,w,mood):
    B=F.B; v=clay('#7A1F3A',.55)
    for s in (-1,1): put(patch([(s*.12,-1.14),(s*.46,-1.04),(s*.66,-1.3),(s*.7,-2.35),(s*.24,-2.35),(s*.3,-1.6)][::s],.05,.08,on),clay('#3E3560',.6),B); put(patch([(s*.04,-1.24),(s*.24,-1.14),(s*.3,-1.6),(s*.22,-2.4),(s*.0,-2.4)][::s],.04,.05,on),v,B)
    k=on(0,-1.16,.12)
    for s in (-1,1): put(ball(k+V((s*.18,0,0)),(.18,.08,.12),(0,s*-14,0)),clay('#F2B32E'),B)
    put(ball(k+V((0,-.04,0)),(.07,.06,.08)),clay('#C88A12'),B)
def book(q,mood):
    B=F.B; M=Matrix.LocRotScale(q+V((-.02,-.14,.3)),Euler((rad(-10),rad(-12),rad(10))),V((1,1,1)))
    put(move(slab([(-.3,-.38),(.3,-.38),(.3,.38),(-.3,.38)],.12,.04),M),clay('#B3202C',.5),B); put(move(slab([(-.25,-.33),(.29,-.33),(.29,.33),(-.25,.33)],.09,.02),M@Matrix.Translation((.03,-.03,0))),clay('#FFF8E8',.7),B)
    for z in (.2,.08,-.04): put(move(tube([V((-.16,-.09,z)),V((.2-.1*(z<0),-.09,z))],[.016,.016],6),M),clay('#8A6A50'),B)
    put(move(tube([V((.02,-.16,-.1)),V((.34,-.22,.5))],[.035,.035],8),M),clay('#2A2430',.3),B); put(move(tube([V((.02,-.16,-.1)),V((-.03,-.15,-.2))],[.035,.006],6),M),GOLD(),B)
# ---- Captain: head waiter of the big restaurant: neat parting, black waistcoat, red bow tie, white gloves, a silver dome
def do_captain(p):
    L=[cap(MALE,.09)]
    for a0,a1,e in [(-30,-62,30),(-32,-30,42),(-34,0,46),(-36,30,42),(-38,60,28)]: L.append(lock([(a0,60,.06),(lerp(a0,a1,.55),62,.14),(a1,e+8,.08)],[.13,.16,.06]))
    tailhair(L,p,5)
def more_captain(p,on,w,mood):
    B=F.B; d=clay('#26222E',.55); G=GOLD()
    for s in (-1,1): put(patch([(s*.1,-1.62),(s*.4,-1.02),(s*.6,-1.12),(s*.68,-1.7),(s*.7,-2.35),(s*.0,-2.35)][::s],.05,.08,on),d,B)
    for z in (-1.82,-2.08): 
        for s in (-1,1): put(ball(on(s*.16,z,.11),(.05,.035,.05)),G,B)
    k=on(0,-1.18,.12)
    for s in (-1,1): put(ball(k+V((s*.19,0,0)),(.19,.08,.13),(0,s*-16,0)),clay('#D7263D'),B)
    put(ball(k+V((0,-.04,0)),(.07,.06,.085)),clay('#A3142A'),B); put(patch([(.36,-1.5),(.6,-1.46),(.62,-1.62),(.38,-1.66)],.13,.04,on),G,B)
def dome(q,mood):
    B=F.B; m=mat('#E9EDF3',.1,.9,bump=0); c=q+V((.02,-.18,.3)); put(ball(q,(.26,.25,.26)),clay('#FFFFFF',.6),B)
    put(move(lathe([(.02,-.06),(.5,-.05),(.6,.0),(.58,.03),(.02,.02)]),Matrix.Translation(c)),m,B); put(move(cut(ball((0,0,0),(.47,.47,.44)),V((0,0,.03)),V((0,0,1))),Matrix.Translation(c)),m,B); put(ball(c+V((0,0,.49)),.075),GOLD(),B)
G={
'chess':P(sex='m',skin='#E8AE82',hair='#C9C6CE',brow='#A9A5B0',browW=.08,do=do_chess,more=more_chess,shirt='#FFFDF6',sleeve='#7FA7A0',wide=1.1,hold={1:piece},poses=every(UP)),
'landlady':P(sex='f',skin='#F5BE95',hair='#4A2338',brow='#4A2338',do=do_landlady,more=more_landlady,shirt='#D94F86',print='#FFE28A',wide=1.3,chub=1.12,rosy='#F2553F',hold={1:keys},poses=every(UP)),
'foreman':P(sex='m',skin='#A86C46',hair='#221A1E',do=do_foreman,more=more_foreman,shirt='#3F6FA8',wide=1.36,chub=1.1,rosy='#C2503E',hold={1:plan},poses=every(UP)),
'rosie':P(sex='f',skin='#F2B78A',hair='#2B1D24',do=do_rosie,more=more_rosie,shirt='#F0567E',print='#FFFFFF',wide=1.16,chub=1.05,rosy='#F2456A',hold={1:petals},poses=every({1:[(1.12,-.3,-1.6),(1.12,-.62,-1.12)]})),
'critic':P(sex='m',skin='#F3C09A',hair='#B9B4C2',brow='#8F8A99',browW=.07,do=do_critic,more=more_critic,shirt='#FFFDF6',sleeve='#3E3560',wide=1.08,hold={1:book},poses=every(UP)),
'captain':P(sex='m',skin='#D99A6C',hair='#1E181C',do=do_captain,more=more_captain,shirt='#FFFFFF',collar=True,wide=1.1,hold={1:dome},poses=every({1:[(1.28,-.3,-1.6),(1.22,-.56,-1.1)]})),
}
for v in G.values(): v.setdefault('god',{'iris':'#F2A21C'})
os.makedirs(sys.argv[1],exist_ok=True)
for n in (sys.argv[4:] or [f'{g}:{m}' for g in G for m in FACES]):
    a,_,m=n.partition(':'); t=time.time()
    try: boss(a,m or 'ok',sys.argv[1],int(sys.argv[2]),int(sys.argv[3])); print(round(time.time()-t,1),flush=True)
    except Exception as e: import traceback; traceback.print_exc()
