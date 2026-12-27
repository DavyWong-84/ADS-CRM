# The other stoves and rooms. python kitchen2.py <outdir> <scale> <samples> name …
#  st-<pot|claypot|steamer|grill|roaster|bar|platter>    what stands on the counter (pot, claypot, steamer go over the burner of kitchen.py)
#  in-<ingredient>   it, lying in its stove (raw)          on-<dish>[:variant]   the dish, ready, in its stove
#  room-<kopitiam|daichow|restaurant|court>  awning-<…>  counter-<…>
import sys; K='/tmp/claude-0/s/131350770848/scratchpad/key/'
exec(open(K+'food2.py').read().split("if __name__=='__main__' and")[0]); _food2=dict(globals())
_k=open(K+'kitchen.py').read(); _k=_k[:_k.index('def run(name):')]; exec('\n'.join(l for l in _k.split('\n')[4:]))
for n in ('d_ckt',): pass
import re as _re; globals().update({k:_food2[k] for k in _re.findall(r'^def (\w+)',open(K+'food2.py').read(),_re.M) if k not in('glowing','shoot')})
def hoop(rows,n=96):
    bm=bmesh.new(); g=[[bm.verts.new((r*cos(2*pi*i/n),r*sin(2*pi*i/n),z)) for i in range(n)] for r,z in rows]; m=len(g)
    for j in range(m):
        for i in range(n): bm.faces.new((g[j][i],g[j][(i+1)%n],g[(j+1)%m][(i+1)%n],g[(j+1)%m][i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
BAMBOO=lambda: wood('#E2B873','#C08E48')
# --------------------------------------------------------------------------- what the food lies in. each gives back its parts and the height of its floor
def v_pot():
    st=mat('#C9CFD8',.2,.92,bump=.004); L=[]
    L.append(put(lathe([(.02,-.74),(.94,-.74),(.98,-.68),(.98,.02),(1.03,.05),(1.03,.09),(.95,.09),(.93,.0),(.93,-.6),(.02,-.62)],n=96),st)); L.append(put(torus((0,0,.075),1.0,.04),st)); L.append(put(ball((0,0,-.24),(.94,.94,.02)),mat('#F2D79A',.04,coat=1,sss=.1,bump=0)))
    for s in (-1,1): L.append(put(tube([V((s*.98,-.24,-.12)),V((s*1.22,-.2,-.06)),V((s*1.26,0,-.05)),V((s*1.22,.2,-.06)),V((s*.98,.24,-.12))],.055,22),mat('#2B2A30',.4,.3)))
    return L
def v_claypot():
    out=mat('#B5713C',.55,coat=.15,bump=.03); inn=mat('#4A2817',.16,coat=.9,bump=0); L=[put(lathe([(.02,-.74),(.56,-.74),(.84,-.52),(1.0,-.14),(1.03,.02),(.98,.06),(.92,.04),(.88,-.1),(.86,-.29),(.02,-.3)],n=96),out),put(hoop([(.9,.045),(.985,.075),(1.055,.03),(1.03,-.04),(.96,.0)]),inn),put(lathe([(.02,-.285),(.85,-.28),(.88,-.1),(.925,.045),(.9,.02),(.84,-.27),(.02,-.275)],n=96),inn)]
    L.append(put(tube([V((-.9,-.1,-.1)),V((-1.14,-.14,-.02)),V((-1.36,-.16,.05))],[.12,.1,.12],14),out)); L.append(put(tube([V((.9,-.2,-.06)),V((1.18,-.14,.0)),V((1.18,.14,.0)),V((.9,.2,-.06))],.07,18),out)); return L
def v_steamer():
    b=BAMBOO(); d=wood('#B98344','#8C5C2A'); L=[put(lathe([(.02,-.74),(.84,-.74),(.98,-.62),(1.0,-.5),(.02,-.5)],n=96),mat('#C9CFD8',.22,.9)),put(hoop([(.93,-.5),(1.0,-.5),(1.03,-.47),(1.03,.05),(1.0,.08),(.93,.08),(.91,.04)]),b),put(lathe([(.02,-.34),(.92,-.34),(.92,-.3),(.02,-.3)],n=96),b)]
    for z in (-.36,-.06): L.append(put(hoop([(1.02,z-.05),(1.06,z-.04),(1.06,z+.04),(1.02,z+.05)]),d))
    for i in range(9): x=(i-4)*.2; w=math.sqrt(max(0,.9**2-x*x)); L.append(put(box_((.16,w*2,.03),(x,0,-.285)),d if i%2 else b))
    L.append(put(ball((0,0,-.262),(.84,.84,.012)),mat('#FFF8EA',.7,bump=.02))); return L
def box_(size,p): bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts); bmesh.ops.translate(bm,vec=p,verts=bm.verts); return mesh_of(bm)
def coals(R,z,sx=1,sy=1,n=70,seed=3):
    q=random.Random(seed); L=[]
    for i in range(n):
        a=i*2.4; r=R*math.sqrt((i+.5)/n); p=(cos(a)*r*sx,sin(a)*r*sy,z+q.uniform(-.02,.05)); hot=q.random()<.5; me=ball((0,0,0),(q.uniform(.07,.12),q.uniform(.06,.1),q.uniform(.05,.08))); me.transform(rot(p,(q.uniform(-40,40),q.uniform(-40,40),q.uniform(0,180)),1)); L.append(put(me,glowing(['#FF6A1E','#FF8E2E','#E8380E'][i%3],1.9) if hot else mat('#2A2023',.8)))
    return L
def bars_(w,d,z,n,m,r=.022): return [put(tube([V((lerp(-w,w,i/(n-1)),-d,z)),V((lerp(-w,w,i/(n-1)),d,z))],r,4),m) for i in range(n)]
def v_grill():
    st=mat('#4A4650',.38,.75); hi=STEEL(); L=[]
    L.append(put(box_((2.5,1.9,.08),(0,0,-.62)),mat('#1D181C',.8)))
    for (s,p) in (((2.6,.12,.7),(0,-.98,-.34)),((2.6,.12,.7),(0,.98,-.34)),((.12,1.9,.7),(-1.26,0,-.34)),((.12,1.9,.7),(1.26,0,-.34))): L.append(box(s,p,st,None,.04))
    for s in (-1,1): L.append(box((2.7,.17,.07),(0,s*.98,.03),hi,None,.03)); L.append(box((.17,2.0,.07),(s*1.28,0,.03),hi,None,.03)); L.append(put(tube([V((s*1.3,-.3,-.2)),V((s*1.46,-.26,-.14)),V((s*1.46,.26,-.14)),V((s*1.3,.3,-.2))],.05,18),wood('#8A5226','#6A3A18')))
    L+=coals(1.0,-.44,1.16,.86,96); L+=bars_(1.18,.94,-.02,15,hi)
    for y in (-.42,.42): L.append(put(tube([V((-1.24,y,-.045)),V((1.24,y,-.045))],.026,4),hi))
    return L
def v_roaster():
    cop=mat('#C4783E',.24,.8); d=mat('#241B1C',.6,.3); hi=STEEL(); L=[put(lathe([(.02,-1.0),(.9,-1.0),(1.08,-.8),(1.14,-.4),(1.1,.02),(1.05,.06),(.98,.04),(.98,-.5),(.02,-.55)],n=96),cop),put(torus((0,0,.05),1.07,.05),hi)]
    for z in (-.7,-.22): L.append(put(torus((0,0,z),1.115 if z>-.5 else 1.1,.028),mat('#F0B53A',.25,.7)))
    L.append(put(lathe([(.02,-.5),(.975,-.5),(.985,.0),(.97,.0),(.96,-.48),(.02,-.48)],n=96),d)); L+=coals(.9,-.4,1,1,90,5)
    for i in range(9): x=(i-4)*.22; w=math.sqrt(max(0,.98**2-x*x)); L.append(put(tube([V((x,-w,.0)),V((x,w,.0))],.024,4),hi))
    for y in (-.4,.4): w=math.sqrt(.98**2-y*y); L.append(put(tube([V((-w,y,-.03)),V((w,y,-.03))],.026,4),hi))
    for s in (-1,1): L.append(put(tube([V((s*1.12,-.24,-.2)),V((s*1.34,-.2,-.12)),V((s*1.34,.2,-.12)),V((s*1.12,.24,-.2))],.055,18),wood('#8A5226','#6A3A18')))
    return L
def v_bar():
    hi=STEEL(); enamel=mat('#FBF9F4',.3,coat=.5,bump=0); gr=mat('#2C8C5A',.14,coat=1,bump=0); L=[box((2.7,2.0,.16),(0,.05,-1.0),hi,None,.07)]
    L+=[put(tube([V((-1.2+.2*i,-.82,-.9)),V((-1.2+.2*i,.92,-.9))],.022,3),mat('#7E8794',.3,.9)) for i in range(13)]
    L.append(put(lathe([(.02,-.9),(.74,-.9),(.8,-.84),(.84,-.1),(.88,.0),(.86,.05),(.8,.04),(.78,-.06),(.74,-.62),(.02,-.62)],n=96),enamel)); L.append(put(hoop([(.81,-.01),(.87,.06),(.92,.02),(.9,-.04),(.84,-.05)]),gr)); L.append(put(hoop([(.795,-.62),(.815,-.6),(.835,-.36),(.815,-.38)]),gr))
    L.append(put(tube([V((.82,-.08,-.12)),V((1.2,-.12,-.12)),V((1.24,-.12,-.62)),V((.79,-.06,-.68))],[.075,.085,.085,.07],22),enamel))
    # a sugar tin and a tall spoon behind it
    e=empty((-1.06,.66,-.92)); L.append(put(lathe([(.02,0),(.26,0),(.27,.03),(.27,.5),(.24,.53),(.02,.53)]),mat('#E0A42E',.25,coat=.8),e)); L.append(put(lathe([(.02,.53),(.28,.53),(.28,.62),(.02,.64)]),hi,e))
    return L
def v_platter():
    L=[put(lathe([(.02,-.72),(.7,-.72),(.72,-.66),(.3,-.6),(.26,-.42),(.02,-.42)],n=96),wood('#8A4A22','#6A3014')),put(lathe([(.02,-.42),(1.12,-.42),(1.18,-.38),(1.18,-.3),(1.12,-.26),(.02,-.26)],n=96),wood('#A65A2A','#7E3E18')),put(hoop([(1.12,-.27),(1.19,-.29),(1.2,-.34),(1.21,-.34),(1.21,-.27),(1.16,-.24)]),mat('#F0B53A',.22,.8))]
    L.append(put(lathe([(.02,-.24),(.7,-.24),(.98,-.16),(1.07,-.05),(1.05,-.02),(.96,-.08),(.68,-.17),(.02,-.18)],n=96),mat('#FFF8EC',.1,coat=1,bump=0))); L.append(put(hoop([(1.0,-.075),(1.05,-.0),(1.1,-.03),(1.09,-.07),(1.03,-.12)]),mat('#D92B2B',.12,coat=1,bump=0))); return L
VES={'pot':(v_pot,-.2),'claypot':(v_claypot,-.26),'steamer':(v_steamer,-.24),'grill':(v_grill,.02),'roaster':(v_roaster,.03),'bar':(v_bar,-.1),'platter':(v_platter,-.17),'wok':(lambda:pan('iron'),-.36)}
FLOOR={'pot':.925,'claypot':.85,'steamer':.84,'roaster':.96,'platter':None,'grill':None,'bar':0}
def catch(st):
    """The stove itself hides what is behind its rim and casts no shadow; only its floor shows the shadow of the food."""
    L=VES[st][0](); z=VES[st][1]
    if st=='wok':
        for o in L: o.is_shadow_catcher=True
        f=lathe([(.02,-.58),(.31,-.56),(.64,-.43),(.885,-.2),(1.03,.05),(1.0,.06)],n=96); bm=bmesh.new(); bm.from_mesh(f); bmesh.ops.delete(bm,geom=[x for x in bm.faces if x.calc_center_median().y>-.1 or x.calc_center_median().z>.045],context='FACES'); bm.to_mesh(f); bm.free(); o=put(f,mat('#000000')); o.is_holdout=True; o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False
        return z
    if st in('grill','roaster','platter'):
        for o in L: bpy.data.objects.remove(o)
    else:                                  # the front half only: that is what can stand before the food
        bpy.context.view_layer.update()
        for o in L:
            bm=bmesh.new(); bm.from_mesh(o.data); W=o.matrix_world; bmesh.ops.delete(bm,geom=[f for f in bm.faces if (W@f.calc_center_median()).y>-.2],context='FACES'); bm.to_mesh(o.data); bm.free(); o.is_holdout=True; o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False
    if FLOOR[st]!=0: f=put(ball((0,0,z-.008),(FLOOR[st],FLOOR[st],.004)) if FLOOR[st] else box_((2.4,1.84,.004),(0,0,z-.006)) if st=='grill' else ball((0,0,z+.004),(.7,.7,.004)),mat('#FFFFFF',.8)); f.is_shadow_catcher=True
    return z
WHERE=dict(bread='grill',kaya='grill',butter='grill',egg='pot',noodle='pot',wonton='pot',charsiu='pot',curry='pot',taupok='pot',kopi='bar',teh='bar',milk='bar',rice='wok',kangkung='wok',pork='wok',pineapple='wok',sweetsour='wok',ribs='claypot',herbs='claypot',fish='steamer',ginger='steamer',curryleaf='wok',crab='wok',kamheong='wok',duck='roaster',porkstrip='roaster',glaze='roaster',buns='steamer',veg='platter',salmon='platter',crackers='platter',butter_wok='wok',
 toast='grill',eggs='pot',wantan='pot',currymee='pot',cham='bar',friedrice='wok',gulurou='wok',sambalprawn='wok',bkt='claypot',steamfish='steamer',butterprawn='wok',kamheongcrab='wok',roastduck='roaster',bbqpork='roaster',roastcombo='roaster',peachbuns='steamer',yeesang='platter')
def egg_(p,k,r): me=put(move(ball((0,0,0),(.2,.155,.155)),rot(p,r,k)),mat('#F0C79C',.35,coat=.3,sss=.2,bump=.02)); return me
def slices(z,toasted):
    for x,a in ((-.46,5),(.46,-6)): slab(rot((x,.0,z),(0,0,a),1),(.78,1.12,.15),BREAD[0] if not toasted else '#F5C277',BREAD[1] if not toasted else '#8E4A1C',None,.07,.55,.1,.09,.35 if not toasted else .5,0 if not toasted else .75)
def pool(R,z,c,rough=.05,sss=.15): put(ball((0,0,z),(R,R,.022)),mat(c,rough,coat=1,sss=sss,bump=0))
def swirl(z,c,turns=1.6,R=.6,w=.09,a0=0): 
    P=[V((cos(a0+i*turns*2*pi/60)*R*(1-i/64),sin(a0+i*turns*2*pi/60)*R*(1-i/64),z)) for i in range(61)]; put(tube(P,[w*(.35+.65*sin(pi*(i+4)/68)) for i in range(61)],60,.22),glossy(c,.06,1,.3))
def k_in2(i):
    frame(); st=WHERE[i]; z=catch(st); q=random.Random(7); zb=-.44; bz=lambda x,y: zb+.02+.42*(math.hypot(x,y)/.9)**2.2; w=lambda x,y,l=0: V((x,y,bz(x,y)+l))
    if i=='bread': slices(z+.09,False)
    elif i=='kaya':
        for x,a in ((-.46,5),(.46,-6)): me=melt([ball((x+sx*.18,sy*.2,z+.18),(.2,.2,.04)) for sx in (-1,0,1) for sy in (-2,-1,0,1,2) if abs(sx)+abs(sy)<3],None,None,.022,2,keep=True); tint(me,lambda co,k:mixc('#C9C93A','#7E9A1C',.45+1.1*noise.noise(co*4))); put(me,vmat(.1,1,.3))
    elif i=='butter':
        for x,a in ((-.46,14),(.46,-10)):
            for y in (-.24,.24): box((.4,.3,.1),(x,y,z+.27),glossy('#FFDE55',.16,.8,.4),None,.04,(0,0,a+y*30))
    elif i=='egg':
        for x,y,a in ((-.2,-.36,30),(.26,-.44,-24)): egg_((x,y,z+.0),1.2,(0,0,a))
    elif i=='noodle': curls_of((-.1,.1,z-.06),.6,.3,34,[('#FFE07A','#EDB02E'),('#FFD65E','#E09F22')],5,.034,.03,None,(0,18),(200,340),(.3,.66))
    elif i=='wonton':
        for x,y,s in ((.34,.42,1),(.62,.08,2),(.08,.62,3)): wonton(rot((x,y,z+.12),(12,-8,s*70),.62),seed=s)
    elif i=='charsiu':
        for n in range(4): cs(rot((-.62+n*.13,-.02-.17*n,z+.16+.02*n),(-6,-26,-38),1),k=(.36,.5,.08))
    elif i=='curry':
        pool(.92,z,'#F08A1C'); q=random.Random(2)
        for n in range(34): a=n*2.4; r=.88*math.sqrt((n+.5)/34); put(ball((cos(a)*r,sin(a)*r,z+.018),(q.uniform(.02,.055),)*2+(.01,)),glossy('#D8380F',.05,1))
    elif i=='taupok':
        for x,y,a in ((.5,.36,20),(.68,-.06,-18),(.16,.66,30),(.44,-.42,10)): puff((x,y,z+.08),.3,(12,6,a))
    elif i=='kopi': pool(.785,z,'#1E0C05')
    elif i=='teh': pool(.64,z+.03,'#C4551A')
    elif i=='milk': swirl(z+.07,'#FFF6E4',1.7,.6,.12,.6)
    elif i=='rice': rice((.12,-.02,-.36),.6,.36,480,seed=4,size=.15)
    elif i=='kangkung':
        for n in range(9): a=(-18,14,30,-34,4,-8,22,-26,10)[n]; kk(rot(w(-.62,-.3+.085*n-.1*(n%2),.18+.02*n),(0,-6,a),.58),1.62,seed=n+3)
    elif i=='pork':
        for x,y in ((-.4,.2),(-.08,.44),(-.46,-.2),(-.1,.06),(-.2,-.44),(.22,.18)): nugget(w(x,y,.18),.62,q)
    elif i=='pineapple':
        for x,y,a in ((.42,.36,20),(.6,.0,-40),(.18,.62,140)): pine(w(x,y,.16),.44,(14,-10,a))
        for x,y,a,c in ((.36,-.36,20,0),(.62,-.26,-30,1),(.1,-.12,60,0)): pepper(w(x,y,.16),.2,(12,-12,a),c=('#2FA035','#79CB3F') if not c else ('#E3271B','#FF6A3A'))
    elif i=='sweetsour':
        L=[ball((.05,-.3,bz(0,.3)+.05),(.34,.24,.06))]+[ball(w(.05+cos(a)*.3,-.3+sin(a)*.2,.03),(r,r*.8,.045)) for a,r in ((0,.16),(1,.13),(2,.16),(3,.14),(4,.17),(5.2,.14))]; put(melt(L,None,None,.018,10,keep=True),glossy('#EE3E1C',.03,1,.25))
        for x,y,r in ((-.5,-.1,.05),(.52,.1,.06),(-.1,.5,.045)): put(ball(w(x,y,.05),(r,r,r*.4)),glossy('#EE3E1C',.03,1,.25))
    elif i=='ribs':
        for x,y,a in ((-.36,.26,20),(.34,.36,-20),(-.1,-.2,4),(.46,-.12,50)): rib((x,y,z+.12),.52,(4,0,a))
    elif i=='herbs':
        pool(.88,z,'#4A2210',.03); staranise(rot((.5,.48,z+.05),(0,0,10),.62)); staranise(rot((-.62,.0,z+.05),(0,0,30),.5)); garlic(rot((-.42,-.46,z+.04),(14,8,0),.42),c='#FFF2DF'); put(tube([V((.2,-.62,z+.03)),V((.66,-.4,z+.05))],.05,8),glossy('#9A5423',.4,.3))
        for x,y in ((-.2,.6),(.1,-.5),(.7,.12),(-.7,.3),(.3,.05),(-.12,.1)): goji((x,y,z+.03),.8,None,x*200)
    elif i=='fish': fishbody(rot((.02,.02,z+.14),(0,0,-6),.8))
    elif i=='ginger': shreds((-.02,-.02,z+.3),.36,.1,34,['#FFE27A','#F7CE4E'],3,.02,.3); shreds((.02,.0,z+.36),.36,.1,30,['#3FA83A','#86CC4E'],8,.021,.34)
    elif i=='curryleaf':
        for x,y,a in ((-.5,-.2,30),(-.1,-.46,-10),(.1,.3,60)): curryleaf(rot(w(x,y,.2),(0,-4,a),1),.5,n=4,k=.8)
    elif i=='crab': crab(rot((0,.18,-.08),(22,0,0),.84))
    elif i=='kamheong':
        for n in range(16): a=n*2.4; d=.62*math.sqrt((n+.5)/16); put(melt([ball(w(cos(a)*d+q.uniform(-.1,.1),sin(a)*d-.12+q.uniform(-.1,.1),.08+(.42 if d<.4 else .06)*(1 if sin(a)*d>-.2 else .2)),q.uniform(.045,.08)) for _ in range(5)],None,None,.014,2,keep=True),glossy('#8A4516' if n%3 else '#5A270B',.1,.9,.1))
        curryleaf(rot(w(-.46,-.4,.3),(0,-4,-14),1),.36,n=3,k=.6); chili(rot(w(.42,-.42,.24),(0,0,20),.36))
    elif i=='duck': duckbody(rot((-.02,.12,z+.28),(0,0,-6),.7))
    elif i=='porkstrip':
        for y,a,s in ((-.52,3,1),(-.24,-3,2)): strip(rot((.05,y,z+.18),(8,0,a),.66),seed=s)
    elif i=='glaze':
        for x,y,a in ((-.4,.1,20),(.14,.3,-30),(.3,-.36,10),(-.3,-.44,0)): put(melt([ball((x,y,z+.46-.16*(y<-.2)),(.18,.12,.05)),ball((x+.12,y-.1,z+.4-.16*(y<-.2)),(.09,.08,.06)),ball((x-.1,y-.13,z+.36-.16*(y<-.2)),(.06,.06,.08))],None,None,.016,3,keep=True),glossy('#FFA81E',.03,1,.4))
    elif i=='buns':
        for n in range(4): a=rad(45+90*n); peach(rot((cos(a)*.44,sin(a)*.42,z+.22),(0,0,0),.66))
    elif i=='veg':
        for n,c in enumerate([VEG[0],VEG[1],VEG[2],VEG[3],VEG[4],VEG[1]]):
            a0=2*pi*n/6; A=[[],[]]
            for m in range(26): a=a0+q.uniform(-.42,.42); d=q.uniform(.38,.72); A[m%2].append(move(tube([V((-.24,0,0)),V((0,q.uniform(-.06,.06),.03)),V((.24,0,0))],.023,8,.8,True,8),rot((cos(a)*d,sin(a)*d,z+.05+.2*(m/26)),(q.uniform(-10,10),q.uniform(-10,10),math.degrees(a)+q.uniform(-26,26)),1)))
            for L,c_ in zip(A,c): put(joined(L),glossy(c_,.2,.7,.25))
    elif i=='salmon':
        for n in range(8): a=2*pi*n/8; salmonslice(rot((cos(a)*.24,sin(a)*.24,z+.34),(0,-44,math.degrees(a)),.72),k=(.52,.46,.1))
        for n in range(5): a=2*pi*n/5+.3; salmonslice(rot((cos(a)*.1,sin(a)*.1,z+.43),(0,-60,math.degrees(a)),.7),k=(.38,.32,.09))
    elif i=='crackers':
        for n in range(11): a=2*pi*(n+.5)/11; crisp((cos(a)*.78,sin(a)*.78,z+.24),.14,(20*sin(a),-20*cos(a),n*40),seed=n)
def plain(): 
    g=globals(); g['plate']=g['tray']=g['bowl']=g['saucer']=lambda *a,**k:None
def scaled(e,f):
    g=globals(); base=g['put']; g['put']=lambda m,mt,to=None,flat=False,shadow=True: base(m,mt,to or e,flat,shadow)
    try: f()
    finally: g['put']=base
def k_on2(d,mod):
    frame(); st=WHERE[d]; z=catch(st); plain(); g=globals()
    if d=='toast':
        slices(z+.09,True)
        for x,a in ((-.46,5),(.46,-6)): me=melt([ball((x+sx*.2,sy*.22,z+.19),(.24,.24,.05)) for sx in (-1,0,1) for sy in (-2,-1,0,1,2)],None,None,.022,2,keep=True); put(me,glossy('#8FA81E',.12,1,.25)); slab(rot((x,.0,z+.29),(0,0,a),1),(.76,1.08,.14),'#F5C277','#8E4A1C',None,.07,.55,.1,.09,.5,.75); 
        if mod:
            for x,a in ((-.46,5),(.46,-6)): box((.5,.66,.09),(x,0,z+.4),glossy('#FFDE55',.14,.8,.4),None,.04,(0,0,a))
    elif d=='eggs':
        for x,y,a in ((-.32,-.16,30),(.34,-.22,-24),(.02,.34,70)): egg_((x,y,z+.02),1.5,(0,0,a))
        put(joined([ball((cos(i*2.4)*.86*math.sqrt((i+.5)/40),sin(i*2.4)*.86*math.sqrt((i+.5)/40),z+.01),(.025+.02*(i%3),)*2+(.02,)) for i in range(40)]),glossy('#FFF6DC',.04,1,.4))
    elif d in('kopi','teh','cham'):
        c={'kopi':'#A0602C','teh':'#CF8044','cham':'#9A6034'}[d]; f={'kopi':'#D9A66A','teh':'#F6DDB0','cham':'#E8C79A'}[d]
        if mod: pool(.785,z,'#1E0C05'); put(torus((0,0,z+.015),.72,.018),glossy('#7A4420',.2,.7,.3))
        else: 
            pool(.785,z,c); q=random.Random(3); n=(12 if d=='kopi' else 40)
            put(melt([ball((cos(i*2.4)*(.68 if n>20 else .62)*math.sqrt((i+.5)/n),sin(i*2.4)*(.68 if n>20 else .62)*math.sqrt((i+.5)/n),z+.02),(q.uniform(.06,.12) if n>20 else q.uniform(.03,.06),)*2+(.045,)) for i in range(n)],None,None,.016,2,keep=True) if n>20 else joined([torus((0,0,z+.012),.7,.022)]+[ball((cos(a)*r,sin(a)*r,z+.015),(k,k,.02)) for a,r,k in ((2.2,.58,.07),(2.5,.5,.045),(2.0,.48,.04),(5.4,.6,.06),(5.7,.52,.04),(.4,.6,.04))]),glossy(f,.25,.6,.4))
    elif d=='roastduck': duckbody(rot((-.02,.04,z+.28),(0,0,-6),.78),cooked=True)
    elif d=='bbqpork':
        for y,zz,a,s in ((.42,.16,3,1),(.02,.18,-3,2),(-.4,.18,4,3)): strip(rot((0,y,z+zz),(6,0,a),.76),cooked=True,seed=s)
    elif d=='roastcombo':
        duckbody(rot((-.02,.18,z+.28),(0,0,-6),.68),cooked=True)
        for y,a,s in ((-.54,3,1),(-.28,-3,2)): strip(rot((.05,y,z+.18),(8,0,a),.66),cooked=True,seed=s)
    elif d=='bkt': pool(.88,z,'#4A2210',.03); e=empty((0,0,z-.32),(0,0,0),(.66,.66,.66)); scaled(e,lambda: bkt_top(.48))
    else:
        k,dz={'wantan':(.6,-.02),'currymee':(.62,-.27),'steamfish':(.6,-.1),'peachbuns':(.6,.0),'yeesang':(.68,-.02),'kangkung':(.6,.0),'kamheongcrab':(.62,.02)}.get(d,(.6,.0)); e=empty((0,-.02,z+dz),(0,0,0),(k,k,k if st!='wok' else .52))
        if d=='currymee': pool(.92,z,'#F08A1C')
        ow=g['ware']; g['ware']=(lambda *a,**kw:None) if d=='steamfish' else ow
        old=g['liquid']; g['liquid']=(lambda *a,**kw:None) if d in('steamfish','currymee') else old
        scaled(e,(lambda: g['d_'+d](True)) if mod else g['d_'+d]); g['liquid']=old; g['ware']=ow
# --------------------------------------------------------------------------- the four rooms, awnings and counters
exec(open(K+'rooms.py').read())   #ROOMS
def run2(name):
    a,_,b=name.partition('-'); b,_,mod=b.partition(':')
    if a=='st': frame(); VES[b][0](); shot()
    elif a=='in': k_in2(b); shot()
    elif a=='on': k_on2(b,mod); shot()
    else: globals()['k_'+a+'2'](b)
    done(os.path.join(OUT,('in-egg_pot' if name=='in-egg' else a+'-'+b+('_'+mod if mod else ''))+'.png')); print('DONE',name,flush=True)
if sys.argv[0].endswith('kitchen2.py'):
    os.makedirs(OUT,exist_ok=True)
    for n in sys.argv[4:]:
        try: run2(n)
        except Exception as e: import traceback; traceback.print_exc(); print('FAILED',n,flush=True)
