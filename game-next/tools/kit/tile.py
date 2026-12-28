# the wall behind the pages: a tile in low relief (a rosette, corners that make a second one), lit from above; repeats on every side
import numpy as np, io, base64, json
from PIL import Image
D='/tmp/claude-0/s/131350770848/scratchpad/kit/'; N=96; K=3; Q=2; n=N*K*Q
y,x=np.mgrid[0:n,0:n]/n-.5+.5/n
def ros(x,y,R,p,sharp=1.0):
    r=np.hypot(x,y); a=np.arctan2(y,x); edge=R*(.62+.38*np.abs(np.cos(a*p/2))**sharp); return edge-r        # >0 inside
def rim(d,w): return np.clip(1-np.abs(d)/w,0,1)
def cush(d,w): e=np.clip(d/w,0,1); return np.sqrt(np.clip(1-(1-e)**2,0,1))
c=ros(x,y,.34,8); h=cush(c,.05)*.55+cush(ros(x,y,.17,8,.7),.04)*.5-cush(.055-np.hypot(x,y),.03)*.35+cush(.034-np.hypot(x,y),.03)*.5
for sx in (-.5,.5):
    for sy in (-.5,.5): X,Y=x-sx,y-sy; h+=cush(ros(X,Y,.2,4,.8),.04)*.5+rim(np.hypot(X,Y)-.27,.012)*.35
h+=rim(np.maximum(abs(x),abs(y))-.5,.008)*-.5
import math
from PIL import ImageFilter
hh=np.tile(h,(3,3)); k=np.exp(-np.linspace(-2.2,2.2,13)**2); k/=k.sum()
for ax in (0,1): hh=np.apply_along_axis(lambda v:np.convolve(v,k,'same'),ax,hh)
gy,gx=np.gradient(hh); gy=gy[n:2*n,n:2*n]; gx=gx[n:2*n,n:2*n]; s=(-gy*-1*.9+gx*-1*.35)
light=np.clip(-(gy*.95+gx*.4)*15,-1,1)          # a slope that looks up is light
base=np.array([245,240,230.]); im=np.zeros((n,n,3))
up=np.clip(light,0,1)[...,None]; dn=np.clip(-light,0,1)[...,None]; im=base+(np.array([255,254,250.])-base)*up*.85+(np.array([205,186,150.])-base)*dn*.42
im=Image.fromarray(np.clip(im,0,255).astype('uint8')).resize((N*K,N*K),Image.LANCZOS); b=io.BytesIO(); im.save(b,'WEBP',quality=80,method=6); print(len(b.getvalue())); im.save(D+'fin/wall.png'); open(D+'wall.b64','w').write('data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())
o=Image.new('RGB',(N*K*4,N*K*3)); [o.paste(im,(i*N*K,j*N*K)) for i in range(4) for j in range(3)]; o.save(D+'wall4.png')
