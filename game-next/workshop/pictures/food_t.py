import sys; exec(open('world.py').read())
def one(out,scale=1,samples=48):
    fresh(512,512,samples,('#B8A59A','#FFFFFF',.7),True,scale); area((-3,-3.5,6),(0,0,0),3,420,'#FFF3E0'); area((4,2,4),(0,0,0),3,200,'#FFE2C4'); area((0,-5,1.5),(0,0,.3),3,60)
    put(lathe([(.02,-.1),(.9,-.1),(1.25,.0),(1.62,.2),(1.66,.24),(1.6,.27),(1.2,.08),(.9,.0),(.02,0)],n=80),mat('#FFFDF7',.12,coat=1,bump=0),None); put(torus((0,0,.245),1.62,.05),mat('#2A57D8',.12,coat=1,bump=0),None)
    ckt((0,0,.05),1.28,.42,None,2,60); camera((0,0,.12),14,52,0,3.65); done(out)
one('t-ckt.png',.8,32)
