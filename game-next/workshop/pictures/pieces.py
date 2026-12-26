# What stands on the streets of the level page, seen from the same height as they are. python pieces.py <outdir> <scale> <samples> name …
#  stall-<venue>   the shop's stall on its round red platform      hero-<who>   the 头家 cooking, to stand at its right
#  plate-gold | plate-dull                                          a stop that has been passed / that is still to come
import sys; _src=open('/tmp/claude-0/s/131350770848/scratchpad/key/scenes.py',encoding='utf-8').read(); exec(_src[:_src.index("for n in sys.argv[4:]:")])
EL=39; Z=-3.45; MID=(1.0,-.7,.55); TALL=13.2; SIZE=(660,660)
def podium(r=4.7,c=(1.0,-.7)):
    red=mat('#D9382F',.3,coat=.6); gold=mat('#F0B53A',.25,.6); cream=clay('#FFE7BE',.6); M=Matrix.Translation((c[0],c[1],Z))
    put(lathe([(.02,-.5),(r,-.5),(r+.05,-.44),(r+.05,-.12),(r-.06,-.03),(r-.25,0),(.02,0)],M,n=120),gold); put(lathe([(r-.42,.0),(r-.42,.05),(.02,.05)],M,n=120),red); put(lathe([(r-.8,.02),(r-.8,.065),(r-.88,.065),(r-.88,.02)],M,n=120),gold); put(lathe([(r-.89,.03),(r-.9,.075),(.02,.075)],M,n=120),red)
def shot(size=SIZE,mid=MID,tall=TALL): 
    r=bpy.context.scene.render; r.resolution_x=int(size[0]*SC); r.resolution_y=int(size[1]*SC); camera(mid,60,EL,0,tall)
def cookpose(who):
    fresh(*SIZE,SA,('#A98490','#FFF6EC',.7),True,SC); area((-4.2,-9,7),(3.4,-2,-.5),3.4,900,'#FFEFD8'); area((8,-7,2),(3.4,-2,-1),4.5,300,'#FFDCC8'); area((6,4,5),(3.4,-2,0),2.8,560,'#FFB48C'); lamp((1.2,-2.2,1.0),60,'#FF9A40',.5)
    HERO[who]['mood']={2:('shut' if who in('chen','mei') else 'round','open')}; k=1.18
    # a little back on the heels: the face is seen from up here
    e=empty((3.55,-2.6,Z+4.31*k),(-13,0,-24),k)
    P={'L':[(-1.25,-.62,-1.85),(-1.55,-1.05,-1.15)],'R':[(1.4,-.1,-1.95),(1.0,-.42,-2.35)]}; person(who,P,e,True,-10,-4,-8); B=F.B
    if who=='chen': fan((-1.62,-1.22,-.72),B,(4,-22,0),1.18)
    else: turner((-1.62,-1.2,-1.0),B,(8,-32,0),1.25)
    shot()
def plate(gold):
    fresh(300,200,SA,('#B08A98','#FFF6EC',.75),True,SC); area((-3,-6,6),(0,0,0),3,260,'#FFEFD8'); area((4,-4,2),(0,0,0),3,90,'#FFDCC8')
    rim=mat('#F7BE3C',.25,.35,coat=.6) if gold else mat('#8C82B8',.45,coat=.3); face=mat('#D9382F',.32,coat=.6) if gold else mat('#5E5490',.5,coat=.3); r=1.3
    put(lathe([(.02,-.16),(r,-.16),(r+.04,-.12),(r+.04,.02),(r-.03,.08),(r-.16,.09),(r-.2,.05),(.02,.05)],n=96),rim); put(lathe([(r-.2,.045),(r-.21,.065),(.02,.065)],n=96),face); put(lathe([(r-.36,.06),(r-.37,.075),(r-.41,.075),(r-.42,.06)],n=96),rim)
    shot((300,200),(0,0,-.03),2.0)
for n in sys.argv[4:]:
    a,b=n.split('-')
    if a=='stall': (stall(2) if b=='hawker' else house(b)); podium(); game('queue'+{'hawker':'1','kopitiam':'2','daichow':'3','restaurant':'4'}[b],(-1.75,-3.1,Z+.07),0,2.55); area((-3,-9,8),(1,-2,-3),4,700,'#FFEBD0'); shot()
    elif a=='hero': cookpose(b)
    else: plate(b=='gold')
    done(os.path.join(OUT,n+'.png')); print('DONE',n,flush=True)
