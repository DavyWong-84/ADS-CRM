# The first picture: python title.py <bg|hero|cart|all> <who> <out.png> [scale] [samples]
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
what,who,out=sys.argv[1:4]; scale=float(sys.argv[4]) if len(sys.argv)>4 else .5; samples=int(sys.argv[5]) if len(sys.argv)>5 else 16
W,H=900,1950; fresh(W,H,samples,('#E08A7A','#7A66C8',.55),what!='bg' and what!='all',scale)
def sky():
    m=bpy.data.materials.new('sky'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission'); t=nt.nodes.new('ShaderNodeTexCoord'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); c=r.color_ramp
    c.elements[0].position=0; c.elements[0].color=lin('#FFC08A'); c.elements[1].position=1; c.elements[1].color=lin('#241E66')
    for p,h in ((.08,'#FF9F86'),(.17,'#EC7FA0'),(.28,'#B062B2'),(.42,'#6F4BAA'),(.62,'#45368F')): x=c.elements.new(p); x.color=lin(h)
    nt.links.new(t.outputs['Generated'],s.inputs[0]); nt.links.new(s.outputs['Y'],r.inputs[0]); nt.links.new(r.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],o.inputs[0]); e.inputs[1].default_value=1.0
    bpy.ops.mesh.primitive_plane_add(size=1); p=bpy.context.active_object; p.scale=(260,150,1); p.rotation_euler=(rad(90),0,0); p.location=(0,150,68); p.data.materials.append(m); p.visible_shadow=False
    q=random.Random(3)
    for x,y,w in ((-24,30,22),(16,36,24),(-6,47,18),(30,24,18),(-34,52,20),(24,58,20)):
        for k in range(7): u=(k/6-.5); b=put(ball((x+u*w,146-k%2,y+q.uniform(-.6,.6)),(w*.15*(1.2-abs(u)*1.2)+.6,1,1.4*(1.3-abs(u)*1.6)+.4)),glowing('#F6A0A8' if y<45 else '#A877C4',.9)); 
