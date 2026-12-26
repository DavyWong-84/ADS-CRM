# The food hall in the evening: python hall.py <outdir> <scale> <samples> hall|tower
import sys; K='/tmp/claude-0/s/131350770848/scratchpad/key/'
exec(open(K+'kitchen2.py').read().split("def run2(name):")[0])
_diner=diner
def diner(p,shirt,hair,face,k=1,skin='#F2BE94'):
    _diner(p,shirt,hair,face,k,skin); e=empty(p,(0,0,face),k); dark=clay('#2A1A18',.35)
    for s in (-1,1): put(ball((s*.19,-.5,2.46),(.06,.035,.085)),dark,e); put(ball((s*.31,-.43,2.32),(.09,.03,.055)),clay('#EE8E78',.7),e)
    put(tube([V((cos(rad(a))*.13,-.525+abs(cos(rad(a)))*.02,2.33+sin(rad(a))*.09)) for a in range(200,341,20)],.022,8),dark,e)
G=0.0; H=5.2; TEAL='#3FA595'
def rail(x0,x1,y,z,to=None):
    m=clay(TEAL,.45); n=max(2,int(abs(x1-x0)/.42)); put_box((abs(x1-x0),.16,.16),((x0+x1)/2,y,z+1.25),m); put_box((abs(x1-x0),.12,.12),((x0+x1)/2,y,z+.22),m)
    for i in range(n+1): x=lerp(x0,x1,i/n); put_box((.09,.09,1.2),(x,y,z+.66),m)
def booth(x,y,z,c,food,w=4.4):
    """A small stall at the back of a floor: warm light, a cloth, a board with its dish."""
    e=empty((x,y,z)); box((w,.2,4.6),(0,.5,2.3),clay('#F6DFB4',.7),e,.04); put(box_((w-.3,.1,1.9),(0,.36,2.1)),glowing('#FFD890',.95),e); box((w,1.0,1.35),(0,-.1,.68),clay(c,.5),e,.06); box((w+.1,1.1,.12),(0,-.1,1.4),STEEL(),e,.04)
    n=8
    for i in range(n): bx=(i-n/2+.5)*w/n; put(move(box_((w/n,1.0,.08),(0,0,0)),rot((bx,-.4,2.85),(28,0,0),1)),clay(c if i%2 else '#FFF6E6',.6),e)
    box((w*.86,.16,1.3),(0,-.3,3.62),clay('#7A4526',.6),e,.05); box((w*.86-.2,.1,1.1),(0,-.4,3.62),clay('#FFF1D0',.6),e,.04)
    for i,f in enumerate(food): picture('fin/d_'+f+'.png',(1.2,1.2),((i-(len(food)-1)/2)*1.3,-.5,3.62),e,rough=.6,alpha=True)
    if len(food)==1: [put(ball((s*1.05,-.47,3.62),(.12,.05,.12)),clay('#E5342B',.4),e) for s in (-1,1)]
    put(ball((.7,.0,2.45),(.34,.32,.34)),mat('#F2BE94',.5,sss=.2,bump=0),e); put(lathe([(.02,0),(.3,0),(.36,.24),(.3,.44),(.02,.46)],Matrix.Translation((.7,.0,2.7))),clay('#FFFFFF',.6),e); put(ball((.7,.02,1.85),(.42,.3,.45)),clay(c,.7),e)
def small_table(x,y,z,seed,n=3):
    global G
    old=G; G=z; q=random.Random(seed); e=empty((x,y,z)); put(lathe([(.02,1.42),(1.0,1.42),(1.05,1.48),(1.0,1.56),(.02,1.56)]),clay('#C98245',.5),e); put(tube([V((0,0,0)),V((0,0,1.4))],.1,4),clay('#5A3A2E'),e)
    for a in (q.uniform(0,3),q.uniform(3,6)): put(ball((cos(a)*.45,sin(a)*.45,1.62),(.3,.3,.08)),clay('#FFFDF5',.3),e); put(ball((cos(a)*.45,sin(a)*.45,1.69),(.2,.2,.1)),clay(q.choice(['#D9853A','#E2502E','#58A544']),.4),e)
    for a in ((90,185,-5,140)[:n]): t=rad(a+q.uniform(-14,14)); diner((x+cos(t)*1.5,y+sin(t)*1.2,z),q.choice(['#4F9BD9','#F2C13A','#E8697C','#6FBF7A','#F4EFE6','#8E6BC9','#F28C3A']),q.choice(['#2B2026','#3A2620','#57341F']),a-90,.98,q.choice(['#F2BE94','#E0A070','#C68457']))
    G=old
