# Food in clay: dishes on their plates and the ingredients in their trays. python food.py <outdir> <px> <samples> name …
import sys; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/world.py').read())
from mathutils import noise
_put=put
def put(m,mt,to=None,flat=False,shadow=True): return _put(m,mt,to,flat,shadow)
def vmat(rough=.3,coat=.5,sss=.15,name='col'):
    k=('v',rough,coat,sss)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('v'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name=name; nt.links.new(a.outputs[0],b.inputs['Base Color']); s=b.inputs; s['Roughness'].default_value=rough; s['Coat Weight'].default_value=coat; s['Coat Roughness'].default_value=.12; s['Subsurface Weight'].default_value=sss; s['Subsurface Radius'].default_value=(1,.4,.2); s['Subsurface Scale'].default_value=.08; MATS[k]=m; return m
def tint(me,fn):
    c=me.color_attributes.new('col','FLOAT_COLOR','POINT')
    for v in me.vertices: c.data[v.index].color=fn(v.co,v.index)
    return me
def mixc(a,b,t): t=max(0,min(1,t)); a,b=lin(a),lin(b); return tuple(x+(y-x)*t for x,y in zip(a,b))
def sweep(P,ws,hs,ups,k=2.0,ring=16,caps=True):
    """A body along points with its own width, height and up at each: superellipse section (k>2 = squarer)."""
    bm=bmesh.new(); L=[]; n=len(P)
    for i in range(n):
        t=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); u=(ups[i]-t*ups[i].dot(t)).normalized(); s=t.cross(u); row=[]
        for j in range(ring):
            a=2*pi*j/ring; c,d=cos(a),sin(a); row.append(bm.verts.new(P[i]+s*(abs(c)**(2/k))*(1 if c>0 else -1)*ws[i]+u*(abs(d)**(2/k))*(1 if d>0 else -1)*hs[i]))
        L.append(row)
    for a,b in zip(L,L[1:]):
        for j in range(ring): bm.faces.new((a[j],a[(j+1)%ring],b[(j+1)%ring],b[j]))
    if caps: bm.faces.new(L[0][::-1]); bm.faces.new(L[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
def rounded(vals,n,e=3):
    """Rounds the ends of a list of radii."""
    return [v*(sin(min(1,(min(i,n-1-i)+.35)/e)*pi/2)) for i,v in enumerate(vals)]
def heap(R,h): return lambda x,y:h*max(0,1-(x*x+y*y)/(R*R))**.8
def strand(q,c,R,h,i,n,r,flat,wild=1.0,layers=.22):
    """One long noodle over the heap: in at the edge, across, out at the edge."""
    H=heap(R,h); a=q.uniform(0,2*pi); b=a+q.uniform(1.6,3.6)*(1 if q.random()<.5 else -1); e0,e1=R*q.uniform(.78,1.0),R*q.uniform(.78,1.0); A=V((cos(a)*e0,sin(a)*e0,0)); B=V((cos(b)*e1,sin(b)*e1,0)); d=(B-A); s=V((-d.y,d.x,0)).normalized(); w=[q.uniform(-.32,.32)*R*wild for _ in range(3)]
    K=[A,A+d*.27+s*w[0],A+d*.52+s*w[1],A+d*.77+s*w[2],B]
    for k in K:
        l=math.hypot(k.x,k.y)
        if l>R*.97: k*=R*.97/l
    P=smooth_path(K,30); lay=h*layers+(i/n)*R*.17; out=[]
    for j,p in enumerate(P): out.append(V(c)+V((p.x,p.y,max(r*flat,H(p.x,p.y)*(.55+.45*i/n)+lay*(1-(math.hypot(p.x,p.y)/R)**3)+sin(j*.5+i)*r*.12))))
    return out
def flats(c,R,h,n,cols,seed=1,w=.15,t=.035,to=None):
    """Kway teow: broad ribbons that lie on the heap and turn over here and there."""
    q=random.Random(seed)
    for i in range(n):
        P=strand(q,c,R,h,i,n,R*t,1,1.1); m=len(P); tw=q.uniform(-.9,.9); ph=q.uniform(0,6)
        U=[]
        for j,p in enumerate(P):
            d=p-V(c); N=V((d.x*1.1*h/R,d.y*1.1*h/R,R*.75)).normalized(); T=(P[min(j+1,m-1)]-P[max(j-1,0)]).normalized(); a=tw*sin(j/m*5+ph); S=T.cross(N); U.append((N*cos(a)+S*sin(a)).normalized())
        ws=rounded([R*w*(1+.12*sin(j*.7+ph)) for j in range(m)],m,3); hs=rounded([R*t]*m,m,2); me=sweep(P,ws,hs,U,2.6,14)
        a,b=cols[i%len(cols)]; tint(me,lambda co,k:mixc(a,b,.5+.9*noise.noise(co*2.2/R+V((i*3.1,0,0))))); put(me,vmat(.16,.8,.18),to)
def curls_of(c,R,h,n,cols,seed=1,w=.1,t=.028,to=None,edge=(0,50),span=(150,300),size=(.24,.62)):
    """Ribbons as they fall from the wok: arcs and loops, some lying flat, some on their edge."""
    q=random.Random(seed); H=heap(R,h)
    for i in range(n):
        rr=R*q.uniform(*size); far=max(0,R*.93-rr); a0=q.uniform(0,2*pi); d=far*math.sqrt(q.random()) if i<n*.7 else far*q.random()*.6; C=V((cos(a0)*d,sin(a0)*d,0)); s0=q.uniform(0,2*pi); sp=rad(q.uniform(*span))*(1 if q.random()<.5 else -1); m=30; P=[]; U=[]; ph=q.uniform(0,6); tilt=rad(q.uniform(*edge))*(1 if q.random()<.75 else -1); lay=h*.12+(i/n)*R*.2; sq=q.uniform(.7,1)
        for j in range(m):
            u=j/(m-1); a=s0+sp*u; r=rr*(1+.16*sin(u*5+ph)); x,y=C.x+cos(a)*r,C.y+sin(a)*r*sq; l=math.hypot(x,y)
            if l>R*.97: x*=R*.97/l; y*=R*.97/l
            l=min(1,math.hypot(x,y)/R); P.append(V(c)+V((x,y,R*t+H(x,y)*(.5+.5*i/n)+lay*(1-l**3)+R*.045*sin(u*9+ph)))); N=V((x*1.1*h/R,y*1.1*h/R,R*.75)).normalized(); out=V((cos(a),sin(a),0)); k=tilt+.35*sin(u*4+ph); U.append((N*cos(k)+out*sin(k)).normalized())
        ws=rounded([R*w*(1+.1*sin(j*.6+ph)) for j in range(m)],m,2); me=sweep(P,ws,rounded([R*t]*m,m,2),U,2.7,14); a,b=cols[i%len(cols)]; tint(me,lambda co,k:mixc(a,b,.5+.9*noise.noise(co*2.2/R+V((i*3.1,0,0))))); put(me,vmat(.16,.8,.18),to)
def sheets(n,cols,seed=1,w=.24,t=.045,to=None,L=2.3):
    """Fresh kway teow: broad soft white belts laid across one another in waves."""
    q=random.Random(seed)
    for i in range(n):
        a=rad([12,-28,48,-8,-52,24,-18,66,4,-38][i%10]+q.uniform(-8,8)); d=V((cos(a),sin(a),0)); s=V((-d.y,d.x,0)); o=q.uniform(-.55,.55); ph=q.uniform(0,6); l=L*(1-.18*abs(o)); m=40; P=[]
        for j in range(m): u=j/(m-1)*2-1; r=abs(u*l/2)/1.3; P.append(d*u*l/2+s*(o+.16*sin(u*2.4+ph))+V((0,0,-.2+i*.085*(1-.55*r*r)+.11*sin(u*6.5+ph)*(1-.4*abs(u))+.1*(1-r*r))))
        U=[]
        for j in range(m): T=(P[min(j+1,m-1)]-P[max(j-1,0)]).normalized(); S=V((0,0,1)).cross(T).normalized(); U.append(T.cross(S))
        me=sweep(P,rounded([w]*m,m,2),rounded([t]*m,m,2),U,3.2,16); x,y=cols[i%len(cols)]; tint(me,lambda co,k:mixc(x,y,.4+1.1*noise.noise(co*1.8+V((i*3.1,0,0))))); put(me,vmat(.14,.9,.3),to)
def rounds(c,R,h,n,cols,seed=1,r=.062,to=None):
    q=random.Random(seed)
    for i in range(n):
        P=strand(q,c,R,h,i,n,R*r,1,1.6,.2); m=len(P); rs=rounded([R*r]*m,m,2); me=sweep(P,rs,rs,[V((0,0,1))+V((.01,.02,0))]*m,2,12); a,b=cols[i%len(cols)]; tint(me,lambda co,k:mixc(a,b,.5+.9*noise.noise(co*2/R+V((i*3.1,0,0))))); put(me,vmat(.13,.9,.12),to)
def shrimp(M,to=None,raw=False,k=1.0):
    """A plump curled prawn, lying on its side, about 1 across."""
    light,deep,tail=('#FFC2A0','#FF7F48','#F03E1C') if not raw else ('#FFD0B4','#FF8A58','#F04A2A'); n=64; P=[];ws=[];hs=[];U=[]
    for i in range(n):
        t=i/(n-1); a=rad(lerp(205,-70,t**.93)); R=.33+.03*t; P.append(V((cos(a)*R,sin(a)*R,0))); seg=(t*7.2)%1; body=lerp(.225,.095,t**1.35)*(1.0 if t>.06 else .72+4.6*t); r=body*(1.03-.13*seg**2.2); ws.append(r*1.02); hs.append(r*1.06); U.append(V((0,0,1)))
    ws=rounded(ws,n,5); hs=rounded(hs,n,5); me=sweep(P,ws,hs,U,2,20)
    def col(co,k):
        i=k//20; t=i/(n-1); seg=(t*7.2)%1; back=max(0,(math.hypot(co.x,co.y)-.30)/.24); s=max(0,1-abs(seg-.12)/.5)*.8+back*.35+(.25 if t>.8 else 0); return mixc(light,deep,s)
    tint(me,col); put(move(me,M),vmat(.2,.7,.35),to); a=rad(-70); e=V((cos(a)*.36,sin(a)*.36,0)); d=V((sin(a),-cos(a),0))
    for s,l in ((-1,.34),(0,.3),(1,.34)):
        b=e+d*l+V((-.02,-s*.12-.02,.02*abs(s))); m1=e.lerp(b,.5)+V((0,-s*.03,.03)); pts=smooth_path([e-d*.04,m1,b],12); k2=len(pts); me=sweep(pts,rounded([lerp(.05,.085,(j/k2)) for j in range(k2)],k2,3),rounded([.04]*k2,k2,2),[V((0,0,1))]*k2,2,12); put(move(me,M),glossy(tail,.18,.8,.2),to)
def at_heap(c,R,h,x,y,lift=0): return V(c)+V((x*R,y*R,heap(R,h)(x*R,y*R)+R*.17*(1-(x*x+y*y)**1.5)+lift*R))
def rot(p,r,k): return Matrix.LocRotScale(V(p),Euler([rad(a) for a in r]),V((k,k,k)))
def lean(x,y,extra=0): return (-y*38+0,x*38,extra)
def bean(M,to=None,l=1.0,bend=.12,root=True):
    """A bean sprout: a white stalk, its yellow head bent over, a thin root."""
    st=smooth_path([V((-l/2,0,0)),V((-l*.15,bend*.5,0)),V((l*.2,bend,.02)),V((l/2,bend*.4,0))],18); n=len(st); put(move(sweep(st,rounded([lerp(.05,.065,j/n) for j in range(n)],n,2),rounded([lerp(.05,.065,j/n) for j in range(n)],n,2),[V((0,0,1))]*n,2,10),M),glossy('#FFFBEA',.22,.6,.3),to)
    e=st[-1]; put(move(melt([ball(e+V((.05,-.03,.01)),(.1,.075,.075),(0,0,-35)),ball(e+V((.1,-.11,.01)),(.085,.07,.07),(0,0,-75))],None,None,.014,3,keep=True),M),glossy('#F6D12B',.22,.6,.2),to)
    if root: put(move(tube([st[0],st[0]+V((-.1,-.04,0)),st[0]+V((-.2,.0,-.02))],[.034,.02,.006],8),M),glossy('#E8CFA0',.4),to)
def scallion(M,l,r,to=None,c='#2E9A34'): 
    P=smooth_path([V((-l/2,0,0)),V((0,.03,.015)),V((l/2,0,0))],10); n=len(P); me=sweep(P,[r]*n,[r*.8]*n,[V((0,0,1))]*n,3,12); tint(me,lambda co,k:mixc('#1F7F2B','#58B83C',.5+co.x/l*.6)); put(move(me,M),vmat(.22,.6,.1),to)
def eggbit(p,r,q,to=None,cols=('#FFD23C','#F5A623')):
    me=melt([ball(V(p)+V((q.uniform(-.8,.8)*r,q.uniform(-.8,.8)*r,q.uniform(-.1,.35)*r)),r*q.uniform(.4,.7)) for _ in range(8)],None,None,r*.13,2,keep=True); tint(me,lambda co,k:mixc(*cols,.35+1.3*noise.noise(co*2.6/r))); put(me,vmat(.3,.5,.25),to)
def crumb(p,s,q,to=None,cols=('#F3C06A','#C97A2A')):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=5,use_grid_fill=True); o=q.uniform(0,50)
    for v in bm.verts: k=v.co.normalized()*.62; v.co=v.co.lerp(k,.35)*(1+.22*noise.noise(v.co*2.2+V((o,0,0))))
    me=mesh_of(bm); me.transform(Matrix.LocRotScale(V(p),Euler([q.uniform(-.5,.5),q.uniform(-.5,.5),q.uniform(0,6)]),V((s,s*q.uniform(.8,1),s*.8)))); tint(me,lambda co,k:mixc(*cols,.35+1.5*noise.noise(co*4/s))); put(me,vmat(.35,.4,.2),to)
def leaf(p,s,r,to=None,cols=('#E3F29A','#7CC63A'),curl=.25,seed=1):
    """A piece of cabbage: a small curled sheet."""
    bm=bmesh.new(); N=14; g=[[None]*(N+1) for _ in range(N+1)]
    for i in range(N+1):
        for j in range(N+1): x,y=i/N*2-1,j/N*2-1; e=1+.16*noise.noise(V((x*2,y*2,seed))); g[i][j]=bm.verts.new((x*e,y*.72*e,curl*(x*x-.4)+.18*sin(y*3+x*2+seed)+.12*noise.noise(V((x*3,y*3,seed*3)))))
    for i in range(N):
        for j in range(N): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
    me=mesh_of(bm); tint(me,lambda co,k:mixc(cols[0],cols[1],.25+abs(co.y)*.9+.5*noise.noise(co*2))); me.transform(rot(p,r,s)); o=put(me,vmat(.22,.6,.25),to); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.07*s; m=o.modifiers.new('b','SUBSURF'); m.levels=m.render_levels=1
def oyster(p,k,r,to=None,seed=1):
    M=rot(p,r,k); n=72; P=[]
    for i in range(n): a=2*pi*i/n; e=1+.05*sin(a*9+seed)+.04*sin(a*5+seed*2); P.append(V((cos(a)*.62*e,sin(a)*.4*e,.05*sin(a*7+seed))))
    P.append(P[0]); m=len(P); put(move(sweep(P,[.075]*m,[.1]*m,[V((0,0,1))]*m,2,10),M),glossy('#2C3A55',.18,.8,.05),to); put(move(ball((0,0,-.06),(.62,.4,.12)),M),glossy('#8C93A8',.25,.6,.1),to)
    me=melt([ball((-.14,0,.08),(.36,.27,.19)),ball((.2,.03,.06),(.26,.21,.15)),ball((-.02,-.12,.05),(.3,.15,.12)),ball((.33,-.03,.04),(.16,.14,.1))],None,None,.022,5,keep=True); tint(me,lambda co,k:mixc('#FFF1DC','#D9B394',.15+1.1*noise.noise(co*3+V((seed,0,0)))+max(0,.12-co.z)*2)); put(move(me,M),vmat(.14,.9,.35),to)
def parsley(p,k,to=None):
    for a,l in ((90,.5),(35,.42),(145,.42),(-10,.3),(190,.3)):
        d=V((cos(rad(a)),sin(rad(a)),0)); e=V(p)+d*k*l; put(tube([V(p),V(p).lerp(e,.6)+V((0,0,.05*k)),e],.022*k,6),glossy('#4FA83A'),to); L=[]
        for b in (-60,-25,10,45,80): u=V((cos(rad(a+b-10)),sin(rad(a+b-10)),0)); L.append(ball(e+u*k*.13,(.1*k,.055*k,.02*k),(0,0,a+b-10)))
        L.append(ball(e,(.13*k,.13*k,.022*k))); put(melt(L,None,None,.016*k,1,keep=True),glossy('#2FA33C',.3,.5,.2),to)
# ------------------------------------------------------------- plates
def ware(rows,m,to=None,k=2,sx=1,sy=1,n=96,ring=False):
    def f(a): c,s=abs(cos(a)),abs(sin(a)); return (c**k+s**k)**(-1/k)
    bm=bmesh.new(); L=[[bm.verts.new((r*cos(2*pi*i/n)*f(2*pi*i/n)*sx,r*sin(2*pi*i/n)*f(2*pi*i/n)*sy,z)) for i in range(n)] for r,z in rows]
    for a,b in zip(L,L[1:]+(L[:1] if ring else [])):
        for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    if not ring: bm.faces.new(L[0][::-1]); bm.faces.new(L[-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return put(mesh_of(bm),m,to)
CHINA=lambda c='#EDEEF6':mat(c,.12,coat=1,bump=0)
def plate(rim,c='#EDEEF6',sx=1,sy=1,to=None):
    ware([(.02,-.12),(.85,-.12),(1.2,-.03),(1.56,.2),(1.6,.27),(1.53,.29),(1.2,.1),(.92,.02),(.02,.01)],CHINA(c),to,2,sx,sy); ware([(1.5,.262),(1.55,.2),(1.64,.2),(1.68,.26),(1.65,.325),(1.55,.325),(1.5,.29)],CHINA(rim),to,2,sx,sy,ring=True)
def tray(c,to=None,sx=1.02,sy=1.0): ware([(.02,-.2),(1.16,-.2),(1.28,-.12),(1.44,.3),(1.47,.37),(1.42,.41),(1.34,.38),(1.22,-.02),(1.1,-.08),(.02,-.08)],CHINA(c),to,5,sx,sy)
def bowl(p,k,c='#F4F4F8',inner=None,to=None,band=None):
    e=empty(p,(0,0,0),k,to); ware([(.02,-.55),(.4,-.55),(.46,-.5),(.46,-.44),(.78,-.2),(.98,.18),(1.0,.23),(.95,.24),(.74,-.12),(.4,-.32),(.02,-.36)],CHINA(c),e)
    if band: ware([(.88,.0),(.955,.12),(.972,.12),(.9,.0)],CHINA(band),e,ring=True)
    return e
# ------------------------------------------------------------- dishes
C0=(0,0,.05)
def d_ckt():
    plate('#1F46D8'); R,h=1.42,.55; curls_of(C0,R,h,54,[('#E58A38','#B4591C'),('#F2AA58','#CE742C'),('#CF7730','#904416')],4,.082,.028,None,(5,65),(130,260),(.2,.5)); q=random.Random(3)
    for x,y,a,s in ((.2,.38,205,.8),(-.3,-.12,20,.84)): shrimp(rot(at_heap(C0,R,h,x,y,.16),lean(x,y,a),R*s*.78))
    for x,y,a in ((-.5,.42,40),(.55,-.02,-60),(.66,.08,110),(-.2,-.66,20),(.35,.62,160)): bean(rot(at_heap(C0,R,h,x,y,.09),lean(x,y,a),R*.4))
    for x,y,a in ((-.52,.25,45),(-.38,-.52,40),(.62,-.42,-75),(.05,.72,-20)): scallion(rot(at_heap(C0,R,h,x,y,.08),lean(x,y,a),1),R*.38,R*.052)
    for x,y in ((-.75,-.2),(.12,-.72),(.44,.28),(-.35,.66)): eggbit(at_heap(C0,R,h,x,y,.07),R*.13,q)
def d_hokkien():
    tray('#D92B2B'); R,h=1.3,.45; c=(0,0,-.04); curls_of(c,R,h,44,[('#96481F','#5E2710'),('#A85628','#6B2F12'),('#86401C','#50200D')],6,.072,.066,None,(0,20),(190,330),(.28,.66)); q=random.Random(5)
    shrimp(rot(at_heap(c,R,h,.1,.1,.2),lean(.1,.1,195),R*.86))
    for x,y,a,s in ((-.5,.55,20,.3),(.62,.42,-30,.27),(-.52,-.42,60,.33),(.62,-.5,10,.27)): leaf(at_heap(c,R,h,x,y,.12),R*s,lean(x,y,a),seed=int(a)+3)
    for x,y in ((-.1,.72),(.42,.68),(-.6,.08),(.1,-.55),(.6,-.05),(-.15,-.35)): crumb(at_heap(c,R,h,x,y,.1),R*.2,q)
def crust(c,R,h,cols,seed=1,bump=.16,k=2.2):
    """A lumpy pan-fried sheet: heights and colours from noise."""
    bm=bmesh.new(); N,K=140,46; top=[]
    for j in range(K+1):
        r=R*j/K; row=[]
        for i in range(N):
            a=2*pi*i/N; e=1+.1*noise.noise(V((cos(a)*2,sin(a)*2,seed))); x,y=cos(a)*r*e,sin(a)*r*e; n=noise.noise(V((x*k,y*k,seed)))+.5*noise.noise(V((x*k*2.3,y*k*2.3,seed+9))); row.append(bm.verts.new(V(c)+V((x,y,h*(1-(j/K)**3)+bump*n*(1-(j/K)**8)))))
        top.append(row)
    for a,b in zip(top,top[1:]):
        for i in range(N): bm.faces.new((a[i],a[(i+1)%N],b[(i+1)%N],b[i]))
    me=mesh_of(bm); tint(me,lambda co,i:mixc(cols[0],cols[1],.42+1.25*noise.noise(V((co.x*1.7,co.y*1.7,seed+4)))+.5*noise.noise(V((co.x*5,co.y*5,seed))))); put(me,vmat(.24,.6,.25),None)
def d_ohchien():
    plate('#12927F',sx=1.06); R,h=1.44,.3; crust((0,0,.14),R,h,('#FFD648','#D9801F'),3); q=random.Random(9)
    for i in range(30): a=i*2.4; r=R*math.sqrt((i+.5)/30)*.93; eggbit((cos(a)*r,sin(a)*r,.12+h*(1-(r/R)**3)+.03),R*q.uniform(.1,.15),q,cols=(('#FFE27A','#F3AE2C') if i%3 else ('#FFF6DE','#F6D998')))
    for x,y,a,k in ((-.28,-.12,20,.95),(.42,.42,-25,.86),(.52,-.12,60,.8)): oyster((x*R,y*R,.05+h+.26),k*.78,(8,6,a),seed=int(a)+30)
    for i in range(9): a=i*2.2+.5; r=R*(.35+.5*q.random()); scallion(rot((cos(a)*r,sin(a)*r,h+.24),(q.uniform(-20,20),q.uniform(-20,20),q.uniform(0,360)),1),.16,.055)
    parsley((-.02*R,.36*R,h+.34),.8); me=melt([ball((.78,-.72,h*.5+.22),(.42,.3,.17),(0,0,30))]+[ball((.78+q.uniform(-.25,.25),-.72+q.uniform(-.18,.18),h*.5+.34),q.uniform(.05,.09)) for _ in range(9)],None,None,.02,2,keep=True); put(me,glossy('#D01A12',.08,1,.1),None)
def cube(p,s,r,to=None,cols=('#FFF6E0','#E9A548'),edge=.62):
    """Radish cake: a soft white block, golden where it touched the wok."""
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.09,segments=3,profile=.6,affect='EDGES'); bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=4,use_grid_fill=True); o=V((p[0]*7,p[1]*5,p[2]*3))
    me=mesh_of(bm); me.transform(Matrix.Diagonal(V((s[0],s[1],s[2],1))))
    def col(co,k): u=V((abs(co.x)/s[0],abs(co.y)/s[1],abs(co.z)/s[2])); w=sorted(u); e=max(0,(w[1]-.3)/.2); top=1 if co.z>s[2]*.46 else 0; return mixc(cols[0],cols[1],top*.62+e*.5+.55*noise.noise(co*5+o)-.12)
    tint(me,col); me.transform(Matrix.LocRotScale(V(p),Euler([rad(a) for a in r]),V((1,1,1)))); put(me,vmat(.3,.45,.3),to)
def d_carrotcake(black=False):
    plate('#F2A313'); R=1.5; q=random.Random(12); cols=('#FFF3D6','#D98A2E') if not black else ('#9A5526','#3F1A0B'); pts=[(-.62,.3),(-.1,.62),(.5,.5),(.72,-.05),(.3,-.55),(-.35,-.55),(-.75,-.2),(-.2,.05),(.28,.0),(.02,.3),(-.42,-.12),(.1,-.25)]
    for i,(x,y) in enumerate(pts): cube((x*R*.9,y*R*.9,.2 if i<7 else .47),(.62,.52,.42),(q.uniform(-14,14),q.uniform(-14,14),q.uniform(0,90)),cols=cols)
    for x,y,z in ((-.3,.36,.55),(.42,.24,.62),(-.12,-.4,.62),(.55,-.32,.45),(-.62,.02,.52),(.1,.78,.3),(-.05,.12,.78)): eggbit((x*R*.9,y*R*.9,z),R*.13,q,cols=('#FFD23C','#F29A1E') if not black else ('#E9A53A','#8A4A18'))
    for x,y,z,a in ((-.5,.5,.5,30),(.6,.1,.6,-50),(.15,-.5,.62,15),(-.45,-.35,.62,100),(.2,.5,.66,70)): bean(rot((x*R*.9,y*R*.9,z),(q.uniform(-12,12),q.uniform(-12,12),a),.52))
    for x,y,z,a in ((-.15,.2,.82,40),(.35,-.2,.72,-30),(-.6,-.15,.6,80),(.05,-.7,.4,10),(.5,.62,.5,-60)): scallion(rot((x*R*.9,y*R*.9,z),(q.uniform(-12,12),q.uniform(-12,12),a),1),.36,.06)
# ------------------------------------------------------------- ingredients (about 3 x 2.3, in a steel tray)
def steel(sx=1.62,sy=1.22): ware([(.02,-.36),(.78,-.36),(.86,-.3),(.93,.22),(1.02,.25),(1.03,.3),(1.0,.32),(.9,.3),(.82,-.24),(.74,-.29),(.02,-.29)],mat('#D5DAE2',.24,.92,bump=.01),None,6,sx,sy)
def i_kwayteow(): sheets(10,[('#FFFFFF','#E9E0D4'),('#FFFDF8','#EFE8DE')],8,to=empty(k=(1.0,.82,1)))
def i_yellowmee(): curls_of((0,0,-.28),1.27,.8,40,[('#FFDC3E','#F2AE12'),('#FFE45C','#F5B81E')],7,.075,.07,empty(k=(1.08,.8,1)),(0,20),(200,340),(.3,.7))
def i_prawn():
    for x,y,z,a,k,t in ((-.62,.36,.0,30,1.2,6),(.62,.36,.0,200,1.2,-6),(0,-.42,.05,95,1.15,0),(-.68,-.36,.18,320,1.15,-8),(.68,-.34,.18,150,1.2,8),(.02,.28,.42,260,1.25,4),(-.1,-.3,.55,20,1.2,-6)): shrimp(rot((x,y,z),(t,t,a),k*1.05),raw=True)
def i_sprout():
    q=random.Random(4)
    for i in range(34): a=q.uniform(0,360); r=.85*math.sqrt(q.random()); b=q.uniform(0,2*pi); z=lerp(-.2,.55,i/34)*(1-.35*r); bean(rot((cos(b)*r*1.05,sin(b)*r*.72,z),(q.uniform(-14,14),q.uniform(-14,14),a),1.0),l=1.05,bend=q.uniform(-.15,.2))
def egg(p,r=(0,0,0),k=1,c=('#F0B98C','#D9905C')):
    n=40; rows=[(max(.004,sin(pi*i/n)*.5*(1-.13*cos(pi*i/n))),-cos(pi*i/n)*.64) for i in range(n+1)]; me=lathe(rows); tint(me,lambda co,i:mixc(c[0],c[1],.35+.9*noise.noise(co*3+V(p)))); me.transform(rot(p,r,k)); put(me,vmat(.42,.15,.3))
def i_egg():
    for x,y,z,rx,rz in ((-.72,.42,.12,80,20),(.02,.5,.12,84,-10),(.76,.42,.12,80,-30),(-.72,-.3,.14,78,60)): egg((x,y,z),(rx,0,rz),1.02)
    egg((-.1,-.12,.42),(74,0,15),1.08); M=rot((.62,-.42,.2),(8,8,0),1.0); n=48; bm=bmesh.new(); L=[]
    for r,z in [(.02,-.5),(.25,-.45),(.42,-.28),(.5,-.05),(.53,.1),(.5,.1),(.47,-.05),(.39,-.26),(.22,-.41),(.02,-.45)]: L.append([bm.verts.new(M@V((r*cos(2*pi*i/n),r*sin(2*pi*i/n),z+(.05*sin(i*1.7)+.04*sin(i*2.9) if z>.05 else 0)))) for i in range(n)])
    for a,b in zip(L,L[1:]):
        for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),glossy('#EDB085',.45,.1,.2)); put(move(ball((0,0,-.1),(.47,.47,.12)),M),glossy('#FFF4DC',.08,1,.3)); put(move(ball((0,0,.0),(.3,.3,.17)),M),glossy('#FFAE12',.08,1,.3))
