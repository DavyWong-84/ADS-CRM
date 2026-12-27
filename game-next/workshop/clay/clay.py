# Clay staff portraits. venv/bin/python clay.py <outdir> <face,face,…> <grade,grade,…> [samples] [px per unit]
import bpy, bmesh, sys, math, os, time
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
from math import sin, cos, pi, radians as rad
V=Vector
def lerp(a,b,t): return a+(b-a)*t
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
MATS={}
def mat(color,rough=.5,metal=0,sss=0,coat=0,bump=.05,emit=0,blush=None):
    key=(color,rough,metal,sss,coat,bump,emit,blush)
    if key in MATS: return MATS[key]
    m=bpy.data.materials.new('m'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; s=b.inputs
    s['Base Color'].default_value=lin(color); s['Roughness'].default_value=rough; s['Metallic'].default_value=metal
    s['Subsurface Weight'].default_value=sss; s['Subsurface Radius'].default_value=(1,.35,.2); s['Subsurface Scale'].default_value=.12
    s['Coat Weight'].default_value=coat; s['Coat Roughness'].default_value=.15
    if emit: s['Emission Color'].default_value=lin(color); s['Emission Strength'].default_value=emit
    if bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=3
        u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.2
        nt.links.new(n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0],u.inputs['Height']); nt.links.new(u.outputs['Normal'],s['Normal'])
    if blush:
        g=nt.nodes.new('ShaderNodeNewGeometry'); t=nt.nodes.new('ShaderNodeTexCoord'); prev=None
        for p in blush[1]:
            d=nt.nodes.new('ShaderNodeVectorMath'); d.operation='DISTANCE'; d.inputs[1].default_value=p; nt.links.new(t.outputs['Object'],d.inputs[0])
            r=nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type='SMOOTHERSTEP'; r.inputs['From Min'].default_value=.05; r.inputs['From Max'].default_value=.4; r.inputs['To Min'].default_value=blush[2]; r.inputs['To Max'].default_value=0
            nt.links.new(d.outputs['Value'],r.inputs['Value'])
            if prev is None: prev=r.outputs[0]
            else:
                a=nt.nodes.new('ShaderNodeMath'); a.operation='ADD'; nt.links.new(prev,a.inputs[0]); nt.links.new(r.outputs[0],a.inputs[1]); prev=a.outputs[0]
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=lin(color); x.inputs[7].default_value=lin(blush[0]); nt.links.new(prev,x.inputs[0]); nt.links.new(x.outputs[2],s['Base Color'])
    MATS[key]=m; return m
clay=lambda c,r=.55:mat(c,r,bump=.06)
GOLD=lambda:mat('#F6B73C',.28,.85,bump=.03)
RUBY=lambda:mat('#D8202A',.12,coat=1,bump=0)
# ---------------------------------------------------------------- shapes: every one gives a mesh
def mesh_of(bm):
    me=bpy.data.meshes.new('x'); bm.to_mesh(me); bm.free(); return me
def ball(p,r,rot=(0,0,0),seg=32):
    if not hasattr(r,'__len__'): r=(r,r,r)
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1)
    bm.transform(Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V(r))); return mesh_of(bm)
def smooth_path(pts,n):
    pts=[V(p) for p in pts]; k=len(pts)-1; out=[]
    for i in range(n+1):
        t=i/n*k; a=min(int(t),k-1); u=t-a; p0,p1,p2,p3=pts[max(a-1,0)],pts[a],pts[a+1],pts[min(a+2,k)]
        out.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
    return out