def bush(x,y,z,k=1): put(lathe([(.02,0),(.42,0),(.52,.7),(.46,.74),(.02,.6)],Matrix.Translation((x,y,z))@Matrix.Scale(k,4)),clay('#C5673A',.6)); [put(tube([V((x,y,z+.6*k)),V((x+cos(i*2.4)*.4*k,y+sin(i*2.4)*.4*k,z+1.5*k)),V((x+cos(i*2.4)*.95*k,y+sin(i*2.4)*.95*k,z+(1.35+.3*sin(i))*k))],[.04*k,.17*k,.02],8,.25),clay(['#3E9A45','#6CBB4A','#2E7D3C'][i%3],.5)) for i in range(12)]
B=[[('#E5342B',('ckt',)),('#F2A313',('hokkien',)),('#2E9A8A',('ohchien',))],[('#8E3FA8',('roastduck',)),('#E5342B',('wantan',)),('#3E86C8',('kopi',))],[('#2E9A8A',('gulurou',)),('#F2A313',('peachbuns',)),('#E5342B',('currymee',))]]
def building(x0,x1,floors=3,solid=None):
    """Open floors between white posts. solid: from this x on it is a closed wall."""
    white=clay('#F1EDE6',.6); wd=clay('#B9824E',.6); end=solid if solid is not None else x1
    for f in range(floors+1):
        z=f*H
        if f<floors or True: put_box((x1-x0+.8,9.0,.42),((x0+x1)/2,3.4,z-.21),white if f else clay('#C9BCB6',.8)) if f<floors else None
        if f==floors: break
        put_box((end-x0,8.4,.06),((x0+end)/2,3.4,z+.02),nodes_('Checker','#F0DFC2','#CE9A74',.4,.8,0,.4)); put_box((end-x0,.2,H),((x0+end)/2,7.7,z+H/2),clay('#F0D7A8',.7)); put_box((end-x0,8.0,.1),((x0+end)/2,3.6,z+H-.5),wd)
        for i in range(int((end-x0)/1.6)): put_box((.18,8.0,.22),(x0+.8+i*1.6,3.6,z+H-.62),clay('#8A5630',.6))
        n=4 if solid is None else 3
        for i in range(n): x=lerp(x0+.25,end-.25,i/(n-1)); put_box((.5,.5,H),(x,-.75,z+H/2),white); put_box((.7,.7,.24),(x,-.75,z+H-.55),white)
        bays=n-1; w=(end-x0)/bays
        for i in range(bays):
            cx=x0+w*(i+.5); c,food=B[(f)%3][(i+(0 if solid is None else f))%3]; booth(cx,6.6,z,c,food,min(4.6,w-.8)); small_table(cx+(-.5,.3,.0)[i],2.3,z,f*10+i,3)
            put(lathe([(.12,.34),(.4,.12),(.56,-.16),(.5,-.17),(.36,.1),(.1,.28)],Matrix.Translation((cx+1.3,1.4,z+H-1.35))),wood('#D9A65E','#A8702E',3)); put(ball((cx+1.3,1.4,z+H-1.45),.17),glowing('#FFE6AE',5)); put(tube([V((cx+1.3,1.4,z+H-1.0)),V((cx+1.3,1.4,z+H-.5))],.03,2),clay('#4A2E20')); lamp((cx,2.6,z+H-1.4),230,'#FFC884',.5)
            if f: rail(x0+w*i+.3,x0+w*(i+1)-.3,-.95,z)
        for x in (x0+.9,)+((end-.9,) if f==0 else ()): bush(x,-.5 if f==0 else -.2,z,.9)
    if solid is not None:
        wall=clay('#7E76A6',.8); put_box((x1-solid,8.9,floors*H),((solid+x1)/2,3.4,floors*H/2),wall)
        for f in range(floors): put_box((x1-solid+.5,.5,.3),((solid+x1)/2+.1,-1.1,f*H+H-.3),clay('#9A92C0',.7)); [put_box((x1-solid,.06,.05),((solid+x1)/2,-1.08,f*H+.9*k+.4),clay('#6E6696',.8)) for k in range(5)]
