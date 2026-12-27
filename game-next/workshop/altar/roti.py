# 煎饼: python roti.py top|plate|pot <out.png> <px> <samples>
import sys; ARGS=sys.argv[:]; sys.argv=['x']; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food2.py').read() if False else open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
kind,out,px,samples=ARGS[1],ARGS[2],int(ARGS[3]),int(ARGS[4]); HERE='/tmp/claude-0/s/131350770848/scratchpad/key'
def roti(R=1.5,th=.2,to=None,p=(0,0,0),rot_=(0,0,0)):
    bm=bmesh.new(); N,K=160,56; top=[]
    def edge(a): return R*(1+.035*noise.noise(V((cos(a)*1.7,sin(a)*1.7,4)))+.012*sin(a*9))
    def hz(x,y):
        r=math.hypot(x,y)/R; a=math.atan2(y,x); fl=.5+.5*sin(2*pi*(r*4.2-a/(2*pi))+1.4*noise.noise(V((x*2,y*2,0)))); return th*(.62+.38*math.sqrt(max(0,1-r**6)))+.05*fl*(1-r**8)+.05*noise.noise(V((x*2.3,y*2.3,2)))+.03*noise.noise(V((x*6,y*6,1)))
    c=bm.verts.new((0,0,hz(0,0)))
    for k in range(1,K+1):
        row=[]
        for i in range(N): a=2*pi*i/N; r=edge(a)*k/K; x,y=r*cos(a),r*sin(a); row.append(bm.verts.new((x,y,hz(x,y) if k<K else th*.3)))
        top.append(row)
    for i in range(N): bm.faces.new((c,top[0][i],top[0][(i+1)%N]))
    for A,B in zip(top,top[1:]):
        for i in range(N): bm.faces.new((A[i],B[i],B[(i+1)%N],A[(i+1)%N]))
    low=[bm.verts.new((v.co.x*.96,v.co.y*.96,0)) for v in top[-1]]
    for i in range(N): bm.faces.new((top[-1][i],low[i],low[(i+1)%N],top[-1][(i+1)%N]))
    bm.faces.new(low[::-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=mesh_of(bm)
    def col(co,i):
        r=math.hypot(co.x,co.y)/R; a=math.atan2(co.y,co.x); fl=.5+.5*sin(2*pi*(r*4.2-a/(2*pi))+1.4*noise.noise(V((co.x*2,co.y*2,0)))); n=noise.noise(V((co.x*2.6,co.y*2.6,7)))+.5*noise.noise(V((co.x*7,co.y*7,3))); b=mixc('#F6C566','#FFE9AE',fl*.8+n*.3); t=max(0,min(1,(n-.12)*2.6))*(.55+.45*fl)
        c=mixc('#000000','#B5651B',1); u=max(t,.75*max(0,(r-.93)/.07)); return tuple(x*(1-u)+y*u for x,y in zip(b,c))
    tint(me,col); me.transform(Matrix.LocRotScale(V(p),Euler([rad(x) for x in rot_]),V((1,1,1)))); return put(me,vmat(.38,.45,.12),to)
fresh(px,px,samples,('#A99A9C','#FFFFFF',.62),True)
if kind=='top':
    roti(); area((-1.6,1.8,6),(0,0,0),5,520,'#FFF1DE'); area((3,-3,5),(0,0,0),5,170,'#FFD9B0'); s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=3.3; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; o.location=(0,0,10)
else:
    area((-3.2,-2.6,6),(0,0,0),2.6,330,'#FFF1DE'); area((4,2.5,4.5),(0,0,0),3,190,'#FFDDBB'); area((0,-6,2),(0,0,.3),3,55)
    plate('#F2B632'); roti(1.18,.16,None,(-.12,-.05,.02),(0,0,40)); roti(1.12,.16,None,(.16,.12,.2),(5,-4,150)); roti(1.02,.16,None,(-.02,.0,.4),(-3,5,260)); camera((0,0,.18),16,54,0,3.5)
done(out)