def i_darksoy():
    e=empty((-.55,.1,-.28),(0,0,0),1.12); g=mat('#241109',.06,coat=1,bump=0); ware([(.02,0),(.5,0),(.56,.06),(.56,.5),(.5,.85),(.3,1.15),(.27,1.32),(.02,1.32)],g,e); ware([(.3,1.28),(.36,1.3),(.37,1.62),(.33,1.68),(.02,1.68)],glossy('#E0241E',.25),e); ware([(.55,.15),(.574,.16),(.574,.46),(.55,.47)],mat('#FFF1CF',.5),e,ring=True)
    b=bowl((.66,-.18,.12),.72); put(ball((.66,-.18,.12),(.6,.6,.05)),mat('#1E0C06',.03,coat=1,bump=0))
def i_oyster():
    for x,y,z,a,k in ((-.6,.36,.05,20,1.35),(.62,.38,.05,-35,1.3),(-.62,-.38,.18,-15,1.3),(.56,-.4,.2,35,1.35),(.0,.04,.42,5,1.45)): oyster((x,y,z),k*.98,(14,0,a),seed=int(a)+40)
def i_chive():
    q=random.Random(2)
    for i in range(42): r=i%7; l=i//7; scallion(rot((q.uniform(-.12,.12),lerp(-.72,.72,r/6)+q.uniform(-.05,.05)+(.06 if l%2 else 0),-.2+l*.13-abs(r-3)*.03*l*.5),(0,q.uniform(-3,3),q.uniform(-13,13)),1),2.3*q.uniform(.88,1.02),.085)
