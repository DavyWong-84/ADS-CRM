# The counters staff stand behind on the page 看店. python bars.py <outdir> <scale> <samples> bar-<venue> …
import sys
_s=open('/tmp/claude-0/s/131350770848/scratchpad/key/scenes.py',encoding='utf-8').read(); _s=_s[:_s.index("for n in sys.argv[4:]:")]
CAM="camera((0,0,.78),26,13,0,3.05)"
def swap(a,b,n=None):
    global _s
    assert _s.count(a)>=1,a; _s=_s.replace(a,b)
swap("        for s in (-1,1):\n            if sq:","        for s in ():\n            if sq:"); swap("wd,.12); n=22","wd,.12); n=0"); swap("camera((0,0,1.05),26,7,0,8.0)",CAM); swap("fresh(1000,1000,SA,","fresh(1240,560,SA,"); swap("n=17; w=6.7/n","n=17; w=6.7/n; n=0")
swap("box((6.7,.1,.16),(0,-1.86,4.62),wd,e,.03);","None;"); swap("box((6.6,.3,.3),(0,-1.2,4.62),lac,e,.06); box((6.6,.32,.07),(0,-1.2,4.5),gold,e,.02);","None;"); swap("box((W,.1,1.5),(0,1.15,.75),st,e,.05)","None")
swap("e=empty((0,0,0)); W=5.4; gold","e=empty((0,0,0)); W=7.6; gold"); swap("for i in range(9):\n            for j in range(4): box((.5,.07,.5),((i-4)*.54","for i in range(13):\n            for j in range(4): box((.5,.07,.5),((i-6)*.54"); swap("#B4541C","#8A3512")
exec(_s); awn=board=bulb=lantern=lambda *a,**k:None
def hawker():
    fresh(1240,560,SA,('#C99A90','#FFF0E0',.6),True,SC); st=STEEL(); dark=mat('#2A2629',.42,.5,bump=.02); e=empty((0,0,0)); W=7.6
    box((W,2.5,.2),(0,0,0),st,e,.07); box((W,.12,.6),(0,-1.2,-.35),st,e,.05)
    for i in range(12): box((.62,.05,.34),(-3.575+i*.65,-1.28,-.36),clay('#DE2F27' if i%2 else '#FFF4E2',.5),e,.05)
    ring_at(-1.45,-.05,.1,1.12,e,dark,18,.5); w=wok((-1.45,-.05,.62+.66),1.12,e,(-1,.15,.12)); ckt((-1.45,-.08,1.2),.86,.42,e,2,60)
    # a dish that is ready, more plates, the two bottles
    put(lathe([(.02,0),(.55,0),(.86,.12),(.9,.17),(.84,.17),(.5,.06),(.02,.06)],Matrix.Translation((1.05,-.5,.11))),clay('#FFFDF5',.25),e); ckt((1.05,-.5,.24),.6,.34,e,7,44,((-.1,.2,30),(.25,-.2,160)))
    for i in range(5): put(lathe([(.02,0),(.4,0),(.6,.09),(.62,.12),(.02,.09)],Matrix.Translation((2.2,.28,.1+i*.085))),clay(['#FFFDF5','#2FA58C'][i%2],.3),e)
    for x,c in ((.12,'#3A1D16'),(.46,'#E23A2C')): put(lathe([(.02,0),(.17,0),(.185,.05),(.185,.62),(.1,.78),(.07,.98),(.02,1.0)],Matrix.Translation((x,.3,.11))),mat(c,.2,coat=.7),e); put(lathe([(.02,.98),(.085,.98),(.03,1.22),(.02,1.22)],Matrix.Translation((x,.3,.11))),clay('#F2B632',.4),e)
    area((-4,-8,5),(0,0,1),3,520,'#FFE6C4'); area((5,-7,1),(0,0,0),4,190,'#FFC8AC'); area((4,5,5),(0,0,1),3,380,'#FF9FB8'); eval(CAM)
for n in sys.argv[4:]:
    k=n.split('-')[1]; hawker() if k=='hawker' else house(k); done(os.path.join(OUT,n+'.png')); print('DONE',n,flush=True)
