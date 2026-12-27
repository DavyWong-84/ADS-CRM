# Lay pictures of one frame over each other: python3 mix.py out.png bg#hex a.png b.png …
import sys; from PIL import Image
out,bg,*f=sys.argv[1:]; im=[Image.open(x).convert('RGBA') for x in f]; w,h=im[0].size; c=Image.new('RGBA',(w,h),bg)
for i in im: c.alpha_composite(i.resize((w,h)))
c.convert('RGB').save(out)
