# The rooms behind the counter: read into kitchen2.py at #ROOMS.
def nodes_(kind,c1,c2,rough,scale,rotz=0,coat=0,**inp):
    m=bpy.data.materials.new(kind); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; t=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; mp.inputs['Rotation'].default_value=(0,0,rad(rotz)) if not hasattr(rotz,'__len__') else [rad(a) for a in rotz]; x=nt.nodes.new('ShaderNodeTex'+kind); x.inputs['Color1'].default_value=lin(c1); x.inputs['Color2'].default_value=lin(c2)
    if kind=='Checker': x.inputs['Scale'].default_value=1
    else: x.offset=0; x.inputs['Scale'].default_value=1; x.inputs['Mortar'].default_value=lin(inp.get('grout','#FFFFFF')); x.inputs['Mortar Size'].default_value=.03; x.inputs['Brick Width'].default_value=1; x.inputs['Row Height'].default_value=1
    nt.links.new(t.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],x.inputs['Vector']); nt.links.new(x.outputs[0],b.inputs['Base Color']); return m
Y=15.0
def shell(floor,wall,ceil=None,top=10.4,half=11):
    put_box((60,60,.1),(0,20,G-.05),floor)
    if wall: put_box((2*half+4,.3,top-G),(0,Y,(top+G)/2),wall)
    if ceil: put_box((2*half+4,Y+14,.3),(0,(Y-14)/2,top),ceil)
def table2(x,y,seed,top='#F5F1EA',leg='#3A2620',r=1.12,cloth=None,stool='#E3352B',n=3,shirts=None,back=None):
    q=random.Random(seed); e=empty((x,y,G))
    if cloth: c=clay(cloth,.7); put(lathe([(.02,1.62),(r,1.62),(r+.05,1.56),(r+.08,1.1),(r+.16,.62),(r+.13,.6),(r,1.1),(.02,1.4)]),c,e)
    else: put(lathe([(.02,1.48),(r-.05,1.48),(r,1.54),(r-.05,1.62),(.02,1.62)]),clay(top,.25),e); put(tube([V((0,0,0)),V((0,0,1.5))],.1,4),clay(leg),e); put(lathe([(.02,0),(.5,0),(.4,.12),(.02,.16)]),clay(leg),e)
    for k in range(4): a=q.uniform(0,6.3); d=.55; put(ball((cos(a)*d,sin(a)*d,1.68),(.28,.28,.08)),clay('#FFFDF5',.3),e); put(ball((cos(a)*d,sin(a)*d,1.75),(.19,.19,.1)),clay(q.choice(['#D9853A','#E2502E','#58A544','#F2C13A']),.4),e)
    f=q.uniform(-20,20)
    for i,a in enumerate((90,180,0,145)[:n]):
        t=rad(a+f); p=(x+cos(t)*(r+.55),y+sin(t)*(r+.55),G); diner(p,q.choice(shirts or ['#4F9BD9','#F2C13A','#E8697C','#6FBF7A','#F4EFE6','#8E6BC9','#F28C3A']),q.choice(['#2B2026','#3A2620','#57341F']),a+f-90,1.0,q.choice(['#F2BE94','#E0A070','#C68457']))
        if back: be=empty(p,(0,0,a+f-90)); put(box_((1.0,.12,1.5),(0,.52,1.5)),clay(back,.5),be)
def fan_(x,y,z,c='#F4EFE4',rot=0,L=2.1,rod=1.6):
    e=empty((x,y,z),(0,0,rot)); m=clay(c,.4); put(tube([V((0,0,0)),V((0,0,rod))],.07,3),clay('#6A4A3A'),e); put(lathe([(.02,-.3),(.3,-.26),(.42,-.05),(.34,.16),(.02,.2)]),m,e)
    for a in (0,120,240): put(move(box_((L,.5,.06),(L/2+.35,0,-.06)),rot_((0,0,0),(10,0,a))),m,e)
