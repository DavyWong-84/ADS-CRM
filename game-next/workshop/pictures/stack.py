# stack.py <out> <cols> <w> <dir> a+b+c …   puts pictures of the common frame on top of each other
import sys; from PIL import Image
out,c,w,d=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].split(','); T=sys.argv[5:]; h=w*6//7; S=Image.new('RGB',(c*w,-(-len(T)//c)*h),'#B9AFC0')
import os
def get(n):
    for x in d:
        if os.path.exists(f'{x}/{n}.png'): return Image.open(f'{x}/{n}.png').convert('RGBA').resize((w,h),Image.LANCZOS)
    print('no',n); return Image.new('RGBA',(w,h))
for i,t in enumerate(T):
    im=Image.new('RGBA',(w,h))
    for n in t.split('+'): im=Image.alpha_composite(im,get(n))
    S.paste(im,(i%c*w,i//c*h),im)
S.save(out,quality=88)
