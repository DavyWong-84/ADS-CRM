# The street of the home page. python town.py <outdir> <scale> <samples> all[:id=state,…] | shop:<id>-<state> …
#   all    the whole street (the four lots empty, or as said), sky left transparent -> town.png
#   shop   the box of one shop with it standing there -> <id>-<state>.png, and where it is itself -> <id>-<state>-mask.png
import sys, json; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/world.py').read())
import numpy as np; from PIL import Image
_put=put
def put(m,mt,to=None,*a,**k): return _put(m,mt,to,*a,**k)
OUT,SC,SA=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); os.makedirs(OUT,exist_ok=True); TW=os.path.join(HERE,'tw'); INFO=json.load(open(TW+'/town.json'))
IDS=['hawker','kopitiam','daichow','restaurant']; BOX={'hawker':(14,1056,446,396),'kopitiam':(442,748,448,478),'daichow':(10,546,450,456),'restaurant':(440,284,460,496)}
W0,H0,PX=900,1950,33; EL=rad(39)
def b3(x,y,z): return V((x,-z,y))
def load(name,glow=1.5):
    old=set(bpy.data.objects); mats=set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=os.path.join(TW,name+'.glb')); new=[o for o in bpy.data.objects if o not in old]
    for m in set(bpy.data.materials)-mats:
        n=m.name.split('.')[0]; nt=m.node_tree; b=next((x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if b is None: continue
        if n.startswith('kit_'):
            kind=n[4:]; a=nt.nodes.new('ShaderNodeVertexColor'); out=a.outputs['Color']
            hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=1.06; hs.inputs['Value'].default_value=1.04; nt.links.new(out,hs.inputs['Color']); out=hs.outputs[0]
            nt.links.new(out,b.inputs['Base Color'])
            if kind=='glow': nt.links.new(out,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glow; b.inputs['Roughness'].default_value=.6
            else:
                r,me=KIT.get(kind,(.6,0)); b.inputs['Roughness'].default_value=max(r,.42) if kind!='metal' else r; b.inputs['Metallic'].default_value=me
        elif 'glow' in n:
            im=next((x for x in nt.nodes if x.type=='TEX_IMAGE'),None)
            if im: nt.links.new(im.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glow*.55
    return new
def ground(states):
    """The painted ground: lots with their own floor, and the grass a little warmer than by night."""
    base=np.asarray(Image.open(TW+'/ground.png').convert('RGB')).astype(np.float32)
    for id,st in states.items():
        if INFO['lots'][id+'-'+st]['floor']=='sand': continue
        g=np.asarray(Image.open(TW+f'/ground-{id}.png').convert('RGB')).astype(np.float32); d=np.abs(g-np.asarray(Image.open(TW+'/ground.png').convert('RGB')).astype(np.float32)).max(2,keepdims=True)>2; base=np.where(d,g,base)
    r,gn,b=base[...,0],base[...,1],base[...,2]; grass=np.clip((gn-np.maximum(r,b))/14,0,1)[...,None]
    base=base*(1-grass)+grass*np.clip(base*np.array([1.18,1.34,.74])+np.array([14,10,0]),0,255)
    p=os.path.join(OUT,f'_ground{os.getpid()}.png'); Image.fromarray(base.astype(np.uint8)).save(p)
    im=bpy.data.images.load(p); im.pack(); os.remove(p); m=bpy.data.materials.new('ground'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; nt.links.new(t.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=60; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.05; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    X0,X1,Z0,Z1=-16,16,-33,52; me=bpy.data.meshes.new('g'); me.from_pydata([b3(X0,0,Z0),b3(X1,0,Z0),b3(X1,0,Z1),b3(X0,0,Z1)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); 
    for i,c in enumerate(((0,1),(1,1),(1,0),(0,0))): uv.data[i].uv=c
    me.materials.append(m); o=bpy.data.objects.new('ground',me); bpy.context.scene.collection.objects.link(o); return o
def scene_of(states):
    fresh(W0,H0,SA,('#EE9484','#8069D2',.72),True,SC); s=bpy.context.scene
    ground(states); load('always'); mine=[]
    for id in IDS: got=load(f'{id}-{states.get(id,"empty")}'); mine=got if id in states and states[id]!='empty' else mine
    P=[(l,1.0) for l in INFO['lamps']]+[(l,.42) for id in states for l in INFO['lots'][f'{id}-{states[id]}']['lamps']]
    for (c,k,d,x,y,z),q in P: lamp(b3(x,y,z),k*q*30,'#%06X'%c,.35)
    sun((.62,.62,-.62),2.5,'#FFB987',8); sun((-.7,.35,-.5),.8,'#B7A2FF',30)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.sensor_fit='VERTICAL'; c.ortho_scale=H0/PX; c.clip_end=400; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; o.location=V((0,-cos(EL)*150,sin(EL)*150)); look_at(o,(0,0,0)); return mine
def crop(id):
    r=bpy.context.scene.render; x,y,w,h=BOX[id]; r.use_border=True; r.use_crop_to_border=True; r.border_min_x=x/W0; r.border_max_x=(x+w)/W0; r.border_min_y=1-(y+h)/H0; r.border_max_y=1-y/H0
import time
for what in sys.argv[4:]:
    t=time.time(); kind,_,arg=what.partition(':')
    if kind=='sky':
        t0=open('/tmp/claude-0/s/131350770848/scratchpad/key/title.py',encoding='utf-8').read(); exec(t0[t0.index('def sky():'):t0.index('G=-4.9')]); fresh(900,360,SA,('#E08A7A','#7A66C8',.55),False,SC); sky(); skyline(); q=random.Random(9)
        for i in range(26): x=(i-12.5)*4.4; put(ball((x+q.uniform(-1,1),112+q.uniform(-3,3),q.uniform(-3,.5)),(q.uniform(4,7),3,q.uniform(4.5,8.5))),glowing(mixhex('#4E5B7C','#6E5C94',q.random()),.62))
        camera((0,0,3.4),26,-6,0,8.4); done(os.path.join(OUT,'sky.png'))
    elif kind=='all': scene_of(dict(q.split('=') for q in arg.split(',')) if arg else {}); done(os.path.join(OUT,'town.png'))
    else:
        id,st=arg.split('-'); mine=scene_of({id:st}); crop(id); done(os.path.join(OUT,arg+'.png'))
        s=bpy.context.scene; mine=set(mine); s.cycles.samples=8; s.cycles.use_denoising=False
        for o in bpy.data.objects:
            if o.type=='MESH' and o not in mine: o.is_holdout=True
            if o.type=='LIGHT': o.hide_render=True
        done(os.path.join(OUT,arg+'-mask.png'))
    print('DONE',what,round(time.time()-t),flush=True)
