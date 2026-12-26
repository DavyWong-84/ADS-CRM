import re,sys
G='/tmp/claude-0/s/131350770848/scratchpad/next/game/src/game/'
F={'hawker':'data.js','kopitiam':'data-kopitiam.js','daichow':'data-daichow.js','restaurant':'data-restaurant.js'}
rows=re.findall(r"^(\w+)-(\d+)\s+stars: \[([\d, ]+)\],\s+// now ([\d, ]+)$",open(sys.argv[1]).read(),re.M); n=0
for st,num,new,now in rows:
    f=G+F[st]; s=open(f).read(); L=s.split('\n'); num=int(num); now=now.strip()
    if num<=10:
        i=next(i for i,l in enumerate(L) if f"id: '{st}-{num}'" in l); j=next(j for j in range(i,i+8) if 'stars: [' in L[j]); assert f'stars: [{now}]' in L[j],(st,num,L[j]); L[j]=L[j].replace(f'stars: [{now}]',f'stars: [{new}]')
    else:
        hits=[i for i,l in enumerate(L) if re.search(r"^\s*\['",l) and f'[{now}]' in l]
        rowlines=[i for i,l in enumerate(L) if re.search(r"^\s*\['.*\[\d+, \d+, \d+\]\],?",l)]
        assert len(rowlines)==20,(st,len(rowlines)); i=rowlines[num-11]; assert f'[{now}]' in L[i],(st,num,L[i],now); L[i]=L[i].replace(f'[{now}]',f'[{new}]')
    open(f,'w').write('\n'.join(L)); n+=1
print(n,'levels')
