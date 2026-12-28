# 大关地图 as a model, and one little thing for each place still to come.
#   python map3.py <outdir> map <px wide> <samples>   |   python map3.py <outdir> icons <px> <samples> [name …]
import sys,re; _a=list(sys.argv); sys.argv=[_a[0],'/tmp/none','200','40']
_src=open('/tmp/claude-0/s/131350770848/scratchpad/key/icons3.py').read(); exec(_src.split("WIDE={")[0])
OUT,WHAT,PX,SA=_a[1],_a[2],int(_a[3]),int(_a[4])
JS=open('/tmp/claude-0/s/131350770848/scratchpad/next/game/src/ui/journey.js').read()
C=lambda p,x,z=None: p
# ---------------------------------------------------------------- the places, each about 2 high, its foot at z=-1
def cloud_(p,k,q,c='#FFFFFF'): e=empty(p,(0,0,0),k,q); melt([ball((-.6,0,-.06),(.42,.36,.34)),ball((-.1,0,.16),(.52,.42,.46)),ball((.46,0,0),(.44,.38,.36)),ball((0,0,-.18),(.86,.36,.2))],mat(c,.6,coat=.2,emit=.18,bump=0),e,.05,4)
def alor(q):
    box((1.9,.9,.5),(0,0,-.72),G('#5B6078',.4,.6),q,.12); box((1.7,.7,.1),(0,0,-.46),mat('#FF6A2A',.6,emit=1.2,bump=0),q,.03); r=random.Random(2)
    for i in range(16): put(ball((r.uniform(-.75,.75),r.uniform(-.28,.28),-.4),(.11,.1,.08)),mat(('#3A3340','#FF8A2E','#2E2836')[i%3],.8,emit=(0,1.1,0)[i%3],bump=.1),q)
    for x,a in ((-.5,-20),(0,0),(.5,20)):
        e=empty((x,-.1,-.3),(8,a,0),1,q); put(tube([V((0,0,-.1)),V((0,0,1.6))],[.045,.035],10),G('#F0D49A',.5,.3),e)
        for i,z in enumerate((.2,.56,.92)): put(ball((0,0,z),(.22,.2,.22),(0,14*(-1)**i,0)),G(('#C9702A','#B2571F','#D98436')[i],.3,.9),e); put(ball((-.07,-.15,z+.08),(.07,.05,.05)),G('#F2B45E',.25,1),e)
def plate_(q,c='#FFFDF6',rim='#5AA8E0',z=-.62,k=1): put(lathe([(.02,-.1),(.55,-.1),(.62,-.04),(1.12,.12),(1.16,.18),(1.1,.2),(.7,.07),(.02,.05)],Matrix.Translation((0,0,z))@Matrix.Scale(k,4),n=64),mat(c,.2,coat=.9,bump=0),q); put(torus((0,0,z+.19*k),1.12*k,.035),G(rim,.3,.6),q)
def bowl_(q,c,band,z=-.1): put(lathe([(.02,-.86),(.46,-.86),(.5,-.78),(.52,-.7),(.95,-.3),(1.12,.12),(1.1,.18),(1.03,.14),(.86,-.24),(.02,-.4)],Matrix.Translation((0,0,z)),n=72),mat(c,.2,coat=.9,bump=0),q); put(torus((0,0,z-.02),1.075,.05),G(band,.3,.6),q)
def ipoh(q):
    plate_(q,z=-.56); r=random.Random(4)
    for i in range(46): a=r.uniform(0,2*pi); d=.7*r.random()**.5; p=V((-.34+d*cos(a)*.75,d*sin(a)*.8,-.38+.34*(1-d))); t=r.uniform(0,pi); u=V((cos(t),sin(t),.2))*.24; put(tube([p-u,p+V((0,0,.06)),p+u],[.05,.055,.04],8),G('#FFFBEC',.3,.7),q); put(ball(p+u,(.075,.075,.07)),G('#F4C63C',.3,.7),q) if i%2 else 0
    for i in range(5): e=empty((.34+.06*i,.34-.17*i,-.16-.02*i),(10,24,-14),1,q); box((.86,.15,.5),(0,0,0),G('#FFEFC8',.3,.7),e,.07); box((.88,.17,.12),(0,0,.24),G('#F0A92E',.22,1),e,.05)
    for x,y in ((.1,-.62),(-.5,-.5),(.6,-.56)): put(ball((x,y,-.24),(.1,.08,.05)),G('#3DA64B',.3,.7),q)
