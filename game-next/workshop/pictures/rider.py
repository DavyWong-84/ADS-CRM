# Somebody of the staff on the shop's scooter, a box behind the seat. python rider.py <outdir> <scale> <samples> name …
#  go-<colour>-<right|left|up|down>   for the map: seen from as high as the town            cheer    for the bill: a fist in the air
import sys; _src=open('/tmp/claude-0/s/131350770848/scratchpad/key/scenes.py',encoding='utf-8').read(); exec(_src[:_src.index("for n in sys.argv[4:]:")])
_g=open('/tmp/claude-0/s/131350770848/scratchpad/key/guests.py',encoding='utf-8').read(); exec(_g[_g.index('def lips('):_g.index("p_lin=lambda")])
p_lin=lambda h:lin(h); GS=G
CO={'red':('#E5342B','#A81F1C'),'yellow':('#FFC21C','#C98A06'),'blue':('#2F86E0','#1C5AA4'),'green':('#1FA67A','#0E6B4C')}
WHEEL=-4.55; GROUND=-5.2
def scooter(e,c='#18A79A',boxc='#E5342B'):
    body=mat(c,.22,coat=.9,bump=0); dark=mat('#2C2836',.5,bump=.02); st=mat('#D9DEE6',.22,.85,bump=0); cream=mat('#FFF2DA',.3,coat=.6,bump=0); tyre=clay('#2B2733',.75)
    for y,r in ((-2.5,.66),(1.55,.68)):
        put(torus((0,y,WHEEL),r-.17,.19,(0,90,0)),tyre,e); put(lathe([(.02,-.12),(r-.3,-.12),(r-.24,0),(r-.3,.12),(.02,.12)],Matrix.Translation((0,y,WHEEL))@Euler((0,rad(90),0)).to_matrix().to_4x4(),n=36),st,e); put(ball((0,y,WHEEL),(.17,.13,.13)),cream,e)
    # tail, floor, leg shield, front fender: one smooth body
    put(melt([ball((0,1.05,-3.62),(.62,1.15,.55)),ball((0,.35,-3.75),(.5,.6,.55)),ball((0,1.9,-3.55),(.4,.42,.36))],None,None,.045,8,keep=True),body,e)
    put(melt([ball((0,-.75,-4.32),(.6,1.0,.17)),ball((0,.1,-4.22),(.5,.6,.3))],None,None,.04,6,keep=True),body,e); box((.78,1.15,.05),(0,-.72,-4.14),dark,e,.04)
    put(melt([tube([V((0,-1.62,-4.2)),V((0,-1.82,-3.5)),V((0,-1.66,-2.75))],[.42,.52,.34],16,.36)],None,None,.04,6,keep=True),body,e); put(tube([V((-.42,-1.9,-3.95)),V((-.5,-2.02,-3.45)),V((-.34,-1.92,-2.9))],.05,12),cream,e); put(tube([V((.42,-1.9,-3.95)),V((.5,-2.02,-3.45)),V((.34,-1.92,-2.9))],.05,12),cream,e)
    put(cut(ball((0,-2.5,WHEEL+.06),(.3,.86,.84)),V((0,-2.5,WHEEL+.16)),V((0,0,-1))) if False else melt([tube([V((0,-3.12,WHEEL+.42)),V((0,-2.75,WHEEL+.8)),V((0,-2.25,WHEEL+.8)),V((0,-1.95,WHEEL+.45))],[.2,.27,.27,.2],14)],None,None,.035,5,keep=True),body,e)
    # head, lamp, bars, mirrors
    put(tube([V((0,-1.72,-2.85)),V((0,-1.6,-2.45))],[.16,.14],8),body,e); put(melt([ball((0,-1.66,-2.36),(.42,.34,.3)),ball((0,-1.9,-2.36),(.3,.2,.27))],None,None,.035,5,keep=True),body,e)
    put(torus((0,-2.08,-2.36),.25,.045,(90,0,0)),st,e); put(ball((0,-2.06,-2.36),(.23,.1,.23)),glowing('#FFE7A8',2.6),e)
    put(tube([V((-1.02,-1.36,-2.2)),V((-.5,-1.56,-2.22)),V((0,-1.6,-2.3)),V((.5,-1.56,-2.22)),V((1.02,-1.36,-2.2))],.075,16),st,e)
    for s in (-1,1):
        put(tube([V((s*.82,-1.44,-2.2)),V((s*1.16,-1.3,-2.19))],.115,8),dark,e); put(tube([V((s*.6,-1.56,-2.2)),V((s*.78,-1.78,-1.8))],.035,6),st,e); put(lathe([(.02,-.05),(.2,-.04),(.23,.02),(.02,.03)],Matrix.Translation((s*.8,-1.8,-1.66))@Euler((rad(80),0,0)).to_matrix().to_4x4(),n=28),dark,e)
        put(ball((s*.36,-1.98,-2.92),(.09,.05,.07)),glowing('#FF9A2E',1.6),e)
    put(melt([ball((0,.1,-2.98),(.46,.62,.17)),ball((0,.75,-2.98),(.42,.5,.17))],None,None,.035,5,keep=True),mat('#4A2E2A',.55,bump=.02),e)
    put(ball((0,2.27,-3.45),(.24,.09,.13)),glowing('#FF3A2A',2.0),e); put(tube([V((.42,.7,-4.35)),V((.52,1.5,-4.3)),V((.54,2.1,-4.2))],[.09,.12,.13],10),st,e)
    # the box: the shop's wok-and-steam on its three sides
    m=mat(boxc,.34,coat=.5,bump=0); q=empty((0,1.75,-2.05),to=e); box((1.62,1.42,1.36),(0,0,0),m,q,.14); box((1.7,1.5,.26),(0,0,.76),mat(darker(boxc,.82),.34,coat=.5,bump=0),q,.1); box((1.65,1.45,.13),(0,0,.52),cream,q,.03); box((1.0,1.0,.16),(0,-.1,-.76),dark,q,.04)
    for rz,d in ((90,.83),(-90,.83),(180,.73)):
        k=empty((0,0,0),(0,0,rz),to=q); disc=lathe([(.02,0),(.45,0),(.45,.05),(.02,.05)],Matrix.Translation((0,-d+.03,-.1))@Euler((rad(90),0,0)).to_matrix().to_4x4(),n=48); put(disc,cream,k)
        red=mat('#D9382F',.4,bump=0); put(patch_bowl(d),red,k)
        for i in (-1,0,1): put(tube([V((i*.14,-d-.05,.0)),V((i*.14+.05,-d-.05,.08)),V((i*.14-.03,-d-.05,.16)),V((i*.14+.02,-d-.05,.23))],.022,10),red,k)
