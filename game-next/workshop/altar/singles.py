# Single things that fly out of the shop: python singles.py <outdir> <px> <samples> name …
import sys,os; ARGS=sys.argv[:]; sys.argv=['x']; K='/tmp/claude-0/s/131350770848/scratchpad/key/'
src=open(K+'food2.py').read(); exec(src[:src.rindex("if __name__=='__main__'")])
OUT,PX,SA=ARGS[1],int(ARGS[2]),int(ARGS[3]); os.makedirs(OUT,exist_ok=True)
def crown():
    G=glossy('#F6B21E',.18,.6,0) ; n=9
    put(lathe([(.86,-.3),(.95,-.24),(.95,.06),(.86,.1)],n=60),G)
    for i in range(n): b=2*pi*i/n; put(tube([V((.88*cos(b),.88*sin(b),0)),V((1.02*cos(b),1.02*sin(b),.62+.24*(i%2==0)))],[.24,.03],8),G); put(ball((1.02*cos(b),1.02*sin(b),.68+.24*(i%2==0)),.1),G)
    for i in range(6): b=2*pi*i/6-pi/2; put(ball((.96*cos(b),.96*sin(b),-.1),.13),glossy('#E3242B',.1,1,.1))
def packet():
    slab(rot((0,0,.1),(64,0,-14),1.0),(1.5,2.1,.22),'#E8261F','#B9160F',None,.1,.3,.6,.1,.1); put(ball((-.02,-.2,.36),(.42,.12,.42)),glossy('#FFC62E',.2,.7,0))
def icecube():
    m=bpy.data.materials.new('ice'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin('#BFE9FF'); b.inputs['Roughness'].default_value=.12; b.inputs['Transmission Weight'].default_value=.35; b.inputs['Emission Color'].default_value=lin('#8FD8FF'); b.inputs['Emission Strength'].default_value=.35
    cube((0,0,0),(1.7,1.6,1.5),(12,8,30)); o=bpy.context.scene.objects[-1]; o.data.materials.clear(); o.data.materials.append(m)
def nball(): put(ball((0,0,-.05),(.95,.95,.9)),glossy('#3A1C10',.2,.8,.1)); curls_of((0,0,-.2),1.18,1.15,60,[('#6A3418','#2E140A'),('#7C4020','#3A1A0C')],5,.12,.1)
def leaves():
    for i in range(3): kk(rot((-1.0+.12*i,-.45+.4*i,.1*i),(0,-6,20-14*i),1.15),1.85,None,i+1)
def slice_(): cs(rot((0,0,0),(52,8,-16),1.9))
F={'ice':(icecube,34,3.0),'nball':(nball,38,3.0),'leaf':(leaves,60,3.6),'slice':(slice_,34,2.6),'fish':(lambda:fishbody(rot((0,0,-.1),(0,0,0),1.35),None,True),50,3.8),'wonton':(lambda:wonton(rot((0,0,-.1),(0,0,20),2.3)),34,3.0),'duck':(lambda:duckbody(rot((0,0,-.2),(0,0,0),1.35),None,True),48,3.6),'crab':(lambda:crab(rot((0,0,-.1),(30,0,0),1.45),None,True),44,3.9),
   'peach':(lambda:peach(rot((0,0,-.5),(0,0,0),2.5)),30,3.2),'prawn':(lambda:shrimp(rot((0,0,0),(80,0,0),2.0)),34,3.4),'oyster':(lambda:oyster((0,0,-.2),2.0,(0,0,20)),44,3.2),
   'cube':(lambda:cube((0,0,0),(1.6,1.5,1.3),(12,8,30)),34,3.2),'crown':(crown,33,2.9),'packet':(packet,40,3.0)}
for n in ARGS[4:]:
    try:
        f,el,size=F[n]; fresh(PX,PX,SA,('#A99A9C','#FFFFFF',.62),True); area((-3.2,-2.6,6),(0,0,0),2.6,330,'#FFF1DE'); area((4,2.5,4.5),(0,0,0),3,190,'#FFDDBB'); area((0,-6,2),(0,0,.3),3,75)
        f(); camera((0,0,.06),16,el,0,size); done(os.path.join(OUT,n+'.png')); print('DONE',n,flush=True)
    except Exception as e: import traceback; traceback.print_exc(); print('FAILED',n,flush=True)
