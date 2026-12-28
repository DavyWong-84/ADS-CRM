# The four places of the draw page, each a little stage of its own (3D). python draw4.py <outdir> <width px> <samples> name …   (bag skill hire fine)
import sys, random; A=sys.argv[:]; sys.argv=[A[0],'x','1',A[3]]
import re
_s=open('/tmp/claude-0/s/131350770848/scratchpad/key/own3.py',encoding='utf-8').read(); exec(_s[:_s.index("\nALL=dict(")])
_c=open('/tmp/claude-0/s/131350770848/scratchpad/key/chest.py').read(); _c=re.sub(r'\bGO\b','GOC',_c[_c.index("WOOD,DARK,GO="):_c.index("OUT,PX,SA=")]).replace("def fubag():","def fubag(q):").replace("q=empty((0,0,-.12),(0,0,-10)); ","")
exec(_c)
OUT,PX,SA=A[1],int(A[2]),int(A[3]); os.makedirs(OUT,exist_ok=True); W_,H_=1080,420
def crystal(p,k,h,c,l,rot,to=None):
    # a six-sided stone: every side a slab of its own shade, a bright one toward the light, a thin line of light on the edge
    e=empty(p,rot,k,to); r=.4; top=.34*h; g=lambda f:mat(blend(c,l,f),.12,coat=1,bump=0,emit=.02)
    ring=lambda q,z:[V((q*cos(pi/6+pi/3*i),q*sin(pi/6+pi/3*i),z)) for i in range(6)]; A,B=ring(r*.8,-.25),ring(r,h-top); tip=V((0,0,h))
    for i in range(6):
        j=(i+1)%6; m=g((.0,.05,.0,.12,.34,.04)[i]); bm=bmesh.new(); vs=[bm.verts.new(v) for v in (A[i],A[j],B[j],B[i])]; bm.faces.new(vs); t=bm.verts.new(tip); bm.faces.new((vs[3],vs[2],t)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),m,e,flat=True)
    w=glass(blend(c,l,.75),.15)
    for i in (3,4,5): put(tube([A[i],B[i],tip],[.008,.013,.006],6),w,e)
def blend(a,b,f):
    a,b=[[int(x.lstrip('#')[i:i+2],16) for i in (0,2,4)] for x in (a,b)]; return '#'+''.join('%02X'%round(u+(v-u)*f) for u,v in zip(a,b))
def stage(sky=('#C98A4A','#FFF6E6',.72)):
    fresh(PX,round(PX*H_/W_),SA,sky,False,1); bpy.context.scene.cycles.max_bounces=6
def lights(k=1,warm='#FFF0D8',rim='#FFC07A'):
    area((-7,-9,10),(1.5,0,0),5,1850*k,warm); area((9,-7,5),(1.5,0,0),5,700*k,'#FFE9D2'); area((3,5,8),(1.5,0,.5),5,700*k,rim)
def cam(z=.0,h=6.3,x=0,el=7): camera((x,0,z),30,el,0,h)
def gold(r=.26,c='#F2A92E'): return mat(c,r,.82,coat=.5,bump=.015)
def floor(m,z=-1.7,y0=-9,y1=5,x=14):
    box((2*x,y1-y0,.4),(0,(y0+y1)/2,z-.2),m,r=.0)
def burst(at,R,n,a,b,y=4.2,depth=.16):
    """rays in relief on the wall, every other one stands out"""
    for i in range(n):
        t0,t1=2*pi*i/n,2*pi*(i+1)/n; m=a if i%2 else b; pts=[(at[0]+.01*cos(t0),at[1]+.01*sin(t0)),(at[0]+R*cos(t0),at[1]+R*sin(t0)),(at[0]+R*cos(t1),at[1]+R*sin(t1))]; bm=bmesh.new(); d=depth if i%2 else 0
        f=[bm.verts.new((x,y-d,z)) for x,z in pts]; g=[bm.verts.new((x,y+.3,z)) for x,z in pts]; bm.faces.new(f)
        for j in range(3): bm.faces.new((f[j],f[(j+1)%3],g[(j+1)%3],g[j]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),m,flat=True)