def glowing(c,p=1):
    k=('g',c,p)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('g'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=lin(c); e.inputs[1].default_value=p; nt.links.new(e.outputs[0],o.inputs[0]); MATS[k]=m; return m
def skyline():
    """Our own town in the distance: plain towers with lit windows, one with a round top."""
    q=random.Random(5)
    for i in range(26):
        x=(i-12.5)*4.6+q.uniform(-1,1); h=q.uniform(17,30)*(1.15 if 14<x<34 else .9); w=q.uniform(3,5.4); c=mixhex('#6A4A9C','#9A5FA6',q.random()); put_box((w,3,h),(x,128+q.uniform(-4,4),h/2),glowing(c,.75))
        for k in range(int(h*w/9)): put_box((.5,.2,.6),(x+q.uniform(-w*.4,w*.4),124.2,q.uniform(1,h-1)),glowing('#FFCE8E',1.5))
    put(tube([V((25,120,0)),V((25,120,37))],1.0,8),glowing('#8A5595',.8)); put(ball((25,120,37.5),(2.4,2.4,1.7)),glowing('#C9719A',.9)); put(tube([V((25,120,38)),V((25,120,46))],.25,8),glowing('#8A5595',.8))
def put_box(size,p,m): return box(size,p,m,None,0)
def mixhex(a,b,t): a,b=[[int(c[i:i+2],16) for i in (1,3,5)] for c in (a,b)]; return '#'+''.join('%02X'%int(x+(y-x)*t) for x,y in zip(a,b))
G=-4.9   # the ground
def diner(p,shirt,hair,face,k=1,skin='#F2BE94'):
    """Someone at supper: a round head, a soft body, on a red stool."""
    e=empty(p,(0,0,face),k); red=clay('#E3352B',.4); put(lathe([(.02,.0),(.5,.0),(.42,.1),(.36,.75),(.44,.82),(.02,.86)]),red,e)
    put(melt([ball((0,0,1.35),(.5,.4,.62)),ball((0,0,1.75),(.42,.34,.3))]+[tube([V((s*.42,0,1.75)),V((s*.6,-.25,1.35)),V((s*.4,-.7,1.35))],[.16,.14,.13],10) for s in (-1,1)],None,None,.05,4,keep=True),clay(shirt,.7),e)
    put(ball((0,-.02,2.45),(.52,.5,.5)),mat(skin,.5,sss=.2,bump=0),e); put(cut(ball((0,.05,2.52),(.58,.56,.55)),V((0,-.12,2.42)),V((0,.75,.55)).normalized()),clay(hair),e)
def table(x,y,seed):
    q=random.Random(seed); e=empty((x,y,G)); put(lathe([(.02,1.5),(1.05,1.5),(1.1,1.56),(1.05,1.62),(.02,1.62)]),clay('#C98245',.5),e); put(tube([V((0,0,0)),V((0,0,1.5))],.12,4),clay('#5A3A2E'),e)
    for a in (q.uniform(0,6),q.uniform(0,6)): put(ball((cos(a)*.5,sin(a)*.5,1.68),(.32,.32,.09)),clay('#FFFDF5',.3),e); put(ball((cos(a)*.5,sin(a)*.5,1.74),(.2,.2,.1)),clay('#D9853A',.4),e)
    put(lathe([(.02,0),(.1,0),(.13,.34),(.02,.34)],Matrix.Translation((.1,.1,1.62))),clay('#F2A03A',.2),e); f=q.uniform(-20,20)
    for i,a in enumerate((90,180,0,270)[:q.choice((2,3))+1 if False else 3]): r=rad(a+f); diner((x+cos(r)*1.55,y+sin(r)*1.55,G),q.choice(['#4F9BD9','#F2C13A','#E8697C','#6FBF7A','#F4EFE6','#8E6BC9','#F28C3A']),q.choice(['#2B2026','#3A2620','#57341F']),a+f-90+0,1.0,q.choice(['#F2BE94','#E0A070','#C68457']))
def dine():
    for x,y,s in ((3.6,5.5,1),(5.6,11,2),(1.2,19,3),(6.2,18,4)): table(x,y,s)
def street():
    put_box((70,200,.1),(0,95,G-.05),mat('#6E5674',.5,bump=.12)); q=random.Random(2)
    game('street',(-5.2,12.5,G),56,1.8,glow=1.6); game('street2',(11.5,34,G),-70,1.7,glow=1.6)
    for p,r,h in (((3.0,36,G),10,2.0),((-9.2,17,G),70,3.2),((9.5,30,G),40,2.4)): game('palm',p,r,h)
    for p,r,h in (((8.4,60,G),0,2.6),((3.0,70,G),50,2.6),((14,64,G),90,3.0)): game('tree',p,r,h)
    game('lamp',(4.1,13,G),-90,1.7,glow=5); game('bike',(1.2,14,G),60,1.7)
    dine(); lamp((3.5,6,-1),420,'#FFB870',1); lamp((-3.2,6.5,1.5),650,'#FFB870',1.2); lamp((3,16,1),900,'#FFA860',1.2)
    for (x0,y0,z0,x1,y1,z1,n) in ((-6,3,9.7,6,3,8.3,9),(-5,7,5.6,6,14,5.2,12),(-2,16,5.6,8,18,6.4,13)):
        P=[V((lerp(x0,x1,i/24),lerp(y0,y1,i/24),lerp(z0,z1,i/24)-3.2*(i/24)*(1-i/24))) for i in range(25)]; put(tube(P,.03,24),clay('#241A38'))
        for i in range(n): p=P[int((i+.5)/n*24)]; put(ball(p+V((0,0,-.26)),.17),glowing(['#FFD98A','#FFC85A'][i%2],2.6)); put(tube([p,p+V((0,0,-.14))],.06,3),clay('#241A38'))
def bulb(p,to,r=.17,k=26): put(ball(p,(r,r,r*1.2)),glowing('#FFDFA0',4),to); put(tube([V(p)+V((0,0,r*1.05)),V(p)+V((0,0,r*1.9))],r*.55,3),clay('#3A2A30'),to); lamp(V(p)+V((0,-.3,-.1)),k,'#FFC070',.25,) if False else None
T=-2.55; CX=-.42
def cart():
    e=empty((CX,-2.6,0),(0,0,0),1); red=mat('#D62D25',.35,coat=.5); wd=wood('#B9743C','#8A4E24'); gold=clay('#F2B632',.4); st=STEEL()
    box((6.0,2.5,2.0),(0,0,T-1.05),red,e,.12); box((6.35,2.8,.17),(0,0,T),st,e,.06)
    box((6.05,.1,.13),(0,-1.27,T-.2),gold,e,.04); box((6.05,.1,.13),(0,-1.27,T-1.92),gold,e,.04)
    box((4.2,.14,1.35),(-.2,-1.31,T-1.05),clay('#F2B632',.5),e,.08); box((4.0,.16,1.17),(-.2,-1.33,T-1.05),clay('#FFF3DA',.6),e,.06); picture('tex-ckt.png',(2.55,.98),(.5,-1.43,T-1.05),e,rough=.6); picture('f2/d_ckt.png',(1.35,1.35),(-1.5,-1.44,T-1.0),e,rough=.4)
    for s in (-1,1): put(torus((s*2.0,-1.35,T-2.05),.42,.11,(90,0,0)),clay('#2A2430',.6),e); put(tube([V((s*2.0,-1.4,T-2.05)),V((s*2.0,-1.2,T-2.05))],.17,4),st,e)
    # posts and the striped awning with its bulbs
    for s in (-1,1):
        for y in (-1.15,1.0): put(tube([V((s*2.85,y,T)),V((s*2.85,y,T+5.1))],.085,6),st,e)
    n=11; w=6.9/n
    for i in range(n):
        x=-3.45+w*(i+.5); m=mat(['#DE2F27','#FFF4E2'][i%2],.55,bump=.02)
        bm=bmesh.new(); L=[]
        for (y,z) in ((1.5,T+5.85),(.2,T+5.8),(-1.0,T+5.4),(-1.75,T+5.0),(-1.8,T+4.96)): L.append([bm.verts.new((x-w/2,y,z)),bm.verts.new((x+w/2,y,z))])
        for k in range(1,7): a=pi*k/6; pass
        for a,b in zip(L,L[1:]): bm.faces.new((a[0],a[1],b[1],b[0]))
        low=[bm.verts.new((x-w/2*cos(pi*k/8),-1.82,T+4.62-.2*sin(pi*k/8))) for k in range(9)]; bm.faces.new([L[-1][0]]+low+[L[-1][1]])
        o=put(mesh_of(bm),m,e,True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.07
    for i in range(6): bulb((-2.5+i*1.0,-1.25,T+4.42),e)
    for x in (-1.6,1.2): lamp((x+CX,-3.4,T+4.0),170,'#FFC070',.5)
    # left end of the counter: greens, plates, eggs, pots, bottles
    b=empty((-2.35,-.7,T+.34),(0,0,0),.6,e); q=random.Random(6); ware([(.02,-.36),(.8,-.36),(1.05,-.02),(1.12,.1),(1.16,.1),(1.08,-.06),(.84,-.42),(.02,-.42)],clay('#FFFDF5',.3),b)
    for x,y,z,r in ((-.42,.1,.12,20),(.1,.36,.12,60),(.46,.0,.12,-30),(-.05,-.35,.14,10),(.05,.05,.42,-50)): egg((x,y,z),(80,0,r),.62); bpy.context.scene.collection.objects[-1].parent=b
    g=empty((-2.45,.35,T+.1),(0,0,0),1,e); put(lathe([(.02,0),(.42,0),(.5,.5),(.46,.5),(.4,.06),(.02,.06)]),st,g)
    for i in range(16): a=i*2.4; r=.1+.34*math.sqrt(i/16); M=Matrix.Translation((cos(a)*r,sin(a)*r,.55+.25*(1-r)))@Euler((rad(60-90*r),0,a+pi/2),'XYZ').to_matrix().to_4x4()@Matrix.Scale(.62,4); put(ball((0,.25,.2),(.3,.1,.55)),clay(['#5FBE3F','#7CD052','#48A636'][i%3],.5),g,False).matrix_local=M
    game('plates',(-1.35,.55,T+.1),0,3.2,e)
    for x,y,h,c in ((-1.45,-.75,.62,'#D92A20'),(-1.1,-.82,.62,'#F2B01E')): put(lathe([(.02,0),(.17,0),(.18,.05),(.18,h*.8),(.1,h),(.07,h+.08),(.03,h+.26),(.02,h+.26)],Matrix.Translation((x,y,T+.08))),mat(c,.25,coat=.6),e)
    for x,y,r,h in ((-.62,.45,.27,.42),(-.02,.62,.27,.36)): put(lathe([(.02,0),(r,0),(r,h),(r*.9,h),(r*.88,.05),(.02,.05)],Matrix.Translation((x,y,T+.08))),st,e)
    # the stove
    put(lathe([(.02,0),(.8,0),(.86,.05),(.8,.3),(.66,.34),(.02,.34)],Matrix.Translation((1.45,.25,T+.08))),mat('#3A3438',.4,.6),e)
    game('cat',(3.18,-3.9,G),-18,3.3)
K=1.0; HO=V((CX-.35,-.9,-.02)); WC=V((CX+1.35,-2.6,T+1.0)); WR=1.14
def hero():
    """Standing behind the counter: one hand on the wok, the other high with fan or turner."""
    o0=empty(HO,(0,0,0),K); inv=lambda p: (V(p)-HO)/K
    hold=inv(WC)+V((-WR/K*1.02,-.0,.12)); up=V((1.72,-.75,-.02)) if who=='chen' else V((1.7,-.75,-.3))
    r=person(who,{'L':[(-1.12,-.62,-2.0),tuple(hold+V((-.22,.1,.12)))],'R':[(1.5,-.3,-1.25),tuple(up)]},o0,False,14,-9,-5)
    if who=='chen': fan(up+V((.02,-.12,.12)),o0,(6,14,-8),1.12)
    else: turner(up+V((0,-.12,-.1)),o0,(10,14,0),1.15)
def thewok():
    wok(WC,WR,None,V((-.95,.2,.16)),(4,8,0)); f=empty(WC,(4,8,0)); cols=[('#EF9A45','#C06522'),('#F7B766','#D9822F'),('#DA8436','#A5531C')]
    curls_of((0,0,-.3),WR*.9,.5,44,cols,9,.075,.026,f,(5,65),(130,260),(.2,.5)); C0=V((0,0,-.25))
    for x,y,a,s in ((.3,-.3,205,.6),(-.35,-.1,20,.62),(.1,.4,120,.55)): shrimp(rot((x*WR,y*WR,.38),(18,0,a),s),f)
    q=random.Random(3)
    for i in range(12): a=i*2.4; r=.75*WR*math.sqrt((i+.5)/12); M=rot((cos(a)*r,sin(a)*r,.38-r*.22),(q.uniform(-20,20),q.uniform(-20,20),q.uniform(0,360)),.55); (bean(M,f) if i%3==0 else scallion(M,.7,.1,f) if i%3==1 else eggbit(M.translation,.13,q,f))
def fly():
    cols=[('#EF9A45','#C06522'),('#F7B766','#D9822F')]; q=random.Random(4)
    def arc(t): a=lerp(.2,2.2,t); return WC+V((.35+cos(a)*.75,-.3,.5+sin(a)*.95))
    for i in range(4): g=empty(arc((i+.5)/4)+V((q.uniform(-.15,.15),0,q.uniform(-.15,.15))),(q.uniform(0,360),q.uniform(0,360),0),.42); curls_of((0,0,0),.62,.2,2,cols,i+20,.15,.05,g,(0,60),(120,220),(.4,.7))
    for t,k in ((.2,.62),(.62,.66)): shrimp(rot(arc(t)+V((0,-.3,.15)),(70,20,t*300),k))
    for i in range(7): p=arc(q.random())+V((q.uniform(-.35,.35),-.3,q.uniform(-.3,.35))); M=rot(p,(q.uniform(0,360),q.uniform(0,360),q.uniform(0,360)),.5); (bean(M) if i%2 else scallion(M,.75,.1))
def blaze():
    q=random.Random(8)
    for i in range(18): a=2*pi*i/18; h=.62*q.uniform(.75,1.25)*(1.25 if sin(a)>0 else .8); flame(WC+V((cos(a)*WR*.72,sin(a)*WR*.72,-.72)),h,.17*q.uniform(.9,1.2),(cos(a)*h*.75,sin(a)*.1))
    lamp(WC+V((0,-.9,-.5)),45,'#FF8A2C',.4)
def held(f):
    """Things that belong to another layer: they cover, but leave a hole."""
    a=set(bpy.data.objects); f()
    for o in set(bpy.data.objects)-a:
        if o.type=='LIGHT': continue
        o.is_holdout=True
if what in('bg','all'): sky(); skyline(); street()
if what in('bg','all'): cart()
elif what in('hero','wok','fire','fly'): held(cart)
if what in('hero','all'): hero()
if what in('wok','all'): thewok()
elif what=='fire': held(thewok)
if what in('fly','all'): fly()
if what in('fire','all'): blaze()
if what in('hero','wok','bg'): lamp(WC+V((0,-.9,-.5)),45,'#FF8A2C',.4)
# light: a warm bulb from the upper left, violet evening from behind, soft fill
area((-4,-10,4),(0,-1,-1.5),4,620,'#FFE0B4'); area((6,-9,2),(0,0,-1.5),5,240,'#FFC0A0'); area((5,6,5),(0,0,0),3,700,'#FF8FB0'); area((-6,5,4),(0,0,0),3,500,'#FFB060'); area((0,-12,-1),(0,0,-2),6,160,'#FFE8D0')
camera((.12,0,1.3),26,4,0,17.4,(0,-1.2,0),1.1 if what in('bg','all') else 0)
done(out)
