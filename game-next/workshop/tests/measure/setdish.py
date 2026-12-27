import re,sys
f=sys.argv[1]; s=open(f).read()
for arg in sys.argv[2:]:
    d,k,v=arg.split(':'); i=s.index(f"\n  {d}: {{ name:")+1; j=s.index('\n',i); line=s[i:j]; new,n=re.subn(rf'([ {{]){k}: [\d.]+',rf'\g<1>{k}: {v}',line,count=1); assert n==1,arg; s=s[:i]+new+s[j:]
open(f,'w').write(s)