def ringwall(at,r,w,m,y=3.9): put(torus((at[0],y,at[1]),r,w,(90,0,0),n=96),m)
def coinmesh(k): return lathe([(0,-.06),(.3,-.06),(.36,-.05),(.38,0),(.36,.05),(.3,.06),(.27,.045),(0,.045)],Matrix.Scale(k,4),n=28)
def coins(n,c,R,h,seed=1,k=1.0,flat=.5,front=1.0):
    """a heap: coins lying over a hill"""
    r=random.Random(seed); g=[gold(.2,'#FFC23A'),gold(.24,'#F6AE28')]; me=[coinmesh(k),coinmesh(k)]
    for m,x in zip(me,g): m.materials.append(x); [setattr(p,'use_smooth',True) for p in m.polygons]
    hill=ball((0,0,0),(1,1,1),seg=48); 
    for i in range(n):
        d=R*math.sqrt((i+.5)/n); a=i*2.39996; z=h*max(0,1-(d/R)**2)**.8
        o=bpy.data.objects.new('c',me[i%2]); bpy.context.scene.collection.objects.link(o); s=-2*h*d/(R*R); o.location=(c[0]+d*cos(a)*1.0,c[1]+d*sin(a)*.7*front,c[2]+z+r.uniform(0,.1)); o.rotation_euler=Euler((r.uniform(-.5,.5)+s*-sin(a)*flat,r.uniform(-.5,.5)+s*cos(a)*flat*-1,r.uniform(0,6)))
    put(move(hill,Matrix.LocRotScale(V(c),None,V((R*.95,R*.66,h*1.0)))),gold(.3,'#D98E1C'))
def stackof(x,y,z,n,k=1,seed=1):
    r=random.Random(seed); m=coinmesh(k); m.materials.append(gold(.2,'#FFC23A')); [setattr(p,'use_smooth',True) for p in m.polygons]
    for i in range(n): o=bpy.data.objects.new('c',m); bpy.context.scene.collection.objects.link(o); o.location=(x+r.uniform(-.04,.04),y+r.uniform(-.04,.04),z+.07*k+i*.125*k); o.rotation_euler=(0,0,r.uniform(0,6))
def podium(x,y,z,r,h,m,rim):
    put(lathe([(0,0),(r*1.06,0),(r*1.06,h*.32),(r,h*.4),(r,h*.94),(r*.97,h),(0,h)],Matrix.Translation((x,y,z)),n=96),m); put(torus((x,y,z+h*.36),r*1.03,.05*r/1.6,n=96),rim); put(torus((x,y,z+h*.97),r*.985,.045*r/1.6,n=96),rim)
FONT='/tmp/claude-0/s/131350770848/scratchpad/fontpkg/x/package/900Black/NotoSansSC_900Black.ttf'
def word(s,p,size,m,edge,rot=(82,0,0)):
    for k,(mm,off,dy) in enumerate(((edge,.055,.05),(m,0,0))):
        c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=bpy.data.fonts.load(FONT,check_existing=True); c.size=size; c.extrude=.09*size; c.bevel_depth=.025*size; c.bevel_resolution=3; c.offset=off*size; c.align_x='CENTER'; o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); o.location=(p[0],p[1]+dy,p[2]); o.rotation_euler=[rad(a) for a in rot]; c.materials.append(mm)
def someone(i,g,p,k,yaw=0):
    q=empty(p,(0,0,yaw),k); F.H,F.B=empty(to=q),empty(to=q); build(i,g); return q
def pic(file,w,h,p,rot,edge):
    e=empty(p,rot); box((w+.16,.1,h+.16),(0,.07,0),edge,e,.05); picture(file,(w,h),(0,-.002,0),e,(90,0,0),.35,.25); return e
def lantern(x,y,z,k=1):
    q=empty((x,y,z),(0,0,0),k); red=mat('#E23A22',.4,sss=.2,coat=.3,emit=.25,bump=.01); put(lathe([(.02,-.42),(.3,-.42),(.52,-.24),(.6,0),(.52,.24),(.3,.42),(.02,.42)],n=48,wave=lambda a,z:.018*cos(a*12)),red,q); g=gold()
    for s in (-1,1): put(lathe([(.02,s*.4),(.3,s*.4),(.3,s*.52),(.02,s*.52)],n=32),g,q)
    put(tube([V((0,0,.5)),V((0,0,3))],.025,6),g,q); put(lathe([(.02,-.5),(.06,-.52),(.13,-1.0),(.02,-1.02)],n=16),mat('#FFC23A',.5),q)
