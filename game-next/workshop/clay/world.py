# The picture world: the clay tools, models brought over from the game, people with arms and legs, food, fire.
import os, sys, math, random
HERE=os.path.dirname(os.path.abspath(__file__)); CL=os.path.join(HERE,'../clay')
_g=dict(__name__='clay',__file__=os.path.join(CL,'clay.py')); exec(compile(open(os.path.join(CL,'clay.py'),encoding='utf-8').read(),'clay.py','exec'),_g); globals().update({k:v for k,v in _g.items() if not k.startswith('__')})
F=_g['F']; MATS=_g['MATS']
def fresh(w,h,samples,sky=None,transparent=False,scale=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=samples; c.use_denoising=True; c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=3; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=6
    s.render.film_transparent=transparent; s.render.resolution_x=int(w*scale); s.render.resolution_y=int(h*scale); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if transparent else 'RGB'; s.view_settings.view_transform='Standard'
    W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; nt=W.node_tree; bg=nt.nodes['Background']; t=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1
    nt.links.new(t.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Z'],mp.inputs[0]); nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0]); e=r.color_ramp
    low,high,power=sky or ('#C98F9A','#8E7BD0',.75); e.elements[0].color=lin(low); e.elements[1].color=lin(high); bg.inputs[1].default_value=power; return s
def look_at(o,at): o.rotation_euler=(V(at)-o.location).to_track_quat('-Z','Y').to_euler()
def area(p,at,size,power,c='#FFFFFF',size_y=None):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=lin(c)[:3]
    if size_y: l.shape='RECTANGLE'; l.size_y=size_y
    o=bpy.data.objects.new('l',l); bpy.context.scene.collection.objects.link(o); o.location=p; look_at(o,at); return o
def lamp(p,power,c='#FFC27A',r=.25):
    l=bpy.data.lights.new('l','POINT'); l.energy=power; l.color=lin(c)[:3]; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); bpy.context.scene.collection.objects.link(o); o.location=p; return o
def sun(d,power,c,angle=6):
    l=bpy.data.lights.new('l','SUN'); l.energy=power; l.color=lin(c)[:3]; l.angle=rad(angle); o=bpy.data.objects.new('l',l); bpy.context.scene.collection.objects.link(o); o.rotation_euler=V(d).to_track_quat('-Z','Y').to_euler(); return o
def camera(at,dist,el,az,height,focus=None,fstop=0,lens=70):
    """height: how much of the world the picture shows from top to bottom at `at`."""
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.sensor_height=24; c.lens=24*dist/height; c.clip_end=1000; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o
    e,a=rad(el),rad(az); o.location=V(at)+V((dist*sin(a)*cos(e),-dist*cos(a)*cos(e),dist*sin(e))); look_at(o,at)
    if fstop: c.dof.use_dof=True; c.dof.focus_distance=(V(focus or at)-o.location).length; c.dof.aperture_fstop=fstop
    return o
def empty(p=(0,0,0),rot=(0,0,0),k=1,to=None):
    o=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(o); o.location=p; o.rotation_euler=[rad(a) for a in rot]; o.scale=(k,k,k) if not hasattr(k,'__len__') else k; o.parent=to; return o
# ------------------------------------------------------------- models of the game
KIT={'matte':(.9,0),'soft':(.55,0),'gloss':(.18,0),'metal':(.28,.9),'iron':(.45,.35)}
def game(name,p=(0,0,0),rot=0,k=1,to=None,glow=2.2,tint=None):
    """A model out of the game, its front toward the camera (-y)."""
    old=set(bpy.data.objects); mats=set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'glb',name+'.glb')); new=[o for o in bpy.data.objects if o not in old]; e=empty(p,(0,0,rot),k,to)
    for o in new:
        if o.parent is None: o.parent=e
    for m in set(bpy.data.materials)-mats:
        n=m.name.split('.')[0]; nt=m.node_tree; b=next((x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if b is None: continue
        if n.startswith('kit_'):
            kind=n[4:]; a=nt.nodes.new('ShaderNodeVertexColor'); out=a.outputs['Color']
            if tint: x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=lin(tint); nt.links.new(out,x.inputs[6]); out=x.outputs[2]
            nt.links.new(out,b.inputs['Base Color'])
            if kind=='glow': nt.links.new(out,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glow; b.inputs['Roughness'].default_value=.6
            else: b.inputs['Roughness'].default_value,b.inputs['Metallic'].default_value=KIT.get(kind,(.6,0))
        elif 'glow' in n:
            im=next((x for x in nt.nodes if x.type=='TEX_IMAGE'),None)
            if im: nt.links.new(im.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glow*.6
    return e
def box(size,p,m,to=None,r=.06,rot=(0,0,0),seg=3):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts)
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=min(r,min(size)*.49),segments=seg,profile=.5,affect='EDGES')
    me=mesh_of(bm); me.transform(Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V((1,1,1)))); return put(me,m,to)
def picture(file,size,p,to=None,rot=(90,0,0),rough=.5,emit=0,alpha=False):
    im=bpy.data.images.load(os.path.join(HERE,file)); m=bpy.data.materials.new('pic'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough
    if alpha: nt.links.new(t.outputs[1],b.inputs['Alpha'])
    if emit: nt.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.active_object; o.scale=(size[0],size[1],1); o.location=p; o.rotation_euler=[rad(a) for a in rot]; o.parent=to; o.data.materials.append(m); return o
def wood(c='#8A5630',c2='#6E4022',scale=1.6):
    m=bpy.data.materials.new('wood'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.5; t=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale*.5,scale*3,scale*3); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.4; n.inputs['Detail'].default_value=6; r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=lin(c2); r.color_ramp.elements[1].color=lin(c); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.62
    nt.links.new(t.outputs['Object'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color']); return m
STEEL=lambda:mat('#C9CED6',.26,.95,bump=.01)
def glossy(c,r=.2,coat=.6,sss=.12): return mat(c,r,coat=coat,sss=sss,bump=.02)
# ------------------------------------------------------------- fire
def fire_mat(power=1.25):
    if 'fire' in MATS: return MATS['fire']
    m=bpy.data.materials.new('fire'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputMaterial'); mix=nt.nodes.new('ShaderNodeMixShader'); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); em=nt.nodes.new('ShaderNodeEmission'); a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='heat'; r=nt.nodes.new('ShaderNodeValToRGB'); s=nt.nodes.new('ShaderNodeSeparateColor'); lw=nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35
    e=r.color_ramp; e.elements[0].color=lin('#FFE98A'); e.elements[1].color=lin('#EE3A12'); x=e.elements.new(.22); x.color=lin('#FFC21E'); x=e.elements.new(.55); x.color=lin('#FF7A10')
    nt.links.new(a.outputs[0],s.inputs[0]); nt.links.new(s.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],em.inputs[0]); em.inputs[1].default_value=power
    k=nt.nodes.new('ShaderNodeMath'); k.operation='MULTIPLY_ADD'; k.inputs[1].default_value=-.45; k.inputs[2].default_value=.98; nt.links.new(lw.outputs['Facing'],k.inputs[0]); nt.links.new(k.outputs[0],mix.inputs[0]); nt.links.new(tr.outputs[0],mix.inputs[1]); nt.links.new(em.outputs[0],mix.inputs[2]); nt.links.new(mix.outputs[0],out.inputs[0]); MATS['fire']=m; return m
def flame(p,h,r,lean=(0,0),to=None):
    pts=[V(p)+V((lean[0]*(i/5)**1.6,lean[1]*(i/5)**1.6,h*i/5)) for i in range(6)]; me=tube(pts,[r*.6,r,r*.9,r*.6,r*.28,.01],18,1,True,14); col=me.color_attributes.new('heat','FLOAT_COLOR','POINT')
    for v in me.vertices: t=max(0,min(1,(v.co.z-p[2])/h)); col.data[v.index].color=(t,t,t,1)
    return put(me,fire_mat(),to)
def fire(c,R,h,n=16,seed=1,to=None,front=.55):
    q=random.Random(seed)
    for i in range(n):
        a=2*pi*i/n+q.uniform(-.1,.1); near=max(0,-sin(a)); k=h*q.uniform(.7,1.15)*(1-near*(1-front)); flame((c[0]+cos(a)*R,c[1]+sin(a)*R,c[2]),k,R*.17*q.uniform(.85,1.2),(cos(a)*k*.35+q.uniform(-.1,.1)*k,sin(a)*k*.35),to)
# ------------------------------------------------------------- food
def ribbon(c,R,q,n=5,h=.35,r=.1,flat=.3,length=1.0,bend=1.1):
    a=q.uniform(0,2*pi); d=R*math.sqrt(q.random())*.8; p=V((cos(a)*d,sin(a)*d,0)); t=q.uniform(0,2*pi); pts=[]
    for i in range(n):
        e=min(1,p.length/R); pts.append(V(c)+V((p.x,p.y,h*(1-e*e)+q.uniform(-.05,.09)*R))); t+=q.uniform(-bend,bend); s=length*R*.36; v=V((cos(t)*s,sin(t)*s,0))
        if (p+v).length>R*.95: t+=pi*.75; v=V((cos(t)*s,sin(t)*s,0))
        p=p+v
    return tube(pts,r,14,flat,True,8)
def prawn(p,k=1,rot=(0,0,0),to=None,c='#FF8A5C',c2='#F0522E'):
    M=Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V((k,k,k))); A=[];B=[]; N=9
    for i in range(N):
        a=rad(lerp(200,-62,i/(N-1))); R=.36; r=lerp(.185,.085,(i/(N-1))**1.2); q=V((cos(a)*R,sin(a)*R,0)); (B if i%2 else A).append(ball(q,(r*1.02,r*.98,r*1.05),(0,0,math.degrees(a))))
    m=melt([x for x in A+B],None,None,.022*1,3,keep=True); 
    put(move(m,M),glossy(c,.22,.7,.25),to)
    for i in range(1,N-1):
        a=rad(lerp(200,-62,i/(N-1))); R=.36; r=lerp(.185,.085,(i/(N-1))**1.2); q=V((cos(a)*R,sin(a)*R,0)); put(move(torus(q,r*.97,.018,(90,0,math.degrees(a))),M),glossy(c2,.25),to)
    a=rad(-62); q=V((cos(a)*.36,sin(a)*.36,0))
    for s in (-1,1): put(move(tube([q,q+V((-.12,-.05+s*.05,.0)),q+V((-.27,-.06+s*.13,.02))],[.05,.075,.03],10,.5),M),glossy(c2,.25),to)
def noodles(c,R,h,n,m,seed=1,r=.1,flat=.3,to=None,length=1.0,bend=1.1):
    q=random.Random(seed); ms=m if isinstance(m,(list,tuple)) else [m]; L=[[] for _ in ms]
    for i in range(n): L[i%len(ms)].append(ribbon(c,R,q,5,h,r,flat,length,bend))
    for a,b in zip(L,ms): 
        for x in a: put(x,b,to)
def stick(p,l,r,rot,m,to=None,bend=.0): 
    M=Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V((1,1,1))); return put(move(tube([V((-l/2,0,0)),V((0,0,bend)),V((l/2,0,0))],r,8,1,True,8),M),m,to)
def on_mound(c,R,h,q,far=.75,lift=.06):
    a=q.uniform(0,2*pi); d=R*far*math.sqrt(q.random()); return V(c)+V((cos(a)*d,sin(a)*d,h*(1-(d/R)**2)+lift))
def ckt(c,R,h,to=None,seed=2,n=54,prawns=((-.15,.25,30),(.3,-.25,160),(-.45,-.35,250)),k=1):
    """Char kway teow: broad glossy ribbons, big prawns, sprouts, chives, egg."""
    noodles(c,R,h,n,[glossy('#C06A24',.2),glossy('#D88A3A',.2),glossy('#A9551B',.2)],seed,R*.085,.3,to,1.05,1.0); q=random.Random(seed+5)
    for i in range(int(7*k)): p=on_mound(c,R,h,q,.8,.1*R); stick(p,R*.42,R*.036,(q.uniform(-15,15),q.uniform(-20,20),q.uniform(0,360)),glossy('#FFF8E2',.25,.5,.3),to,R*.05)
    for i in range(int(6*k)): p=on_mound(c,R,h,q,.8,.11*R); stick(p,R*.34,R*.045,(q.uniform(-15,15),q.uniform(-20,20),q.uniform(0,360)),glossy('#2F9A3E',.25),to)
    for i in range(int(5*k)):
        p=on_mound(c,R,h,q,.8,.07*R); put(melt([ball(p+V((q.uniform(-.1,.1)*R,q.uniform(-.1,.1)*R,q.uniform(0,.04)*R)),R*q.uniform(.06,.1)) for _ in range(5)],None,None,R*.018,3,keep=True),glossy('#FFC63A',.3,.5,.25),to)
    for x,y,a in prawns: d=math.hypot(x,y); prawn(V(c)+V((x*R,y*R,h*(1-d*d)+R*.13)),R*.72,(q.uniform(-14,4),q.uniform(-12,12),a),to)
# ------------------------------------------------------------- hair of the four
def tuft(L,s,az,el,r,lift=.02): L.append(ball(at(s*az,el,lift),r))
def hair_chen(p):
    L=[]
    for s in (-1,1):
        for a,e,r in [(80,16,.15),(88,0,.17),(98,22,.2),(104,-6,.21),(120,14,.23),(126,-18,.22),(146,4,.24),(160,-16,.24)]: tuft(L,s,a,e,r)
    L+=[ball((0,.62,-.1),(.7,.4,.42))]; tailhair(L,p,7); stache(p,.34,.125,.02,'#8C8790')
def hair_lin(p):
    L=[cap(MALE,.1)]
    for a0,a1,e in [(30,-58,24),(32,-34,36),(34,-8,42),(36,16,42)]: L.append(lock([(a0,74,.08),(lerp(a0,a1,.55),58,.18),(a1,e,.08)],[.15,.19,.07]))
    L.append(lock([(38,72,.08),(56,48,.14),(74,16,.07)],[.13,.16,.07]))
    for s in (-1,1): L.append(lock([(s*74,42,.03),(s*84,14,.06),(s*83,-10,.05)],[.12,.11,.05]))
    tailhair(L,p)
def hair_mei(p):
    L=[cap([(0,46),(50,32),(74,0),(180,-30)],.1)]+curls(p,2,.25,-28,.06,5,44); tailhair(L,p,3,.028)
    for s in (-1,1): q=surf(s*1.02,-.36); put(ball(q+V((s*.03,-.03,-.06)),.1),mat('#1FA67A',.15,coat=1,bump=0),F.H)
def hair_hui(p):
    L=[cap(GIRL,.1)]
    for a0,a1,e in [(-8,-56,12),(2,-32,28),(12,-6,33),(22,22,28),(32,52,14)]: L.append(lock([(a0,70,.04),(lerp(a0,a1,.6),50,.12),(a1,e,.09)],[.15,.16,.06]))
    for s in (-1,1): L.append(lock([(s*68,42,.03),(s*82,8,.08),(s*83,-18,.06)],[.13,.13,.05]))
    tailhair(L,p); q=at(128,14,.05)
    put(tube([q,q+V((.32,.12,.06)),q+V((.62,.1,-.32)),q+V((.6,.02,-.86)),q+V((.78,-.04,-1.14))],[.12,.27,.3,.2,.02],26),clay(p['hair'],.45),F.H); put(torus(q+V((.08,.03,0)),.16,.07,(0,70,20)),clay('#FF5D8F'),F.H)
    pink=clay('#F2719B'); M=Matrix.LocRotScale(V((0,.05,.42)),Euler((rad(-12),0,0)),V((1,1,1)))
    put(move(cut(ball((0,0,0),(1.1,1.04,.84)),V((0,0,.02)),V((0,0,1))),M),pink,F.H); put(move(torus((0,0,.03),1.055,.06,(0,0,0),(1.02,.96,1)),M),clay('#D9507F'),F.H); put(move(ball((0,-1.02,.02),(.78,.62,.085),(10,0,0)),M),pink,F.H); put(move(ball((0,0,.85),.09),M),clay('#D9507F'),F.H)
HERO={
'chen':P(sex='m',skin='#F3B98E',hair='#A7A2AA',brow='#8C8790',browW=.085,do=hair_chen,mood={2:('shut','open')},chub=1.1,wide=1.32,browUp=.03),
'lin':P(sex='m',skin='#F7C79C',hair='#2B2530',do=hair_lin,mood={2:('round','open')},glasses=(.27,'#22222E'),wide=1.0),
'mei':P(sex='f',skin='#F5BE95',hair='#4A2F2C',do=hair_mei,mood={2:('shut','open')},wide=1.12,chub=1.05),
'hui':P(sex='f',skin='#F2B78A',hair='#35252A',do=hair_hui,mood={2:('round','open')},wide=.94)}
for v in HERO.values(): v.setdefault('god',{'iris':'#F2A21C'})
def hand(p,d,m,to,r=.24,fist=True):
    """A clay mitten: a ball and a thumb; d points along the forearm."""
    d=V(d).normalized(); put(melt([ball(p,(r,r*.95,r)),ball(V(p)+d*r*.55,(r*.86,r*.8,r*.86))],None,None,.03,4,keep=True),m,to)
def person(who,pose,to=None,legs=False,yaw=8,tilt=6,nod=0,outfit=None):
    """pose: {'L':[shoulder->elbow->hand], 'R':[…]} in the figure's own space; L is the viewer's left."""
    if os.environ.get('HEROES')=='new':
        global _HN
        if '_HN' not in globals(): _HN={'__name__':'heroes','__file__':os.path.join(HERE,'heroes.py')}; exec(compile(open(os.path.join(HERE,'heroes.py'),encoding='utf-8').read(),'heroes.py','exec'),_HN)
        root=_HN['figure'](os.environ.get('AS_'+who,who),pose,(nod,tilt,yaw),to,legs); F.H,F.B=_HN['F'].H,_HN['F'].B; return root
    p=HERO[who]; F.uneven=False; root=empty((0,0,0),to=to); H=empty(to=root); B=empty(to=root); F.H,F.B=H,B; head(p); p['do'](p); face(p,2)
    H.rotation_euler=Euler((rad(nod),rad(tilt),rad(yaw)),'YXZ'); w=p['wide']; skin=mat(p['skin'],.5,sss=.22,bump=.035)
    shirt={'chen':'#FBF7EE','lin':'#3C5C96','mei':'#E0524E','hui':'#FF9FBE'}[who]; belly=1.12 if who=='chen' else 1.0
    parts=[ball((0,.06,-2.02),(.86*w,.7*belly*(1+.12*(w-1)),.98)),ball((0,.05,-1.4),(.66*w,.5,.55))]+[ball((s*.56*w,.05,-1.28),(.32,.32,.27)) for s in (-1,1)]
    me=melt(parts,None,None,.04,8,keep=True); bm=bmesh.new(); bm.from_mesh(me); bvh=BVHTree.FromBMesh(bm); bm.free()
    def on(x,z,l=0):
        h,n,_,_=bvh.ray_cast(V((x,-5,z)),V((0,1,0)))
        if h is None: h,n,_,_=bvh.find_nearest(V((x,-.3,z)))
        return h+n*l
    if who=='chen':
        put(me,skin,B); vest=me.copy(); bm=bmesh.new(); bm.from_mesh(vest); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        for v in bm.verts: v.co+=v.normal*.045
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if (lambda c:c.z>-1.28+.42*(abs(c.x)/(.5*w))**2*(-1 if abs(c.x)>.52*w else .0)-(.34*max(0,1-(c.x/(.36*w))**2) if c.y<.2 else .1) or abs(c.x)>.66*w and c.z>-1.75)(f.calc_center_median())],context='FACES')
        o=put(mesh_of(bm),clay(shirt,.7),B); md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.06; md.offset=1; md=o.modifiers.new('b','SMOOTH'); md.factor=.5; md.iterations=6
        for s in (-1,1): put(tube([on(s*.4*w,-1.62,.05),on(s*.42*w,-1.3,.05),V((s*.42*w,.06,-.98))],.085,14,.5),clay(shirt,.7),B)
        tw=clay('#FFFFFF',.8); a=[V((.42*w,.38,-1.35)),V((.46*w,.05,-.93)),on(.48*w,-1.3,.12),on(.5*w,-1.75,.13),on(.5*w,-2.15,.13)]; put(tube(a,.2,24,.3),tw,B)
        for z in (-1.92,-2.02): put(tube([on(.5*w-.2,z,.2),on(.5*w,z,.215),on(.5*w+.2,z,.2)],.022,8),clay('#D8363A'),B)
    else:
        put(me,clay(shirt,.62),B); put(torus((0,0,-1.02),.42,.085,(12,0,0),(1,.85,1)),clay(darker(shirt)),B)
        apron={'lin':'#2F3550','mei':'#FFF6E6','hui':'#4B3B52'}[who]; put(patch([(-.4,-1.42),(0,-1.4),(.4,-1.42),(.5,-1.75),(.7*w,-2.1),(.74*w,-2.8),(0,-2.85),(-.74*w,-2.8),(-.7*w,-2.1),(-.5,-1.75)],.06,.1,on),clay(apron,.7),B)
        for s in (-1,1): put(tube([on(s*.36,-1.46,.06),on(s*.4,-1.25,.06),V((s*.36,-.02,-.96))],.06,12,.5),clay(apron,.7),B)
        put(patch([(-.26,-2.05),(.26,-2.05),(.28,-2.45),(-.28,-2.45)],.1,.07,on),clay(darker(apron) if who!='mei' else '#E0524E',.7),B)
    for s,k in ((-1,'L'),(1,'R')):
        pts=[V((s*.6*w,.04,-1.32))]+[V(q) for q in pose[k]]; put(tube(pts,[.27,.245,.2,.185],26,1),skin,B)
        if who!='chen': e=pts[0].lerp(pts[1],.8); put(tube([pts[0]+V((-s*.12,0,.05)),pts[0].lerp(pts[1],.4),e],[.33,.335,.33],14),clay(shirt,.62),B); put(torus(e,.3,.05,look_rot(pts[1]-pts[0])),clay(darker(shirt)),B)
        hand(pts[-1],pts[-1]-pts[-2],skin,B,.27)
    if legs: feet(who,p,w,skin,B)
    return root