def i_radishcake():
    for x,y,z,a in ((-.62,.36,.08,6),(.58,.4,.08,-8),(-.62,-.42,.08,-5),(.6,-.4,.08,8),(-.02,.02,.62,20)): cube((x,y,z),(1.02,.74,.56),(0,0,a),cols=('#FFF4DC','#F0A63C'))
def i_sambal():
    b=bowl((-.32,.12,.16),1.0,band='#2A57D8'); q=random.Random(6); L=[ball((-.32,.12,.24),(.84,.84,.3))]
    for i in range(90): a=i*2.4; r=.78*math.sqrt(i/90); L.append(ball((-.32+cos(a)*r,.12+sin(a)*r,.24+.3*math.sqrt(max(0,1-(r/.86)**2))+q.uniform(-.02,.03)),q.uniform(.07,.12)))
    me=melt(L,None,None,.03,1,keep=True); tint(me,lambda co,k:mixc('#E33118','#9E120A',.4+1.3*noise.noise(co*4))); put(me,vmat(.12,.9,.15))
    for x,y,a,k in ((.95,-.3,60,1),(.62,-.72,20,.9)):
        M=rot((x,y,.1),(0,0,a),k); put(move(tube([V((-.75,.12,0)),V((-.35,-.02,.02)),V((.1,-.02,.04)),V((.45,.08,.05))],[.02,.11,.16,.15],24),M),glossy('#E31B12',.1,1,.15)); put(move(tube([V((.42,.07,.05)),V((.58,.12,.08)),V((.78,.28,.1))],[.13,.05,.04],10),M),glossy('#3E9A2E'))
def shoot(name,out,px=448,samples=40):
    ing=name.startswith('i_'); fresh(px,px if not ing else int(px*.86),samples,('#A99A9C','#FFFFFF',.62),True); area((-3.2,-2.6,6),(0,0,0),2.6,330,'#FFF1DE'); area((4,2.5,4.5),(0,0,0),3,190,'#FFDDBB'); area((0,-6,2),(0,0,.3),3,55)
    if ing: steel()
    f=globals()[name.split(':')[0]]; f(True) if name.endswith(':black') else f()
    camera((0,0,.1 if not ing else .06),16,54 if not ing else 52,0,3.5 if not ing else 2.95); done(os.path.join(out,name.replace(':','-')+'.png'))
if __name__=='__main__' and len(sys.argv)>4 and sys.argv[0].endswith('food.py'):
    os.makedirs(sys.argv[1],exist_ok=True)
    for n in sys.argv[4:]: shoot(n,sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
