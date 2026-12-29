# 4, 8, 10 · an old round arena of stone on a mountain top: terraces, banners, a colonnade, and behind it a sea of clouds. SKY=dusk (4) | night (8) | fire (10): the same stones in another light, and more of it broken.
SKY=os.environ.get('SKY','dusk')
K={'dusk':dict(a='#A87F92',b='#84607E',a2='#BC93A0',b2='#966F88',floor=('#5C4A78','#6C5480','#7C5E84'),deep='#8E5A78',high='#FFB27A',mid='#D97A8A',flag=('#C8504E','#E0A23E'),sun='#FFBE92',fill='#8E8CFF',room='#FF9EA8',light='#FFB36A'),
   'night':dict(a='#8489BE',b='#5F649E',a2='#999DCC',b2='#7075AE',floor=('#292F5C','#33396C','#3F447C'),deep='#26356E',high='#8FC4FF',mid='#4C6CB8',flag=('#5A6AD0','#6FC8E0'),sun='#C4D6FF',fill='#7F8CFF',room='#9AA4F4',light='#7CE0FF'),
   'fire':dict(a='#94707E',b='#6C4C62',a2='#A67E86',b2='#7E5A6C',floor=('#3C2A46','#4A3048','#5A364A'),deep='#4A1F3E',high='#FF7A3E',mid='#A8324A',flag=('#A83238','#6E3A78'),sun='#FFB89A',fill='#A06CFF',room='#FF7A6A',light='#FF7A3A')}[SKY]
