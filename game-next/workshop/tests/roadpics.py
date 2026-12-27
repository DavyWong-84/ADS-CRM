# the pictures of the level page: key/fin/road (finished) or key/stt (test) -> assets/road
import os; from PIL import Image
K='/tmp/claude-0/s/131350770848/scratchpad/key/'; T='/tmp/claude-0/s/131350770848/scratchpad/next/game/assets/road/'; os.makedirs(T,exist_ok=True); left=0; total=0
NAMES={**{v:(900,1600,80) for v in ('hawker','kopitiam','daichow','restaurant')},**{'stall-'+v:(660,660,84) for v in ('hawker','kopitiam','daichow','restaurant')},**{'hero-'+w:(660,660,86) for w in ('chen','lin','mei','hui')},'plate-gold':(300,200,86),'plate-dull':(300,200,86)}
for n,(w,h,q) in NAMES.items():
    p=K+'fin/road/'+n+'.png'
    if not os.path.exists(p): p=K+'stt/'+n+'.png'; left+=1; print('test:',n,end='  ')
    if not os.path.exists(p): print('MISSING',n); continue
    im=Image.open(p).convert('RGB' if h==1600 else 'RGBA')
    if im.size!=(w,h): im=im.resize((w,h),Image.LANCZOS)
    im.save(T+n+'.webp',quality=q,method=6); total+=os.path.getsize(T+n+'.webp')
print('\nstill test pictures:',left,'total',total//1024,'KB')
