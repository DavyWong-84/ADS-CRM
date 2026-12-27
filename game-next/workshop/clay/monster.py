# 订单怪: orders that walk up to the shop. monster.py <bag|hurry|gold|tiffin|small> <out.png> <samples> <ppu> [turn]
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); ARGS=sys.argv[:]; __name__='page'
exec(open(os.path.join(HERE,'clay.py'),encoding='utf-8').read().replace("os.path.abspath(__file__)","os.path.join(HERE,'clay.py')"))
kind,out,samples,ppu=ARGS[1],ARGS[2],int(ARGS[3]),int(ARGS[4]); turn=float(ARGS[5]) if len(ARGS)>5 else 16; scene(samples,ppu); B=F.H
def sbox(rows,n=72,e=5.,zig=0):
    """a soft box: rows of (half width, half depth, z)"""
    bm=bmesh.new(); L=[]
    for k,(w,d,z) in enumerate(rows):
        ring=[]
        for i in range(n):
            a=2*pi*i/n; c,s=cos(a),sin(a); r=(abs(c)**e+abs(s)**e)**(-1/e); x=w*r*c
            up=zig*(abs(((x/w*3.5)%1)-.5)*2-.5) if zig and k>=len(rows)-1 else 0
            ring.append(bm.verts.new((x,d*r*s,z+up)))
        L.append(ring)
    for a,b in zip(L,L[1:]):
        for j in range(n): bm.faces.new((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); return mesh_of(bm)
WHITE,INK=clay('#FFFDF6',.25),clay('#2B1B1B',.25)
def eyes(y,z,gap=.38,r=.29,brow='#5A3418',angry=1,look=(0,0)):
    for s in (-1,1):
        put(ball((s*gap,y,z),(r,r*.62,r*1.06)),WHITE,B); px=s*gap-s*.06+look[0]; put(ball((px,y-r*.5,z-.02+look[1]),(r*.5,r*.22,r*.56)),INK,B); put(ball((px-.06,y-r*.7,z+.09+look[1]),(.055,.03,.055)),WHITE,B)
        put(tube([(s*(gap-.3),y-r*.5,z+r*(.72 if angry else 1.15)),(s*gap,y-r*.62,z+r*1.02+.03),(s*(gap+.3),y-r*.42,z+r*(1.5 if angry else 1.1))],[.06,.085,.055],16),clay(brow,.5),B)
def mouth(y,z,w=.46,h=.3,teeth=4):
    put(ball((0,y,z),(w,.12,h)),clay('#5E1420',.4),B); put(ball((0,y-.05,z-h*.5),(w*.6,.1,h*.42)),clay('#F0697A',.4),B)
    for i in range(teeth):
        x=lerp(-w*.62,w*.62,i/(teeth-1)); me=lathe([(.001,-.17),(.05,-.09),(.085,.02),(.085,.06)],Matrix.Translation(V((x,y-.09,z+h*.62-abs(x)*.12))),16); put(me,WHITE,B)
def limb(pts,c,r=.12): put(tube(pts,r,18),clay(c,.55),B)
def shoe(x,y,z,c,tilt=0): put(ball((x,y-.1,z),(.24,.34,.17),(tilt,0,0)),clay(c,.45),B)
if kind in ('bag','hurry','gold'):
    skin,dark,shoec=dict(bag=('#D49A5B','#A86C34','#D8432E'),hurry=('#E5482F','#A82A1C','#FFC63A'),gold=('#F6BE3E','#C98812','#8C2F4E'))[kind]
    m=clay(skin,.6) if kind!='gold' else mat(skin,.32,.45,coat=.4,bump=.04)
    put(sbox([(.9,.6,-1.2),(1.0,.7,-1.12),(1.04,.74,-.7),(1.03,.73,.3),(1.0,.6,.72),(.98,.32,.98),(.97,.15,1.12)]),m,B)
    put(sbox([(.99,.17,1.04),(1.01,.17,1.2),(1.0,.13,1.42)],zig=.2),clay(dark,.6) if kind!='gold' else mat(dark,.35,.4,bump=.04),B,flat=False)
    for s in (-1,1): put(tube([(s*.99,-.5,-1.0),(s*1.03,-.5,-.2),(s*.99,-.42,.62)],.02,12),clay(dark),B)
    eyes(-.7,.2); mouth(-.72,-.52)
    if kind=='hurry':
        for x,h,c in ((-.3,.62,'#FF9A2E'),(.05,.95,'#FFB52E'),(.38,.6,'#FF9A2E')): put(tube([(x,0,1.25),(x+.08,0,1.25+h*.5),(x-.1,0,1.3+h)],[.24,.2,.02],16),clay(c,.4),B)
        limb([(-1.0,-.1,.0),(-1.45,-.35,-.1),(-1.4,-.8,.25)],skin); limb([(1.0,-.1,.0),(1.5,.2,-.15),(1.62,.5,.15)],skin)
        limb([(-.45,-.1,-1.1),(-.5,-.55,-1.4)],dark,.13); shoe(-.5,-.62,-1.5,shoec,20); limb([(.45,.1,-1.1),(.6,.5,-1.35)],dark,.13); shoe(.62,.6,-1.3,shoec,-45)
    else:
        limb([(-1.0,-.1,-.05),(-1.42,-.25,.1),(-1.5,-.35,.58)],skin); limb([(1.0,-.1,-.05),(1.42,-.25,.1),(1.5,-.35,.58)],skin)
        for s in (-1,1): put(ball((s*1.51,-.37,.68),.17),m,B); limb([(s*.45,0,-1.1),(s*.47,-.05,-1.45)],dark,.13); shoe(s*.48,-.1,-1.58,shoec)
    if kind=='gold':
        for i in range(5):
            a=rad(-90+(i-2)*36); put(ball((.55*cos(a)*1.0,.2*sin(a)-.02,1.78+.05*(2-abs(i-2))),.075),RUBY(),B)
        put(lathe([(.56,1.42),(.6,1.46),(.6,1.56)],Matrix.Diagonal((1,.4,1,1)),64),GOLD(),B)
        for i in range(-2,3): put(tube([(i*.24,-.2 if abs(i)<2 else -.08,1.5),(i*.27,-.2 if abs(i)<2 else -.08,1.74)],[.12,.02],10),GOLD(),B)
else:   # a tiffin carrier: three enamel tins and a handle, a big order
    tins=(('#3F6FB5','#F8EBD2'),('#F3E3C0','#3F6FB5')) if kind=='small' else (('#2E8C74','#F8EBD2'),('#F3E3C0','#D8432E'),('#D8432E','#F8EBD2')); z=-1.25; arm=tins[0][0]
    for k,(c,rim) in enumerate(tins):
        put(lathe([(1.02,z),(1.16,z+.05),(1.2,z+.4),(1.18,z+.76),(1.1,z+.8)],Matrix(),72),mat(c,.25,coat=.6,bump=.03),B); put(torus((0,0,z+.79),1.13,.06,n=72),clay(rim,.35),B); z+=.84
    put(lathe([(1.12,z-.04),(1.0,z+.14),(.55,z+.3),(.01,z+.34)],Matrix(),72),mat('#F3E3C0',.25,coat=.6,bump=.03),B); put(ball((0,0,z+.42),.14),GOLD(),B)
    steel=mat('#D9D4CC',.28,.8,bump=.02); put(tube([(-1.27,0,-1.2),(-1.3,0,.4),(-1.27,0,z+.2),(-.7,0,z+.72),(0,0,z+.82),(.7,0,z+.72),(1.27,0,z+.2),(1.3,0,.4),(1.27,0,-1.2)],.085,60),steel,B)
    eyes(-1.12,.02,.42,.33); mouth(-1.12,-.76,.56,.3,5)
    for s in (-1,1): limb([(s*1.25,-.1,-.2),(s*1.62,-.4,-.05),(s*1.6,-.55,.4)],arm,.14); put(ball((s*1.6,-.57,.52),.19),clay(arm),B); limb([(s*.5,0,-1.2),(s*.52,-.05,-1.5)],'#7A2A1E',.15); shoe(s*.54,-.15,-1.62,'#4A3A34')
B.rotation_euler=Euler((rad(10 if kind=='hurry' else 3),rad(-7 if kind=='hurry' else 0),rad(turn)),'XYZ'); B.location=(0,0,-.05 if kind!='tiffin' else -.1)
if kind=='tiffin': B.scale=(.9,.9,.9)
bpy.context.scene.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