def patch_bowl(d):
    me=ball((0,0,0),(.3,.05,.28)); me=cut(me,V((0,0,0)),V((0,0,-1))); return move(me,Matrix.Translation((0,-d-.03,-.06)))
WHO={'a':dict(sex='m',skin='#F2BE94',hair='#2A2126',do=None,shirt='#1FA67A',wide=1.0),'b':dict(sex='m',skin='#C98B5E',hair='#241A1E',do=None,shirt='#2F86E0',wide=1.02)}
def on_seat(e,c,skin='#F2BE94',mood='joy',arms=None,yaw=0,tilt=0,nod=0,shirt=None,visor=True):
    """A rider in the saddle; helmet and shirt in the colour c."""
    base=dict(GS['rider-a']); base.update(skin=skin,shirt=shirt or CO[c][0],collar=False,zip=None,mood={2:FACES[mood]}); base.pop('zip'); p=base
    root=empty((0,.15,0),to=e); H=empty(to=root); B=empty(to=root); F.H,F.B=H,B; F.uneven=False
    head(p); L=[cap(MALE,.06)]; fringe(L,[(-10,-36,26),(8,0,28)],.13); tailhair(L,p); helmet(*CO[c]); face(p,2); lips(FACES[mood][1])
    H.rotation_euler=Euler((rad(nod),rad(tilt),rad(yaw)),'YXZ'); w=p['wide']; skn=mat(p['skin'],.5,sss=.22,bump=.035); cloth=clay(p['shirt'],.62)
    put(melt([ball((0,.06,-2.02),(.78*w,.62,.95)),ball((0,.05,-1.4),(.62*w,.46,.52))]+[ball((s*.52*w,.05,-1.3),(.3,.31,.26)) for s in (-1,1)],None,None,.04,8,keep=True),cloth,B); put(ball((0,.02,-1.02),(.34,.3,.2)),skn,B); put(torus((0,0,-1.05),.42,.08,(12,0,0),(1,.85,1)),clay(darker(p['shirt'],.8)),B)
    band=clay('#FFF2DA',.6)
    put(tube([V((-.5,-.5,-1.62)),V((0,-.63,-1.7)),V((.5,-.5,-1.62))],.07,14,.4),band,B)
    A=arms or {-1:[(-.98,-.5,-1.86),(-.98,-1.42,-2.02)],1:[(.98,-.5,-1.86),(.98,-1.42,-2.02)]}
    for s in (-1,1):
        pts=[V((s*.58*w,.04,-1.34))]+[V(q) for q in A[s]]; put(tube(pts,[.25,.225,.19,.175],26,1),skn,B); x=pts[0].lerp(pts[1],.85); put(tube([pts[0]+V((-s*.1,0,.05)),pts[0].lerp(pts[1],.4),x],[.31,.315,.31],14),cloth,B); put(torus(x,.29,.045,look_rot(pts[1]-pts[0])),clay(darker(p['shirt'],.85)),B); hand(pts[-1],pts[-1]-pts[-2],skn,B,.26)
    pants=clay('#2F3450',.75); put(ball((0,.1,-2.72),(.72,.62,.36)),pants,B)
    for s in (-1,1):
        put(tube([V((s*.34,-.05,-2.72)),V((s*.62,-.85,-2.86)),V((s*.62,-1.12,-3.3)),V((s*.52,-1.02,-3.95))],[.36,.34,.29,.24],24,1),pants,B); put(melt([ball((s*.52,-1.02,-4.02),(.24,.26,.16)),ball((s*.52,-1.24,-4.04),(.23,.3,.14))],None,None,.03,4,keep=True),clay('#FFFDF6',.5),B); put(ball((s*.52,-1.14,-4.12),(.26,.44,.07)),clay('#E5342B',.6),B)
    return root