# ---- 福袋: a hill of coins, the great bag on it, two small ones, the two clowns' cards stuck in the coins
def bag():
    stage(); C1,C2=clay('#F7C658',.6),clay('#FFE3A0',.6); burst((1.5,.6),17,28,C1,C2); ringwall((1.5,.6),3.0,.09,gold()); floor(clay('#F0B548',.35)); lights(1.0)
    coins(210,(1.5,.6,-1.75),5.4,1.25,3,1.05); q=empty((1.5,-.35,.62),(-4,0,-8),1.42); fubag(q)
    for x,y,z,k,r in ((-2.4,-.2,-.72,.62,14),(5.6,-.1,-.68,.66,-18)): fubag(empty((x,y,z),(0,r*.4,r),k))
    pic(JK%'jokerA',1.35,1.35,(-1.0,1.0,1.05),(-10,-13,-12),mat('#9163DB',.3,coat=.6)); pic(JK%'jokerS',1.55,1.55,(4.1,1.0,1.15),(-10,12,14),mat('#EE9A17',.3,coat=.6))
    for i,(x,n) in enumerate(((-4.6,4),(-3.9,7),(7.0,8),(7.75,5))): stackof(x,-.9,-1.7,n,1.0,i)
    for x,z in ((-6.9,2.0),(8.4,1.9)): lantern(x,1.4,z,.8)
    cam()
# ---- 技能碎片: crystals that grew out of the ground, the five skills in glass around them
def skill():
    stage(('#B98A6A','#FFF6E6',.72)); C1,C2=clay('#F8CC66',.6),clay('#FFE9B4',.6); burst((1.5,.4),17,28,C1,C2); ringwall((1.5,.4),3.0,.09,gold()); rock=clay('#E9AE48',.6); floor(clay('#EFB850',.45)); lights(1.0)
    r=random.Random(4); cl=(('#3F9DF2','#D5EEFF'),('#8C5BF0','#E6D8FF'),('#F0559E','#FFD8EA'))
    put(melt([ball((1.5+x,y,-1.75+z),(a,a*.8,b)) for x,y,z,a,b in ((0,.2,0,2.3,.7),(-1.7,.4,0,1.4,.45),(1.9,.3,0,1.5,.5),(-3.6,.6,0,.9,.3),(3.9,.6,0,1.0,.34))],None,None,.06,6,keep=True),rock)
    for x,y,k,h,c,a in ((1.5,-.1,2.05,1.62,0,-2),(.45,-.25,1.6,1.25,1,-24),(2.6,-.25,1.5,1.2,2,25),(-.55,.3,1.2,1.1,2,-36),(3.6,.3,1.25,1.1,1,38),(-2.5,.5,.9,1.0,0,-14),(-3.1,.4,.66,.8,1,-34),(5.4,.5,.95,1.0,0,16),(6.0,.3,.7,.8,2,36),(-1.6,-.9,.55,.7,0,-10),(4.6,-.9,.55,.7,1,14),(-5.6,1.4,.8,1,2,-10),(-6.2,1.3,.55,.8,0,-30),(7.7,1.2,.8,1,1,14)): crystal((x,y,-1.3 if abs(x-1.5)<2.4 else -1.6),k*1.12,h,*cl[c],(0,a,0))
    for n,x,z,k,ry in (('s_boost',-2.6,1.15,.66,-8),('s_freeze',-.95,1.9,.56,-4),('s_tea',4.0,1.9,.56,5),('s_double',5.7,1.1,.62,8),('s_helper',7.35,.4,.58,10)):
        old=set(bpy.data.objects); globals()[n](); e=empty((x,1.2,z),(0,ry,0),k); [setattr(o,'parent',e) for o in set(bpy.data.objects)-old-{e} if o.parent is None]
    cam()