def darker(c,k=.78): c=c.lstrip('#'); return '#'+''.join('%02X'%int(int(c[i:i+2],16)*k) for i in (0,2,4))
def look_rot(d): e=V(d).to_track_quat('Z','Y').to_euler(); return tuple(math.degrees(a) for a in e)
def feet(who,p,w,skin,B):
    c={'chen':'#33507E','lin':'#39415C','mei':'#4A5C8C','hui':'#5B79B8'}[who]
    put(melt([ball((0,.06,-2.72),(.84*w,.66,.42))]+[tube([V((s*.38*w,.04,-2.7)),V((s*.42*w,.02,-3.3))],[.4,.4],10) for s in (-1,1)],None,None,.035,6,keep=True),clay(c,.75),B)
    for s in (-1,1):
        put(tube([V((s*.42*w,.02,-3.2)),V((s*.43*w,.02,-4.0))],[.22,.19],10),skin,B); put(ball((s*.46*w,-.14,-4.08),(.27,.4,.16)),skin if who=='chen' else clay('#F4F1EA',.5),B); put(ball((s*.46*w,-.14,-4.22),(.31,.46,.09)),clay('#3A2B2A' if who=='chen' else '#E0524E',.6),B)
        if who=='chen': put(tube([V((s*.46*w-.2,-.1,-4.06)),V((s*.46*w,-.36,-3.92)),V((s*.46*w+.2,-.1,-4.06))],.05,12,.6),clay('#2B2B33'),B)
