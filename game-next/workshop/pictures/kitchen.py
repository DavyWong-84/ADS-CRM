# The kitchen seen by the cook, in separate pictures. python kitchen.py <outdir> <scale> <samples> name …
#  street          what is behind the counter        awning  one repeat of the striped cloth       counter  the steel table
#  stove           the burner under a wok            wok-<look>  the empty wok                     fire-a/-b flames under it
#  in-<ingredient> it, lying in the wok (raw)        on-<dish>   the dish, cooked, in the wok      shelf    a stand for a kept plate
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
_src=open('/tmp/claude-0/s/131350770848/scratchpad/key/title.py').read().split('\n')
_defs='\n'.join(_src[4:50]); who='chen'; what='bg'
exec(_defs)          # sky, skyline, diner, table, street, bulb
OUT,SC,SA=sys.argv[1],float(sys.argv[2]),int(sys.argv[3])
def spec(size,look): pass
# --------------------------------------------------------------------------- street
def k_street():
    global G
    fresh(1300,1150,SA,('#E08A7A','#7A66C8',.6),False,SC); sky(); skyline(); street()
    for x,y,s in ((-3.6,7.5,5),(-6.0,13,6)): table(x,y,s)
    lamp((-3.6,5,-1),380,'#FFB870',1)
    area((-4,-10,4),(0,-1,-1.5),4,420,'#FFE0B4'); area((5,6,5),(0,0,0),3,700,'#FF8FB0'); area((-6,5,4),(0,0,0),3,500,'#FFB060')
    camera((.4,0,1.2),24,3,0,12.6,(0,1,0),.42)
# --------------------------------------------------------------------------- awning: ten stripes, seen from the front and a little from below
def k_awning():
    fresh(1300,300,SA,('#E7A08C','#FFFFFF',.6),True,SC); n=14; w=1.0
    for i in range(n):
        x=(i-n/2+.5)*w; m=mat(['#DE2F27','#FFF6E6'][i%2],.55,bump=.02); bm=bmesh.new(); L=[]
        for (y,z) in ((1.6,1.9),(.7,1.6),(0,1.05),(-.45,.45),(-.5,.38)): L.append([bm.verts.new((x-w/2,y,z)),bm.verts.new((x+w/2,y,z))])
        for a,b in zip(L,L[1:]): bm.faces.new((a[0],a[1],b[1],b[0]))
        low=[bm.verts.new((x-w/2*cos(pi*k/12),-.52,-.12-.36*sin(pi*k/12))) for k in range(13)]; bm.faces.new([L[-1][0]]+low+[L[-1][1]])
        o=put(mesh_of(bm),m,None,True); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.09
    area((-3,-9,6),(0,0,0),6,900,'#FFF0D8'); area((5,-8,-2),(0,0,0),6,260,'#FFD0A8')
    camera((0,0,.55),30,4,0,3.0)
