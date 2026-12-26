import sys
from PIL import Image
d=sys.argv[1]; S=int(sys.argv[2]); ids=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else range(12)
src=open('sheet.py').read().split("if __name__")[0]; sys.argv=['x',d,'0','4']; exec(src)
o=Image.new('RGB',(4*(S+8),-(-len(ids)//4)*(S+8)))
for n,i in enumerate(ids):
    c=card(4,S); im=bust(f'{d}/{i}-4.png').resize((S,S),Image.LANCZOS); c.paste(im,(0,0),im); o.paste(c,(n%4*(S+8),n//4*(S+8)))
o.save(f'{d}/gods.jpg',quality=92)
