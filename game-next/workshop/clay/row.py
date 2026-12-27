# Figures side by side on a street colour. python row.py out.jpg height files…
import sys; from PIL import Image
out,h=sys.argv[1],int(sys.argv[2]); L=[Image.open(f).convert('RGBA') for f in sys.argv[3:]]; L=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in L]
o=Image.new('RGB',(sum(i.width for i in L),h),'#EBD9C2'); x=0
for i in L: o.paste(i,(x,0),i); x+=i.width
o.save(out,quality=92)
