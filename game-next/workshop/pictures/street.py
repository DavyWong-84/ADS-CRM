# The streets of the level page. python street.py <outdir> <scale> <samples> <venue> …  -> <venue>.png, one piece that joins on to itself from top to bottom
import sys, json; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/world.py').read())
_t=open('/tmp/claude-0/s/131350770848/scratchpad/key/town.py',encoding='utf-8').read(); exec(_t[_t.index('def b3('):_t.index('def ground(states)')])
OUT,SC,SA=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); os.makedirs(OUT,exist_ok=True); TW=os.path.join(HERE,'st')
PX,STEP,W0=100,400,900; EL=rad(39); D=STEP/(PX*sin(EL)); H0=STEP*4; PER=4*D
AIR={'hawker':(('#FFAE94','#9A86E2',.9),((.62,.62,-.62),2.5,'#FFB987',8),((-.7,.35,-.5),.8,'#B7A2FF',30),30),
 'kopitiam':(('#FFE6C4','#BFD4FF',.8),((.6,.7,-.72),3.6,'#FFE0B0',6),((-.7,.3,-.5),.6,'#CFE0FF',30),16),
 'daichow':(('#FFB890','#A58FDC',.78),((.75,.5,-.5),3.4,'#FFB67A',7),((-.7,.35,-.5),.8,'#C2A8FF',30),26),
 'restaurant':(('#FFB49C','#A08CE0',.74),((.62,.62,-.62),1.9,'#FFB08A',8),((-.7,.35,-.5),.8,'#B79CFF',30),34)}
for id in sys.argv[4:]:
    sky,sun1,sun2,power=AIR[id]; fresh(W0,H0,SA,sky,False,SC); s=bpy.context.scene
    im=bpy.data.images.load(TW+f'/{id}.png'); m=bpy.data.materials.new('ground'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.82
    top=-(PER-D/2)      # where the painted piece begins, away from the viewer
    me=bpy.data.meshes.new('g'); me.from_pydata([b3(-8,0,top-2*PER),b3(8,0,top-2*PER),b3(8,0,top+3*PER),b3(-8,0,top+3*PER)],[],[(0,1,2,3)]); uv=me.uv_layers.new()
    for i,c in enumerate(((0,3),(1,3),(1,-2),(0,-2))): uv.data[i].uv=c
    me.materials.append(m); o=bpy.data.objects.new('ground',me); s.collection.objects.link(o)
    new=[o for o in load(id,1.25) if o.type=='MESH']; bpy.context.view_layer.update()
    for o in new:
        M=o.matrix_world.copy()
        for k in (-1,1): c=bpy.data.objects.new('copy',o.data); s.collection.objects.link(c); c.matrix_world=Matrix.Translation(b3(0,0,k*PER))@M
    for (c,k,d,x,y,z) in json.load(open(TW+f'/{id}.json')):
        for q in (-1,0,1): lamp(b3(x,y,z+q*PER),k*power*4,'#%06X'%c,.35)
    sun(*sun1); sun(*sun2)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='VERTICAL'; c.ortho_scale=H0/PX; c.clip_end=400; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o
    # the middle of the picture lies on the ground half way between stops 1 and 2
    mid=b3(0,0,-1.5*D); o.location=mid+V((0,-cos(EL)*150,sin(EL)*150)); look_at(o,mid); done(os.path.join(OUT,id+'.png')); print('DONE',id,flush=True)
