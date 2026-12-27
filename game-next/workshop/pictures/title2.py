# The start screen: a night market street, the 头家 tossing his wok at the cart, guests at a table, a sleeping cat.
# python title2.py <layer> <who> <venue> <out.png> [scale] [samples]     layer: all bg hero wok fly fire cart guest1 guest2 cat tail bike blossom
import sys,json; A=sys.argv[:]; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/guests.py').read().split("if len(sys.argv)>3 and sys.argv[0]")[0])
GUESTS=G; FACE=face
_t=open('/tmp/claude-0/s/131350770848/scratchpad/key/title.py').read(); exec(_t[_t.index('def glowing'):_t.index('G=-4.9')]); exec(_t[_t.index('def bulb'):_t.index('T=-2.55')])
layer,who,venue,out=A[1:5]; scale=float(A[5]) if len(A)>5 else .4; samples=int(A[6]) if len(A)>6 else 10
W,H=900,1950; whole=layer in('all','bg'); fresh(W,H,samples,('#C79AA8','#6E66C8',.62),not whole,scale); G=-4.9
def sky():
    m=bpy.data.materials.new('sky'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); e=nt.nodes.new('ShaderNodeEmission'); t=nt.nodes.new('ShaderNodeTexCoord'); s=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); c=r.color_ramp
    c.elements[0].position=0; c.elements[0].color=lin('#FFB98C'); c.elements[1].position=1; c.elements[1].color=lin('#1C1F63')
    for p,h in ((.1,'#F493A0'),(.2,'#B56BB8'),(.33,'#6F55B8'),(.5,'#3F3F9E')): x=c.elements.new(p); x.color=lin(h)
    nt.links.new(t.outputs['Generated'],s.inputs[0]); nt.links.new(s.outputs['Y'],r.inputs[0]); nt.links.new(r.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1); p=bpy.context.active_object; p.scale=(320,150,1); p.rotation_euler=(rad(90),0,0); p.location=(0,190,58); p.data.materials.append(m); p.visible_shadow=False
    q=random.Random(3)
    for x,y,w in ((-30,44,22),(22,52,24),(-6,66,18)):
        for k in range(7): u=(k/6-.5); put(ball((x+u*w,184-k%2,y+q.uniform(-.6,.6)),(w*.15*(1.2-abs(u)*1.2)+.6,1,1.2*(1.3-abs(u)*1.6)+.4)),glowing('#8E6BC4',.8))
    put(ball((-10,186,82),(4.6,1,4.6)),glowing('#FFF4D0',1.5))
    for i in range(46): put(ball((q.uniform(-60,60),187,q.uniform(48,120)),(.22,.2,.22)),glowing('#FFF0D8',1.6))
def skyline():
    """Our own town in the distance."""
    q=random.Random(5)
    for i in range(24):
        x=(i-11.5)*4.4+q.uniform(-1,1); h=q.uniform(20,36)*(1.15 if 6<x<26 else .95); w=q.uniform(3,5.4); c=mixhex('#4C4596','#7A5BAE',q.random()); put_box((w,3,h),(x,150+q.uniform(-4,4),h/2-3),glowing(c,.8))
        for k in range(int(h*w/8)): put_box((.55,.2,.65),(x+q.uniform(-w*.4,w*.4),146,q.uniform(0,h-5)),glowing('#FFD690',1.6))
def umbrella(x,y,c,c2,k=1):
    e=empty((x,y,G),(0,0,0),k); put(tube([V((0,0,0)),V((0,0,4.4))],.07,4),clay('#E9E2D6',.5),e)
    for i in range(10):
        a0,a1=2*pi*i/10,2*pi*(i+1)/10; bm=bmesh.new(); t=bm.verts.new((0,0,4.7)); r=[bm.verts.new((cos(a)*2.3,sin(a)*2.3,3.75-(.12 if j%2 else 0))) for j,a in enumerate((a0,(a0+a1)/2,a1))]; bm.faces.new((t,r[0],r[1])); bm.faces.new((t,r[1],r[2])); o=put(mesh_of(bm),clay([c,c2][i%2],.6),e); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.05
    put(ball((0,-.2,3.35),(.16,.16,.2)),glowing('#FFE0A0',4),e); lamp((x,y-.3,G+3.1*k),130,'#FFB870',.5)