def tube(pts,r,n=20,flat=1,round_ends=True,ring=14,dip=None):
    """r: one radius or a list along the path; flat: height/width of the section."""
    P=smooth_path(pts,n) if len(pts)>2 else [V(pts[0]).lerp(V(pts[1]),i/n) for i in range(n+1)]
    rs=r if hasattr(r,'__len__') else [r,r]
    R=[lerp(rs[min(int(i/n*(len(rs)-1)),len(rs)-2)],rs[min(int(i/n*(len(rs)-1))+1,len(rs)-1)],(i/n*(len(rs)-1))-min(int(i/n*(len(rs)-1)),len(rs)-2)) for i in range(n+1)]
    pre=[];post=[]
    if round_ends:
        a=(P[0]-P[1]).normalized(); b=(P[-1]-P[-2]).normalized()
        pre=[(P[0]+a*R[0]*sin(u),R[0]*cos(u)) for u in (1.35,.95,.5)]; post=[(P[-1]+b*R[-1]*sin(u),R[-1]*cos(u)) for u in (.5,.95,1.35)]
    rows=pre+list(zip(P,R))+post; bm=bmesh.new(); prev=None; up=None; loops=[]
    for i,(p,rr) in enumerate(rows):
        t=(rows[min(i+1,len(rows)-1)][0]-rows[max(i-1,0)][0]).normalized()
        if up is None: up=t.orthogonal().normalized() if abs(t.y)>.9 else V((0,-1,0)); 
        up=(up-t*up.dot(t)).normalized(); side=t.cross(up)
        loops.append([bm.verts.new(p+side*cos(2*pi*j/ring)*rr+up*sin(2*pi*j/ring)*rr*flat) for j in range(ring)])
    for a,b in zip(loops,loops[1:]):
        for j in range(ring): bm.faces.new((a[j],a[(j+1)%ring],b[(j+1)%ring],b[j]))
    bm.faces.new(loops[0][::-1]); bm.faces.new(loops[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=mesh_of(bm)
    if dip:
        me.materials.append(dip[0]); me.materials.append(dip[1]); cutrow=int(len(rows)*dip[2])
        for q in me.polygons: q.material_index=1 if (q.index//ring>=cutrow and q.index<ring*(len(rows)-1)) or q.index==len(me.polygons)-1 else 0
    return me
def torus(p,R,r,rot=(0,0,0),scale=(1,1,1),arc=1,n=48):
    M=Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V(scale)); bm=bmesh.new(); L=[]
    for i in range(n):
        a=2*pi*i/n; L.append([bm.verts.new(M@V(((R+r*cos(b))*cos(a),(R+r*cos(b))*sin(a),r*sin(b)))) for b in [2*pi*j/14 for j in range(14)]])
    for i in range(n):
        for j in range(14): bm.faces.new((L[i][j],L[(i+1)%n][j],L[(i+1)%n][(j+1)%14],L[i][(j+1)%14]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
def lathe(rows,M=Matrix(),n=48,wave=None):
    bm=bmesh.new(); L=[]
    for r,z in rows: L.append([bm.verts.new(M@V((r*cos(2*pi*i/n)*(1+(wave(2*pi*i/n,z) if wave else 0)),r*sin(2*pi*i/n)*(1+(wave(2*pi*i/n,z) if wave else 0)),z))) for i in range(n)])
    for a,b in zip(L,L[1:]):
        for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
class Fig: pass
F=Fig()
def put(meshes,m,to,flat=False,shadow=True):
    if not isinstance(meshes,(list,tuple)): meshes=[meshes]
    out=None
    for me in meshes:
        if not flat: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o)
        if not me.materials: me.materials.append(m)
        o.parent=to; out=o
    return out
def melt(meshes,m,to,voxel=.03,soft=6,keep=False):
    """Everything pressed into one lump of clay."""
    bm=bmesh.new()
    for me in meshes: bm.from_mesh(me)
    me=mesh_of(bm); o=bpy.data.objects.new('melt',me); bpy.context.scene.collection.objects.link(o)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=voxel
    s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=soft
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); new=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    new.materials.clear()
    return new if keep else put(new,m,to)
# ---------------------------------------------------------------- the head and places on it
def surf(x,z,lift=0):
    hit,n,_,_=F.bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
    if hit is None: hit,n,_,_=F.bvh.find_nearest(V((x,-.3,z)))
    return hit+n*lift
def at(az,el,lift=0):
    """A place on the head by angles: az 0 front, + to the viewer's right; el 0 middle, 90 top."""
    a,e=rad(az),rad(el); d=V((sin(a)*cos(e),-cos(a)*cos(e),sin(e))); hit,n,_,_=F.bvh.ray_cast(V((0,0,0)),d); return hit+d*lift
def spline_line(keys,az):
    az=abs(az) if not F.uneven else az
    for (a,x),(b,y) in zip(keys,keys[1:]):
        if a<=az<=b: t=(az-a)/(b-a); t=t*t*(3-2*t); return lerp(x,y,t)
    return keys[-1][1]
def cap(keys,lift=.12,lump=None):
    """Hair lying on the head, down to the hairline el(az)."""
    bm=bmesh.new(); N,K=72,16; O=[];I=[]
    for i in range(N):
        az=-180+360*i/N; lo=spline_line(keys,az); o=[];n=[]
        for k in range(K+1):
            el=lerp(lo,89.5,(k/K)**.9); l=lift*min(1,.35+k/K*3)+(lump(az,el) if lump else 0)
            o.append(bm.verts.new(at(az,el,l))); n.append(bm.verts.new(at(az,el,-.12)))
        O.append(o);I.append(n)
    for i in range(N):
        j=(i+1)%N
        for k in range(K): bm.faces.new((O[i][k],O[j][k],O[j][k+1],O[i][k+1])); bm.faces.new((I[i][k+1],I[j][k+1],I[j][k],I[i][k]))
        bm.faces.new((O[j][0],O[i][0],I[i][0],I[j][0]))
    bm.faces.new([O[i][K] for i in range(N)]); bm.faces.new([I[i][K] for i in range(N)][::-1])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
MALE=[(0,44),(40,38),(62,22),(80,2),(100,-8),(130,-28),(180,-36)]
GIRL=[(0,50),(35,40),(60,14),(80,-14),(110,-34),(180,-46)]
def lock(pts,r,flat=.7,n=18): return tube([at(*p) if len(p)==3 and not isinstance(p,V) else p for p in pts],r,n,flat)
def patch(poly,lift,thick,on,step=.05):
    """A flat shape laid on a surface: poly = outline in x,z."""
    xs=[p[0] for p in poly]; zs=[p[1] for p in poly]; cx,cz=sum(xs)/len(xs),sum(zs)/len(zs); bm=bmesh.new(); K=8; F1=[];B1=[]
    for x,z in poly:
        F1.append([bm.verts.new(on(lerp(cx,x,k/K),lerp(cz,z,k/K),lift-(thick*.45 if k==K else 0))) for k in range(1,K+1)]); B1.append(bm.verts.new(on(x,z,lift-thick)))
    c=bm.verts.new(on(cx,cz,lift)); b=bm.verts.new(on(cx,cz,lift-thick)); n=len(poly)
    for i in range(n):
        j=(i+1)%n; bm.faces.new((c,F1[i][0],F1[j][0])); bm.faces.new((b,B1[j],B1[i])); bm.faces.new((F1[i][-1],B1[i],B1[j],F1[j][-1]))
        for k in range(K-1): bm.faces.new((F1[i][k],F1[i][k+1],F1[j][k+1],F1[j][k]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
def cut(me,p,n,keep_up=True):
    bm=bmesh.new(); bm.from_mesh(me); g=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=p,plane_no=n,clear_inner=True)
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]); return mesh_of(bm)
def head(p):
    big=p.get('chub',1)
    parts=[ball((0,0,.06),(.98,.9,.86)),ball((0,-.06,-.27),(.98*big,.86,.58))]+[ball((s*.46*big,-.32,-.31),(.45,.46,.4)) for s in (-1,1)]+[ball((s*1.0,.06,-.1),(.17,.11,.21),(0,s*12,s*-25)) for s in (-1,1)]
    me=melt(parts,None,None,.035,9,keep=True); F.head_mesh=me; bm=bmesh.new(); bm.from_mesh(me); F.bvh=BVHTree.FromBMesh(bm); bm.free()
def mouth_shape(kind):
    if kind=='yawn': return [(.1*cos(a),-.47+.125*sin(a)) for a in [2*pi*i/28 for i in range(28)]]
    if kind=='small': w,h,t=.15,.15,.02
    elif kind=='open': w,h,t=.235,.26,.035
    else: w,h,t=.27,.25,.05
    top=[(lerp(-w,w,i/12),-.36-t*(1-(2*i/12-1)**2)) for i in range(13)]
    low=[(w*cos(a),-.36-h*sin(a)**.8) for a in [pi*i/18 for i in range(1,18)]]
    k=.03 if kind=='grin' else 0
    return [(x,z+k*x/w*1.2) for x,z in top+low]
def face(p,g):
    H=F.H; skin=p['skin']; sk=mat(skin,.5,sss=.22,bump=.035,blush=(p.get('rosy','#F2685C'),(tuple(surf(-.6,-.33)),tuple(surf(.6,-.33))),.42))
    eyes,mouth=p.get('mood',{}).get(g,[('sleepy','yawn'),('round','small'),('round','open'),('wink','grin'),('sharp','grin')][g])
    o=put(F.head_mesh,sk,H); dark=mat('#7C1420',.5)
    F.head_mesh.materials.append(dark)
    if mouth!='line':
        poly=mouth_shape(mouth); bm=bmesh.new(); y0=surf(0,-.45).y; a=[bm.verts.new((x,-3,z)) for x,z in poly]; b=[bm.verts.new((x*.9,y0+.26,z)) for x,z in poly]; n=len(poly)
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
        bm.faces.new(a[::-1]); bm.faces.new(b); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=mesh_of(bm); me.materials.append(dark)
        c=bpy.data.objects.new('cut',me); bpy.context.scene.collection.objects.link(c); c.hide_render=True; c.parent=H
        md=o.modifiers.new('b','BOOLEAN'); md.object=c; md.solver='EXACT'; md.operation='DIFFERENCE'; md.material_mode='TRANSFER'
        F.after=o
        if mouth=='yawn': put(ball((0,surf(0,-.57).y+.13,-.57),(.09,.1,.06)),mat('#F07A7E',.35,sss=.1),H)
        else:
            zz={'small':-.52,'open':-.6,'grin':-.6}[mouth]; put(ball((0,surf(0,zz-.06).y+.22,zz+.01),(.16,.16,.1) if mouth!='small' else (.1,.1,.07)),mat('#F07A7E',.35,sss=.1),H)
        if mouth=='grin': put(tube([(-.27,y0+.13,-.4),(0,y0+.06,-.435),(.27,y0+.13,-.375)],.055,16,.8),mat('#FFFDF6',.25,coat=.4,bump=0),H)
    put(ball(surf(0,-.17,-.005),(.075,.06,.058)),mat(p.get('nose',skin),.45,sss=.25,bump=0),H)
    ink=mat('#1C1213',.16,coat=.6,bump=0); white=mat('#FFFFFF',.3,emit=.55,bump=0)
    male=p['sex']=='m'; bc=p.get('brow',p['hair']); bw=p.get('browW',.055 if male else .034)
    for s in (-1,1):
        x,z=s*.385,-.03; e=eyes
        if eyes=='wink': e='shut' if s>0 else 'proud'
        if e=='shut':
            put(tube([surf(x-.17,z-.08,.012),surf(x-.09,z+.055,.02),surf(x+.09,z+.055,.02),surf(x+.17,z-.08,.012)],.038,16),ink,H)
        else:
            rx,rz={'sleepy':(.15,.17),'round':(.148,.19),'proud':(.152,.19),'sharp':(.165,.2)}[e]; c=surf(x,z,-.012); n=surf(x,z,1)-surf(x,z,0)
            yaw=math.degrees(math.atan2(n.x,-n.y))*.8
            put(ball(c,(rx,.055,rz),(0,0,yaw)),ink,H)
            if e=='sharp': put(ball(c+V((0,-.012,-.035)),(rx*.72,.052,rz*.62),(0,0,yaw)),mat(p['god'].get('iris','#F2A21C'),.15,coat=.8,bump=0,emit=.25),H); put(ball(c+V((0,-.03,-.02)),(rx*.36,.045,rz*.34),(0,0,yaw)),ink,H)
            hz=-.01 if e=='sleepy' else .07
            put(ball(c+V((-.05,-.058,hz)),(.05,.018,.055)),white,H); put(ball(c+V((.055,-.052,hz-.12)),(.024,.012,.024)),white,H)
            if e in('sleepy','sharp','proud'):
                drop,sl={'sleepy':(.03,-.1),'proud':(.125,.12),'sharp':(.12,.2)}[e]; nn=V((-s*sl,0,1)).normalized(); q=c+V((0,0,drop))
                put(cut(ball(c+V((0,.012,.005)),(rx*1.2,.098,rz*1.16),(0,0,yaw)),q,nn),sk if e=='sleepy' else sk,H)
                line=[]
                for u in (-1,-.5,0,.5,1): px=u*rx*1.22; pz=drop+s*sl*px; line.append(surf(x+px,z+pz,.055-.035*u*u+(.01 if e!='sleepy' else 0)))
                w=.02 if e=='sleepy' else .03
                if e=='sharp': line=line+[surf(x+rx*1.6,z+drop+sl*rx*1.9,.02)] if s>0 else [surf(x-rx*1.6,z+drop+sl*rx*1.9,.02)]+line
                put(tube(line,[w*.6,w,w,w,w*.6] if e!='sharp' else ([w*.7,w,w*1.15,w,w,w*.35] if s>0 else [w*.35,w,w,w*1.15,w,w*.7]),20),ink,H)
                if e=='sharp': put(tube([surf(x+s*rx*1.35,z+.03,.012),surf(x+s*rx*1.75,z+.13,.012)],[.024,.006],8),mat('#E1262B',.4,bump=0),H)
            if not male and e in('round',): 
                for k in (0,1): put(tube([surf(x+s*(rx*.8+.01),z+.07+k*.05,.03),surf(x+s*(rx*1.35),z+.1+k*.08,.03)],[.017,.006],6),ink,H)
        b={'sleepy':[(-.18,.31),(0,.32),(.18,.22)],'round':[(-.14,.34),(0,.39),(.16,.33)],'proud':[(-.19,.29),(0,.375),(.19,.36)],'shut':[(-.17,.29),(0,.35),(.17,.29)],'sharp':[(-.2,.285),(.02,.385),(.24,.375)]}[e]
        k=p.get('browUp',0); put(tube([surf(x+s*u,z+v+k,.018) for u,v in b],[bw*.8,bw,bw*.55],14,.8),clay(bc),H)
    if g==4: put(ball(surf(0,.34,0),(.035,.02,.075)),mat(p['god'].get('mark','#D8202A'),.12,coat=1,bump=0),H)
    for q in p.get('dots',[]): put(ball(surf(q[0],q[1],-.004),(.02,.012,.018)),clay('#C9774E'),H)
    if p.get('glasses'):
        r,c=p['glasses']; m=GOLD() if g==4 else clay(c,.3)
        for s in (-1,1): put(torus(surf(s*.38,-.03,.1),r,.026,(90,0,s*18)),m,H); put(tube([surf(s*(.38+r),0,.09),at(s*66,3,.07)],.022,8),m,H)
        put(tube([surf(-.38+r,-.01,.1),surf(0,.02,.1),surf(.38-r,-.01,.1)],.024,8),m,H)
# ---------------------------------------------------------------- hats
def hatM(p,z=0,tilt=(0,0,0),x=0,k=1):
    return Matrix.LocRotScale(V((x,.05,p.get('top',.98)+z)),Euler([rad(a) for a in tilt]),V((k,k,k)))
def move(me,M): me.transform(M); return me
def band(p,m,m2):
    H=F.H; l=p.get('bandLift',.15); pts=[at(a,lerp(33,12,(1-cos(rad(a)))/2),l) for a in range(-180,181,15)]
    put(tube(pts,.085,72,.45,False),m,H); k=at(-68,26,l+.05); put(ball(k,(.1,.1,.09)),m2,H)
    for a,b in (((-.2,-.02,.13),(-.33,-.04,.2)),((-.22,-.02,-.08),(-.32,-.02,-.22))): put(tube([k,k+V(a),k+V(b)],[.05,.085,.05],10,.45),m,H)
def papercap(p,M):
    H=F.H; w=mat('#FFFAF0',.6,bump=.05)
    def el(a,b,z,n=40): return [V((a*cos(2*pi*i/n),b*sin(2*pi*i/n),z)) for i in range(n)]
    def loft(rows):
        bm=bmesh.new(); L=[[bm.verts.new(q) for q in r] for r in rows]; n=len(L[0])
        for a,b in zip(L,L[1:]):
            for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
        bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
    me=melt([loft([el(.6,.56,-.1),el(.64,.58,.12),el(.7,.52,.42)])],None,None,.03,8,keep=True); put(move(me,M),w,H)
    put(move(loft([el(.655,.595,.1),el(.664,.594,.115),el(.677,.572,.205),el(.67,.565,.22)]),M),clay('#3F86D6'),H)
def toque(p,M):
    H=F.H; w=mat('#FFFCF4',.6,bump=.05)
    parts=[lathe([(.5,.05),(.53,.25),(.57,.4)])]+[ball((.42*cos(a),.38*sin(a),.5),(.32,.32,.27)) for a in [2*pi*i/7+.2 for i in range(7)]]+[ball((0,0,.6),(.47,.45,.28))]
    put(move(melt(parts,None,None,.03,5,keep=True),M),w,H); put(move(lathe([(.545,-.1),(.57,-.07),(.57,.15),(.545,.18)]),M),clay('#7B4CC0'),H)
    put(move(ball((0,-.57,.04),(.075,.03,.075)),M),GOLD(),H)
def crown(p,M):
    H=F.H; G=GOLD(); N=100; k=5; bm=bmesh.new(); L=[]
    def top(t): u=(t*k)%1; u=abs(2*u-1); return .1+(.34 if min(t*k,k-t*k)<.5 else .25)*max(0,(u-.12)/.88)**1.15
    for i in range(N):
        t=i/N; a=-pi/2+2*pi*t; h=top(t); f=lambda r,z:bm.verts.new((r*cos(a),r*sin(a),z)); q=1+h*.35
        L.append([f(.37,-.1),f(.385,.02),f(.385*q,h),f(.31*q,h+.015),f(.3,.02),f(.3,-.1)])
    for i in range(N):
        for j in range(6): bm.faces.new((L[i][j],L[(i+1)%N][j],L[(i+1)%N][(j+1)%6],L[i][(j+1)%6]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(move(melt([mesh_of(bm)],None,None,.016,3,keep=True),M),G,H); put(move(torus((0,0,-.08),.35,.05),M),G,H)
    for i in range(k):
        a=-pi/2+2*pi*i/k; h=top(i/k); r=.35*(1+h*.35); put(move(ball((r*cos(a),r*sin(a),h+.03),.062 if i==0 else .05),M),RUBY() if i==0 else G,H)
    put(move(ball((0,-.4,.06),(.075,.04,.09)),M),RUBY(),H)
    for q in (-1,1): put(move(ball((q*.22,-.33,.03),(.045,.035,.045)),M),mat('#1FA67A',.12,coat=1,bump=0),H)
# ---------------------------------------------------------------- clothes
def body(p,g):
    B=F.B; col=[p['tee'],'#FFF8EC','#FFFAF0','#6A3FB0',p['god']['base']][g]; w=p.get('wide',1)
    parts=[ball((0,.05,-1.95),(.74*w,.54,1.12)),ball((0,.05,-1.45),(.6*w,.44,.5))]+[ball((s*.72*w,.03,-1.85),(.25,.29,.66),(0,s*-13,0)) for s in (-1,1)]+[ball((s*.5*w,.04,-1.32),(.27,.3,.25)) for s in (-1,1)]
    me=melt(parts,None,None,.04,8,keep=True); bm=bmesh.new(); bm.from_mesh(me); bvh=BVHTree.FromBMesh(bm); bm.free(); put(me,clay(col,.62),B)
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    ring=lambda r,z,c,t=.06,sc=(1,.8,1):put(torus((0,.0,z),r,t,(12,0,0),sc),c,B)
    if g==0 and not p.get('kebaya'):
        ring(.4,-1.03,clay(p['tee2']),.06)
    if g==0 and p.get('kebaya'):
        lace=clay('#FFF3DF'); put(patch([(-.24,-1.08),(0,-1.04),(.24,-1.08),(.1,-1.42),(0,-1.6),(-.1,-1.42)],.02,.05,on),clay(p['skin']),B)
        for s in (-1,1):
            line=[on(s*.34,-1.02,.03),on(s*.24,-1.22,.04),on(s*.1,-1.46,.04),on(s*.02,-1.7,.04),on(s*.03,-2.1,.04)]; put(tube(line,.045,20,.6),lace,B)
            for i,v in enumerate(smooth_path(line,11)): put(ball(v+V((s*.035,-.01,0)),(.045,.028,.045)),lace,B)
        for z in (-1.62,-1.86): put(ball(on(0,z,.07),(.06,.03,.06)),GOLD(),B)
    if g==1:
        ring(.4,-1.03,clay('#EFE2C6'),.055); gr=clay('#1E8F63')
        put(patch([(-.36,-1.3),(-.18,-1.28),(0,-1.27),(.18,-1.28),(.36,-1.3),(.42,-1.6),(.5,-2.0),(.52,-2.5),(0,-2.5),(-.52,-2.5),(-.5,-2.0),(-.42,-1.6)],.05,.09,on),gr,B)
        for s in (-1,1): put(tube([on(s*.33,-1.36,.045),on(s*.36,-1.2,.045),on(s*.35,-1.08,.05),V((s*.33,.0,-.95))],.058,14,.5),gr,B); put(ball(on(s*.31,-1.4,.06),(.05,.03,.05)),clay('#FFE9B0',.4),B)
        put(patch([(-.2,-1.62),(0,-1.61),(.2,-1.62),(.2,-1.95),(-.2,-1.95)],.085,.07,on),clay('#187A54'),B)
    if g in(2,3):
        trim=clay('#E8D9B8') if g==2 else GOLD(); sc=clay('#3F86D6') if g==2 else clay('#F1E6FF')
        put(tube([on(.1,-1.18,.02),on(.17,-1.5,.03),on(.17,-2.2,.03)],.022,14),trim,B)
        for z in (-1.42,-1.68,-1.94):
            for x in (-.14,.32): put(ball(on(x,z,.02),(.052,.034,.052)),clay('#3F86D6',.35) if g==2 else GOLD(),B)
        put(torus((0,-.02,-1.03),.42,.105,(14,0,0),(1,.84,.95)),sc,B); k=on(0,-1.2,.12); put(ball(k,(.1,.09,.09)),sc,B)
        for s in (-1,1): put(tube([k,on(s*.13,-1.33,.1),on(s*.2,-1.48,.08)],[.05,.1,.03],12,.45),sc,B)
        if g==3:
            for s in (-1,1): put(tube([on(s*.62*w,-1.19,.02),on(s*.8*w,-1.38,.02)],.035,8),trim,B)
    if g==4: godbody(p,on,w)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'people.py'),encoding='utf-8').read())
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'gods.py'),encoding='utf-8').read())
def scene(samples,ppu):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.cycles.max_bounces=5; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.render.film_transparent=True; s.render.resolution_x=int(4.2*ppu); s.render.resolution_y=int(4.4*ppu); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Standard'; s.render.use_persistent_data=False
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; t=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1
    nt.links.new(t.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Z'],mp.inputs[0]); nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0]); r.color_ramp.elements[0].color=lin('#8A6A6A'); r.color_ramp.elements[1].color=lin('#FFFFFF'); bg.inputs[1].default_value=.62
    def area(p,size,power,c='#FFFFFF'):
        l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=lin(c)[:3]; o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.location=p; o.rotation_euler=(V((0,0,-.2))-V(p)).to_track_quat('-Z','Y').to_euler()
    area((-3.6,-5,4.6),2.6,330,'#FFF4E4'); area((4.6,-4.2,.6),4,95,'#FFE9E0'); area((2.6,3.6,3.6),2.4,230,'#FFFFFF'); area((-3.5,3.2,1.5),2.4,150,'#FFEFD8')
    c=bpy.data.cameras.new('c'); c.lens=100; c.sensor_width=36; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; d=4.2*100/36; el=rad(5); mid=V((0,0,.12)); o.location=mid+V((0,-d*cos(el),d*sin(el))); o.rotation_euler=(mid-o.location).to_track_quat('-Z','Y').to_euler(); c.sensor_fit='HORIZONTAL'
    for n in 'HB': e=bpy.data.objects.new(n,None); s.collection.objects.link(e); setattr(F,n,e)
def build(i,g):
    p=PEOPLE[i]; F.uneven=False; head(p); p['do'](p,g); face(p,g); body(p,g)
    yaw,tilt,nod=[(7,-9,7),(10,6,0),(12,7,0),(12,9,-2),(10,-5,-3)][g]
    F.H.rotation_euler=Euler((rad(nod),rad(tilt),rad(yaw)),'YXZ'); F.H.location=(0,0,0); F.B.rotation_euler=(0,0,rad(yaw*.5))
if __name__=='__main__':
    out,faces,grades=sys.argv[1],[int(x) for x in sys.argv[2].split(',')],[int(x) for x in sys.argv[3].split(',')]; samples=int(sys.argv[4]) if len(sys.argv)>4 else 24; ppu=int(sys.argv[5]) if len(sys.argv)>5 else 90
    os.makedirs(out,exist_ok=True)
    for i in faces:
        for g in grades:
            t=time.time(); scene(samples,ppu); build(i,g); a=time.time()-t; bpy.context.scene.render.filepath=os.path.join(os.path.abspath(out),f'{i}-{g}.png'); bpy.ops.render.render(write_still=True); print(f'== {i}-{g} build {a:.1f}s all {time.time()-t:.1f}s',flush=True)
