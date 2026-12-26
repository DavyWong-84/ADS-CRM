import sys; from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(f).convert('RGBA') for f in sys.argv[4:]]; hs=max(int(i.height*w/i.width) for i in ims); rows=-(-len(ims)//cols); S=Image.new('RGB',(cols*w,rows*hs),'#241640')
for k,i in enumerate(ims): i=i.resize((w,int(i.height*w/i.width)),Image.LANCZOS); S.paste(i,(k%cols*w,k//cols*hs),i)
S.save(out,quality=90)
