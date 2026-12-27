# 外卖怪: orders on legs. python orders.py <outdir> <ppu> <samples> kind …      kinds: bag cup box hurry tiffin king
# Every body is green on purpose: the game turns that green into the colour of the dish it wants. Views: front, side, back; four steps each.
import sys,os; ARGS=sys.argv[:]; S0='/tmp/claude-0/s/131350770848/scratchpad/'; HERE=S0+'clay'; _n=__name__; __name__='page'
exec(open(HERE+'/clay.py',encoding='utf-8').read().replace("os.path.abspath(__file__)","os.path.join(HERE,'clay.py')"))
_m=open(HERE+'/monster.py',encoding='utf-8').read(); exec(_m[_m.index('def sbox('):_m.index("WHITE,INK=")])
OUT,PPU,SA=ARGS[1],int(ARGS[2]),int(ARGS[3]); os.makedirs(OUT,exist_ok=True)
SKIN,SKIN2,LEG='#2FBF4A','#1C8E36','#4A3340'
def go(kind,turn,ph,name):
    global B
    scene(SA,PPU); s=bpy.context.scene; B=F.H; WH,INK=mat('#FFFFFF',.22,coat=.5,bump=0,emit=.12),mat('#1E1420',.2,coat=.5,bump=0)
    s.render.resolution_x=int(4.2*PPU); s.render.resolution_y=int(4.4*PPU)
    m=mat(SKIN,.42,coat=.35,bump=.035); d=mat(SKIN2,.45,coat=.25,bump=.03); cream=mat('#FFF4E0',.5,coat=.2,bump=.02); a=2*pi*ph/4
    def eyes(y,z,gap=.42,r=.36,rad_=None):
        for k in (-1,1):
            put(ball((k*gap,y,z),(r,r*.6,r*1.06)),WH,B); px=k*gap-k*.08; put(ball((px,y-r*.5,z-.05),(r*.5,r*.22,r*.56)),INK,B); put(ball((px-.07,y-r*.7,z+.09),(.07,.03,.07)),WH,B)
            put(tube([(k*(gap-.4),y-r*.5,z+r*.62),(k*gap,y-r*.72,z+r*1.02),(k*(gap+.4),y-r*.42,z+r*1.6)],[.085,.12,.075],16),INK,B)
    def mouth(y,z,w=.5,h=.34,teeth=4):
        put(ball((0,y,z),(w,.12,h)),mat('#5E1420',.4,bump=0),B); put(ball((0,y-.05,z-h*.5),(w*.6,.1,h*.42)),mat('#F0697A',.4,bump=0),B)
        for i in range(teeth): x=lerp(-w*.62,w*.62,i/(teeth-1)); put(lathe([(.001,-.2),(.06,-.1),(.1,.02),(.1,.06)],Matrix.Translation(V((x,y-.09,z+h*.62-abs(x)*.12))),14),WH,B)
    legm=clay(LEG,.55)
    def legs(x,z,l=.5,shoe='#F8F3EA'):
        for k in (-1,1):
            w=sin(a+(0 if k>0 else pi)); fy=-.5*w; up=max(0,cos(a+(0 if k>0 else pi)))*.34; p=V((k*x,fy-.05,z-l+up))
            put(tube([V((k*x*.95,0,z)),V((k*x,fy*.5-.08,z-l*.5+up*.6)),p],.15,10),legm,B); put(ball(p+V((0,-.13,-.06)),(.27,.4,.2),(-22*up,0,0)),clay(shoe,.45),B)
    def arms(x,z,r=.14):
        for k in (-1,1):
            w=sin(a+(pi if k>0 else 0)); e=V((k*(x+.38),-.35-.18*w,z+.14+.12*w)); h=V((k*(x+.34),-.72-.26*w,z+.5+.26*w)); put(tube([V((k*x*.96,-.05,z)),e,h],r,14),legm,B); put(ball(h,(.22,.22,.22)),clay('#F8F3EA',.45),B)
    bob=.07*abs(cos(a))
    if kind in('bag','hurry'):
        put(sbox([(.92,.62,-1.05),(1.04,.74,-.95),(1.1,.8,-.4),(1.1,.78,.4),(1.06,.64,.86),(1.03,.4,1.12),(1.02,.2,1.24)]),m,B); put(sbox([(1.04,.2,1.18),(1.07,.2,1.34),(1.05,.15,1.62)],zig=.24),d,B)
        eyes(-.76,.3); mouth(-.78,-.5); legs(.46,-.98); arms(1.06,-.12)
        # the bill on its back, for those who walk away from us
        put(box_((.86,.05,1.05),(.02,.8,.12),(0,5,0)),cream,B)
        for i in range(3): put(box_((.55-.12*(i==2),.04,.07),(.0-.06*(i==2),.84,.38-i*.24),(0,5,0)),clay('#C9BBA8',.6),B)
        if kind=='hurry':
            f=mat('#FF9A1E',.35,coat=.4,bump=0,emit=.5); g=mat('#FFD23C',.35,bump=0,emit=.7)
            for x,h,c in ((-.42,.8,f),(0,1.2,g),(.42,.85,f)): put(tube([(x,.0,1.4),(x+.1*sin(a),.12,1.4+h*.5),(x-.12+.16*sin(a+1),.3,1.42+h)],[.28,.24,.02],16),c,B)
    elif kind=='cup':
        put(lathe([(.02,-1.05),(.66,-1.05),(.74,-.98),(1.0,.75),(1.02,.82),(.02,.86)],n=60),m,B); put(lathe([(1.0,.7),(1.1,.76),(1.1,.92),(.98,1.02),(.7,1.22),(.02,1.3)],n=60),mat('#FFF8EC',.2,coat=.8,bump=0),B)
        put(tube([V((.2,.1,1.1)),V((.36,.1,2.0)),V((.72,.0,2.25))],.12,14),d,B); eyes(-.82,.3,.4,.34); mouth(-.72,-.42,.42,.3); legs(.36,-.98); arms(.9,-.05)
        put(ball((0,.86,.0),(.42,.1,.42)),cream,B)
    elif kind=='box':       # a lunch box that bites
        put(sbox([(1.05,.86,-1.0),(1.2,.98,-.9),(1.28,1.05,-.05),(1.28,1.05,.02)],e=7),m,B); lid=empty((0,.95,.06),(-30-12*abs(sin(a)),0,0),to=B)
        put(move(sbox([(1.34,1.1,0),(1.36,1.12,.1),(1.28,1.04,.52),(1.12,.88,.62)],e=7),Matrix.Translation((0,-.95,0))),d,lid); put(move(sbox([(1.2,.96,-.03),(1.2,.96,.0)],e=7),Matrix.Translation((0,-.95,0))),mat('#5E1420',.5,bump=0),lid)
        put(sbox([(1.18,.95,.03),(1.18,.95,.05)],e=7),mat('#5E1420',.5,bump=0),B)
        for i in range(6): x=lerp(-1.0,1.0,i/5); put(lathe([(.001,.36),(.09,.16),(.14,0),(.14,-.06)],Matrix.Translation(V((x,-.98,.06))),14),WH,B)
        for i in range(5): x=lerp(-.86,.86,i/4); put(lathe([(.001,-.34),(.09,-.15),(.14,0),(.14,.06)],Matrix.Translation(V((x,-1.98,.02))),14),WH,lid)
        put(tube([V((0,-.5,.1)),V((0,-1.05,.2)),V((.05,-1.45,-.2))],[.34,.32,.2],14,.4),mat('#F0697A',.35,coat=.4,bump=0),B)
        for k in (-1,1): put(ball((k*.5,-1.62,.62),(.38,.26,.4)),WH,lid); put(ball((k*.44,-1.84,.6),(.19,.09,.21)),INK,lid); put(tube([V((k*.1,-1.86,.92)),V((k*.5,-1.9,1.06)),V((k*.9,-1.8,1.28))],[.08,.12,.07],12),INK,lid)
        legs(.6,-.92); arms(1.24,-.3)
    else:                   # tiffin: tins on top of each other
        n=3; z=-1.2; steel=mat('#E3DED6',.25,.85,bump=.01); cols=[m,cream,m] if kind=='tiffin' else [m,mat('#F2B632',.3,.6,bump=.02),m]
        for i in range(n):
            put(lathe([(1.0,z),(1.14,z+.05),(1.18,z+.38),(1.16,z+.7),(1.08,z+.74)],n=64),cols[i],B); put(torus((0,0,z+.73),1.12,.06,n=64),steel if kind=='tiffin' else GOLD(),B); z+=.78
        put(lathe([(1.1,z-.04),(1.0,z+.12),(.55,z+.28),(.01,z+.32)],n=64),m if kind=='king' else d,B); st=steel if kind=='tiffin' else GOLD()
        put(tube([V((-1.26,0,-1.1)),V((-1.29,0,.3)),V((-1.24,0,z+.2)),V((-.7,0,z+.62)),V((0,0,z+.7)),V((.7,0,z+.62)),V((1.24,0,z+.2)),V((1.29,0,.3)),V((1.26,0,-1.1))],.085,50),st,B)
        eyes(-1.08,.12,.46,.4); mouth(-1.1,-.72,.62,.36,5); legs(.52,-1.1,.5,'#F8F3EA' if kind=='tiffin' else '#8C2F4E'); arms(1.24,-.15,.16)
        if kind=='king':
            for i in range(9): b=2*pi*i/9; put(tube([V((.62*cos(b),.62*sin(b),z+.62)),V((.72*cos(b),.72*sin(b),z+1.12+.16*(i%2==0)))],[.16,.03],8),GOLD(),B)
            put(lathe([(.6,z+.5),(.66,z+.54),(.66,z+.76),(.6,z+.78)],n=60),GOLD(),B)
            for i in range(6): b=2*pi*i/6-pi/2; put(ball((.67*cos(b),.67*sin(b),z+.66),.085),RUBY(),B)
            put(melt([tube([V((k*.95,.55,.9)),V((k*1.25,1.15,-.2)),V((k*1.0,1.35,-1.35))],[.3,.45,.5],14,.3) for k in (-1,-.4,.4,1)],None,None,.05,5,keep=True),mat('#8E1F4A',.55,bump=.03),B)
    B.rotation_euler=Euler((rad(7 if kind!='hurry' else 16),rad(5*sin(a)),rad(turn)),'XYZ'); k={'tiffin':.84,'king':.8,'hurry':.9}.get(kind,.94); B.scale=(k,k,k); B.location=(0,0,bob-.12-(.25 if kind in('tiffin','king') else 0))
    c=s.camera; el=rad(33); mid=V((0,0,.12)); dist=4.2*100/36; c.location=mid+V((0,-dist*cos(el),dist*sin(el))); c.rotation_euler=(mid-c.location).to_track_quat('-Z','Y').to_euler()
    s.render.filepath=os.path.join(os.path.abspath(OUT),name+'.png'); bpy.ops.render.render(write_still=True)
def box_(size,p,rot=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts); bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=min(size)*.3,segments=2,profile=.5,affect='EDGES'); me=mesh_of(bm); me.transform(Matrix.LocRotScale(V(p),Euler([rad(x) for x in rot]),V((1,1,1)))); return me
def empty(p=(0,0,0),rot=(0,0,0),k=1,to=None):
    o=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(o); o.location=p; o.rotation_euler=[rad(x) for x in rot]; o.scale=(k,k,k); o.parent=to; return o
VIEWS={'front':12,'side':54,'back':148}; views=(os.environ.get('VIEWS') or 'front,side,back').split(','); steps=[int(x) for x in (os.environ.get('STEPS') or '0,1,2,3').split(',')]
for kind in ARGS[4:]:
    for v in views:
        for ph in steps: go(kind,VIEWS[v],ph,f'{kind}-{v}-{ph}')
    print('DONE',kind,flush=True)