def light(k=1): area((-6,-10,8),(0,0,-2),5,2300*k,'#FFE6C8'); area((8,-6,3),(0,0,-2),6,700*k,'#FFD0B4'); area((5,8,7),(0,0,-1.5),4,1500*k,'#FFB48C'); area((-7,6,4),(0,0,-2),4,900*k,'#C7AEFF')
TURN={'right':90,'left':-90,'down':0,'up':180}
for n in sys.argv[4:]:
    k=n.split('-')
    if k[0]=='go':
        fresh(160,160,SA,('#A68A98','#FFF2E4',.8),True,SC); light(.8); e=empty((0,0,0),(0,0,TURN[k[2]])); scooter(e,'#FFF2DA' if False else CO[k[1]][0],CO[k[1]][0]); on_seat(e,k[1],yaw={'right':-26,'left':26}.get(k[2],0),nod=-8 if k[2]!='up' else 0)
        c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=9.4; c.clip_end=400; o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; o.location=V((0,-cos(rad(38))*60,sin(rad(38))*60-2.2)); look_at(o,(0,0,-2.2))
    elif k[0]=='icon':
        fresh(224,224,SA,('#A08CA8','#FFF8F0',.8),True,1); light(); e=empty((0,0,0),(0,0,-42)); scooter(e); camera((0,0,-3.05),40,11,0,5.9)
    else:
        fresh(900,900,SA,('#9A7480','#FFF6EC',.62),True,SC); light(); e=empty((0,0,0),(0,0,-34)); scooter(e)
        on_seat(e,'yellow',yaw=18,tilt=-6,nod=-6,shirt='#1FA67A',arms={-1:[(-1.12,-.2,-1.36),(-1.42,-.42,-.42)],1:[(.98,-.5,-1.86),(.98,-1.42,-2.02)]}); camera((.0,0,-1.95),40,9,0,8.2)
    done(os.path.join(OUT,n+'.png')); print('DONE',n,flush=True)