def diner(p,shirt,hair,face,k=1,skin='#F2BE94'):
    e=empty(p,(0,0,face),k); put(lathe([(.02,.0),(.5,.0),(.42,.1),(.36,.75),(.44,.82),(.02,.86)]),clay('#E3352B',.4),e)
    put(melt([ball((0,0,1.35),(.5,.4,.62)),ball((0,0,1.75),(.42,.34,.3))]+[tube([V((s*.42,0,1.75)),V((s*.6,-.25,1.35)),V((s*.4,-.7,1.35))],[.16,.14,.13],10) for s in (-1,1)],None,None,.05,4,keep=True),clay(shirt,.7),e)
    put(ball((0,-.02,2.45),(.52,.5,.5)),mat(skin,.5,sss=.2,bump=0),e); put(cut(ball((0,.05,2.52),(.58,.56,.55)),V((0,-.12,2.42)),V((0,.75,.55)).normalized()),clay(hair),e)
def far_table(x,y,seed,k=1):
    q=random.Random(seed); e=empty((x,y,G),k=k); put(lathe([(.02,1.5),(1.05,1.5),(1.1,1.56),(1.05,1.62),(.02,1.62)]),clay('#C98245',.5),e); put(tube([V((0,0,0)),V((0,0,1.5))],.12,4),clay('#5A3A2E'),e); f=q.uniform(-20,20)
    for a in (0,2.2): put(ball((cos(a)*.5,sin(a)*.5,1.68),(.32,.32,.09)),clay('#FFFDF5',.3),e); put(ball((cos(a)*.5,sin(a)*.5,1.74),(.2,.2,.1)),clay('#D9853A',.4),e)
    for a in (90,180,0): r=rad(a+f); diner((x+cos(r)*1.55*k,y+sin(r)*1.55*k,G),q.choice(['#4F9BD9','#F2C13A','#E8697C','#6FBF7A','#F4EFE6','#8E6BC9','#F28C3A']),q.choice(['#2B2026','#3A2620','#57341F']),a+f-90,k,q.choice(['#F2BE94','#E0A070','#C68457']))
BULBS=[]
def strings():
    for (x0,y0,z0,x1,y1,z1,n) in ((-7,2,10.4,7,3,9.0,11),(-6,10,8.2,8,14,8.8,13),(-7,22,8.6,9,24,9.2,14)):
        P=[V((lerp(x0,x1,i/24),lerp(y0,y1,i/24),lerp(z0,z1,i/24)-4.6*(i/24)*(1-i/24))) for i in range(25)]; put(tube(P,.03,24),clay('#241A38'))
        for i in range(n): p=P[int((i+.5)/n*24)]; BULBS.append(p+V((0,0,-.26))); put(ball(p+V((0,0,-.26)),.19),glowing(['#FFD98A','#FFC85A'][i%2],3)); put(tube([p,p+V((0,0,-.14))],.06,3),clay('#241A38'))
def street(near=True):
    m=bpy.data.materials.new('pave'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.42
    br=nt.nodes.new('ShaderNodeTexBrick'); co=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(co.outputs['Object'],br.inputs['Vector']); nt.links.new(br.outputs['Color'],b.inputs['Base Color'])
    for k,c in (('Color1','#6C5A86'),('Color2','#63527F'),('Mortar','#4C3F6C')): br.inputs[k].default_value=lin(c)
    br.inputs['Scale'].default_value=1; br.inputs['Mortar Size'].default_value=.03; br.inputs['Brick Width'].default_value=1.5; br.inputs['Row Height'].default_value=1.0
    bpy.ops.mesh.primitive_plane_add(size=1); g=bpy.context.object; g.scale=(80,240,1); g.location=(0,90,G); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); g.data.materials.append(m)
    game('street',(-9.4,12,G),66,1.85,glow=1.5); game('street2',(10.0,17,G),-66,1.85,glow=1.5); game('street2',(-10.6,34,G),72,1.7,glow=1.5); game('street',(11.6,40,G),-72,1.7,glow=1.5)
    if near: game('street',(-1.5,56,G),0,1.5,glow=1.7); game('street2',(6.5,56.5,G),0,1.5,glow=1.7); lamp((0,46,2),1500,'#FFB070',3)
    for p,r,h in (((-4.6,60,G),0,2.3),((5.2,64,G),50,2.4),((0.5,74,G),90,2.0)): game('tree',p,r,h)
    for p,r,h in (((7.6,9.5,G),160,3.2),): game('palm',p,r,h)
    if not near: lamp((0,30,3),1200,'#FFA860',2); return
    for x,y,s,k in ((-3.6,12,1,1),(4.6,13.5,2,1),(-1.6,22,3,1),(3.4,25,4,1),(-3.4,32,5,1)): far_table(x,y,s,k)
    umbrella(-3.6,12.4,'#E3473C','#FFF1DC'); umbrella(4.6,13.9,'#E3473C','#FFF1DC'); umbrella(-1.6,22.4,'#2F9E86','#FFF1DC'); umbrella(3.4,25.4,'#F2B632','#FFF1DC')
    lamp((-3.4,7,1.5),520,'#FFB870',1.2); lamp((4,9,1.5),520,'#FFB870',1.2); lamp((0,20,2),900,'#FFA860',1.4); lamp((0,36,3),1500,'#FFA860',2)
