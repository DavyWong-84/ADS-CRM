import sys
from PIL import Image
out,h,*names=sys.argv[1:]; h=int(h)
ims=[Image.open(n).convert('RGB') for n in names]; ims=[i.resize((int(i.width*h/i.height),h)) for i in ims]
o=Image.new('RGB',(sum(i.width for i in ims)+14*(len(ims)-1),h),'white'); x=0
for i in ims: o.paste(i,(x,0)); x+=i.width+14
o.save(out,quality=88)
