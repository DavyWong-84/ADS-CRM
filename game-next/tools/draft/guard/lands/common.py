# what every land has: the open field with the sunken stones and the ring that says how far the shop reaches, and helpers for what stands around it
G=-UP; F1,F2=20.5,27.5
far=lambda x,y:math.hypot(x/F1,y/F2)
def ground_mat(cols,scale=.16,bump=.55,bs=2.2,rough=.95,stops=(.3,.5,.72)):
    """three colours that run into each other"""
    m=bpy.data.materials.new('land'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; N=nt.nodes.new; L=nt.links.new; b.inputs['Roughness'].default_value=rough; ge=N('ShaderNodeNewGeometry')
    n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=5; L(ge.outputs['Position'],n.inputs['Vector']); r=N('ShaderNodeValToRGB'); c=r.color_ramp
    c.elements[0].position=stops[0]; c.elements[0].color=lin(cols[0]); c.elements[1].position=stops[2]; c.elements[1].color=lin(cols[2]); x=c.elements.new(stops[1]); x.color=lin(cols[1]); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bs; n2.inputs['Detail'].default_value=6; L(ge.outputs['Position'],n2.inputs['Vector']); u=N('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.25; L(n2.outputs[0],u.inputs['Height']); L(u.outputs[0],b.inputs['Normal']); return m
def field(m,hump=.5,rise=3.2,waves=.16):
    from mathutils import noise
    bm=bmesh.new(); bmesh.ops.create_grid(bm,x_segments=260,y_segments=340,size=1)
    for v in bm.verts:
        v.co=V((v.co.x*62,14+v.co.y*86,0)); d=math.hypot(v.co.x,v.co.y); e=far(v.co.x,v.co.y)
        v.co.z=G+waves*noise.noise(V((v.co.x*.35,v.co.y*.35,0)))*min(1,max(0,(d-7)/3))+hump*noise.noise(V((v.co.x*.12,v.co.y*.12,3)))*min(1,max(0,(e-.95)*3))+min(rise,max(0,(e-1.12)*4.5))
    return put(mesh_of(bm),m,None)
def lift(x,y,rise=3.2): return G+min(rise,max(0,(far(x,y)-1.12)*4.5))
def stones(a,b,share=1.0):
    """worn stones around the altar, and the ring that is still whole"""
    for r0,r1,n,part in ((8.0,9.2,28,.8),(9.4,10.7,30,.5),(11,12.4,32,.3),(12.8,14.0,34,.16),(16.4,17.8,44,.17),(18.6,20.2,46,.15),(21.2,23,50,.13),(24,26,52,.12)):
        for i in range(n):
            if q.random()>part*share: continue
            t=2*pi*i/n+q.uniform(-.04,.04); g=.05; k=q.uniform(0,.35); sector(r0+k*.5,r1-k,t+g/2,t+2*pi/n*q.uniform(.75,.98)-g/2,G-.5,G+q.uniform(.03,.1),[a,b][i%2],None,.07)
def reach(a,b):
    n=56
    for i in range(n):
        if q.random()>.9: continue
        t=2*pi*i/n; sector(REACH-.42,REACH+.42,t+.012,t+2*pi/n-.012,G-.5,G+q.uniform(.05,.11),[a,b][i%2],None,.06)
    rune(flatring(REACH-.06,.12,G+.13,160))
    for i in range(16):
        t=2*pi*(i+.5)/16; rune(bar(((REACH-.9)*cos(t),(REACH-.9)*sin(t)),((REACH-.55)*cos(t),(REACH-.55)*sin(t)),.3,G+.13))
taken=[]
def free(x,y,r,k=.72):
    if any(math.hypot(x-a,y-b)<(r+c)*k for a,b,c in taken): return False
    taken.append((x,y,r)); return True
def rim(n,f,lo=1.03,hi=1.95,rise=3.2,size=lambda e:q.uniform(1.1,1.7) if e<1.16 else q.uniform(1.7,2.7),room=1.05):
    """things of all sizes where the field ends: f(empty, size, how far out)"""
    for i in range(n):
        x,y=q.uniform(-34,34),q.uniform(-46,66); e=far(x,y)
        if e<lo or e>hi: continue
        k=size(e)
        if free(x,y,k*room): f(empty((x,y,lift(x,y,rise)-.1)),k,e)
def strewn(n,f,r0=10.2,r1=19.5):
    for i in range(n):
        a=q.uniform(0,6.3); r=q.uniform(r0,r1)
        if abs(r-REACH)>1.1: f(empty((r*cos(a),r*sin(a),G)),i)
def quads(Q,m,to=None):
    bm=bmesh.new()
    for p in Q: bm.faces.new([bm.verts.new(v) for v in p])
    return put(mesh_of(bm),m,to,flat=True,shadow=False)
def mist(p,size,c,strong=.5,scale=.22,seed=0):
    """a lying cloud"""
    m=bpy.data.materials.new('mist'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new; o=N('ShaderNodeOutputMaterial'); mix=N('ShaderNodeMixShader'); t=N('ShaderNodeBsdfTransparent'); e=N('ShaderNodeEmission'); e.inputs[0].default_value=lin(c); e.inputs[1].default_value=.8
    ge=N('ShaderNodeNewGeometry'); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=4; mp=N('ShaderNodeMapping'); mp.inputs['Location'].default_value=(seed*13,seed*7,seed); L(ge.outputs['Position'],mp.inputs[0]); L(mp.outputs[0],n.inputs['Vector'])
    tc=N('ShaderNodeTexCoord'); gr=N('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; m2=N('ShaderNodeMapping'); m2.vector_type='POINT'; m2.inputs['Location'].default_value=(-1,-1,0); m2.inputs['Scale'].default_value=(2,2,1); L(tc.outputs['Generated'],m2.inputs[0]); L(m2.outputs[0],gr.inputs[0])
    r=N('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.38; r.inputs['From Max'].default_value=.72; L(n.outputs[0],r.inputs[0]); mu=N('ShaderNodeMath'); mu.operation='MULTIPLY'; L(r.outputs[0],mu.inputs[0]); L(gr.outputs['Fac'],mu.inputs[1]); m3=N('ShaderNodeMath'); m3.operation='MULTIPLY'; m3.inputs[1].default_value=strong*2; m3.use_clamp=True; L(mu.outputs[0],m3.inputs[0])
    L(m3.outputs[0],mix.inputs[0]); L(t.outputs[0],mix.inputs[1]); L(e.outputs[0],mix.inputs[2]); L(mix.outputs[0],o.inputs[0]); x,y,z=p; w,d=size
    bm=bmesh.new(); bm.faces.new([bm.verts.new(v) for v in((x-w,y-d,z),(x+w,y-d,z),(x+w,y+d,z),(x-w,y+d,z))]); ob=put(mesh_of(bm),m,None,flat=True); ob.visible_shadow=False; ob.visible_diffuse=False; return ob