SLAB=lambda:stone(K['a'],K['b']); PALE=lambda:stone(K['a2'],K['b2']); WALL=lambda:stone(K['a'],K['b'],.88,1.1,.45); WALL2=lambda:stone(darker(K['a'],.88),darker(K['b'],.88),.88,1.1,.45)
BROKEN={'dusk':.05,'night':.08,'fire':.2}[SKY]
def esector(e0,e1,a0,a1,z0,z1,m,w=.06,n=4,back=1.0):
    """a stone of an oval ring; e: how far out, as a share of the field"""
    bm=bmesh.new(); A=[lerp(a0,a1,i/n) for i in range(n+1)]; f=lambda e,a,z:bm.verts.new((F1*e*cos(a),F2*e*sin(a),z))
    T0=[f(e0,a,z1) for a in A]; T1=[f(e1,a,z1*back if back!=1 else z1) for a in A]; B0=[f(e0,a,z0) for a in A]; B1=[f(e1,a,z0) for a in A]
    for i in range(n): bm.faces.new((T0[i],T1[i],T1[i+1],T0[i+1])); bm.faces.new((T1[i],B1[i],B1[i+1],T1[i+1])); bm.faces.new((T0[i+1],B0[i+1],B0[i],T0[i]))
    for i in(0,n): bm.faces.new((T0[i],B0[i],B1[i],T1[i]) if i==0 else (T1[i],B1[i],B0[i],T0[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return bev(put(mesh_of(bm),m,None,flat=True),w)
GATES=(90,-90)
def gate_at(a,w=8.5): return any(abs((math.degrees(a)-g+180)%360-180)<w for g in GATES)
def spot(e,a): return F1*e*cos(a),F2*e*sin(a)
def step(e): return max(0,min(5,int((e-1.10)/.075)+1)) if e>1.03 else 0
def bowl(x,y,z,k=1.0,power=360):
    """a stone bowl with fire (blue in the night)"""
    e=empty((x,y,z),(0,0,0),k); put(lathe([(.02,0),(.42,0),(.42,.14),(.26,.24),(.2,.7),(.3,.86),(.66,1.08),(.72,1.3),(.6,1.3),(.5,1.16),(.02,1.1)],n=36),PALE(),e)
    if SKY=='night': [put(ball((dx,dy,1.42+hh*.3),(rr,rr,hh*.62),seg=16),glowing(c,p),e) for dx,dy,hh,rr,c,p in((0,0,.95,.3,'#5FD8FF',2.0),(0,-.06,.6,.19,'#D8F6FF',2.4))]
    else: [flame((dx,dy,1.15),hh,rr,(.05,0),e) for dx,dy,hh,rr in((0,0,1.25,.36),(-.22,-.08,.8,.22),(.22,.05,.85,.22),(.02,-.2,.65,.2))]
    if power: lamp((x,y-.9,z+1.9*k),power,K['light'],.5)
def cloth(x,y,z,turn,c,h=3.0,k=1.0):
    e=empty((x,y,z),(0,0,turn),k); bm=bmesh.new(); L=[]; torn=SKY=='fire'
    for i in range(10): t=i/9; L.append([bm.verts.new((s_*.72,-.1-.1*math.sin(i*.9),-h*t+(0 if i<9 else (.45 if abs(s_)<.3 else -.05)-(q.uniform(0,.7) if torn else 0)))) for s_ in(-1,-.5,0,.5,1)])
    for A,B in zip(L,L[1:]): [bm.faces.new((A[j],A[j+1],B[j+1],B[j])) for j in range(4)]
    o=put(mesh_of(bm),clay(c,.8),e); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.05; put(tube([V((-.95,0,.06)),V((.95,0,.06))],.08,4),clay('#D9A84A',.4),e); w=clay('#F2DDB0',.6); put(lathe([(.02,-.2),(.28,-.15),(.44,.05),(.38,.1),(.02,.1)],Matrix.Translation((0,-.26,-h*.42)),24),w,e).scale=(1,.4,1); [put(tube([V((u,-.27,-h*.42+.2)),V((u+.06,-.27,-h*.42+.31)),V((u-.03,-.27,-h*.42+.44))],.04,6),w,e) for u in(-.18,0,.18)]
def column(x,y,z,h,broken=False,k=1.0):
    e=empty((x,y,z),(0,0,q.uniform(0,40)),k); box((1.5,1.5,.36),(0,0,.18),PALE(),e,.07); flute=lambda a,zz:-.05*(.5+.5*cos(a*12)); n=max(1,int(h/1.0)); z_=.36
    for i in range(n): r=.56-.02*i; put(lathe([(.02,0),(r-.03,0),(r,.04),(r,h/n-.05),(r-.03,h/n-.01),(.02,h/n-.01)],Matrix.Translation((q.uniform(-.03,.03),0,z_)),60,flute),WALL() if i%2 else PALE(),e); z_+=h/n
    if broken: [put(ball((q.uniform(-.3,.3),q.uniform(-.3,.3),z_-.05),(.26,.22,.18)),WALL(),e) for _ in range(3)]
    else: put(lathe([(.02,z_),(.56,z_),(.8,z_+.24),(.8,z_+.34),(.02,z_+.34)],n=40),PALE(),e); box((1.5,1.5,.26),(0,0,z_+.46),WALL(),e,.06)
    return z+(z_+.59)*k
def clouds():
    """the sea of clouds the mountain stands in, lit by this sky"""
    m=bpy.data.materials.new('sea'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new; o=N('ShaderNodeOutputMaterial'); e=N('ShaderNodeEmission'); e.inputs[1].default_value=.8; ge=N('ShaderNodeNewGeometry'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.05,.1,.1); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.6; n.inputs['Detail'].default_value=5; L(ge.outputs['Position'],mp.inputs[0]); L(mp.outputs[0],n.inputs['Vector']); r=N('ShaderNodeValToRGB'); c=r.color_ramp; c.elements[0].position=.34; c.elements[0].color=lin(K['deep']); c.elements[1].position=.72; c.elements[1].color=lin(K['high']); x=c.elements.new(.55); x.color=lin(K['mid']); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],e.inputs[0]); L(e.outputs[0],o.inputs[0])
    z=G-9; bm=bmesh.new(); bm.faces.new([bm.verts.new(v) for v in((-90,-90,z),(90,-90,z),(90,140,z),(-90,140,z))]); ob=put(mesh_of(bm),m,None,flat=True); ob.visible_shadow=False; ob.visible_diffuse=False
    P={'dusk':['#F2A08E','#E08A9A','#FFC49A'],'night':['#3F5CA6','#5A7CC4','#34508F'],'fire':['#7A3050','#94404E','#5E2A52']}[SKY]
    for i in range(150):       # heads of cloud
        x,y=q.uniform(-40,40),q.uniform(44,86); 
        if far(x,y)<1.72: continue
        k=q.uniform(1.6,3.6); E=empty((x,y,z+q.uniform(-.6,1.2))); c_=q.choice(P); mm=mat(c_,.95,sss=.2,bump=0); b=mm.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c_); b.inputs['Emission Strength'].default_value=.4
        put([ball((dx*k,dy*k,dz*k),(r*k,r*k*.8,r*k*.62)) for dx,dy,dz,r in((0,0,0,1),(-.9,.1,-.1,.68),(.92,0,-.12,.72),(.3,.3,.36,.6),(-.4,-.3,.2,.55))],mm,E)
    if SKY=='night':
        for i in range(60): put(ball((q.uniform(-32,32),q.uniform(52,84),z+q.uniform(3,6)),q.uniform(.06,.15),seg=8),glowing('#EAF6FF',2.2),None)
    if SKY=='fire':       # the sky is torn: a long wound with light in it
        P_=[V((-30,63,z+2.6)),V((-19,66.5,z+2.6)),V((-9,61.5,z+2.6)),V((-1,65,z+2.6)),V((9,60.5,z+2.6)),V((18,64.5,z+2.6)),V((30,61.5,z+2.6))]; put(tube(P_,[.1,.9,1.5,1.7,1.4,.8,.1],80,.25),glowing('#FFD27A',1.8),None); put(tube([p-V((0,0,.25)) for p in P_],[.2,1.7,2.5,2.8,2.4,1.6,.2],80,.2),glowing('#FF5A3A',1.1),None)
        for i in (1,2,3,4,5): s=1 if i%2 else -1; put(tube([P_[i],P_[i]+V((1.6,s*3,0)),P_[i]+V((1.0,s*6,0))],[.7,.35,.04],14,.25),glowing('#FF7A4A',1.3),None)
def world():
    field(ground_mat(list(K['floor']),.17,.5,2.4),0,0,.12)
    # the field ends: beyond the last terrace the mountain falls away. A lid over the far ground: clouds
    for o in list(bpy.data.objects):
        if o.type=='MESH' and o.data.materials and o.data.materials[0].name.startswith('land'):
            for v in o.data.vertices:
                e=far(v.co.x,v.co.y)
                if e>1.62: v.co.z=G-min(16,(e-1.62)*60)
    clouds()
    # the floor: big worn slabs in rings, most of them still there
    for r0,r1,n,part in ((8.0,10.2,26,.86),(10.35,12.5,32,.74),(12.65,14.4,36,.6),(15.7,17.6,42,.6),(17.75,19.6,46,.55)):
        for i in range(n):
            if q.random()>part-(.12 if SKY=='fire' else 0): continue
            t=2*pi*i/n; sector(r0,r1,t+.014,t+2*pi/n-.014,G-.5,G+q.uniform(.02,.09),stone(*(( darker(K['a'],.7),darker(K['b'],.74)) if i%2 else (darker(K['a'],.76),darker(K['b'],.8))),.88,1.4,.3),None,.07)
    for e0,e1,n,part in((.93,1.0,64,.6),(.84,.92,60,.32)):
        for i in range(n):
            t=2*pi*i/n
            if q.random()<part and math.hypot(*spot(e0,t))>20.2: esector(e0,e1,t+.008,t+2*pi/n-.008,G-.4,G+q.uniform(.02,.09),stone(darker(K['a'],.74),darker(K['b'],.78),.88,1.4,.3))
    reach(SLAB(),PALE())
    # the wall around it, and the terraces: high at the back, low in front so that they hide nothing
    H=lambda a:lerp(.42,1.0,.5+.5*sin(a)); N_=56
    for i in range(N_):
        t=2*pi*i/N_; u=t+2*pi/N_; c=(t+u)/2
        if gate_at(c): continue
        h=2.3*H(c)
        for j in range(3): 
            if q.random()>BROKEN*.4 or j<2: esector(1.04,1.09,t+.004+(.02 if j%2 else 0),u-.004+(.02 if j%2 else 0),G+h*j/3-(.3 if j==0 else 0),G+h*(j+1)/3-.03,WALL() if (i+j)%2 else WALL2(),.06)
        if q.random()>BROKEN: esector(1.028,1.10,t+.004,u-.004,G+h,G+h+.28*H(c)+.05,PALE(),.06)
        for s in range(5):
            e0=1.10+.085*s; z=G+h+(.72*(s+1)-.45)*H(c); gone=q.random()<BROKEN*(.5+.2*s); esector(e0-.002,e0+.087,t-.004,u+.004,G-.6,z-(.8 if gone else .16),WALL2(),0)
            if gone: [put(ball((*spot(e0+q.uniform(.02,.07),lerp(t,u,q.random())),z-.75),(q.uniform(.24,.5),q.uniform(.2,.4),.26)),WALL(),None) for _ in range(4)]; continue
            esector(e0,e0+.083,t+.003,u-.003,G-.6,z+q.uniform(-.03,.03),[WALL,PALE,WALL2][(i+s)%3](),.07)
        if math.sin(c)>-.2: z=G+h+(.72*5-.45)*H(c); esector(1.522,1.70,t-.001,u+.001,G-7,z-.05,WALL2(),.08); esector(1.525,1.612,t+.003,u-.003,z-.1,z+.02,PALE() if i%2 else WALL(),.06); esector(1.616,1.70,t+.003,u-.003,z-.1,z+.03,WALL() if i%2 else PALE(),.06)
    # stairs up through the terraces beside the bowls; bowls of fire on the wall, banners under them
    for i in range(16):
        c=2*pi*(i+.5)/16
        if gate_at(c,13): continue
        x,y=spot(1.065,c); h=2.3*H(c); bowl(x,y,G+h+.3*H(c),1.15 if y>0 else .95,380 if y>-14 else 220)
        if y>4 and i%2==0:
            for d in(-.135,.135): X,Y=spot(1.033,c+d); cloth(X,Y-.15,G+h-.05,math.degrees(math.atan2(F2*sin(c+d),F1*cos(c+d)))-90,K['flag'][0 if d<0 else 1],2.0,.95)
    # the gate at the back: two square towers and an arch, dark inside; a wok over it
    for gy,k in((28.9,1.0),(-30.0,.55)):
        g=empty((0,gy,G),(0,0,0),(1,1,k)); 
        for s in(-1,1): box((2.5,3.4,6.0),(s*4.0,.6,3.0),WALL(),g,.12); box((2.9,3.8,.5),(s*4.0,.6,6.1),PALE(),g,.1); [box((.66,.7,.7),(s*4.0+d,-.8,6.65),WALL2(),g,.08) for d in(-1.0,0,1.0)]
        if gy>0:
            for i in range(11): t=pi*(i+.5)/11; o=empty((2.72*cos(t),-.7,2.5+2.3*sin(t)),(0,-math.degrees(t)+90,0),1,g); box((.86,1.3,.72),(0,0,0),PALE() if i%2 else WALL(),o,.07)
            box((6.2,2.4,1.5),(0,.6,5.3),WALL2(),g,.1); box((6.6,2.8,.42),(0,.6,6.1),PALE(),g,.1); quads([((-2.6,.1,0),(2.6,.1,0),(2.6,.1,4.6),(-2.6,.1,4.6))],glowing({'dusk':'#5A3050','night':'#1E2A5C','fire':'#C23E2E'}[SKY],.8),g)
            for i in range(6): put(tube([V((-2.1+i*.84,-.05,0)),V((-2.1+i*.84,-.05,1.9 if SKY=='fire' and i in(2,3) else 4.7))],.1,4),clay('#4A4460',.5),g)
            wm=clay('#F0C46A',.4); put(torus((0,-.75,5.55),.8,.12,(90,0,0)),wm,g); put(lathe([(.02,-.34),(.3,-.28),(.52,0),(.46,.06),(.02,.06)],Matrix.Translation((0,-.8,5.5)),28),wm,g); [put(tube([V((u,-.85,5.7)),V((u+.07,-.85,5.85)),V((u-.04,-.85,6.02))],.05,6),wm,g) for u in(-.2,0,.2)]
            [cloth(s*4.0,gy-1.15,G+5.5,0,K['flag'][0],3.6,1.1) for s in(-1,1)]; [bowl(s*4.0,gy+.9,G+6.35,1.2,520) for s in(-1,1)]; lamp((0,gy-3.6,G+2.6),420,K['light'],.8)
    # over the gate a hall, and on its roof the great wok with the fire of the games
    hz=G+5.2; box((9.4,15,6),(0,38.6,G+2.2),WALL2(),None,.1); box((9.8,15.4,.4),(0,38.6,hz),PALE(),None,.08)
    for i in range(2): put(lathe([(.02,0),(2.9-.6*i,0),(2.9-.6*i,.42),(.02,.42)],Matrix.Translation((0,33.7,hz+.2+.42*i)),60),PALE() if i%2 else WALL(),None)
    put(lathe([(.02,0),(1.1,0),(.8,.3),(.75,.6),(1.0,.9),(.02,.9)],Matrix.Translation((0,33.7,hz+1.02)),40),WALL(),None); put(lathe([(.02,0),(1.0,.06),(2.0,.62),(2.6,1.45),(2.7,1.5),(2.66,1.6),(2.5,1.56),(1.8,.8),(.02,.5)],Matrix.Translation((0,33.7,hz+1.75)),72),mat({'dusk':'#E0A040','night':'#A8B4DC','fire':'#C8803A'}[SKY],.32,.8,bump=.05),None); [put(torus((s*2.75,33.7,hz+3.1),.42,.12,(90,0,0)),mat('#C8893A',.32,.8,bump=.05),None) for s in(-1,1)]
    if SKY=='night': [put(ball((dx,33.7+dy,hz+2.8+hh*.35),(rr,rr,hh*.6),seg=20),glowing(c,p_),None) for dx,dy,hh,rr,c,p_ in((0,0,2.5,.9,'#5FD8FF',1.7),(-1.0,-.2,1.6,.52,'#5FD8FF',1.7),(1.0,-.1,1.7,.52,'#5FD8FF',1.7),(0,-.7,1.5,.52,'#D8F6FF',2.0))]
    else: fire((0,33.7,hz+2.5),1.25,2.3,16,5); flame((0,33.5,hz+2.4),3.0,.9,(.1,0))
    lamp((0,29.6,hz+4.2),900,K['light'],1.0)
    # the colonnade over the last terrace
    tops=[]
    for i in range(25):
        a=rad(8+i*164/24)
        if abs(math.degrees(a)-90)<9: tops.append(None); continue
        x,y=spot(1.63,a); br=q.random()<{'dusk':.22,'night':.3,'fire':.5}[SKY]; z0=G+2.3*H(a)+(.72*5-.45)*H(a); h=q.uniform(1.2,3) if br else 4.2; zt=column(x,y,z0-.1,h,br); tops.append(None if br else (x,y,zt))
    for a,b in zip(tops,tops[1:]):
        if a and b: A,B=V(a),V(b); d=B-A; box((d.length+.9,1.2,.55),tuple((A+B)/2+V((0,0,.26))),PALE(),None,.08,(0,-math.degrees(math.atan2(d.z,math.hypot(d.x,d.y))),math.degrees(math.atan2(d.y,d.x))))
    # what lies on the floor: pieces of columns, blocks, dry tufts; in the last light small fires and cracks with light in them
    for x,y,t in((-12.6,11.2,24),(13.6,-9.0,-30),(-9.0,-15.8,50),(10.8,17.4,12),(-17.6,-9.8,-18),(17.6,7.6,66),(4.8,23.2,-10)):
        e=empty((x,y,G+.42),(0,90,t)); put(lathe([(.02,-.7),(.5,-.7),(.53,-.62),(.5,.6),(.44,.72),(.02,.66)],n=60,wave=lambda a,z:-.04*(.5+.5*cos(a*12))),PALE(),e); [put(ball((x+q.uniform(-1.4,1.4),y+q.uniform(-1.1,1.1),G+.08),(q.uniform(.16,.34),q.uniform(.14,.28),.18)),WALL(),None) for _ in range(4)]
    for i in range(70):
        a=q.uniform(0,6.3); r=q.uniform(8.8,24); x,y=r*cos(a),r*sin(a)
        if abs(r-REACH)>.9 and far(x,y)<.98: put(ball((x,y,G+.04),(q.uniform(.1,.26),q.uniform(.1,.22),q.uniform(.07,.14))),WALL(),None)
    t_=[clay({'dusk':'#8C6E9A','night':'#4E6CA8','fire':'#6E4A5E'}[SKY],.9),clay({'dusk':'#A8848E','night':'#5A8AB0','fire':'#7E5460'}[SKY],.9)]
    for i in range(150):
        x,y=q.uniform(-20,20),q.uniform(-26,26); d=math.hypot(x,y)
        if d<8.3 or abs(d-REACH)<.7 or far(x,y)>1: continue
        c=q.choice(t_); u=q.uniform(.8,1.4)
        for k in range(4): a=q.uniform(0,6.3); put(tube([V((x,y,G)),V((x+.09*u*cos(a),y+.09*u*sin(a),G+.2*u)),V((x+.24*u*cos(a),y+.24*u*sin(a),G+.34*u))],[.05*u,.045*u,.01],5,1,True,6),c,None)
    if SKY=='fire':
        def crack(P,w,c,power,z):
            bm=bmesh.new(); L=[]
            for j,p in enumerate(P):
                d=(P[min(j+1,len(P)-1)]-P[max(j-1,0)]).normalized(); s=V((-d.y,d.x,0)); u=w*(.12 if j in(0,len(P)-1) else 1 if j%2 else .62); L.append((bm.verts.new(p+s*u+V((0,0,z))),bm.verts.new(p-s*u+V((0,0,z)))))
            for A,B in zip(L,L[1:]): bm.faces.new((A[0],A[1],B[1],B[0]))
            put(mesh_of(bm),glowing(c,power),None,flat=True,shadow=False)
        for a0,e0,e1 in((.42,1.0,.84),(1.12,1.01,.72),(2.05,1.01,.74),(2.75,1.0,.86),(3.55,1.0,.84),(4.35,1.01,.7),(5.05,1.01,.72),(5.8,1.0,.85)):
            n=9; a=a0; P=[]
            for j in range(n+1): e=lerp(e0,e1,j/n); a+=(1 if j%2 else -1)*q.uniform(.012,.05)+.012; P.append(V((F1*e*cos(a),F2*e*sin(a),G+.12)))
            Q=[P[4]]
            for j in range(4): Q.append(Q[-1]+V((q.uniform(-.7,.7)+.5*cos(a0+1.4),q.uniform(-.5,.5)+.7*sin(a0+1.4),0)))
            for R,k in((P,1),(Q,.6)): crack(R,.42*k,'#2A141E',1,0); crack(R,.26*k,'#C23A22',1.0,.012); crack(R,.13*k,'#FFB04A',1.8,.024)
            lamp((P[3].x,P[3].y,G+.8),110,'#FF6A2A',.4)
        for i,(x,y,z,k) in enumerate(((-15.5,24.5,G,1.1),(16.8,22.0,G,1.0),(19.6,-12.6,G,1.0),(-19.4,-14,G,.9),(-13.5,37.5,G+5.2,1.5),(18.0,33.0,G+5.2,1.4),(9.5,41.5,G+5.6,1.4),(-23.5,24,G+4.4,1.3))): 
            [put(ball((x+.6*k*cos(a),y+.5*k*sin(a),z+.15),(.42*k,.36*k,.3*k)),stone('#5A4458','#3E2E44',.9,1.2,.5),None) for a in(0,1.6,3.1,4.6)]; fire((x,y,z+.15),.42*k,1.5*k,10,i+3); lamp((x,y-1.2,z+1.8*k),420*k,'#FF7A32',.8)
        for i in range(60): a=q.uniform(0,6.3); r=q.uniform(10,40); put(ball((r*cos(a),r*sin(a),G+q.uniform(1,7)),q.uniform(.04,.085),seg=8),glowing('#FFA04A',2.6),None).visible_shadow=False
    if SKY=='night':
        for i in range(34): a=q.uniform(0,6.3); r=q.uniform(12,34); put(ball((r*cos(a),r*sin(a),G+q.uniform(1,4)),q.uniform(.05,.08),seg=8),glowing('#A8E8FF',2.4),None).visible_shadow=False
    M={'dusk':('#FFC8B0',.22),'night':('#9FC0F0',.32),'fire':('#C87890',.3)}[SKY]
    for i,(x,y,w,d) in enumerate(((-15,21,11,7),(15,20,11,7),(-17,-8,8,9),(17,-10,8,9),(0,-24,18,6))): mist((x,y,G+.8+.12*i),(w,d),M[0],M[1],.2,i+1)
def light():
    if SKY=='dusk': sun((.72,.42,-.52),2.1,K['sun'],5)
    elif SKY=='night': sun((.42,.5,-.76),1.5,K['sun'],5)
    else: sun((.42,.5,-.76),1.55,K['sun'],6)
    sun((-.6,.25,-.6),.7,K['fill'],30); area((0,16,13),(0,0,0),12,950,K['room']); lamp((0,-5,5.5),260,'#FFC48A',1.0)