def penang(q):
    put(lathe([(.02,-.95),(.46,-.95),(.5,-.88),(.2,-.74),(.24,-.6),(.9,-.2),(1.08,.12),(1.03,.14),(.02,-.1)],n=72),mat('#9BD6F2',.08,coat=1,bump=0,emit=.1),q)
    melt([ball((0,0,.36),(.72,.66,.62)),ball((-.3,-.1,.2),(.5,.5,.4)),ball((.34,0,.16),(.5,.5,.4))],mat('#F7FCFF',.35,coat=.7,sss=.2,bump=.25),q,.05,3); melt([ball((.04,-.1,.86),(.44,.4,.18)),ball((-.28,-.5,.56),(.13,.12,.34)),ball((.26,-.52,.5),(.13,.12,.4)),ball((.0,-.5,.7),(.13,.13,.24))],G('#7A3A16',.12,1),q,.04,3)
    r=random.Random(3)
    for i in range(16): a=-pi*(i+.5)/16+r.uniform(-.1,.1); p=V((.86*cos(a),.8*sin(a),.12)); u=V((-sin(a),cos(a),r.uniform(-.2,.4)))*.2; put(tube([p-u,p+V((0,-.05,.07)),p+u],[.065,.075,.055],10),G('#46BE5C',.2,1),q)
    for a in (-2.7,-2.1,-1.5,-.95,-.4): put(ball((.98*cos(a),.9*sin(a),.18),(.12,.1,.09),(0,0,a*57)),G('#A3202E',.2,1),q)
def melaka(q):
    plate_(q,'#BFE8CF','#3E9C78',z=-.6)
    for x,y,z in ((-.56,.3,-.12),(0,.34,-.12),(.56,.3,-.12),(-.3,-.16,-.12),(.32,-.16,-.12),(0,.1,.42)):
        put(ball((x,y,z),(.33,.33,.32)),mat('#FFE8B0',.4,sss=.2,coat=.5,bump=.3),q)
    put(ball((.62,-.62,-.32),(.26,.2,.1)),G('#E23A22',.15,1),q); put(ball((-.66,-.6,-.3),(.24,.1,.06),(0,0,20)),G('#5DB84E',.3,.7),q)
def ketam(q):
    m=G('#F04A34',.2,1); melt([ball((0,0,-.2),(.92,.6,.52)),ball((0,-.2,-.34),(.7,.5,.34))],m,q,.04,4); put(ball((-.32,-.36,.12),(.2,.08,.09)),G('#FFB09A',.2,1),q)
    for s in (-1,1):
        put(tube([V((s*.7,-.1,-.1)),V((s*1.06,-.2,.12)),V((s*.98,-.24,.5))],[.13,.13,.12],12),m,q); e=empty((s*.94,-.26,.72),(0,s*18,0),1,q); melt([ball((0,0,0),(.27,.2,.27)),tube([V((-.12,0,.12)),V((-.24,0,.4)),V((-.1,0,.62))],[.15,.13,.03],12),tube([V((.14,0,.12)),V((.24,0,.36)),V((.12,0,.54))],[.12,.1,.03],12)],m,e,.03,2)
        put(tube([V((s*.24,-.3,.2)),V((s*.27,-.34,.52))],[.06,.06],10),m,q); put(ball((s*.27,-.36,.62),(.17,.16,.17)),mat('#FFFFFF',.15,coat=1,bump=0),q); put(ball((s*.25,-.5,.63),(.08,.05,.09)),mat('#22181A',.1,coat=1,bump=0),q)
        for k in range(3): put(tube([V((s*.6,-.05+.2*k,-.4)),V((s*(1.02+.04*k),.0+.2*k,-.42)),V((s*(1.18+.02*k),.02+.2*k,-.84))],[.09,.08,.03],10),m,q)
    put(tube([V((-.2,-.62,-.24)),V((0,-.66,-.32)),V((.2,-.62,-.24))],[.03,.035,.03],8),mat('#7A1A14',.5,bump=0),q)
def gaya(q):
    r=random.Random(8); m=mat('#7C86B4',.6,coat=.2,bump=.35); L=[]
    for x,y,h,w in ((0,.1,1.72,.5),(-.42,0,1.36,.44),(.4,0,1.46,.44),(-.78,.1,.9,.42),(.8,.1,1.0,.44),(.12,-.3,1.0,.46),(-.3,-.34,.8,.4)): L.append(lathe([(w,-1),(w*.72,-1+h*.42),(w*.36,-1+h*.82),(.05,-1+h),(0,-1+h)],Matrix.Translation((x,y,0)),n=9))
    [put(l,m,q,True) for l in L]
    for x,y,h,w in ((0,.1,1.72,.5),(-.42,0,1.36,.44),(.4,0,1.46,.44)): put(lathe([(w*.42,-1+h*.78),(w*.3,-1+h*.87),(.05,-1+h+.03),(0,-1+h+.03)],Matrix.Translation((x,y,0)),n=9),mat('#EEF2FF',.5,bump=.1),q,True)
    melt([ball((-.7,-.3,-1.0),(.6,.4,.4)),ball((.05,-.5,-1.0),(.66,.42,.42)),ball((.76,-.25,-1),(.56,.42,.4))],G('#4DA85E',.6,.2),q,.05,4); cloud_((-.62,-.62,-.28),.46,q); cloud_((.66,-.58,-.02),.42,q)