def rot_(p,r): return rot(p,r,1)
def globe(x,y,z,r=.42,rod=2,c='#FFE3A8',cap='#6A4A3A',p=120): put(ball((x,y,z),(r,r,r*.92)),glowing(c,2.6)); put(lathe([(.02,0),(r*.5,0),(r*.36,.2),(.02,.24)],Matrix.Translation((x,y,z+r*.8))),clay(cap)); put(tube([V((x,y,z+r)),V((x,y,z+rod+r))],.035,3),clay(cap)); (lamp((x,y-.2,z-.6),p,'#FFC98A',.5) if p else None)
def board(x,z,w,h,frame,face,y=None,lines=0,seed=1,cols=('#FFF6E2','#FFD23C')):
    y=Y-.2 if y is None else y; box((w,.2,h),(x,y,z),frame,None,.06); box((w-.34,.1,h-.34),(x,y-.12,z),face,None,.03); q=random.Random(seed)
    for i in range(lines): u=(i+.5)/lines; ww=(w-.9)*q.uniform(.45,.85); put_box((ww,.05,(h-.6)/lines*.42),(x-(w-.9)/2+ww/2,y-.19,z+(h-.5)/2-(h-.5)*u),glowing(cols[i%len(cols)],.75))
def plant(x,y,k=1): 
    put(lathe([(.02,0),(.5,0),(.66,.9),(.6,.94),(.02,.8)],Matrix.Translation((x,y,G))@Matrix.Scale(k,4)),clay('#C5673A',.6)); 
    for i in range(16): a=i*2.4; l=(1.5+.7*sin(i*1.7))*k; put(tube([V((x,y,G+.8*k)),V((x+cos(a)*l*.35,y+sin(a)*l*.35,G+.8*k+l*.9)),V((x+cos(a)*l*.8,y+sin(a)*l*.8,G+.8*k+l*.9))],[.05*k,.2*k,.02],10,.25),clay(['#3E9A45','#6CBB4A','#2E7D3C'][i%3],.5))
def finish(at=(.2,0,1.2),h=12.6): camera(at,24,3,0,h,(0,1,0),.5)
def k_room2(v):
    global G
    G=-4.9; sky={'kopitiam':('#C9A27E','#FFF3DC',.75),'daichow':('#8A6A86','#7A66C8',.55),'restaurant':('#8A4A3E','#FFD9A8',.6),'court':('#C08A74','#C9A6D8',.62)}[v]; fresh(1300,1150,SA,sky,False,SC); globals()['room_'+v]()
def room_kopitiam():
    wd=wood('#8E5530','#6B3B1E'); cream=clay('#FFF3D6',.8); top=9.6
    shell(nodes_('Checker','#F3E7CF','#5FA487',.3,.62,0,.5),cream,clay('#F6E3BE',.8),top)
    put_box((30,.12,4.6),(0,Y-.2,G+2.3),nodes_('Brick','#35946B','#49A97E',.18,1.15,(90,0,0),.7,grout='#E9F3E2')); put_box((30,.3,.26),(0,Y-.3,G+4.66),wd); put_box((30,.3,.3),(0,Y-.3,top-1.0),wd)
    for y in (0,4,8,12): put_box((30,.4,.44),(0,y,top-.3),wd)
    for x in (-6.6,.0,6.6):                                          # wooden windows full of morning light
        box((3.5,.3,3.9),(x,Y-.25,G+7.3),wd,None,.08); put_box((2.9,.1,3.3),(x,Y-.42,G+7.3),glowing('#FFF1C9',1.25)); put_box((.18,.16,3.3),(x,Y-.5,G+7.3),wd); put_box((2.9,.16,.16),(x,Y-.5,G+8.1),wd)
        for s in (-1,1):
            for k in range(9): put(move(box_((.98,.1,.2),(0,0,0)),rot((x+s*2.0,Y-.62,G+5.95+k*.34),(28,0,s*-24),1)),clay('#3E9A74',.5))
    box((2.3,.5,1.9),(-3.3,Y-.4,G+7.5),wd,None,.08); put(ball((-3.3,Y-.68,G+7.5),(.8,.08,.8)),clay('#FFFBEF',.3)); [put(tube([V((-3.3,Y-.8,G+7.5)),V((-3.3+a,Y-.8,G+7.5+b))],.045,2),clay('#3A2620')) for a,b in ((0,.58),(.36,.14))]
    board(3.3,G+7.4,2.3,3.3,wd,clay('#2E5A48',.7),lines=6)
    # a long cupboard with tins and jars along the wall
    box((5.6,1.4,2.5),(-6.4,Y-1.2,G+1.25),wd,None,.08); box((5.9,1.6,.16),(-6.4,Y-1.2,G+2.56),clay('#F4EFE8',.2),None,.05)
    for i in range(6): x=-8.6+i*.9; put(lathe([(.02,0),(.33,0),(.35,.05),(.35,.78),(.3,.86),(.02,.86)],Matrix.Translation((x,Y-1.4,G+2.65))),clay(['#E8483A','#F2B632','#3E86C8','#F28C3A','#4FA35A','#E8697C'][i],.3)); put(lathe([(.02,.86),(.36,.86),(.36,1.0),(.02,1.04)],Matrix.Translation((x,Y-1.4,G+2.65))),STEEL())
    fan_(-2.9,6,top-2.2,rot=20); fan_(4.4,9.5,top-2.2,rot=70); fan_(5.6,2.5,top-1.9,rot=10)
    for x,y,z in ((-5.6,7.5,6.0),(1.2,8,6.2),(7.4,7.5,6.0)): globe(x,y,z,.46,top-z-.6,'#FFE9B8',p=90)
    for x,y,s,n in ((-4.7,8.2,5,3),(1.6,10.2,9,3),(6.6,8.0,3,3),(-1.2,4.6,12,3),(4.4,4.0,6,3)): table2(x,y,s,'#F7F4EE','#4A2A1A',n=n,stool='#6A3A20',back='#7A4526')
    plant(9.2,12.6,1.5); plant(-9.6,12.8,1.4)
    area((7,-6,9),(0,8,-1),6,2100,'#FFF0D6'); area((-9,2,6),(0,10,0),5,700,'#FFD9A0'); area((0,8,9),(0,9,0),7,700,'#FFF6E4'); finish()