# ---------------------------------------------------------------- the cart
T=-2.55; CX=.95; CY=0.0; KC=.86
def cart():
    e=empty((CX,CY,G*(1-KC)),(0,0,0),KC); red=mat('#D62D25',.35,coat=.5); gold=clay('#F2B632',.4); st=STEEL()
    box((6.0,2.5,2.0),(0,0,T-1.05),red,e,.12); box((6.35,2.8,.17),(0,0,T),st,e,.06)
    box((6.05,.1,.13),(0,-1.27,T-.2),gold,e,.04); box((6.05,.1,.13),(0,-1.27,T-1.92),gold,e,.04)
    box((4.6,.14,1.35),(0,-1.31,T-1.05),gold,e,.08); box((4.4,.16,1.17),(0,-1.33,T-1.05),clay('#FFF3DA',.6),e,.06); picture('tex-ckt.png',(2.75,1.05),(.62,-1.43,T-1.05),e,rough=.6); picture('f2/d_ckt.png',(1.35,1.35),(-1.45,-1.44,T-1.0),e,rough=.4)
    for s in (-1,1):
        for y in (-1.3,1.3): put(torus((s*2.0,y,T-1.85),.5,.12,(90,0,0)),clay('#2A2430',.6),e); put(tube([V((s*2.0,y-.06,T-1.85)),V((s*2.0,y+.14,T-1.85))],.2,4),st,e)
        for y in (-1.15,1.0): put(tube([V((s*2.85,y,T)),V((s*2.85,y,T+4.9))],.085,6),st,e)
    n=11; w=6.9/n
    for i in range(n):
        x=-3.45+w*(i+.5); m=mat(['#DE2F27','#FFF4E2'][i%2],.55,bump=.02); bm=bmesh.new(); L=[]
        for (y,z) in ((1.6,T+5.3),(.3,T+6.05),(-.2,T+6.05),(-1.2,T+5.4),(-1.75,T+4.92),(-1.8,T+4.86)): L.append([bm.verts.new((x-w/2,y,z)),bm.verts.new((x+w/2,y,z))])
        for a,b in zip(L,L[1:]): bm.faces.new((a[0],a[1],b[1],b[0]))
        low=[bm.verts.new((x-w/2*cos(pi*k/8),-1.82,T+4.54-.2*sin(pi*k/8))) for k in range(9)]; bm.faces.new([L[-1][0]]+low+[L[-1][1]]); o=put(mesh_of(bm),m,e,True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.07
    for i in range(6): bulb((-2.5+i*1.0,-1.25,T+4.3),e)
    for x in (-1.6,1.2): lamp((x*KC+CX,CY-3.2,1.0),150,'#FFC070',.5)
    lamp((CX,CY-.2,1.4),160,'#FFCF90',.5)
    # on the counter: greens, plates, eggs, bottles
    b=empty((-2.3,-.7,T+.34),(0,0,0),.55,e); ware([(.02,-.36),(.8,-.36),(1.05,-.02),(1.12,.1),(1.16,.1),(1.08,-.06),(.84,-.42),(.02,-.42)],clay('#FFFDF5',.3),b)
    for x,y,z,r in ((-.42,.1,.12,20),(.1,.36,.12,60),(.46,.0,.12,-30),(-.05,-.35,.14,10),(.05,.05,.42,-50)): egg((x,y,z),(80,0,r),.62); bpy.context.scene.collection.objects[-1].parent=b
    game('plates',(-2.35,.55,T+.1),0,3.2,e)
    for x,y,h,c in ((-1.42,-.85,.62,'#D92A20'),(-1.08,-.9,.62,'#F2B01E')): put(lathe([(.02,0),(.17,0),(.18,.05),(.18,h*.8),(.1,h),(.07,h+.08),(.03,h+.26),(.02,h+.26)],Matrix.Translation((x,y,T+.08))),mat(c,.25,coat=.6),e)
    put(lathe([(.02,0),(.8,0),(.86,.05),(.8,.3),(.66,.34),(.02,.34)],Matrix.Translation((1.35,-.2,T+.08))),mat('#3A3438',.4,.6),e)
LOTS=json.load(open(os.path.join(HERE,'lots.json'))); _w=open(os.path.join(HERE,'town.py'),encoding='utf-8').read(); TW=os.path.join(HERE,'tw'); INFO=json.load(open(TW+'/town.json')); exec(_w[_w.index('def b3('):_w.index('def ground(states)')])
SHOP={'kopitiam':(0,9.6,1.0,0,0),'daichow':(0,9.6,1.0,0,0),'restaurant':(0,11,1.0,0,0)}      # x, y, times larger, turn, deeper
def shop(id,wide):
    """The shop of the game standing across the street, its front toward us."""
    new=[o for o in load(id+'-open',1.6)]; bpy.context.view_layer.update(); L=LOTS[id]; ox,oz=(L['at'][0]-450)/33,(L['at'][1]-975)/(33*sin(rad(39))); x,y,k,turn,_=SHOP[id]; k*=wide/L['w']
    M=Matrix.Translation((x,y,G+.02))@Matrix.Rotation(rad(turn)-L['yaw'],4,'Z')@Matrix.Scale(k,4)@Matrix.Translation(-b3(ox,0,oz))
    for o in new:
        if o.parent is None: o.matrix_world=M@o.matrix_world
    for (c,kk,d,lx,ly,lz) in INFO['lots'][id+'-open']['lamps']: lamp(M@b3(lx,ly,lz),kk*k*k*16,'#%06X'%c,.4)
def counter(id):
    e=empty((CX,CY,G*(1-KC)),(0,0,0),KC); st=STEEL(); gold=clay('#F2B632',.4)
    if id=='kopitiam':
        box((6.0,2.5,2.0),(0,0,T-1.05),clay('#F6EBD2',.45),e,.1); box((6.4,2.85,.2),(0,0,T),mat('#F4F1EC',.18,coat=.7),e,.07)
        for i in range(12):
            for j in range(4): box((.46,.06,.42),(-2.75+i*.5,-1.27,T-.4-j*.47),mat(['#2F8F6B','#F4E9CF'][(i+j)%2],.25,coat=.8),e,.03)
    elif id=='daichow':
        box((6.0,2.5,2.0),(0,0,T-1.05),st,e,.08); box((6.4,2.85,.16),(0,0,T),st,e,.05)
        for x in (-2,0,2): box((1.8,.08,1.5),(x,-1.27,T-1.05),mat('#C9CED6',.3,.85),e,.05); put(tube([V((x-.4,-1.4,T-.55)),V((x+.4,-1.4,T-.55))],.05,6),st,e)
        box((6.05,.1,.2),(0,-1.3,T-.18),clay('#E3352B',.4),e,.04)
    else:
        box((6.0,2.5,2.0),(0,0,T-1.05),mat('#A81F1C',.25,coat=.9),e,.1); box((6.4,2.85,.2),(0,0,T),mat('#3A1E18',.2,coat=.9),e,.07)
        for z in (T-.25,T-1.9): box((6.05,.1,.12),(0,-1.27,z),gold,e,.04)
        for x in (-2,0,2): put(torus((x,-1.3,T-1.07),.52,.06,(90,0,0)),gold,e); put(ball((x,-1.3,T-1.07),(.3,.06,.3)),gold,e)
    b=empty((-2.3,-.7,T+.34),(0,0,0),.55,e); ware([(.02,-.36),(.8,-.36),(1.05,-.02),(1.12,.1),(1.16,.1),(1.08,-.06),(.84,-.42),(.02,-.42)],clay('#FFFDF5',.3),b)
    for x,y,z,r in ((-.42,.1,.12,20),(.1,.36,.12,60),(.46,.0,.12,-30),(-.05,-.35,.14,10),(.05,.05,.42,-50)): egg((x,y,z),(80,0,r),.62); bpy.context.scene.collection.objects[-1].parent=b
    game('plates',(-2.35,.55,T+.1),0,3.2,e)
    for x,y,h,c in ((-1.42,-.85,.62,'#D92A20'),(-1.08,-.9,.62,'#F2B01E')): put(lathe([(.02,0),(.17,0),(.18,.05),(.18,h*.8),(.1,h),(.07,h+.08),(.03,h+.26),(.02,h+.26)],Matrix.Translation((x,y,T+.08))),mat(c,.25,coat=.6),e)
    put(lathe([(.02,0),(.8,0),(.86,.05),(.8,.3),(.66,.34),(.02,.34)],Matrix.Translation((1.35,-.2,T+.08))),mat('#3A3438',.4,.6),e)
    lamp((CX,CY-3.0,1.2),260,'#FFC98A',.6)
_cart=cart
def cart(): _cart() if venue=='hawker' else counter(venue)
TC=G+(T-G)*KC      # the top of the counter in the world
K=.92; HO=V((CX-.62,CY+.75,TC+2.42)); WR=1.12; WC=V((CX+1.35*KC,CY-.35,TC+.98))
def hero():
    o0=empty(HO,(0,0,0),K); inv=lambda p: (V(p)-HO)/K; hold=inv(WC)+V((-WR/K*1.0,.05,.14)); up=V((1.75,-.55,-.32 if who=='chen' else -.3))
    person(who,{'L':[(-1.14,-.7,-1.95),tuple(hold+V((-.3,.0,.12)))],'R':[(1.5,-.3,-1.25),tuple(up)]},o0,False,12,-8,-6)
    if who=='chen': fan(up+V((.02,-.12,.12)),o0,(6,14,-8),1.05)
    else: turner(up+V((0,-.12,-.1)),o0,(10,16,0),1.05)
_c=_t[_t.index('def thewok'):_t.index('def held')].replace("V((-.95,.2,.16))","V((-.95,.05,.2))"); exec(_c)
def held(f):
    a=set(bpy.data.objects); f()
    for o in set(bpy.data.objects)-a:
        if o.type!='LIGHT': o.is_holdout=True
# ---------------------------------------------------------------- the guests
TX,TY=-2.75,-3.4
def stool(x,y): e=empty((x,y,G)); r=clay('#E3352B',.35); put(lathe([(.02,1.12),(.62,1.12),(.66,1.18),(.62,1.26),(.02,1.26)],n=40),r,e); [put(tube([V((cos(a)*.42,sin(a)*.42,1.15)),V((cos(a)*.6,sin(a)*.6,.02))],[.1,.09],6),r,e) for a in [pi/4+k*pi/2 for k in range(4)]]; put(torus((0,0,.5),.52,.05),r,e)
def table():
    e=empty((TX,TY,G)); put(lathe([(.02,1.78),(1.28,1.78),(1.36,1.85),(1.28,1.92),(.02,1.92)],n=64),clay('#F3EDE4',.25),e); put(torus((0,0,1.84),1.34,.05),clay('#C9BFB2',.3),e); put(tube([V((0,0,0)),V((0,0,1.8))],.1,4),clay('#4A3A46'),e)
    for a in (0,2.1,4.2): put(tube([V((0,0,.28)),V((cos(a)*.8,sin(a)*.8,.03))],.07,6),clay('#4A3A46'),e)
    p=empty((.35,-.3,1.93),(0,0,0),1,e); put(lathe([(.02,.02),(.36,.02),(.55,.14),(.57,.14),(.38,-.02),(.02,-.02)],n=48),clay('#FFFDF5',.25),p); cols=[('#EF9A45','#C06522'),('#F7B766','#D9822F')]; curls_of((0,0,.1),.42,.22,16,cols,9,.05,.02,p,(5,65),(130,260),(.2,.4)); shrimp(rot((.08,-.06,.36),(18,0,120),.34),p)
    for x,y,c in ((-.62,-.4,'#C97A34'),(.1,.6,'#F2A03A')): put(lathe([(.02,0),(.15,0),(.19,.5),(.02,.5)],Matrix.Translation((x,y,1.93))),mat(c,.15,coat=.8),e); put(tube([V((x+.03,y,2.2)),V((x+.14,y,2.75))],.025,4),clay('#E8453A'),e)
def guest_at(name,mood,p,k,face):
    """One of the customers, seated on a stool, turned to the cart."""
    q=dict(GUESTS[name]); q['mood']={2:FACES[mood]}; root=empty(p,(0,0,face),k); H_=empty(to=root); B=empty(to=root); F.H,F.B=H_,B; F.uneven=False; head(q); q['do'](q); FACE(q,2); lips(FACES[mood][1]); dress(q,mood)
    H_.rotation_euler=Euler((rad(-6),rad(5),0),'YXZ'); w=q['wide']; tr=clay(q.get('trousers','#3E4A78'),.7)
    put(melt([ball((0,.1,-2.75),(.82*w,.72,.5))]+[tube([V((s*.36,-.1,-2.8)),V((s*.42,-1.0,-2.75)),V((s*.42,-1.15,-3.6))],[.36,.33,.24],14) for s in (-1,1)],None,None,.04,6,keep=True),tr,B)
    for s in (-1,1): put(ball((s*.42,-1.3,-3.72),(.24,.38,.17)),clay('#2B2B33'),B)
def guest1(): stool(TX-1.42,TY+.62); guest_at('office-a','joy',(TX-1.38,TY+.55,G+3.42),.8,50)
def guest2(): stool(TX+1.55,TY+1.0); guest_at('auntie-b','joy',(TX+1.5,TY+.95,G+3.42),.8,24)
# ---------------------------------------------------------------- cat, scooter, blossom
CAT=V((2.75,-4.9,G))
def cat():
    e=empty(CAT,(0,0,-14),.86); fur=clay('#F29A3E',.8); dark=clay('#D87722',.8); cream=clay('#FFF1DC',.8)
    put(melt([ball((.35,.1,.52),(1.0,.72,.5)),ball((.95,.05,.5),(.55,.6,.48)),ball((-.45,-.12,.45),(.5,.5,.4))],None,None,.04,6,keep=True),fur,e)
    for x in (.05,.42,.8): put(tube([V((x,-.55,.55)),V((x+.03,-.3,.93)),V((x+.05,.1,1.06)),V((x+.05,.45,.9))],[.03,.09,.09,.03],14,.6),dark,e)
    h=empty((-.92,-.32,.52),(0,-6,-24),1,e); put(ball((0,0,0),(.56,.5,.47)),fur,h); put(ball((-.02,-.4,-.12),(.26,.16,.16)),cream,h); put(ball((-.02,-.56,-.06),(.06,.04,.045)),clay('#E86A7A'),h)
    for s in (-1,1):
        put(melt([ball((s*.32,.0,.38),(.17,.1,.15)),ball((s*.36,.0,.54),(.07,.06,.09))],None,None,.03,4,keep=True),fur,h); put(ball((s*.33,-.09,.42),(.08,.04,.1)),clay('#F7B6A8'),h)
        put(tube([V((s*.34-.01,-.4,.04)),V((s*.22-.01,-.46,-.02)),V((s*.1-.01,-.47,.04))],.022,10),clay('#5A3320'),h)
        for z in (-.12,-.18): put(tube([V((s*.24,-.44,z)),V((s*.6,-.4,z+.02-s*0))],.008,3),clay('#FFFDF5'),h)
    for x in (-.03,-.08): put(tube([V((x+.05,-.3,.44)),V((x+.05,-.42,.36))],.04,4),dark,h)
    for s in (-1,1): put(ball((-.62+s*.26,-.62,.16),(.2,.26,.13)),cream,e)
def tail():
    e=empty(CAT,(0,0,-14),.86); put(tube([V((1.25,.0,.3)),V((1.5,-.45,.2)),V((1.1,-.85,.18)),V((.5,-.92,.2)),V((.12,-.86,.3))],[.17,.17,.16,.15,.1],26,1),clay('#F29A3E',.8),e); put(ball((.12,-.86,.3),(.14,.12,.12)),clay('#FFF1DC',.8),e)
def bike(): game('bike',(4.9,2.6,G),-62,1.9)
def blossom():
    q=random.Random(8); e=empty((-4.9,-3.5,8.6)); m1=[clay(c,.6) for c in ('#F25AA0','#E8408C','#FF86BC')]; gm=[clay(c,.6) for c in ('#4E9E4A','#3C8442','#6CB85A')]
    for (x0,z0,x1,z1,n) in ((-1,2.4,2.6,1.0,15),(-1,1.2,1.5,-1.4,15),(-1,-.2,.6,-3.4,13),(.4,2.6,3.6,2.2,10)):
        P=[V((lerp(x0,x1,t),0,lerp(z0,z1,t)-1.0*t*t)) for t in [i/12 for i in range(13)]]; put(tube(P,[.09]*6+[.05]*7,20),clay('#5A3A2E'),e)
        for i in range(n):
            c=P[int(q.random()**.7*12)]+V((q.uniform(-.45,.45),q.uniform(-.5,.3),q.uniform(-.45,.45))); a0=q.uniform(0,6)
            for j in range(2): a=q.uniform(0,6); put(ball(c+V((cos(a)*.3,.15,sin(a)*.3)),(.26,.06,.13),(0,-math.degrees(a),0)),q.choice(gm),e)
            for d in range(3):
                k=c+V((q.uniform(-.2,.2),-.1-d*.05,q.uniform(-.2,.2))); m=q.choice(m1)
                for j in range(3): a=a0+d+j*2.09; put(ball(k+V((cos(a)*.13,0,sin(a)*.13)),(.15,.05,.12),(0,-math.degrees(a),0)),m,e)
                put(ball(k+V((0,-.06,0)),.035),clay('#FFF3C4'),e)
CAM=lambda: camera((0,0,1.3),34,7,0,23.0)
def stuff():
    """What stands on the counter before him, and the counter: the same in the four shops, so that he fits all of them."""
    counter('daichow')
if layer in('all','bg'):
    sky(); skyline(); street(venue=='hawker'); strings(); bike()
    if venue!='hawker': shop(venue,{'kopitiam':11,'daichow':11.5,'restaurant':10.6}[venue])
if layer=='all':
    for f in (hero,cart,table,thewok,blaze,fly,guest1,guest2,tail,cat,blossom): f()
elif layer=='cart': cart(); table()
elif layer=='hero': held(stuff); hero()
elif layer=='wok': thewok()
elif layer=='fire': held(thewok); blaze()
elif layer=='fly': fly()
elif layer in('guest1','guest2'): held(table); {'guest1':guest1,'guest2':guest2}[layer]()
elif layer=='cat': cat()
elif layer=='tail': held(cat); tail()
elif layer=='blossom': blossom()
# the lamps of the cart shine on what is drawn without it
if layer in('hero','wok','fly','guest1','guest2','cat','tail'):
    for x in (-1.6,1.2): lamp((x*KC+CX,CY-3.2,1.0),150,'#FFC070',.5)
    lamp((CX,CY-.2,1.4),160,'#FFCF90',.5)
if layer in('hero','wok','cart','all'): lamp(WC+V((0,-.9,-.5)),45,'#FF8A2C',.4) if layer!='all' else None
# light: a warm lamp from the upper left, violet evening from behind, soft fill
area((-5,-13,6),(0,0,-2.5),5,1500,'#FFE0B4'); area((8,-11,2),(1,0,-2.5),6,520,'#FFC0A0'); area((6,7,6),(1,0,-1),3,900,'#FF8FB0'); area((-7,5,5),(0,0,-1),3,600,'#FFB060')
CAM()
if layer=='bg' and venue=='hawker':
    from bpy_extras.object_utils import world_to_camera_view as wv
    bpy.context.view_layer.update(); json.dump([[round(100*c.x,2),round(100-100*c.y,2)] for c in (wv(bpy.context.scene,bpy.context.scene.camera,b) for b in BULBS) if 0<c.x<1 and 0<c.y<1],open(os.path.join(os.path.dirname(out),'bulbs.json'),'w'))
done(out); print('DONE',layer,who,venue,flush=True)