def kuching(q):
    bowl_(q,'#2F8C9C','#FFF4DE'); put(ball((0,0,-.12),(.92,.92,.3)),G('#F0B848',.3,.7),q); noodles((0,0,.1),.86,.34,64,G('#FFD766',.25,.9),3,.075,.8,q)
    for i in range(4): e=empty((-.46+.24*i,-.16+.06*i,.52),(-54,0,-12),1,q); slab(rect(.4,.5),.1,G('#C92A24',.2,1),to=e,r=.03,round_=.16); slab(rect(.27,.36),.05,G('#FFC2A6',.3,.7),(0,-.05,0),to=e,r=.02,round_=.1)
    for x,y in ((.5,-.3),(.62,0),(.4,.3),(.24,-.52)): put(torus((x,y,.46),.085,.035,(20,10,0)),G('#46B455',.3,.7),q)
    for s in (0,.17): put(tube([V((.3+s,.3,.3)),V((1.05+s,.5,1.25))],[.045,.06],10),G('#9A4A24',.35,.6),q)
def ktv(q):
    e=empty((0,0,.05),(0,38,0),1,q); put(lathe([(.02,-1.2),(.2,-1.2),(.24,-1.1),(.34,.2),(.02,.2)],n=40),G('#7A4FE0',.25,.9),e); put(torus((0,0,.24),.34,.09),G(GOLD,.2,.8),e); put(ball((0,0,.66),(.52,.52,.5)),mat('#D3DAEA',.25,.7,coat=.4,bump=.9),e); put(torus((0,0,.66),.52,.06),G('#8F9AB8',.2,.6),e); box((.12,.06,.24),(0,-.31,-.1),G('#FF6FA8',.2,1),e,.03)
    n=empty((-.86,-.2,.3),(0,-8,0),.8,q); m=G('#FF6FA8',.2,1); [put(ball((x,0,z),(.2,.12,.16),(0,-20,0)),m,n) for x,z in ((-.2,-.4),(.36,-.28))]; put(tube([V((0,0,-.38)),V((0,0,.38))],[.05,.05],8),m,n); put(tube([V((.54,0,-.26)),V((.54,0,.5))],[.05,.05],8),m,n); put(tube([V((-.02,0,.36)),V((.56,0,.48))],[.1,.1],8),m,n)
    slab(star(.24,.4,4),.08,G('#FFE36B',.2,.9),(.86,-.2,-.6),to=q,r=.02)
def genting(q):
    put(tube([V((-1.5,.1,.86)),V((1.5,.1,1.22))],[.045,.045],10),G('#8E99B4',.25,.6),q); put(tube([V((0,.1,1.02)),V((0,.1,.55))],[.06,.06],10),G('#5B6078',.25,.6),q); box((.34,.2,.14),(0,.1,1.06),G('#5B6078',.25,.6),q,.05)
    r_=G('#E8402F',.2,1); box((1.36,.9,1.06),(0,0,-.02),r_,q,.26,seg=6); box((1.5,1.0,.16),(0,0,.52),G('#FFF4DE',.3,.7),q,.07); w=mat('#BFE9FF',.08,coat=1,emit=.3,bump=0)
    for x in (-.34,.34): box((.48,.08,.42),(x,-.45,.12),w,q,.1)
    box((1.4,.94,.12),(0,0,-.24),G(GOLD,.22,.9),q,.05); cloud_((-.62,-.6,-.86),.62,q); cloud_((.64,-.5,-.94),.56,q)
def kltower(q):
    w=mat('#F0F2FA',.35,coat=.6,bump=0); put(lathe([(.34,-1),(.2,-.8),(.13,-.2),(.13,.36),(0,.36)],n=36),w,q); put(lathe([(0,.2),(.18,.22),(.5,.44),(.56,.56),(.56,.6),(0,.6)],n=48),G('#A9B6D2',.2,.9),q); put(lathe([(0,.58),(.58,.58),(.6,.66),(.6,.74),(.5,.86),(.3,.92),(0,.94)],n=48),G('#E8402F',.2,1),q)
    for i in range(16): a=2*pi*i/16; put(ball((.55*cos(a),.55*sin(a),.51),(.05,.05,.04)),mat('#FFE68A',.4,emit=1.6,bump=0),q)
    put(lathe([(0,.9),(.16,.92),(.12,1.12),(.05,1.16),(.04,1.7),(0,1.72)],n=24),w,q); put(tube([V((0,0,1.3)),V((0,0,1.72))],[.05,.03],10),G('#E8402F',.2,1),q)
    put(ball((0,.05,-1.1),(.95,.72,.34)),G('#4DA85E',.6,.2),q); [put(ball((x,y,-.76),(.2,.2,.22)),G('#3C9450',.6,.2),q) for x,y in ((-.56,-.2),(.56,-.16),(-.3,-.46),(.34,-.44))]