def room_daichow():
    global G
    sky_=globals()['sky']; sky_(); skyline(); put_box((70,200,.1),(0,95,G-.05),nodes_('Checker','#8D7C92','#7C6B86',.35,.5,0,.4)); st=mat('#AEB6C2',.45,.6); top=8.4
    # the zinc roof on its posts, with strip lights under it
    n=46; z=lambda y: top+.075*(y+2); 
    for i in range(n): x=(i-n/2+.5)*.62; put(move(tube([V((0,-3,z(-3))),V((0,15,z(15)))],.33,3,.55),Matrix.Translation((x,0,0))),mat(['#B7C0CC','#9AA5B4'][i%2],.4,.55))
    for y in (1,6,11): put_box((32,.3,.36),(0,y,z(y)-.42),clay('#7A4A34'))
    for x in (-8.8,8.8):
        for y in (2,11): put(tube([V((x,y,G)),V((x,y,z(y)-.3))],.2,4),clay('#3E8E84',.5))
    for x,y in ((-4.6,3),(3.8,3),(-.4,8),(6.2,9),(-7,9)): put_box((3.4,.16,.16),(x,y,z(y)-1.25),glowing('#FFF6DC',5)); put_box((3.6,.26,.12),(x,y,z(y)-1.12),clay('#E9E4DA')); [put(tube([V((x+s*1.4,y,z(y)-1.1)),V((x+s*1.4,y,z(y)-.5))],.03,2),clay('#5A4A50')) for s in (-1,1)]; lamp((x,y,z(y)-2.0),260,'#FFE7BE',.8)
    # shophouses behind, a wall of tanks, crates, a big banner without words
    game('street',(-7.4,30,G),50,2.0,glow=1.6); game('street2',(13,34,G),-62,1.9,glow=1.6); game('palm',(4.4,27,G),30,2.5); game('palm',(-1.6,33,G),80,2.2)
    for i in range(3):
        x=-7.9+i*2.15; box((2.0,1.2,2.0),(x,13.6,G+2.6),glowing('#5FD0E0',.95),None,.05); box((2.1,1.3,.18),(x,13.6,G+3.7),st,None,.04); box((2.1,1.3,1.5),(x,13.6,G+.8),clay('#4A6A7E',.6),None,.05); q=random.Random(i)
        for k in range(4): put(ball((x+q.uniform(-.7,.7),12.94,G+2.6+q.uniform(-.6,.6)),(.3,.05,.14)),clay(['#F28C3A','#E8483A','#F6F2E8'][k%3],.4))
    for i in range(7): x=5.7+(i%3)*1.35+.3*(i//3); zz=G+.45+(i//3)*.92; box((1.25,1.1,.85),(x,13.2,zz),clay(['#E33B2F','#F2B632','#3E9A74'][i%3],.5),None,.06); [put(lathe([(.02,0),(.12,0),(.12,.2),(.05,.42),(.02,.44)],Matrix.Translation((x-.36+.36*k,13.0,zz+.42))),clay('#4E7A35',.2)) for k in range(3)] if i>=5 else None
    e=empty((.2,13.4,G+4.9)); box((6.8,.16,1.5),(0,0,0),clay('#D92B2B',.6),e,.05); box((6.5,.1,1.2),(0,-.08,0),clay('#FFCB2E',.6),e,.04)
    for i,f in enumerate(('d_gulurou','d_kangkung','d_steamfish','d_sambalprawn')): picture('fin/'+f+'.png' if os.path.exists(K+'fin/'+f+'.png') else 'f2a/'+f+'.png',(1.35,1.35),(-2.35+i*1.56,-.2,.0),e,rough=.6,alpha=True)
    for x,y in ((-9.4,6),): 
        put(tube([V((x,y,G)),V((x,y,G+4.4))],.1,3),clay('#4A4650')); put(torus((x+.1,y-.3,G+4.7),1.0,.06,(82,0,24)),st); [put(move(ball((.45,0,0),(.5,.2,.03)),rot((x+.1,y-.3,G+4.7),(82,0,24),1)@Matrix.Rotation(rad(a),4,'Z')),clay('#5FB8C8',.3)) for a in (0,120,240)]
    for x,y,s,n in ((-4.9,7.8,5,3),(1.4,10.2,9,3),(6.6,7.6,3,3),(-1.6,4.4,12,3),(4.2,3.6,6,3)): table2(x,y,s,cloth='#E23A2E',n=n,r=1.3)
    area((-4,-10,5),(0,4,-1.5),5,620,'#FFE0B4'); area((6,4,5),(0,8,0),5,300,'#FFB870'); finish()
def chandelier(x,y,z,k=1,rod=3):
    g=mat('#F2BE4A',.22,.8); put(tube([V((x,y,z+.4*k)),V((x,y,z+rod))],.05,3),g)
    for r,h,n in ((1.5,0,14),(.95,.55,9)):
        put(torus((x,y,z+h*k),r*k,.07*k),g)
        for i in range(n): a=2*pi*i/n; p=V((x+cos(a)*r*k,y+sin(a)*r*k,z+h*k+.26*k)); put(ball(p,(.13*k,.13*k,.2*k)),glowing('#FFE6AE',4)); put(ball(p-V((0,0,.55*k)),(.07*k,.07*k,.13*k)),glowing('#FFF3D8',1.4))
    put(lathe([(.02,-.5),(.3,-.3),(.36,.2),(.2,.8),(.02,.9)],Matrix.Translation((x,y,z))@Matrix.Scale(k,4)),g); lamp((x,y-.3,z-1.0),420,'#FFCB86',.9)
def lantern(x,y,z,k=1,rod=2,c='#F0301E'):
    put(ball((x,y,z),(.62*k,.62*k,.52*k)),glowing(c,1.15)); g=mat('#F2BE4A',.25,.7)
    for s in (-1,1): put(lathe([(.02,-.07),(.3,-.07),(.3,.07),(.02,.07)],Matrix.Translation((x,y,z+s*.5*k))@Matrix.Scale(k,4)),g)
    for a in range(0,360,45): put(tube([V((x+cos(rad(a))*r_*k,y+sin(rad(a))*r_*k,z+h*k)) for r_,h in ((.3,.44),(.6,.2),(.63,0),(.6,-.2),(.3,-.44))],.018*k,8),g)
    put(tube([V((x,y,z+.5*k)),V((x,y,z+rod))],.03,2),g); put(tube([V((x,y,z-.55*k)),V((x,y,z-1.2*k))],[.1*k,.03*k],4),clay('#F2B632',.5))
def room_restaurant():
    g=mat('#F2BE4A',.26,.75); red=clay('#B3271F',.6); dk=clay('#C23026',.6); top=10.2
    shell(nodes_('Checker','#B8402F','#A13028',.8,.7,45),clay('#F3DDB0',.7),clay('#F7E6C4',.7),top); put_box((30,.2,1.0),(0,Y-.2,top-.6),clay('#C9362B',.5)); put_box((30,.24,.14),(0,Y-.24,top-1.15),g)
    for x in (-9.6,-6.1,6.1,9.6):                                     # panels in golden frames
        box((3.0,.2,7.6),(x,Y-.25,G+6.2),g,None,.08); box((2.7,.2,7.3),(x,Y-.32,G+6.2),dk,None,.05)
        for z in (G+4.2,G+8.2):
            for q_ in (0,45): box((1.5,.1,.1),(0,0,0),g,empty((x,Y-.48,z),(0,0,0)),0) if False else [put(move(box_((1.5,.08,.09),(0,0,s_*.7)),rot((x,Y-.48,z),(0,q_+a_,0),1)),g) for s_ in (-1,1) for a_ in (0,90)]
    # the stage: curtains to both sides of a great golden ring
    put_box((8.6,.3,9.2),(0,Y-.3,G+5.2),clay('#C9362B',.7)); put(torus((0,Y-.7,G+6.4),2.6,.2,(90,0,0)),g); put(torus((0,Y-.7,G+6.4),2.1,.08,(90,0,0)),g); put(ball((0,Y-.55,G+6.4),(2.05,.08,2.05)),clay('#F2C98A',.6))
    for o_ in (-1.05,-.35,.35,1.05):                                  # a window lattice
        for a_ in (45,135): L_=2*math.sqrt(2.0**2-o_*o_); put(move(box_((L_,.1,.1),(0,0,o_)),rot((0,Y-.72,G+6.4),(0,a_,0),1)),g)
    for s in (-1,1):
        for k in range(6): put(move(tube([V((0,0,9.4)),V((s*.1*(k-2),0,5)),V((s*.32*(k-2),-.05,0))],[.34,.3,.42],12,.6),Matrix.Translation((s*(3.0+k*.42),Y-.9,G+.9))),clay(['#D93A2B','#B8261E'][k%2],.55))
    for i in range(9): x=-4.4+i*1.1; put(move(ball((0,0,0),(.72,.2,.62)),Matrix.Translation((x,Y-1.05,G+10.0))),clay(['#E2A92B','#F2C04A'][i%2],.5))
    box((10.4,2.0,.9),(0,Y-1.2,G+.45),clay('#7A2A20',.4),None,.08); box((10.5,2.1,.12),(0,Y-1.2,G+.92),g,None,.04)
    for x,y,z,k in ((-4.7,8,6.2,1.0),(4.7,8,6.2,1.0),(0,3.6,6.9,.9)): chandelier(x,y,z,k,top-z)
    for x,y,z in ((-8.4,5.5,6.4),(8.4,5.5,6.4),(-2.3,10.5,7.4),(2.3,10.5,7.4)): lantern(x,y,z,1.05,top-z)
    for x,y,s,n in ((-5.2,8.2,5,3),(.6,10.4,9,3),(6.4,8.0,3,3),(-1.6,4.6,12,3),(4.4,4.0,6,3)): table2(x,y,s,cloth='#FFF6E6',n=n,r=1.4,back='#E2A92B',shirts=['#8E1F2E','#2E3A66','#F4EFE6','#3E6E5A','#E8B23A','#6A3A7A'])
    area((-4,-10,6),(0,5,-1),6,980,'#FFE9CC'); area((8,2,8),(0,8,0),5,460,'#FFD5A0'); area((0,4,9.5),(0,12,0),7,420,'#FFEBD0'); finish()
def stallfront(x,c,signs,y=None):
    """One stall along the wall of the food court: a striped cloth, a board with a dish, warm light, steel and pots."""
    y=Y-.6 if y is None else y; w=5.6; e=empty((x,y,G)); st=STEEL(); box((w,.3,7.4),(0,.9,3.7),clay('#F6DFB4',.7),e,.05); put(box_((w-.4,.1,3.0),(0,.7,4.4)),glowing('#FFDDA0',.8),e)
    for s in (-1,1): box((.34,1.6,8.2),(s*w/2,.2,4.1),clay('#7A4526',.6),e,.08)
    box((w,1.5,2.5),(0,-.3,1.25),clay(c,.5),e,.08); box((w+.1,1.7,.18),(0,-.3,2.55),st,e,.05); 
    n=10
    for i in range(n): bx=(i-n/2+.5)*w/n; put(move(box_((w/n,1.9,.12),(0,0,0)),rot((bx,-1.0,5.75),(24,0,0),1)),clay(c if i%2 else '#FFF6E6',.6),e); put(move(ball((0,0,0),(w/n/2,.07,.26)),Matrix.Translation((bx,-1.88,5.32))),clay(c if i%2 else '#FFF6E6',.6),e)
    box((w-.2,.3,1.9),(0,-.1,7.3),clay('#7A4526',.6),e,.08); box((w-.5,.2,1.6),(0,-.22,7.3),glowing(c,.62),e,.05)
    for i,f in enumerate(signs): picture(('fin/' if os.path.exists(K+'fin/'+f+'.png') else 'f2a/')+f+'.png',(1.75,1.75),((i-(len(signs)-1)/2)*1.9,-.4,7.3),e,rough=.6,alpha=True)
    q=random.Random(int(x*10)+99)
    for i in range(3): bx=-1.7+i*1.7; put(lathe([(.02,0),(.42,0),(.46,.6),(.42,.66),(.02,.66)],Matrix.Translation((bx,-.4,2.64))),[st,clay('#B5713C'),wood('#E2B873','#C08E48')][(i+int(abs(x)))%3],e)
    put(move(ball((0,0,0),(.5,.42,.48)),Matrix.Translation((.8,.35,4.3))),mat('#F2BE94',.5,sss=.2,bump=0),e); put(lathe([(.02,0),(.42,0),(.5,.34),(.44,.62),(.02,.66)],Matrix.Translation((.8,.38,4.66))),clay('#FFFFFF',.6),e); put(ball((.8,.38,3.4),(.62,.42,.7)),clay(c,.7),e); lamp((x,y-2.6,G+4.2),150,'#FFCB86',.8)
def cone_lamp(x,y,z,rod=2):
    m=wood('#D9A65E','#A8702E',3); put(lathe([(.18,.52),(.62,.2),(.86,-.24),(.8,-.26),(.56,.14),(.16,.44)],Matrix.Translation((x,y,z))),m); [put(torus((x,y,z+h),r,.03),clay('#8A5426')) for r,h in ((.44,.34),(.68,.1),(.85,-.23))]; put(ball((x,y,z-.1),.24),glowing('#FFE6AE',4)); put(tube([V((x,y,z+.5)),V((x,y,z+rod))],.03,2),clay('#4A2E20')); lamp((x,y,z-.7),150,'#FFC98A',.4)
def room_court():
    top=11.2; wd=wood('#A4683A','#7C4A26'); shell(nodes_('Checker','#F0DFC2','#C98A62',.3,.5,0,.5),None,None,top); globals()['sky'](); skyline()
    put_box((40,.3,18),(0,Y+.4,G+3.4),clay('#8A5A4A',.7)) if False else None
    # an open wooden roof: rafters running to the back, beams across
    put(move(box_((34,22,.2),(0,0,0)),rot((0,6,top+1.6),(-5,0,0),1)),clay('#8A5230',.8))
    for x in range(-14,15,2): put(move(box_((.3,22,.5),(0,0,0)),rot((x,6,top+1.2),(-5,0,0),1)),wd)
    for y in (1,7,13): put_box((34,.5,.6),(0,y,top+.5-(y-6)*.09),wd)
    for x,c,f in ((-8.6,'#2E9A8A',('d_kopi','d_toast')),(-2.9,'#E5342B',('d_ckt','d_hokkien')),(2.9,'#F2A313',('d_gulurou','d_friedrice')),(8.6,'#8E3FA8',('d_roastduck','d_peachbuns'))): stallfront(x,c,f)
    for x,y in ((-10.8,4),(10.8,4)): put(tube([V((x,y,G)),V((x,y,top))],.4,4),wd)
    fan_(-4.0,5,top-2.6,'#5A3A2A',15,2.3,2.2); fan_(4.4,7,top-2.6,'#5A3A2A',60,2.3,2.2)
    for x,y,z in ((-7.2,7,5.9),(-.2,8,6.1),(7.2,7,5.9),(1.6,2.8,7.3)): cone_lamp(x,y,z,top-z)
    for x,y,s,n in ((-5.0,8.4,5,3),(1.4,10.0,9,3),(6.8,8.0,3,3),(-1.6,4.8,12,3),(4.6,4.2,6,3)): table2(x,y,s,'#D9964E','#5A3A2E',n=n)
    plant(-9.6,8,1.3); plant(9.8,8.6,1.3)
    area((-5,-10,6),(0,6,-1),6,760,'#FFE6C2'); area((7,2,8),(0,10,0),5,420,'#FFCB90'); finish()
# --------------------------------------------------------------------------- the edge of the roof over the counter
def k_awning2(v):
    if v=='daichow':                                                # wavy zinc, seen from the front, with a red gutter board
        fresh(1300,300,SA,('#8C8FA6','#FFFFFF',.6),True,SC); n=28; w=.5
        for i in range(n): x=(i-n/2+.5)*w; put(tube([V((x,1.8,1.95)),V((x,-.42,.36))],.27,3,.6),mat(['#C6CDD8','#A3ADBC'][i%2],.36,.6)); put(torus((x,-.47,.34),.2,.06,(80,0,0)),mat('#8E98A8',.36,.6))
        box((16,.16,.62),(0,-.3,-.12),clay('#D8382C',.5),None,.05); box((16,.1,.1),(0,-.4,-.4),clay('#FFCB2E',.5),None,.03)
        for i in range(8): put(ball(((i-3.5)*2+.0,-.5,-.1),(.1,.05,.1)),clay('#FFCB2E',.4))
        area((-3,-9,6),(0,0,0),6,900,'#FFF0D8'); area((5,-8,-2),(0,0,0),6,260,'#FFD0A8'); camera((0,0,.55),30,4,0,3.0); return
    if v=='restaurant':                                              # glazed tiles over a carved red beam
        fresh(1300,300,SA,('#B87A6C','#FFF0D8',.6),True,SC); n=28; w=.5; g=mat('#F2BE4A',.24,.75)
        for i in range(n):
            x=(i-n/2+.5)*w
            for k in range(3): put(tube([V((x,1.8-.75*k,1.95-.5*k)),V((x,1.0-.75*k,1.42-.5*k))],[.19,.21],3,.8),clay(['#1E8E78','#2BA58A'][i%2],.14))
            put(ball((x,-.56,.4),(.21,.09,.21)),g); put(ball((x,-.64,.4),(.1,.05,.1)),clay('#D8382C',.3))
        box((16,.2,.56),(0,-.3,-.04),clay('#C22A20',.35),None,.05); box((16,.12,.09),(0,-.42,.2),g,None,.03); box((16,.12,.09),(0,-.42,-.3),g,None,.03)
        for i in range(14): x=(i-6.5)*1.0; put(torus((x,-.42,-.05),.14,.035,(90,0,0)),g); put(tube([V((x+.24,-.42,-.05)),V((x+.76,-.42,-.05))],.03,2),g)
        area((-3,-9,6),(0,0,0),6,900,'#FFF0D8'); area((5,-8,-2),(0,0,0),6,260,'#FFD0A8'); camera((0,0,.55),30,4,0,3.0); return
    old=globals()['mat']; c={'kopitiam':'#2C9468','court':'#E08A1E'}[v]
    globals()['mat']=lambda col,*a,**k: old(c if col=='#DE2F27' else col,*a,**k)
    try: k_awning()
    finally: globals()['mat']=old
def k_counter2(v):
    old=globals()['brushed']
    def surf(*a):
        if v=='kopitiam':                                            # white marble with a grey vein
            m=bpy.data.materials.new('marble'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.22; b.inputs['Coat Weight'].default_value=.4; t=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.2; n.inputs['Detail'].default_value=5; n.inputs['Distortion'].default_value=.9; r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.44; e[0].color=lin('#D9D2C6'); e[1].position=.56; e[1].color=lin('#D9D2C6'); x=e.new(.5); x.color=lin('#C6BDB3'); nt.links.new(t.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); return m
        return wood('#94502F','#74371F',.5) if v=='restaurant' else wood('#B9824E','#94602F',.45)
    globals()['brushed']=surf
    try: k_counter()
    finally: globals()['brushed']=old