# --------------------------------------------------------------------------- the steel counter, from the cook's place
def brushed(c='#B9C0CA',rough=.34):
    m=bpy.data.materials.new('br'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Metallic'].default_value=.9; t=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.6,60,60); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.2; n.inputs['Detail'].default_value=3
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value=rough-.07; r.inputs[4].default_value=rough+.09; r2=nt.nodes.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].color=lin(darker(c,.86)); r2.color_ramp.elements[1].color=lin(c); r2.color_ramp.elements[0].position=.3; r2.color_ramp.elements[1].position=.7
    nt.links.new(t.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Roughness']); nt.links.new(n.outputs[0],r2.inputs[0]); nt.links.new(r2.outputs[0],b.inputs['Base Color']); return m
def k_counter():
    fresh(900,1100,SA,('#7C6A78','#E6D2E8',.55),False,SC); br=brushed('#A9AFBB',.5)
    box((14,9.2,.3),(0,0,-.15),br,None,.05)                       # the table
    box((14,.7,.95),(0,4.75,.2),br,None,.09)                      # the pass, where the plates go over
    box((14,.1,.05),(0,4.36,.69),mat('#8D94A2',.3,.9),None,.02)
    box((14,.34,.3),(0,-4.62,-.06),mat('#D7DCE4',.2,.95),None,.14)
    for x in (-3.55,3.55): put(ball((x,-4.6,.12),(.07,.07,.03)),mat('#8D94A2',.3,.9))
    area((0,-1,14),(0,0,0),16,1500,'#FFF0E2'); area((-6,3,9),(0,1,0),9,330,'#FFD9AE'); area((0,9,4),(0,2,0),8,230,'#FFB890')
    camera((0,.1,0),26,56,0,8.75)
# --------------------------------------------------------------------------- burner, wok, fire: all in one frame, the wok's rim is a circle of radius 1
EL=46
def frame(tr=True): fresh(700,600,SA,('#8C7480','#FFF2E4',.62),tr,SC); area((-3.4,-3,5.5),(0,0,0),2.4,250,'#FFEBCF'); area((3.6,1.8,4.2),(0,0,0),2.6,170,'#FFD2B4'); area((0,-6,1.6),(0,0,-.2),3,45); area((0,5,3),(0,0,0),2.5,130,'#FFB48C')
def shot(): camera((0,-.08,-.18),18,EL,0,2.72)
def k_stove():
    frame(); st=brushed('#D3D8E0',.3); blk=mat('#26242B',.45,.4); 
    box((2.35,1.9,.26),(0,0,-1.12),st,None,.08); box((2.35,.5,.55),(0,-1.1,-1.3),st,None,.09)
    put(lathe([(.02,0),(.72,0),(.78,.03),(.72,.06),(.02,.05)],Matrix.Translation((0,0,-.99))),mat('#3B3A44',.35,.7)); put(lathe([(.02,0),(.34,0),(.36,.1),(.3,.17),(.02,.17)],Matrix.Translation((0,0,-.97))),blk)
    for a in range(0,360,45):
        c,s=cos(rad(a+22.5)),sin(rad(a+22.5)); put(tube([V((c*.98,s*.8,-.97)),V((c*.96,s*.79,-.78)),V((c*.5,s*.45,-.72))],.05,8,.9),blk)
    put(torus((0,0,-.76),.86,.05,(0,0,0),(1,.86,1)),blk)
    put(move(lathe([(.02,0),(.19,0),(.19,.12),(.15,.17),(.02,.17)]),Matrix.LocRotScale(V((0,-1.36,-1.22)),Euler((rad(90),0,0)),V((1,1,1)))),blk); put(tube([V((0,-1.55,-1.32)),V((0,-1.55,-1.12))],.03,4),mat('#FFFFFF',.4))
    for i in range(26): a=2*pi*i/26; put(tube([V((cos(a)*.36,sin(a)*.36,-.86)),V((cos(a)*.44,sin(a)*.44,-.72)),V((cos(a)*.46,sin(a)*.46,-.6))],[.05,.045,.005],8),glowing('#3E8BFF',2.2))
LOOK={'iron':None,'enamel':('#E0281F','#FFF0D2','#A2C8B4'),'porcelain':('#FFFFFF','#2F5FC8','#8FB2EA'),'gold':('#FFC52E','#FFE27A','#E9A21F')}
def pan(look='iron',catch=False):
    c=LOOK[look]
    if c is None: inner=outer=rim=mat('#2C282B',.36,.55,bump=.02); ear=mat('#3A363A',.35,.6)
    elif look=='gold': inner=mat('#F2B32A',.24,.85,bump=.01); outer=rim=ear=mat('#FFC93A',.18,.9,bump=0)
    else: inner=mat(c[2],.2,coat=.8,bump=0); outer=mat(c[0],.2,coat=.8,bump=0); rim=mat(c[1],.2,coat=.8,bump=0); ear=outer
    o=[]
    o.append(put(lathe([(.02,-.55),(.3,-.53),(.62,-.4),(.86,-.18),(1.0,.04),(.97,.05),(.82,-.16),(.58,-.35),(.3,-.47),(.02,-.49)],n=96),outer))
    o.append(put(lathe([(.02,-.475),(.3,-.455),(.585,-.335),(.83,-.14),(.985,.07),(.97,.05),(.82,-.16),(.58,-.35),(.3,-.47),(.02,-.49)],n=96),inner))
    o.append(put(torus((0,0,.055),1.0,.035),rim))
    for s in (-1,1):
        M=Matrix.Rotation(rad(-16),4,'Z'); pts=[V((s*.93,-.2,.0)),V((s*1.14,-.2,.12)),V((s*1.27,-.12,.2)),V((s*1.27,.12,.2)),V((s*1.14,.2,.12)),V((s*.93,.2,.0))]; o.append(put(move(tube(pts,.055,22),M),ear))
    if look in('enamel','porcelain'):
        for i in range(10): a=2*pi*i/10; r,z=.9,-.02; o.append(put(ball((cos(a)*r,sin(a)*r,z),(.07,.07,.02),(0,0,math.degrees(a))),mat(c[0] if look=='enamel' else c[1],.25,coat=.6,bump=0)))
    if catch:
        for x in o: x.is_shadow_catcher=True
    return o
def k_wok(look): frame(); pan(look)
def k_fire(v):
    frame(); 
    for x in pan('iron'): x.is_holdout=True
    q=random.Random(3+v)
    for i in range(20):
        a=2*pi*(i+.5*v)/20; back=sin(a)
        if back<-.5: continue
        h=(1.0 if back>.2 else .62)*q.uniform(.7,1.25); flame(V((cos(a)*.84,sin(a)*.84,-.62)),h,.19*q.uniform(.85,1.2),(cos(a)*h*(.5 if back>-.45 else .15),max(0,back)*h*.25))
def lay(p=(0,0,0),k=1): return empty(p,(0,0,0),k)
def k_in(i):
    """The raw ingredient in the wok: everything has its own corner, so that three or four of them can lie together."""
    frame(); pan('iron',True); q=random.Random(7); zb=-.44
    def bowlz(x,y): r=math.hypot(x,y); return zb+.02+.42*(r/.9)**2.2
    def at_(x,y,l=0): return V((x,y,bowlz(x,y)+l))
    if i=='prawn':
        for x,y,a,k in ((-.42,.2,30,.5),(-.08,.42,170,.48),(-.5,-.22,280,.46),(-.1,.02,90,.52)): shrimp(rot(at_(x,y,.16),(14,6,a),k),raw=True)
    elif i=='kwayteow': e=lay((.12,-.05,zb+.12),(.5,.44,.42)); sheets(10,[('#FFFFFF','#E9E0D4'),('#FFFDF8','#EFE8DE')],8,to=e)
    elif i=='yellowmee': curls_of((.06,-.04,zb+.02),.62,.36,30,[('#FFDC3E','#F2AE12'),('#FFE45C','#F5B81E')],7,.04,.036,None,(0,20),(200,340),(.3,.7))
    elif i=='sprout':
        for n in range(17): a=n*2.4; r=.36*math.sqrt(n/17); x,y=.36+cos(a)*r,.22+sin(a)*r*.9; bean(rot(at_(x,y,.16+.1*(1-r/.36)),(q.uniform(-14,14),q.uniform(-14,14),q.uniform(0,360)),.42),l=1.05,bend=q.uniform(-.15,.2))
    elif i=='egg':
        for x,y,k in ((.2,-.34,1),(-.24,-.3,.9)):
            me=melt([ball(at_(x+cos(a)*.17*k,y+sin(a)*.14*k,.07),(.15*k,.13*k,.05)) for a in (0,1.1,2.3,3.4,4.6,5.5)]+[ball(at_(x,y,.08),(.2*k,.18*k,.06))],None,None,.016,3,keep=True); put(me,glossy('#FFFBEF',.15,.8,.35)); put(ball(at_(x,y,.15),(.105*k,.105*k,.075*k)),glossy('#FFAE12',.08,1,.3))
    elif i=='oyster':
        for x,y,a,k in ((-.36,.22,20,.62),(.1,.42,-35,.6),(-.4,-.24,-15,.6),(.02,.02,35,.64)): oyster(at_(x,y,.14),k*.72,(14,0,a),seed=int(a)+40)
    elif i=='chive':
        for n in range(16): a=n*2.4; r=.36*math.sqrt(n/16); x,y=.34+cos(a)*r,.14+sin(a)*r; scallion(rot(at_(x,y,.15+.08*(1-r/.36)),(q.uniform(-12,12),q.uniform(-12,12),q.uniform(-30,30)),1),.42*q.uniform(.85,1.1),.032)
    elif i=='radishcake':
        for x,y,z,a in ((-.38,.2,.12,10),(.02,.38,.12,-20),(.3,.08,.12,35),(-.42,-.22,.12,-8),(.0,-.02,.14,60),(.2,-.36,.12,12),(-.14,-.34,.14,-40),(-.12,.14,.36,20)): cube(at_(x,y,z),(.36,.3,.24),(q.uniform(-8,8),q.uniform(-8,8),a),cols=('#FFF4DC','#F6D9A6'))
    elif i=='darksoy':
        L=[ball((0.02,-.1,bowlz(0,.1)+.02),(.36,.3,.06))]+[ball(V((0.02+cos(a)*.27,-.1+sin(a)*.22,0))+V((0,0,bowlz(cos(a)*.3,sin(a)*.24-.1)+.015)),(r,r*.85,.05)) for a,r in ((0,.17),(.9,.14),(1.9,.18),(2.8,.13),(3.7,.18),(4.7,.15),(5.6,.16))]
        m=mat('#5A230F',.3,coat=.5,bump=0); put(melt(L,None,None,.018,10,keep=True),m)
        for x,y,r in ((-.56,-.02,.05),(.52,.16,.06),(-.3,.36,.045),(.4,-.5,.04)): put(ball(at_(x,y,.05),(r,r,r*.4)),m)
    elif i=='sambal':
        L=[ball(at_(-.02,.3,.08),(.2,.17,.1))]+[ball(at_(-.02+q.uniform(-.17,.17),.3+q.uniform(-.14,.14),.15),q.uniform(.03,.055)) for _ in range(22)]; me=melt(L,None,None,.012,1,keep=True); tint(me,lambda co,k:mixc('#E33118','#9E120A',.4+1.3*noise.noise(co*7))); put(me,vmat(.12,.9,.15))
def k_on(d):
    """The cooked dish in the wok: the same food as on the plate, without the plate."""
    frame(); keep=pan('iron',True); g=globals(); old=(g['plate'],g['tray'],g['put']); k=.52 if d=='ohchien' else .6; e=lay((0,(.02 if d=='ohchien' else -.03),-.34 if d=='ohchien' else -.36),(k,k,.5)); g['plate']=g['tray']=lambda *a,**k:None
    import types
    base=_put
    def put2(m,mt,to=None,flat=False,shadow=True): return base(m,mt,to or e,flat,shadow)
    g['put']=put2; g['d_'+d.split('_')[0]](True) if d.endswith('_black') else g['d_'+d](); g['plate'],g['tray'],g['put']=old
def k_shelf():
    """Where a plate waits: an empty enamel plate on a low wire stand."""
    fresh(420,300,SA,('#8C7480','#FFF2E4',.62),True,SC); area((-3.4,-3,5.5),(0,0,0),2.4,250,'#FFEBCF'); area((3.6,1.8,4.2),(0,0,0),2.6,170,'#FFD2B4'); st=STEEL()
    put(torus((0,0,-.5),1.35,.05),st); put(torus((0,0,-.12),1.42,.05),st)
    for i in range(10): a=2*pi*(i+.5)/10; put(tube([V((cos(a)*1.35,sin(a)*1.35,-.5)),V((cos(a)*1.42,sin(a)*1.42,-.12))],.035,4),st)
    plate('#3E63C8','#F3F1EC'); camera((0,0,-.12),18,40,0,2.9)
def run(name):
    head_,_,rest=name.partition('-')
    if head_=='street': k_street()
    elif head_=='awning': k_awning()
    elif head_=='counter': k_counter()
    elif head_=='shelf': k_shelf()
    elif head_=='stove': k_stove(); shot()
    elif head_=='wok': k_wok(rest); shot()
    elif head_=='fire': k_fire('ab'.index(rest)); shot()
    elif head_=='in': k_in(rest); shot()
    elif head_=='on': k_on(rest); shot()
    done(os.path.join(OUT,name+'.png')); print('DONE',name,flush=True)
os.makedirs(OUT,exist_ok=True)
for n in sys.argv[4:]: run(n)