def roof_(x0,x1,z,h=3.6,sign=True):
    zinc=['#8FA3C2','#7A8EAE']; n=26; mid=(x0+x1)/2; half=(x1-x0)/2+1.3
    for s in (-1,1):
        L=math.hypot(half,h); a=math.degrees(math.atan2(h,half)); 
        for i in range(n): y=-2.4+i*11/n; put(move(box_((L,.34,.2),(0,0,0)),Matrix.Translation((mid+s*half/2,y,z+h/2))@Matrix.Rotation(rad(s*a),4,'Y')),clay(zinc[i%2],.35))
        put(move(box_((L+.1,.24,.5),(0,0,0)),Matrix.Translation((mid+s*half/2,-2.5,z+h/2-.12))@Matrix.Rotation(rad(s*a),4,'Y')),clay(TEAL,.45))
        None
    me=bmesh.new(); vs=[me.verts.new(p) for p in ((mid-half+.8,-.6,z),(mid+half-.8,-.6,z),(mid,-.6,z+h-.25))]; me.faces.new(vs); put(mesh_of(me),clay('#C9935A',.7)); put_box((2*half-1.2,.4,.4),(mid,-.9,z+.05),clay(TEAL,.45))
    put_box((.9,.4,.5),(mid,-2.52,z+h-.12),clay(TEAL,.45)); [put_box((.22,.2,h*.62),(mid+k*half*.3,-1.3,z+h*.3),clay(TEAL,.45)) for k in (-1,0,1)] if not sign else None
    if sign:
        box((9.6,.4,3.0),(mid,-3.0,z+.65),clay('#F2BE4A',.3),None,.3); box((9.1,.4,2.5),(mid,-3.14,z+.65),clay('#A8261C',.45),None,.22)
        for i in range(34): t=i/34*2*(9.35+2.75); x,y_=(t-9.35/2,2.75/2) if t<9.35 else (9.35/2,2.75/2-(t-9.35)) if t<12.1 else (9.35/2-(t-12.1),-2.75/2) if t<21.45 else (-9.35/2,-2.75/2+(t-21.45)); put(ball((mid+x,-3.28,z+.65+y_),.13),glowing('#FFE6AE',4))
def night(): sky(); 
def city():
    q=random.Random(9)
    for i in range(20): x=(i-9.5)*7; h=q.uniform(20,44); w=q.uniform(5,8); put_box((w,3,h),(x,96+q.uniform(-4,4),h/2-6),glowing(mixhex('#5A4694','#8A58A0',q.random()),.8)); [put_box((.7,.2,.9),(x+q.uniform(-w*.4,w*.4),92,q.uniform(4,h-9)),glowing('#FFCE8E',1.4)) for _ in range(int(h*w/22))]
def lamp_post(x,y): put(tube([V((x,y,0)),V((x,y,4.4))],[.14,.08],6),clay('#2E2A3E')); put(ball((x,y,4.8),(.42,.42,.5)),glowing('#FFDE9A',3)); lamp((x,y-.6,4.4),140,'#FFC070',.4)
def trees(L):
    for x,y,r_,k in L: game('palm',(x,y,0),r_,k)
def run3(name):
    if name=='hall':
        fresh(1300,1000,SA,('#6E5A8E','#B79AD8',.55),False,SC); night(); city(); put_box((90,60,.1),(0,16,-.47),nodes_('Checker','#B7A4B0','#9C8A9E',.6,.35)); building(-8.4,8.4,3); roof_(-8.4,8.4,3*H-.15)
        # the stairs on the right
        for f in (0,1):
            for i in range(12): put_box((.9,1.9,.2),(9.3+3.1*(1-i/11) if f%2==0 else 9.3+3.1*(i/11),1.4+f*2.2,f*H+(i+1)*H/12-.1),clay('#F1EDE6',.6))
            a=V((12.6,.4+f*2.2,f*H+1.2)) if f==0 else V((9.2,.4+f*2.2,f*H+1.2)); b=V((9.2,.4+f*2.2,f*H+H+1.2)) if f==0 else V((12.6,.4+f*2.2,f*H+H+1.2)); put(tube([a,b],.1,6),clay(TEAL,.45)); put(tube([a-V((0,0,1.0)),b-V((0,0,1.0))],.08,6),clay(TEAL,.45)); [put(tube([a.lerp(b,k/9),a.lerp(b,k/9)-V((0,0,1.0))],.05,2),clay(TEAL,.45)) for k in range(10)]
        for f in (1,2): put_box((4.6,4.6,.36),(10.9,2.6,f*H-.18),clay('#F1EDE6',.6)); rail(8.9,13.1,.3,f*H)
        put_box((.4,.4,2*H),(12.9,.4,H),clay('#F1EDE6',.6))
        trees([(-13.0,1.5,10,2.5),(-16.2,6,60,3.1),(16.2,4,40,3.0),(14.9,-2.2,100,2.1)]); lamp_post(-11.2,-3.4); lamp_post(13.4,-3.6); game('bike',(-10.0,-4.0,-.4),60,1.5); [bush(x,-3.0,-.4,1.25) for x in (-7.2,7.4)]
        area((-10,-24,14),(0,0,8),9,5200,'#FFE3C4'); area((16,-14,10),(0,0,6),8,1700,'#C9A6FF'); camera((.9,0,8.7),60,5,0,23.6)
    else:
        fresh(1300,1250,SA,('#6E5A8E','#B79AD8',.55),False,SC); night(); city(); put_box((90,60,.1),(0,16,-.47),nodes_('Checker','#B7A4B0','#9C8A9E',.6,.35)); building(-9.0,8.6,3,2.4); roof_(-9.0,8.6,3*H-.15,3.0,False)
        trees([(-12.6,1.5,10,2.6),(12.4,2,40,2.9),(10.9,-3.4,100,1.5)]); lamp_post(-10.9,-3.2); [bush(x,-3.0,-.4,1.3) for x in (-7.6,4.2,7.0)]
        area((-10,-24,14),(0,0,8),9,5200,'#FFE3C4'); area((16,-14,10),(0,0,6),8,1900,'#C9A6FF'); camera((0,0,8.6),60,5,0,24.4)
    done(os.path.join(OUT,name+'.png')); print('DONE',name,flush=True)
