s=open('hall.py').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
r("G=0.0; H=5.2;","""_diner=diner
def diner(p,shirt,hair,face,k=1,skin='#F2BE94'):
    _diner(p,shirt,hair,face,k,skin); e=empty(p,(0,0,face),k); dark=clay('#2A1A18',.35)
    for s in (-1,1): put(ball((s*.19,-.5,2.46),(.06,.035,.085)),dark,e); put(ball((s*.31,-.43,2.32),(.09,.03,.055)),clay('#EE8E78',.7),e)
    put(tube([V((cos(rad(a))*.13,-.525+abs(cos(rad(a)))*.02,2.33+sin(rad(a))*.09)) for a in range(200,341,20)],.022,8),dark,e)
G=0.0; H=5.2;""")
r("shell_(-1.13,1.13,1.0,red);","shell_(-1.13,1.13,1.0,red); [shell_(x-.012,x+.012,.93,red) for x in (-1.14,1.14)];")
open('hall.py','w').write(s)
