# the joker card: a jester of the same clay family. joker.py <dir> <samples> <ppu>
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); __name__='joker'
exec(open(os.path.join(HERE,'clay.py'),encoding='utf-8').read().replace("os.path.abspath(__file__)","os.path.join(HERE,'clay.py')"))
PU,TE,YE,CR='#7B3FC4','#1FA08C','#FFC22E','#FFF6E6'
def bell(q,r=.1,to=None):
    to=to or F.H; put(ball(q,r),GOLD(),to); put(torus(q+V((0,0,0)),r*1.0,r*.14),GOLD(),to); put(ball(q+V((0,-r*.86,-r*.32)),(r*.24,r*.2,r*.24)),clay('#4A2A12'),to); put(tube([q+V((0,-r*.96,-r*.36)),q+V((0,-r*.7,-r*.86))],[r*.09,r*.09],6),clay('#4A2A12'),to)
def do_joker(p,g):
    # orange curls that look out from under the cap
    L=[]
    for s in (-1,1):
        for a,e,r in ((74,26,.17),(86,8,.19),(80,-12,.17),(92,-26,.14)): L.append(ball(at(s*a,e,.04),(r,r,r)))
    for a,e,r in ((-34,54,.14),(-14,58,.15),(8,57,.16),(28,53,.14)): L.append(ball(at(a,e,.06),(r,r*.9,r)))
    tailhair(L,p,4)
    # the cap: one half violet, one half jade; a horn on each side and one in the middle, a bell on every tip
    keys=[(0,64),(40,57),(66,42),(90,30),(130,18),(180,12)]
    for s,c in ((-1,PU),(1,TE)):
        half=cut(cap(keys,.17),V((0,0,0)),V((s,0,0))); put(half,clay(c,.5),F.H)
    top=at(0,90,.0)
    for s,c in ((-1,PU),(1,TE)):
        q=top+V((s*.36,.06,-.12)); path=[q,q+V((s*.3,-.02,.4)),q+V((s*.72,-.08,.46)),q+V((s*1.0,-.14,.16)),q+V((s*1.04,-.16,-.12))]
        put(tube(path,[.5,.42,.3,.17,.06],34,.86),clay(c,.5),F.H); bell(path[-1]+V((0,-.02,-.1)),.125)
    q=top+V((.0,.0,-.1)); path=[q,q+V((-.02,-.04,.42)),q+V((.1,-.16,.7)),q+V((.32,-.26,.66)),q+V((.42,-.3,.44))]
    put(tube(path,[.42,.32,.22,.13,.05],30,.9),clay(YE,.45),F.H); bell(path[-1]+V((0,-.02,-.09)),.115)
    # the rolled brim
    from math import cos as C
    pts=[at(a,lerp(61,11,(1-C(rad(a)))/2),.2) for a in range(-180,181,12)]; put(tube(pts,.085,90,.8,False),clay(CR,.55),F.H)
    for a in (-52,-26,0,26,52): put(ball(at(a,lerp(61,11,(1-C(rad(a)))/2),.29),(.05,.04,.05)),GOLD(),F.H)
    # a diamond under each eye
    for s,c in ((-1,TE),(1,PU)):
        x,z=s*.4,-.31; put(patch([(x,z+.1),(x+.055,z),(x,z-.11),(x-.055,z)],.012,.02,lambda a,b,l=0:surf(a,b,l),.02),clay(c,.4),F.H)
def jbody(p):
    B=F.B
    parts=lambda:[ball((0,.05,-1.95),(.74,.54,1.12)),ball((0,.05,-1.45),(.6,.44,.5))]+[ball((s*.72,.03,-1.85),(.25,.29,.66),(0,s*-13,0)) for s in (-1,1)]+[ball((s*.5,.04,-1.32),(.27,.3,.25)) for s in (-1,1)]
    whole=melt(parts(),None,None,.04,8,keep=True)
    bm=bmesh.new(); bm.from_mesh(whole); bvh=BVHTree.FromBMesh(bm); bm.free()
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    for s,c in ((-1,TE),(1,PU)): put(cut(whole.copy(),V((0,0,0)),V((s,0,0))),clay(c,.6),B)
    for z in (-1.62,-1.9): put(ball(on(0,z,.04),(.07,.045,.07)),GOLD(),B)
    # the collar: pointed leaves in turn, a bell on each in front
    n=11
    for i in range(n):
        a=rad(-90+360*(i+.5)/n); d=V((cos(a),sin(a)*.8,0)); q=V((0,0,-1.05))+d*.3; e=q+d*.5+V((0,0,-.3)); put(tube([q,q+d*.2+V((0,0,-.03)),q+d*.38+V((0,0,-.13)),e],[.13,.19,.14,.012],14,.35),clay([CR,YE][i%2],.5),B)
        if d.y<.1: bell(e+V((0,-.02,-.02)),.055,B)
    put(torus((0,0,-1.02),.38,.1,(12,0,0),(1,.82,.9)),clay(CR,.5),B)
PEOPLE[12]=P(name='joker',sex='m',skin='#FFD9BC',hair='#F0862A',brow='#A8541A',tee=PU,tee2=TE,nose='#FF9E86',do=do_joker,top=1.0,rosy='#F2685C',mood={3:('wink','grin')})
body0=body
def body(p,g): jbody(p) if p['name']=='joker' else body0(p,g)
out,samples,ppu=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); os.makedirs(out,exist_ok=True)
t=time.time(); scene(samples,ppu); build(12,3); F.H.scale=(1.04,1.04,1.04); F.H.location=(0,0,-.06); bpy.context.scene.render.filepath=os.path.join(os.path.abspath(out),'joker.png'); bpy.ops.render.render(write_still=True); print(f'{time.time()-t:.1f}s')