def chest(open_):
    fresh(420,380,SA,('#9A7480','#FFF6EC',.62),True,SC); area((-3.4,-4,5),(0,0,0),2.4,300,'#FFEBCF'); area((3.6,-1,3),(0,0,0),2.6,150,'#FFD2B4'); red=mat('#D8322A',.22,coat=.8); g=mat('#F2BE4A',.2,.8); wd=mat('#8E2A20',.5)
    box((2.3,1.5,1.1),(0,0,-.35),red,None,.12)
    for x in (-.98,.98): box((.3,1.62,1.2),(x,0,-.35),g,None,.07)
    box((2.4,1.6,.18),(0,0,.16),g,None,.05); box((2.4,1.6,.16),(0,0,-.86),g,None,.05)
    lid=empty((0,.72,.24),(-62 if open_ else 0,0,0)); half=[(cos(pi*i/16)*.76,sin(pi*i/16)*.72) for i in range(17)]
    def shell_(x0,x1,k,m):
        bm=bmesh.new(); A=[bm.verts.new((x0,-.72+y*k,z*k)) for y,z in half]; B_=[bm.verts.new((x1,-.72+y*k,z*k)) for y,z in half]; bm.faces.new(A); bm.faces.new(B_[::-1]); bm.faces.new((A[0],A[-1],B_[-1],B_[0])); [bm.faces.new((A[i+1],A[i],B_[i],B_[i+1])) for i in range(16)]; bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),m,lid)
    shell_(-1.13,1.13,1.0,red); [shell_(x-.012,x+.012,.93,red) for x in (-1.14,1.14)]; [shell_(x-.15,x+.15,1.07,g) for x in (-.98,.98)]; box((2.36,1.56,.1),(0,-.72,.03),g,lid,.03)
    st=[(cos(rad(90+36*i))*(.34 if i%2==0 else .16),sin(rad(90+36*i))*(.34 if i%2==0 else .16)) for i in range(10)]
    if not open_: bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x,0,z)) for x,z in st]); e_=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,-.14,0),verts=[v for v in e_['geom'] if isinstance(v,bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(ball((0,-.8,.12),(.42,.08,.42)),g); put(move(mesh_of(bm),Matrix.Translation((0,-.86,.12))),glossy('#FFF3C2',.2,.8))
    else:
        put(ball((0,0,.2),(1.0,.66,.12)),glowing('#FFE48A',2.4)); q=random.Random(3); [put(move(lathe([(.02,-.03),(.2,-.03),(.2,.03),(.02,.03)]),rot((q.uniform(-.8,.8),q.uniform(-.5,.45),.3+q.uniform(0,.12)),(q.uniform(-40,40),q.uniform(-40,40),0),1)),g) for _ in range(16)]
        for x,y,c in ((-.4,-.1,'#4FC3F7'),(.35,.1,'#FF6B9A'),(.0,-.3,'#7CE27A')): bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.24); put(move(mesh_of(bm),Matrix.Translation((x,y,.45))),glossy(c,.05,1,.4))
    camera((0,0,.12 if not open_ else .3),16,20,-22,2.9 if not open_ else 3.3)
os.makedirs(OUT,exist_ok=True)
for n in sys.argv[4:]:
    if n.startswith('chest'): chest(n.endswith('open')); done(os.path.join(OUT,n+'.png')); print('DONE',n,flush=True); continue
    try: run3(n)
    except Exception: import traceback; traceback.print_exc(); print('FAILED',n)