def sky118(q):
    g=mat('#62B4F0',.1,.25,coat=1,bump=0); g2=mat('#3E8AD6',.12,.25,coat=1,bump=0); w=mat('#EAF6FF',.2,coat=.8,emit=.2,bump=0)
    rows=[(.44,-1),(.38,-.2),(.33,.4),(.2,1.1),(.03,1.24)]; 
    for i in range(len(rows)-1):
        (a,z0),(b,z1)=rows[i],rows[i+1]; put(lathe([(0,z0),(a,z0),(b,z1),(0,z1)],Matrix.Rotation(rad(22*i),4,'Z'),n=6),g if i%2 else g2,q,True); put(torus((0,0,z0),a*1.0,.028),w,q)
    put(tube([V((0,0,1.2)),V((0,0,1.86))],[.05,.02],10),w,q)
    for x,y,h,c in ((-.8,.1,.62,'#FFD9A0'),(.78,.14,.78,'#F7B98C'),(-.6,-.34,.4,'#FFF0D0'),(.6,-.36,.46,'#FFE0B4')):
        box((.4,.4,h),(x,y,-1+h/2),G(c,.4,.5),q,.05); [put(ball((x-.09+.18*(k%2),y-.2,-1+.14+.17*(k//2)),(.04,.02,.05)),mat('#FF9E4A',.5,emit=.6,bump=0),q) for k in range(int(h/.17)*2-2)]
ICONS=dict(alor=alor,ipoh=ipoh,penang=penang,melaka=melaka,ketam=ketam,gaya=gaya,kuching=kuching,ktv=ktv,genting=genting,kltower=kltower,sky118=sky118)
os.makedirs(OUT,exist_ok=True)
if WHAT=='icons':
    for n in _a[5:] or ICONS:
        fresh(PX,PX,SA,('#A08CA8','#FFF8F0',.8),True,1); area((-3.2,-5,4.6),(0,0,0),2.6,330,'#FFF2E0'); area((4,-4,1),(0,0,0),3,130,'#FFD9C8'); area((2.6,3.4,3.4),(0,0,0),2.4,260,'#FFE0D0'); area((-3.4,3,1.4),(0,0,0),2.4,160,'#E0D0FF')
        ICONS[n](empty((0,0,0),(0,0,-10 if n in('sky118','genting','ketam') else 0))); tall=n in('kltower','sky118'); food=n in('ipoh','penang','melaka','kuching'); camera((0,0,.32 if tall else (-.12 if food else (.2 if n=='ketam' else (-.02 if n=='gaya' else .1)))),16,30 if food else 12,0,3.3 if tall else (2.95 if n=='ketam' else 2.55)); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
    sys.exit()
# ---------------------------------------------------------------- the map: 390 x 304 of journey.js, one unit is 20 of its px
W_,H_=390,304; EL=52; SE,CE=sin(rad(EL)),cos(rad(EL)); U=.05
def P(x,y,z=0): return V(((x-W_/2)*U,((H_/2-y)*U-z*CE)/SE,z))               # the point of height z that is seen at (x,y) of the map
WEST,EAST=(99.6,6.75,10,9,42),(109.6,7.3,185,161,20.7)
def place(lon,lat): h=WEST if lon<106 else EAST; return (h[2]+(lon-h[0])*h[4],h[3]+(h[1]-lat)*h[4])
def coast(text,n=5):
    p=[place(*map(float,q.split())) for q in text.split(',')]; N=len(p); R=[]
    for i in range(N):
        a,b,z,c=p[i],p[(i+1)%N],p[i-1],p[(i+2)%N]; c1=(a[0]+(b[0]-z[0])/7,a[1]+(b[1]-z[1])/7); c2=(b[0]-(c[0]-a[0])/7,b[1]-(c[1]-a[1])/7)
        for k in range(n): t=k/n; R.append(tuple((1-t)**3*a[j]+3*t*(1-t)**2*c1[j]+3*t*t*(1-t)*c2[j]+t**3*b[j] for j in (0,1)))
    return R
def grab(a,b): i=JS.index(a); return re.findall(r"'([\d][\d. ,-]{30,})'",JS[i:JS.index(b,i)])
def sheet(pts,z0,z1,m,grow=0,r=.06):                                          # a slab of land lying on the sea, seen from above as pts
    c=bpy.data.curves.new('l','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; h=(z1-z0)/2; c.extrude=max(.001,h-r); c.bevel_depth=r; c.bevel_resolution=4; c.offset=grow-r; s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for i,(x,y) in enumerate(pts): v=P(x,y,z1); s.points[i].co=(v.x,v.y,0,1)
    o=bpy.data.objects.new('l',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); o.location=(0,0,(z0+z1)/2); return o
s=fresh(PX,round(PX*H_/W_),SA,('#9FC4E8','#FFFFFF',.85),False,1)
sun((.5,-.5,-1),2.5,'#FFF1DA',9); area((-9,4,12),(0,0,0),9,520,'#E8F0FF')
sea=mat('#38A9DC',.22,coat=.7,bump=0); bpy.ops.mesh.primitive_plane_add(size=80); o=bpy.context.active_object; o.data.materials.append(sea)
nt=sea.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.5; no.inputs['Detail'].default_value=2; ra=nt.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].color=lin('#2C9AD2'); ra.color_ramp.elements[1].color=lin('#59C3E8'); ra.color_ramp.elements[0].position=.35; ra.color_ramp.elements[1].position=.7; nt.links.new(tc.outputs['Object'],no.inputs['Vector']); nt.links.new(no.outputs[0],ra.inputs[0])
for l in list(nt.links):
    if l.to_socket==b.inputs['Base Color']: nt.links.remove(l)
nt.links.new(ra.outputs[0],b.inputs['Base Color']); bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.25; w2=nt.nodes.new('ShaderNodeTexNoise'); w2.inputs['Scale'].default_value=5; nt.links.new(tc.outputs['Object'],w2.inputs['Vector']); nt.links.new(w2.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
lands=[coast(c) for c in grab('const COASTS','];')]; around=[coast(c) for c in grab('const AROUND','];')]
shallow=mat('#8FE0EE',.25,coat=.6,bump=0,emit=.05); sand=mat('#F6DFA6',.8,bump=.15); grass=mat('#7CC65A',.75,bump=.25); far=mat('#E6D6AE',.85,bump=.15); farb=mat('#D8C596',.85,bump=.15)
def shore(pts,r):                                                              # shallow water: a round of discs along the coast
    bm=bmesh.new(); last=None; k=0
    for x,y in pts+pts[:1]:
        p=P(x,y,0)
        if last is not None and (p-last).length<r*.22: continue
        last=p; k+=1; bmesh.ops.create_circle(bm,cap_ends=True,radius=r*(1+.12*sin(k*1.7)),segments=22,matrix=Matrix.Translation((p.x,p.y,.004+.00004*k)))
    put(mesh_of(bm),shallow,None)
for L in lands: shore(L,.36); sheet(L,0,.2,sand,.1); sheet(L,.1,.42,grass,-.03,.1)
for L in around: shore(L,.24); sheet(L,0,.18,farb,.03); sheet(L,.1,.24,far,-.08,.05)
sheet(coast(re.search(r"BRUNEI = '([^']+)'",JS)[1]),.3,.46,far,0,.04)
def th(x,y,z,k,f,rot=0): p=P(x,y,z); return f(empty((p.x,p.y,z+k),(0,0,rot),k))
def hill(x,y,k,c='#5FB04C'): p=P(x,y,.42); put(ball((p.x,p.y,.4),(k,k*.9,k*1.05)),mat(c,.8,bump=.3),None)
def tree(x,y,k=.2,pine=False):
    p=P(x,y,.42); put(tube([V((p.x,p.y,.4)),V((p.x,p.y,.4+k))],[k*.22,k*.18],8),mat('#8A5630',.7,bump=.1),None)
    if pine: [put(lathe([(k*(.8-.2*i),0),(k*.1,k*.85),(0,k*.9)],Matrix.Translation((p.x,p.y,.4+k*(.6+.6*i))),n=16),mat('#3C9450',.7,bump=.15),None) for i in range(2)]
    else: put(ball((p.x,p.y,.4+k*1.5),(k*.85,k*.85,k*.85)),mat('#4AA552',.7,bump=.3),None)
R=random.Random(12)
for lon,lat,size in ((101.3,5.25,8),(101.42,4.75,9.5),(101.66,4.3,10),(101.8,3.86,8),(103.0,4.12,7),(102.9,3.0,6),(115.3,3.6,6.5),(114.9,3.1,6),(113.9,2.3,7),(112.9,2.1,6),(117.1,5.1,6.5),(116.6,4.8,6)):
    x,y=place(lon,lat); hill(x,y,size*.046); hill(x+size*.75,y+2,size*.032,'#6EBB55')
def inside(p,poly):
    c=False; j=len(poly)-1
    for i in range(len(poly)):
        if (poly[i][1]>p[1])!=(poly[j][1]>p[1]) and p[0]<(poly[j][0]-poly[i][0])*(p[1]-poly[i][1])/(poly[j][1]-poly[i][1])+poly[i][0]: c=not c
        j=i
    return c
spots=[place(*q) for q in ((101.076,4.597),(100.332,5.416),(102.247,2.196),(101.255,3.023),(116.076,5.983),(110.346,1.558),(101.7,3.15))]+[(143,99),(143,84),(130,95),(156,95)]; n_=0
for i in range(900):
    x,y=R.uniform(0,390),R.uniform(0,304)
    if n_>70 or not any(all(inside((x+dx,y+dy),L) for dx,dy in ((0,0),(4,0),(-4,0),(0,4),(0,-4))) for L in lands) or any(math.hypot(x-a,y-b)<(17 if k>6 else 11) for k,(a,b) in enumerate(spots)) or (x>180 and y<150): continue
    tree(x,y,R.uniform(.15,.23),R.random()<.45); n_+=1
# what the towns are known for
def bridge(q): 
    for y in (0,): box((2.2,.3,.12),(0,0,.0),G('#FFE1A0',.4,.5),q,.04)
    for x in (-.5,.5): box((.14,.4,1.0),(x,0,.4),G('#F08A3C',.3,.8),q,.05); [put(tube([V((x,0,.85)),V((x+s,0,.06))],[.03,.03],6),G('#FFF4DE',.4,.5),q) for s in (-.42,.42)]
def karst(q): [put(lathe([(w,0),(w*.95,h*.6),(w*.6,h*.94),(0,h)],Matrix.Translation((x,y,0)),n=12),mat('#A9B4CC',.7,bump=.4),q) or put(ball((x,y,h*.96),(w*.72,w*.72,w*.3)),mat('#4AA552',.7,bump=.3),q) for x,y,w,h in ((-.5,0,.34,1.0),(.05,.1,.4,1.5),(.56,-.05,.32,.86))]
def townhall(q): m=G('#D8452F',.4,.6); box((1.6,.7,.8),(0,0,.4),m,q,.05); slab([(-.95,0),(.95,0),(.7,.42),(-.7,.42)],.86,G('#8E3B24',.5,.4),(0,0,.98),to=q,r=.05); box((.5,.56,1.5),(0,-.12,.75),m,q,.05); put(lathe([(.42,0),(0,.5)],Matrix.Translation((0,-.12,1.5))@Matrix.Rotation(rad(45),4,'Z'),n=4),G('#FFF4DE',.4,.5),q,True); put(ball((0,-.42,1.2),(.15,.04,.15)),mat('#FFF9E8',.3,bump=0),q); [box((.2,.06,.3),(x,-.36,.42),G('#FFE9A6',.4,.5),q,.03) for x in (-.55,.55)]; box((.24,.06,.42),(0,-.42,.24),G('#6E2A1A',.4,.5),q,.03)
def huts(q):
    for x,y,c in ((-.4,0,'#D59A56'),(.42,.2,'#E8B06A')): [put(tube([V((x+a,y+b,-.5)),V((x+a,y+b,.2))],[.045,.045],6),G('#8A5630',.6,.2),q) for a in (-.24,.24) for b in (-.18,.18)]; box((.72,.56,.44),(x,y,.36),G(c,.5,.4),q,.05); slab([(-.5,0),(.5,0),(0,.44)],.72,G('#C9482F',.5,.4),(x,y,.72),to=q,r=.05); box((.16,.05,.26),(x,y-.29,.3),G('#6E4022',.5,.3),q,.02)
def sampan(q): melt([ball((-.55,0,.12),(.36,.2,.16)),ball((.1,0,.05),(.6,.26,.16)),ball((.62,0,.14),(.3,.18,.16))],G('#B8793F',.4,.6),q,.04,2); put(lathe([(.36,-.4),(.36,.4)],Matrix.Translation((.05,0,.18))@Matrix.Rotation(pi/2,4,'Y'),n=24),G('#E8C27A',.6,.3),q)
def boat(q,c='#E5564A'): melt([ball((-.5,0,.1),(.4,.24,.2)),ball((.15,0,.08),(.66,.3,.2)),ball((.7,0,.16),(.24,.18,.2))],G(c,.3,.8),q,.04,2); box((.56,.34,.34),(-.08,0,.4),G(CREAM,.35,.7),q,.07); put(tube([V((-.2,0,.5)),V((-.2,0,.92))],[.09,.09],12),G(GOLD,.3,.8),q); put(torus((.05,0,.02),.95,.03,(0,0,0),(1,.45,1)),mat('#DDF6FF',.4,bump=0,emit=.2),q)
def at(name): return place(*{'penang':(100.332,5.416),'ipoh':(101.076,4.597),'melaka':(102.247,2.196),'ketam':(101.255,3.023),'gaya':(116.076,5.983),'kuching':(110.346,1.558)}[name])
def on(x,y,k,f,z=.42,rot=0): p=P(x,y,z); f(empty((p.x,p.y,z),(0,0,rot),k))
x,y=at('penang'); on(x+10,y+6,.46,bridge,.4,-12); x,y=at('ipoh'); on(x+19,y+2,.78,karst); x,y=at('melaka'); on(x+21,y-3,.66,townhall); x,y=at('ketam'); on(x-19,y+5,.66,huts,.1); x,y=at('gaya'); on(x+21,y+6,.86,lambda q: gaya(empty((0,0,1),(0,0,0),1,q))); x,y=at('kuching'); on(x+17,y+3,.56,sampan,.42,14)
on(236,180,.56,boat,.05,8); on(24,130,.5,lambda q: boat(q,'#3E7FE0'),.05,-14); on(292,172,.42,lambda q: boat(q,'#F2A02E'),.05,10)
for x,y,k in ((64,226,.62),(214,214,.46),(330,298,.7),(10,150,.4),(184,26,.4)): p=P(x,y,1.2); cloud_((p.x,p.y,1.2),k,None)
def rose(q):
    put(lathe([(.86,0),(1.0,.05),(1.0,.12),(.84,.14),(.8,.06),(0,.06)],n=64),G(GOLD,.22,.9),q); put(ball((0,0,.04),(.84,.84,.06)),mat('#2F7FB4',.3,coat=.6,bump=0),q)
    for i in range(4): e=empty((0,0,.16),(-90,0,90*i),1,q); slab([(0,.96),(.2,.18),(0,0),(-.2,.18)],.12,G('#E8402F' if i==0 else '#FFF4DE',.25,.8),to=e,r=.03)
    put(ball((0,0,.22),(.13,.13,.09)),G(GOLD,.2,.9),q)
on(40,262,1.0,rose,.12)
# ---------------------------------------------------------------- the lens: Kuala Lumpur as a tray of its own above the sea
LX,LY,LW,LH=190,7,194,134; Z=.95
def rr(x,y,w,h,r): return [(x+w-r+r*cos(a),y+h-r+r*sin(a)) for a in [rad(i*9) for i in range(11)]]+[(x+r+r*cos(a),y+h-r+r*sin(a)) for a in [rad(90+i*9) for i in range(11)]]+[(x+r+r*cos(a),y+r+r*sin(a)) for a in [rad(180+i*9) for i in range(11)]]+[(x+w-r+r*cos(a),y+r+r*sin(a)) for a in [rad(270+i*9) for i in range(11)]]
fr=rr(LX,LY,LW,LH,20)[::-1]; sheet(fr,.2,Z,G(GOLD,.25,.8),0,.12); sheet(fr,.4,Z+.05,mat('#FFF6E0',.5,coat=.4,bump=0),-.13,.08); tray=mat('#C6E3A6',.8,bump=.2); sheet(fr,.6,Z+.09,tray,-.26,.04); Z+=.09
T=lambda x,y,k,f,rot=0: f(empty(((lambda p:(p.x,p.y,Z))(P(x,y,Z))),(0,0,rot),k))
pav=mat('#EBDDBE',.8,bump=.08)
def road(pts,w=.17):
    v=[P(x,y,Z) for x,y in pts]; put(tube([V((p.x,p.y,Z+.005)) for p in v],[w]*len(v),16,.14,False),pav,None)
def bez(a,b,c,n=16): return [tuple((1-t)**2*a[j]+2*t*(1-t)*b[j]+t*t*c[j] for j in (0,1)) for t in [i/n for i in range(n+1)]]
road(bez((197,129),(250,128),(300,126))+bez((300,126),(345,122),(377,124))[1:],.2); road(bez((216,134),(230,104),(262,74)),.15); road(bez((300,126),(322,96),(347,62)),.15); road(bez((197,98),(290,102),(377,88)),.17)
def grow(q,z=0): return q
lift=lambda f: (lambda q: f(empty((0,0,1),(0,0,0),1,q)))
T(249,76,.95,lift(kltower)); T(212,130,1.06,lift(sky118)); 
def block(q,w,h,c):
    box((w,w*.8,h),(0,0,h/2),G(c,.45,.5),q,.05); box((w*1.08,w*.88,.09),(0,0,h),G('#FFF4DE',.45,.5),q,.03); [box((.12,.04,.15),(-w*.26+w*.26*(k%3),-w*.4,.22+.28*(k//3)),mat('#FF9E4A' if (k*7)%5 else '#FFE27A',.5,emit=.35,bump=0),q,.02) for k in range(int((h-.2)/.28)*3)]
for x,y,w,h,c in ((254,112,.6,1.2,'#F6C79A'),(270,113,.5,.86,'#FFE0B0'),(318,106,.56,1.1,'#F7B98C'),(304,103,.46,.8,'#FFE0B0'),(238,124,.44,.62,'#F6C79A'),(336,112,.5,.7,'#FFE0B0')): T(x,y,.9,lambda q: block(q,w,h,c))
def mic_house(q): box((1.0,.8,1.2),(0,0,.6),G('#7C2E9F',.3,.9),q,.1); box((1.16,.5,.4),(0,-.3,1.12),mat('#FF6FA8',.3,emit=.5,bump=0),q,.1); e=empty((0,-.52,.62),(0,0,0),.34,q); ktv(e)
T(363,122,.84,mic_house)
def stalls(q):
    for x,c in ((-1.0,'#E5342B'),(0,'#1FA67A'),(1.0,'#F2A02E')): box((.74,.5,.42),(x,0,.21),G(CREAM,.4,.5),q,.05); slab([(-.48,0),(.48,0),(.36,.3),(-.36,.3)],.74,G(c,.35,.7),(x,-.04,.74),to=q,r=.05); put(tube([V((x-.36,-.3,.0)),V((x-.36,-.3,.62))],[.03,.03],6),G('#8A5630',.5,.3),q)
T(292,135,.7,stalls)
for i in range(7): p=P(264+9.5*i,108-(3 if i%2 else 0),Z+.62); put(ball((p.x,p.y,Z+.62),(.085,.085,.08)),mat('#FF5A3C' if i%2 else '#FFC530',.4,emit=.9,bump=0),None)
# the highland with its cable car
hm=mat('#5FB04C',.8,bump=.35); q=empty(); L=[]
for x,y,k in ((352,46,.95),(372,40,1.05),(332,54,.8),(314,60,.6)): p=P(x,y,Z); L.append(ball((p.x,p.y,Z-.1),(k,k*.7,k*.95)))
melt(L,hm,q,.07,4); T(368,38,.52,lambda q: [box((1.6,.7,1.5),(0,.3,2.2),G('#FFF4DE',.4,.6),q,.1),box((1.7,.74,.3),(0,.3,3.0),G('#E8402F',.3,.8),q,.08)]+[box((.2,.05,.24),(-.5+.33*(k%4),-.08,1.75+.4*(k//4)),mat('#FFC860',.5,emit=.6,bump=0),q,.02) for k in range(12)])
a,b_=P(303,58,Z+.5),P(362,30,Z+2.2); a=V((a.x,a.y,Z+.5)); b_=V((b_.x,b_.y,Z+2.2)); put(tube([a,b_],[.035,.035],8),G('#6E7894',.3,.6),None); box((.3,.3,.7),(a.x,a.y,Z+.2),G('#FFF4DE',.4,.5),None,.06)
for t in (.34,.72): p=a.lerp(b_,t); e=empty((p.x,p.y,p.z-.36),(0,0,0),.36); box((1.1,.9,.9),(0,0,0),G('#E8402F',.25,1),e,.2); box((.8,.1,.36),(0,-.44,.1),mat('#D8F3FF',.1,coat=1,emit=.4,bump=0),e,.08); put(tube([V((0,0,.4)),V((0,0,1.0))],[.06,.06],8),G('#5B6078',.3,.6),e)
for x,y in ((216,78),(224,70),(272,66),(268,78),(286,86),(334,92),(346,100),(200,84),(330,76),(240,86),(376,104),(352,84),(296,70),(284,60),(212,60),(232,56),(204,32),(222,22),(270,24),(290,30),(300,20),(262,40),(214,42),(244,16)):
    p=P(x,y,Z); k=.17+.06*((x*7)%3)/2; put(tube([V((p.x,p.y,Z)),V((p.x,p.y,Z+k))],[k*.22,k*.18],8),mat('#8A5630',.7,bump=.1),None); put(ball((p.x,p.y,Z+k*1.45),(k*.85,k*.85,k*.85)),mat('#4AA552',.7,bump=.3),None)
p=P(218,24,Z+.9); cloud_((p.x,p.y,Z+.9),.36,None); p=P(286,26,Z+.9); cloud_((p.x,p.y,Z+.9),.3,None)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='HORIZONTAL'; c.ortho_scale=W_*U; c.clip_end=200; o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; o.location=(0,-40*CE,40*SE); look_at(o,(0,0,0))
done(f'{OUT}/map.png'); print('DONE map',flush=True)