# ---- 普通招聘: people behind the counter of a stall, a striped awning over them
def hire():
    stage(('#C98A5A','#FFF6E8',.74)); wall=clay('#FBD98A',.6); box((30,.3,12),(0,3.2,2),wall); lights(1.0); floor(clay('#EDB24C',.45))
    for i in range(-9,10): box((.07,.1,12),(i*1.55,3.02,2),clay('#E9B650',.6),r=.02)
    a,b=clay('#E8502C',.55),clay('#FFF7E6',.55); n=22
    for i in range(n):
        x0=-10+i*20/n+1.4; me=tube([V((x0,2.6,3.55)),V((x0,1.5,3.15)),V((x0,.55,2.66)),V((x0,.42,2.45))],[.46]*4,10,.12,True,8); put(me,a if i%2 else b); put(ball((x0,.4,2.42),(.455,.09,.3)),a if i%2 else b)
    put(tube([V((-10,.5,2.72)),V((13,.5,2.72))],.07,10),gold())
    for g,i,x,y,k,yaw in ((0,8,-1.7,.55,.92,8),(1,2,.55,.2,1.02,4),(2,5,2.95,.2,1.04,-3),(1,9,5.2,.55,.94,-9)): someone(i,g,(x,y,.48),k,yaw)
    w=wood('#B87434','#9A5A24',.9); box((24,1.2,1.1),(1.4,-.75,-1.45),w,r=.05); box((24.4,1.5,.16),(1.4,-.75,-.86),clay('#F6CF7C',.4),r=.05); put(tube([V((-11,-1.51,-.86)),V((14,-1.51,-.86))],.05,10),gold())
    for x in (-3.4,1.75,6.9): slab(circle(.36),.08,gold(),(x,-1.4,-1.4),r=.03)
    w_=clay('#FFF8E8',.4)
    for g,x in ((0,-3.0),(1,-.75),(2,1.7),(1,4.1)): word('DCBA'[g],(x,-1.1,-.72),1.35,mat(GC[g],.3,coat=.6,bump=0),w_)
    for x in (-5.2,8.2): lantern(x,.7,1.5,.72)
    cam(z=.25)
# ---- 高级招聘: a red stage, gold arch, three of the best on their stands, light from above
def fine():
    stage(('#7A2A20','#FFEBD2',.72)); red,dk=clay('#E4532A',.6),clay('#CC3F1E',.6); burst((1.5,.4),17,28,red,dk); g=gold(); ringwall((1.5,.2),3.25,.16,g); ringwall((1.5,.2),2.9,.05,g); floor(clay('#B9331A',.3)); lights(1.05,'#FFEFD4','#FFB060')
    vel=mat('#B4231A',.6,sss=.1,bump=.02)
    for s,x0,x1 in ((-1,-9.5,-5.7),(1,7.6,11)):
        bm=bmesh.new(); rows=[]; N=90
        for z in (5,3,1,-.4,-1.7): t=(z+1.7)/6.7; rows.append([bm.verts.new((lerp(x0,x1,j/N)+(0 if (j==0)==(s<0) else 0)+s*-.9*(1-t)*(j/N if s<0 else 1-j/N)*0,1.6+.2*sin(j*.62),z)) for j in range(N+1)])
        for p,q in zip(rows,rows[1:]):
            for j in range(N): bm.faces.new((p[j],p[j+1],q[j+1],q[j]))
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); put(mesh_of(bm),vel)
        x=x1 if s<0 else x0; put(tube([V((x,1.35,5)),V((x,1.35,-1.7))],.07,20),g)
    podium(1.5,.3,-1.75,2.0,.95,clay('#D8431F',.4),g)
    for x in (-1.7,4.7): podium(x,.7,-1.75,1.5,.55,clay('#D8431F',.4),g)
    someone(1,4,(-1.75,.75,.62),.98,9); someone(4,4,(1.5,.1,.98),1.12,0); someone(9,4,(4.8,.75,.62),.98,-9)
    e=mat('#FFF7E6',.3,coat=.6,bump=0); s4=mat('#FFB01E',.2,.5,coat=.8,bump=0)
    for x,y,z,k in ((-3.1,-.75,-1.05,1.5),(3.05,-1.75,-.75,1.75),(6.5,-.75,-1.05,1.5)): word('S',(x,y,z),k,s4,e)
    coins(46,(-4.6,-.2,-1.75),1.3,.34,5,.8); coins(46,(7.6,-.3,-1.75),1.3,.34,6,.8)
    for x in (-1.75,1.5,4.8):
        l=bpy.data.lights.new('s','SPOT'); l.energy=900; l.spot_size=rad(34); l.spot_blend=.7; l.color=lin('#FFE7B8')[:3]; l.shadow_soft_size=.4; o=bpy.data.objects.new('s',l); bpy.context.scene.collection.objects.link(o); o.location=(x*1.3-.4,-4,9); look_at(o,V((x,.2,.4)))
    cam(z=.25)
GC=['#98A0AE','#3DA97B','#3F87D9','#9163DB']; JK='/tmp/claude-0/s/131350770848/scratchpad/kit/dr/%s.png'
for n in A[4:]: globals()[n](); done(f'{OUT}/{n}.png'); print('DONE',n,flush=True)
