# one page of 阿嬷's old recipe book: curled brown paper, a bowl drawn on it, a red seal. recipepage.py <out.png> <samples> <ppu>
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__)); ARGS=sys.argv[:]; __name__='page'
exec(open(os.path.join(HERE,'clay.py'),encoding='utf-8').read().replace("os.path.abspath(__file__)","os.path.join(HERE,'clay.py')"))
def wave(x,z): return -.10*cos(x*1.5)+(.42*max(0,z-1.05)**1.5 if z>1.05 else 0)-(.55*max(0,-1.0-z)**1.4 if z<-1.0 else 0)
def on(x,z,l=0): return V((x,wave(x,z)-l,z))
def sheet(poly,l,t): return patch(poly,l,t,on)
def rr(w,h,r,cz=0,n=6):
    P=[]
    for sx,sz,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1): a=rad(a0+90*i/n); P.append((sx*(w-r)+r*cos(a),cz+sz*(h-r)+r*sin(a)))
    return P
out,samples,ppu=ARGS[1],int(ARGS[2]),int(ARGS[3]); scene(samples,ppu); B=F.H
def dense(P,k=5): return [(lerp(a[0],b[0],i/k),lerp(a[1],b[1],i/k)) for a,b in zip(P,P[1:]+P[:1]) for i in range(k)]
put(sheet(dense(rr(1.12,1.42,.14)),0,.12),clay('#E8B96A',.7),B)
put(sheet(dense(rr(.98,1.26,.1)),.05,.08),clay('#FFE7B3',.7),B)
ink=clay('#8A4B22',.6)
bowl=[on(-.62,.32,.09),on(-.5,-.02,.1),on(-.2,-.2,.1),on(.2,-.2,.1),on(.5,-.02,.1),on(.62,.32,.09)]
put(sheet(dense([(-.64,.34),(-.52,.0),(-.24,-.2),(.24,-.2),(.52,.0),(.64,.34)][::-1]),.13,.1),clay('#D8432E',.45),B); put(tube([on(-.7,.36,.15),on(.7,.36,.15)],.065,16),clay('#FFF6E4',.4),B); put(tube([on(-.2,-.27,.12),on(.2,-.27,.12)],.06,10),clay('#FFF6E4',.4),B)
for x in (-.3,0,.3): put(tube([on(x,.56,.1),on(x-.07,.7,.1),on(x+.07,.84,.1),on(x,.98,.1)],.042,14),ink,B)
for z,a,b in ((-.55,-.66,.62),(-.78,-.66,.3)): put(tube([on(a,z,.08),on(b,z,.08)],.045,14),ink,B)
put(sheet(dense(rr(.17,.17,.05,-.86)),.13,.1),clay('#C8281E',.4),B)
for o in list(B.children): pass
seal=[o for o in B.children][-1]; seal.location=(.62,-.05,-.06)
B.rotation_euler=Euler((rad(-6),rad(9),rad(16)),'YXZ'); B.location=(0,0,.1)
bpy.context.scene.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
