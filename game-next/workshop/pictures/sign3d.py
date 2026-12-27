# python sign3d.py <zh|th> <out.png> [scale] [samples] : the hanging sign of the title
import sys,json; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
lang,out=sys.argv[1:3]; scale=float(sys.argv[3]) if len(sys.argv)>3 else .5; samples=int(sys.argv[4]) if len(sys.argv)>4 else 12
W,H=900,640; fresh(W,H,samples,('#C78AA8','#5A4A98',.5),True,scale); words=json.load(open('words.json'))
def letters(key,width,height,at,m,depth=.12,bev=.035,to=None,fat=0):
    d=words[key]; k=width/d['width']; xs=[]; ys=[]
    for g in d['glyphs']:
        for c in g:
            for x,y in c: xs.append(x); ys.append(y)
    k=min(width/(max(xs)-min(xs)),height/(max(ys)-min(ys))); cx,cy=(max(xs)+min(xs))/2,(max(ys)+min(ys))/2
    for i,g in enumerate(d['glyphs']):
        if not g: continue
        cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth; cu.bevel_depth=bev; cu.bevel_resolution=3; cu.offset=fat
        for c in g:
            sp=cu.splines.new('POLY'); sp.points.add(len(c)-1)
            for p,(x,y) in zip(sp.points,c): p.co=((x-cx)*k,(y-cy)*k,0,1)
            sp.use_cyclic_u=True
        o=bpy.data.objects.new('w',cu); bpy.context.scene.collection.objects.link(o); o.rotation_euler=(rad(90),0,0); o.location=at; o.parent=to; o.data.materials.append(m)
def plate_mat():
    """Old enamel: yellow, worn to rust along the rim."""
    m=bpy.data.materials.new('enamel'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; N=nt.nodes.new; L=nt.links.new
    t=N('ShaderNodeTexCoord'); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.6; n.inputs['Detail'].default_value=9; n.inputs['Roughness'].default_value=.7; L(t.outputs['Object'],n.inputs['Vector'])
    s=N('ShaderNodeSeparateXYZ'); L(t.outputs['Object'],s.inputs[0]); 
    def edge(o,half):
        a=N('ShaderNodeMath'); a.operation='ABSOLUTE'; L(o,a.inputs[0]); b2=N('ShaderNodeMath'); b2.operation='SUBTRACT'; L(a.outputs[0],b2.inputs[0]); b2.inputs[1].default_value=half; return b2.outputs[0]
    mx=N('ShaderNodeMath'); mx.operation='MAXIMUM'; L(edge(s.outputs['X'],3.95),mx.inputs[0]); L(edge(s.outputs['Z'],1.55),mx.inputs[1])
    ad=N('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; L(mx.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=.62; L(n.outputs[0],ad.inputs[2])
    r=N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.6; r.color_ramp.elements[0].color=lin('#FFD63C'); r.color_ramp.elements[1].position=.7; r.color_ramp.elements[1].color=lin('#7A3A1C'); x=r.color_ramp.elements.new(.635); x.color=lin('#E09A26'); L(ad.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.38; b.inputs['Coat Weight'].default_value=.35; return m
e=empty((0,0,-.05),(0,-4,0))
box((8.6,.34,3.7),(0,.1,0),mat('#6B3420',.6),e,.42); o=box((8.3,.4,3.4),(0,0,0),plate_mat(),e,.4)
for s,t in ((-1,1),(1,1),(-1,-1),(1,-1)): put(ball((s*3.8,-.22,t*1.36),(.11,.06,.11)),STEEL(),e)
red=mat('#C81E1C',.32,coat=.6); dark=mat('#6E0F12',.5)
if lang=='zh':
    letters('zh',7.7,2.2,(0,-.3,.1),red,.07,.035,e,.012); letters('zh',7.7,2.2,(.05,-.2,.03),dark,.05,.02,e,.045)
else:
    letters('th',4.6,1.45,(-1.55,-.3,.82),red,.07,.022,e,0); letters('th',4.6,1.45,(-1.51,-.2,.77),dark,.05,.012,e,.03)
    letters('th1',5.6,1.4,(.95,-.3,-.62),red,.07,.022,e,0); letters('th1',5.6,1.4,(.99,-.2,-.67),dark,.05,.012,e,.03)
f=empty((.5,-.35,-1.78),(0,-1,0),1,e); box((4.6,.26,.86),(0,0,0),mat('#FFE2A0',.5),f,.2); box((4.42,.3,.7),(0,-.02,0),mat('#D42A22',.35,coat=.5),f,.18); letters(lang+'2',2.7 if lang=='zh' else 3.3,.5,(0,-.19,0),mat('#FFF3D6',.4),.02,.012 if lang=='zh' else .004,f,.004 if lang=='zh' else -.004)
for s in (-1,1): box((.32,.06,.07),(s*1.95,-.19,0),mat('#FFF3D6',.4),f,.03)
# chains
for s in (-1,1):
    for i in range(8): put(torus((0,0,0),.17,.052,(0,0,0),(1,1.5,1)),STEEL(),e).matrix_local=Matrix.Translation((s*2.35,.05,1.78+i*.36))@Euler((rad(90),0,rad(90*(i%2)+20)),'XYZ').to_matrix().to_4x4()
area((-4,-9,6),(0,0,0),4,1050,'#FFF6E4'); area((6,-7,2),(0,0,0),4,260,'#FFB6C8'); area((0,-6,-6),(0,0,0),4,140,'#FF9A60')
camera((0,0,.55),26,0,0,6.5); done(out)
