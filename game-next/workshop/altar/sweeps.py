# The long attacks seen from above, lying along +x from the shop at (0,0). python sweeps.py noodle|tea <out.png> <px> <samples>
# picture: x from 0 to 10 units, y from -5 to 5
import sys; ARGS=sys.argv[:]; sys.argv=['x']; exec(open('/tmp/claude-0/s/131350770848/scratchpad/key/food.py').read().split("if __name__=='__main__'")[0])
kind,out,px,samples=ARGS[1],ARGS[2],int(ARGS[3]),int(ARGS[4])
CY_=-2.4 if kind=='noodle' else 0
fresh(px,px,samples,('#A99A9C','#FFFFFF',.7),True); area((-3,5,9),(5,0,0),6,1500,'#FFF1DE'); area((9,-6,7),(5,0,0),5,520,'#FFCF9A')
s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=10; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; o.location=(5,CY_,20); q=random.Random(4)
bow=lambda r:-(.07*r+.002*r*r)+.15        # how far an arm lags behind, in radians
def pol(r,a,z): return V((r*cos(a),r*sin(a),z))
def strand(P,w,m):
    cu=bpy.data.curves.new('n','CURVE'); cu.dimensions='3D'; cu.bevel_depth=w; cu.bevel_resolution=4; sp=cu.splines.new('POLY'); sp.points.add(len(P)-1)
    for i,p in enumerate(P): sp.points[i].co=(*p,1); sp.points[i].radius=1 if i<len(P)-4 else (len(P)-i)/5+.2
    ob=bpy.data.objects.new('n',cu); s.collection.objects.link(ob); cu.materials.append(m)
if kind=='noodle':
    cols=[glossy(x,.2,.8,.14) for x in ('#F0A049','#E08A34','#C96E22','#F6B45E','#D97E2C')]
    for k in range(74):
        u=q.uniform(-1,1); end=8.9-1.5*abs(u)**1.6-q.uniform(0,1.3); f1,f2,p1,p2=q.uniform(.8,1.6),q.uniform(1.8,3),q.uniform(0,6),q.uniform(0,6); lay=q.uniform(0,1); P=[]
        for i in range(70):
            t=i/69; r=lerp(1.9,end,t); wide=.42+.95*sin(min(1,t*1.15)*pi*.62); y=u*wide+.17*sin(f1*r+p1)+.07*sin(f2*r+p2); z=.12+lay*.62*math.sqrt(max(0,1-u*u))*(.5+.5*sin(min(1,t*1.2)*pi))+.09*sin(f2*r*.8+p1); P.append(pol(r,bow(r)+y/max(r,2.4),z))
        strand(P,.098,cols[k%5])
    for r,y,a,k in ((4.2,.35,30,.95),(6.0,-.35,190,1.05),(7.5,.25,80,.95),(2.9,-.2,140,.8)): shrimp(rot(pol(r,bow(r)+y/r,.95),(0,0,a),k))
    for r,y,a in ((3.5,-.4,20),(5.1,.7,-50),(5.4,-.75,70),(6.8,.7,10),(7.0,-.6,-35),(8.0,-.1,60),(4.7,.05,120)): bean(rot(pol(r,bow(r)+y/r,.86),(0,8,a),.95))
    for r,y,a in ((3.9,.75,60),(4.6,-.6,-30),(6.4,.25,100),(7.9,.55,-60),(5.7,.2,15)): scallion(rot(pol(r,bow(r)+y/r,.9),(0,10,a),1),.62,.1)
else:
    HALF=.62; bm=bmesh.new(); N,K=120,90; g=[]
    for i in range(K+1):
        t=i/K; row=[]
        for j in range(N+1):
            u=j/N*2-1; r=lerp(2.0,8.9-1.1*abs(u)**3,t); a=u*HALF*(.86+.14*t); flow=noise.noise(V((a*9,r*.42,1)))*.32+noise.noise(V((a*21,r*.8,5)))*.13; z=.12+.34*t+flow*(.4+t)+.62*math.exp(-((t-.9)/.09)**2)-.5*abs(u)**8; row.append(bm.verts.new(pol(r,a,max(0,z))))
        g.append(row)
    for A,B in zip(g,g[1:]):
        for j in range(N): bm.faces.new((A[j],B[j],B[j+1],A[j+1]))
    me=mesh_of(bm)
    def col(co,i): r=math.hypot(co.x,co.y); a=math.atan2(co.y,co.x); f=.5+.9*noise.noise(V((a*13,r*.5,3)))+.5*noise.noise(V((a*30,r*1.1,8))); return mixc('#B4622A','#F2B674',f)
    tint(me,col); put(me,vmat(.12,.9,.2)); foam=[]
    for k in range(230):
        u=q.uniform(-1,1); d=abs(q.gauss(0,.3)); r=8.95-1.1*abs(u)**3-d*1.4+q.uniform(-.1,.22); foam.append(ball(pol(r,u*HALF*1.0,.62-.4*abs(u)**3-d*.45+q.uniform(-.1,.14)),q.uniform(.13,.34)))
    for k in range(70):
        e=q.choice((-1,1)); r=q.uniform(2.6,8); foam.append(ball(pol(r,e*HALF*(.86+.14*(r-2)/7)+q.uniform(-.03,.03),.16),q.uniform(.07,.2)))
    put(melt(foam,None,None,.05,4,keep=True),glossy('#FFF7E8',.35,.4,.35))
    for k in range(34):
        u=q.uniform(-1.12,1.12); r=q.uniform(8.9,9.8)-.9*abs(u)**3; put(ball(pol(r,u*HALF,.6),q.uniform(.05,.17)),glossy('#F7D9AE',.15,.8,.3))
done(out)
