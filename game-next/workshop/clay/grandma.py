# 阿嬷, who keeps the old recipes: the same clay family. grandma.py <dir> <samples> <ppu> [version: 0 laughing, 1 awake]
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); ARGS=sys.argv[:]; __name__='grandma'
exec(open(os.path.join(HERE,'clay.py'),encoding='utf-8').read().replace("os.path.abspath(__file__)","os.path.join(HERE,'clay.py')"))
JADE,CLOTH,PIPE='#2FA583','#8C2F4E','#F3D9A2'
def do_ama(p,g):
    L=[cap(GIRL,.12)]; swept(L,0,(.15,.2,.18,.08),10)
    for s in (-1,1): L.append(lock([(s*74,32,.05),(s*88,4,.1),(s*98,-18,.07)],[.14,.15,.07]))
    t=at(0,90,0); L+=[ball(t+V((0,.16,.2)),(.46,.42,.36))]                       # the bun, high on the back of the head
    tailhair(L,p,5)
    for k,a in ((.33,-18),(.22,-6)): put(torus(t+V((0,.13,.24+k*.42)),k+.02,.03,(16,a,0),(1,.9,1)),clay('#D5CCC2',.55),F.H)     # its coil
    q=t+V((.0,.02,.24)); put(tube([q+V((-.62,-.08,-.1)),q+V((.62,-.02,.14))],[.03,.035],12),GOLD(),F.H); put(ball(q+V((-.68,-.08,-.12)),(.1,.1,.1)),mat(JADE,.15,coat=1,bump=0),F.H); put(ball(q+V((.66,-.02,.15)),.05),GOLD(),F.H)
    q=at(76,26,.24); flower(q,q+V((0,-.35,0)),1.15,'#E8475F'); put(tube([q+V((0,-.06,0)),q+V((.05,-.3,.05))],[.025,.03],8),clay('#FFD25A'),F.H)
    for s in (-1,1):                                                              # jade drops
        q=surf(s*1.02,-.34); put(ball(q+V((s*.03,-.03,-.05)),.045),GOLD(),F.H); put(torus(q+V((s*.03,-.04,-.17)),.085,.034,(90,0,0)),mat(JADE,.15,coat=1,bump=0),F.H)
    line=mat('#D98F6C',.6,bump=0)                                                  # the lines of many good laughs
    for s in (-1,1):
        put(tube([surf(s*.36,-.3,.0),surf(s*.41,-.4,.002),surf(s*.4,-.5,.0)],[.006,.014,.006],10),line,F.H)
        for d in (0,1): put(tube([surf(s*.66,-.03-d*.1,.0),surf(s*(.76),.0-d*.13,.0)],[.013,.005],6),line,F.H)
def body(p,g):
    B=F.B; w=p.get('wide',1); parts=[ball((0,.05,-1.95),(.74*w,.54,1.12)),ball((0,.05,-1.45),(.6*w,.44,.5))]+[ball((s*.72*w,.03,-1.85),(.25,.29,.66),(0,s*-13,0)) for s in (-1,1)]+[ball((s*.5*w,.04,-1.32),(.27,.3,.25)) for s in (-1,1)]
    me=melt(parts,None,None,.04,8,keep=True); bm=bmesh.new(); bm.from_mesh(me); bvh=BVHTree.FromBMesh(bm); bm.free(); put(me,clay(CLOTH,.62),B)
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    put(torus((0,-.0,-1.02),.38,.1,(13,0,0),(1,.84,1.5)),clay(CLOTH,.6),B); put(torus((0,-.0,-.93),.38,.035,(13,0,0),(1,.84,1)),clay(PIPE,.5),B)                  # the stand-up collar
    path=[on(.04,-1.13,.03),on(.14,-1.3,.03),on(.36,-1.42,.03),on(.52,-1.62,.03),on(.55,-2.1,.03)]; put(tube(path,.034,24),clay(PIPE,.5),B)
    for x,z,a in ((.05,-1.16,20),(.3,-1.42,60),(.53,-1.72,90)):                      # frog buttons
        k=on(x,z,.05); put(ball(k,(.05,.04,.05)),mat(JADE,.15,coat=1,bump=0),B)
        for s in (-1,1): put(ball(on(x+s*.1*cos(rad(a-90)),z+s*.1*sin(rad(a-90)),.035),(.055,.028,.055)),clay(PIPE,.5),B)
    for x,z,k,c in ((-.36,-1.36,1,'#F7B9C6'),(-.1,-1.62,.8,'#F9D27A'),(-.5,-1.75,.75,'#F9D27A'),(.72,-1.5,.7,'#F7B9C6'),(-.28,-2.0,.9,'#F7B9C6'),(.22,-1.9,.75,'#F7B9C6')):   # blossoms on the cloth
        for i in range(5): a=2*pi*i/5; put(ball(on(x+.07*k*cos(a),z+.07*k*sin(a),.008),(.05*k,.016,.05*k)),clay(c,.5),B)
        put(ball(on(x,z,.018),(.03*k,.018,.03*k)),clay('#FFF3DC',.5),B)
PEOPLE[20]=P(name='阿嬷',sex='f',skin='#F6C8A0',hair='#ECE7E0',brow='#D9D0C6',tee=CLOTH,tee2=CLOTH,do=do_ama,top=1.0,browW=.05,glasses=(.27,'#B98A2E'),mood={2:[('shut','open'),('round','open')][int(ARGS[4]) if len(ARGS)>4 else 0]})
out,samples,ppu=ARGS[1],int(ARGS[2]),int(ARGS[3]); os.makedirs(out,exist_ok=True); scene(samples,ppu); build(20,2)
bpy.context.scene.render.filepath=os.path.join(os.path.abspath(out),f'ama-{ARGS[4] if len(ARGS)>4 else 0}.png'); bpy.ops.render.render(write_still=True)