def fan(p,to=None,rot=(0,0,0),k=1):
    M=Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V((k,k,k))); pal=clay('#E9CF93',.7); L=[]; n=15
    out=[(sin(a)*.78,.72-cos(a)*.74*(1 if cos(a)>0 else .92)) for a in [2*pi*i/36 for i in range(36)]]
    bm=bmesh.new(); f=[bm.verts.new((x,-.03,z)) for x,z in out]; b=[bm.verts.new((x,.03,z)) for x,z in out]; bm.faces.new(f); bm.faces.new(b[::-1])
    for i in range(36): bm.faces.new((f[i],b[i],b[(i+1)%36],f[(i+1)%36]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(move(mesh_of(bm),M),pal,to,flat=True)
    for i in range(n): a=lerp(-1.25,1.25,i/(n-1)); q=V((sin(a)*.74,-.035,.05+(.66+.66*cos(a)))); put(move(tube([V((0,-.035,.02)),q],[.02,.012],6),M),clay('#C9A763',.7),to)
    put(move(torus((0,0,.72),.755,.035,(90,0,0),(1,1,1)),M),clay('#B98B49',.7),to); put(move(tube([V((0,0,.05)),V((0,0,-.62))],.055,8),M),clay('#9A6B3A',.6),to)
def turner(p,to=None,rot=(0,0,0),k=1):
    M=Matrix.LocRotScale(V(p),Euler([rad(a) for a in rot]),V((k,k,k))); put(move(tube([V((0,0,-.4)),V((0,0,.35))],.065,8),M),wood(),to); put(move(tube([V((0,0,.3)),V((0,0,.95))],.03,8),M),STEEL(),to)
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(.5,.035,.55),verts=bm.verts)
    for v in bm.verts: v.co.x*=1+.35*v.co.z; v.co.z+=1.18
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.05,segments=2,affect='EDGES'); put(move(mesh_of(bm),M),STEEL(),to)
def wok(p,R,to=None,handle=None,tilt=(0,0,0)):
    e=empty(p,tilt,1,to); iron=mat('#2A2628',.38,.55,bump=.02); rows=[(.02,-.52),(.3,-.5),(.62,-.36),(.86,-.14),(1.0,.06),(1.03,.07),(1.03,.1),(.99,.1),(.84,-.08),(.6,-.29),(.3,-.42),(.02,-.44)]
    put(lathe([(r*R,z*R) for r,z in rows],n=72),iron,e)
    if handle: d=V(handle).normalized(); put(tube([d*R*.98+V((0,0,.02*R)),d*R*1.3+V((0,0,.1*R))],.075*R,8),STEEL(),e); put(tube([d*R*1.25+V((0,0,.09*R)),d*R*2.0+V((0,0,.26*R))],[.085*R,.1*R],8),wood(),e)
    return e
def done(out): bpy.context.scene.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
globals().update()
