# The town of 外卖中心 from above, in the evening. python dtown.py <out.png> <scale> <samples>
import sys, json; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/world.py').read())
_t=open('/tmp/claude-0/s/131350770848/scratchpad/key/town.py',encoding='utf-8').read(); exec(_t[_t.index('def b3('):_t.index('def ground(states)')])
OUTF,SC,SA=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); TW=os.path.join(HERE,'dt')
W0,H0,PX,EL=800,780,25,rad(50); fresh(W0,H0,SA,('#FFC0A2','#AE9CEE',1.12),False,SC); s=bpy.context.scene
im=bpy.data.images.load(TW+'/ground.png'); m=bpy.data.materials.new('ground'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8
X=W0/PX/2+1; Z=H0/(PX*sin(EL))/2+1; me=bpy.data.meshes.new('g'); me.from_pydata([b3(-X,0,-Z),b3(X,0,-Z),b3(X,0,Z),b3(-X,0,Z)],[],[(0,1,2,3)]); uv=me.uv_layers.new()
for i,c in enumerate(((0,1),(1,1),(1,0),(0,0))): uv.data[i].uv=c
me.materials.append(m); o=bpy.data.objects.new('ground',me); s.collection.objects.link(o)
load('town',1.15)
for (x,z) in json.load(open(TW+'/town.json')): lamp(b3(x,3.2,z+1.0),190,'#FFC47C',.4)
sun((.72,.5,-.62),3.1,'#FFC592',7); sun((-.6,.3,-.6),.7,'#BBA8FF',30)
c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='VERTICAL'; c.ortho_scale=H0/PX; c.clip_end=400; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o
o.location=V((0,-cos(EL)*120,sin(EL)*120)); look_at(o,(0,0,0)); done(OUTF); print('DONE',flush=True)
