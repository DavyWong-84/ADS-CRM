# 9 · a lake frozen to the bottom, at night: deep blue ice with pale cracks, banks of blue snow with firs and big crystals; white monsters stand out from it
SLAB=lambda:stone('#A9C4E8','#7FA2D2'); PALE=lambda:stone('#C2D8F2','#94B4DE'); SNOW=lambda:stone('#7FA2D6','#5F86C2',.85,.9,.35)
def ice_mat():
    m=bpy.data.materials.new('ice'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; N=nt.nodes.new; L=nt.links.new; b.inputs['Roughness'].default_value=.24; ge=N('ShaderNodeNewGeometry')
    n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.13; n.inputs['Detail'].default_value=5; L(ge.outputs['Position'],n.inputs['Vector']); r=N('ShaderNodeValToRGB'); c=r.color_ramp; c.elements[0].position=.32; c.elements[0].color=lin('#173A78'); c.elements[1].position=.7; c.elements[1].color=lin('#2E78B0'); x=c.elements.new(.52); x.color=lin('#1F5492'); L(n.outputs[0],r.inputs[0])
    col=r.outputs[0]; wob=N('ShaderNodeTexNoise'); wob.inputs['Scale'].default_value=.5; wob.inputs['Detail'].default_value=3; L(ge.outputs['Position'],wob.inputs['Vector']); vm=N('ShaderNodeVectorMath'); vm.operation='MULTIPLY_ADD'; vm.inputs[1].default_value=(2.2,2.2,0); L(wob.outputs['Color'],vm.inputs[0]); L(ge.outputs['Position'],vm.inputs[2])
    for sc_,w,f,hexa in ((.13,.014,.5,'#9CDCFF'),(.34,.02,.2,'#7CC4F0')):
        v=N('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=sc_; L(vm.outputs[0],v.inputs['Vector']); mr=N('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=0; mr.inputs['From Max'].default_value=w; mr.inputs['To Min'].default_value=f; mr.inputs['To Max'].default_value=0; L(v.outputs['Distance'],mr.inputs[0]); mx=N('ShaderNodeMix'); mx.data_type='RGBA'; L(mr.outputs[0],mx.inputs[0]); L(col,mx.inputs[6]); mx.inputs[7].default_value=lin(hexa); col=mx.outputs[2]
    L(col,b.inputs['Base Color']); b.inputs['Coat Weight'].default_value=.5; b.inputs['Coat Roughness'].default_value=.1; return m
def fir(E,k):
    put(tube([V((0,0,-.2)),V((0,0,.9*k))],.15*k,4),clay('#5A4A70',.85),E); g=q.choice(['#23607A','#1F5670','#2A6C84']); z=.55*k
    for i in range(4):
        r=(1.06-.23*i)*k; h=(.95-.08*i)*k; w=lambda a,zz,r=r:.07*r*cos(9*a); put(lathe([(.02,z+.05),(r*.96,z),(r,z+.05*k),(r*.46,z+h*.55),(.05,z+h)],n=54,wave=w),clay(g,.85),E); put(lathe([(r*.7,z+h*.3),(r*.62,z+h*.4),(r*.38,z+h*.68),(.04,z+h*1.05)],n=54,wave=lambda a,zz,r=r:.05*r*cos(9*a)+.03),SNOW(),E); z+=h*.56
def ice_c(c,k=.45):
    m=mat(c,.1,coat=1,sss=.3,bump=0); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=lin(c); b.inputs['Emission Strength'].default_value=k; return m
def shard(E,k,c): 
    for (x,y,h,r,tx,ty) in ((0,0,2.1,.38,4,-4),(-.46,.1,1.35,.27,2,-22),(.48,-.05,1.5,.28,-4,20),(.1,-.4,.85,.22,22,6),(-.2,.42,1.1,.22,-18,-8)): bev(put(lathe([(.02,-.2),(r*.8,-.2),(r,h*.62),(.02,h)],Matrix.Translation((x,y,0))@Euler((rad(tx),rad(ty),0)).to_matrix().to_4x4(),6),ice_c(c),E,flat=True),.025); 
    E.scale=(k,k,k)
def drift(x,y,r,h=.32): put(ball((x,y,G-.05),(r,r*q.uniform(.55,.8),h*r)),SNOW(),None)
def arch(x,y,k=1.0):
    """a gate of ice at the far bank, with icicles"""
    E=empty((x,y,G+.6),(0,0,0),k); m=ice_c('#5FBDF0',.3); T=[V((3.6*cos(a),0,4.6*sin(a))) for a in [pi*i/16 for i in range(17)]]; put(tube([V((3.7,0,-.6))]+T+[V((-3.7,0,-.6))],[1.0,.92]+[.86-.34*sin(pi*i/16) for i in range(17)][1:]+[.92,1.0],60),m,E)
    for i in range(1,16):
        p=T[i]; h=q.uniform(.4,1.1); put(lathe([(.02,0),(.13,0),(.01,-h)],Matrix.Translation(p-V((0,.3,.35))),8),ice_c('#BFEBFF',.6),E)
    for i in range(2,15,2): put(ball(T[i]+V((0,-.1,.5)),(.62,.6,.24)),SNOW(),E)
    [shard(empty((s*4.7,-.6,-.5),to=E),1.25,'#7CD8FF') for s in(-1,1)]; lamp((x,y-1.5,G+2.6),200,'#7CDCFF',1.0)
def koi(E,i):
    """a fish asleep under the ice"""
    e=empty((0,0,.03),(0,0,q.uniform(0,360)),q.uniform(.8,1.1),E); c=clay(['#E8895A','#D8D8F0','#E8B45A'][i%3],.6); me=ball((0,0,0),(.62,.24,.012)); put(me,c,e); bm=bmesh.new(); bm.faces.new([bm.verts.new(v) for v in((.5,0,.004),(1.0,.3,.004),(.88,0,.004),(1.0,-.3,.004))]); put(mesh_of(bm),c,e,flat=True)
def world():
    field(ice_mat(),0,0,0); snow_=SNOW()
    # the bank: snow that rises where the lake ends, with a soft edge
    from mathutils import noise
    n=220; rows=((1.0,-.12),(1.03,.12),(1.08,.42),(1.2,.95),(1.45,1.7),(1.9,2.4),(3.4,3.0)); bm=bmesh.new(); V_=[]
    for e,z in rows: V_.append([bm.verts.new(((lambda w:(F1*e*w*cos(a),F2*e*w*sin(a),G+z+(.35*noise.noise(V((cos(a)*4*e,sin(a)*5*e,2))) if e>1.05 else 0)))(1+.055*noise.noise(V((cos(a)*2.6,sin(a)*2.6,5)))+.02*noise.noise(V((cos(a)*9,sin(a)*9,1)))))) for a in [2*pi*i/n for i in range(n)]])
    for A,B in zip(V_,V_[1:]):
        for i in range(n): bm.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),snow_,None)
    stones(SLAB(),PALE(),.55); reach(SLAB(),PALE()); global lift
    up=lambda x,y:(lambda e:G+(.3 if e<1.08 else .8 if e<1.2 else 1.4 if e<1.45 else 2.0))(far(x,y))
    arch(0,34,1.15); taken.append((0,34,6.4)); C=['#6FD0FF','#8FA8FF','#6FD0FF','#B49CFF']
    for i in range(1500):
        x,y=q.uniform(-34,34),q.uniform(-52,66); e=far(x,y)
        if e<1.1 or e>2.1: continue
        k=q.uniform(1.2,1.7) if e<1.25 else q.uniform(1.6,2.5)
        if not free(x,y,k*1.02): continue
        E=empty((x,y,up(x,y)-.15)); w=q.random()
        if w<.66: fir(E,k)
        elif w<.88: shard(E,k*.85,q.choice(C))
        else: put(ball((0,0,.1),(k*.7,k*.6,k*.45)),stone('#6F86B4','#51699C',.9,1.0,.6),E); put(ball((0,.04,k*.32),(k*.58,k*.5,k*.26)),SNOW(),E)
    for i in range(20):
        a=q.uniform(0,6.3); r=q.uniform(9.6,19)
        if abs(r-REACH)>1.5: drift(r*cos(a),r*sin(a),q.uniform(.7,1.7),.2)
    strewn(13,lambda e,i:shard(e,q.uniform(.34,.52),q.choice(C))); strewn(12,koi)
    for i,(x,y,w,d) in enumerate(((-17,22,12,6),(17,18,12,6),(0,31,18,5),(-18,-12,8,9),(18,-14,8,9))): mist((x,y,G+.8+.1*i),(w,d),'#BFE2FF',.4,.2,i+3)
def light():
    sun((.42,.5,-.76),1.7,'#E4ECFF',6); sun((-.6,.25,-.6),.65,'#7FA8FF',30); area((0,16,13),(0,0,0),12,1000,'#8FC8FF'); lamp((0,-5,5.5),260,'#FFC48A',1.0)
