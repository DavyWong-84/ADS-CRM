# python3 -I hard.py '<new HARD as json>': the hundred stages as much harder as the new table says against the one in tools/guardfit.cjs
import json,re,sys
R='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
between=lambda l,x: l[0][1] if x<=l[0][0] else l[-1][1] if x>=l[-1][0] else next(u+(v-u)*(x-a)/(b-a) for (a,u),(b,v) in zip(l,l[1:]) if a<=x<=b)
p=R+'tools/guardfit.cjs'; s=open(p,encoding='utf8').read(); m=re.search(r'HARD = (\[\[.*?\]\])',s); old=json.loads(m[1]); new=json.loads(sys.argv[1])
s=s.replace(m[0],'HARD = '+json.dumps(new)); open(p,'w',encoding='utf8').write(s)
q=R+'src/game/guard-data.js'; d=open(q,encoding='utf8').read(); t=re.search(r'  tough: \[([^\]]*)\]',d); v=[float(x) for x in t[1].split(',')]
w=[float('%.3g'%(x*between(new,i+1)/between(old,i+1))) for i,x in enumerate(v)]; d=d.replace(t[0],'  tough: ['+', '.join(f'{x:g}' for x in w)+']'); open(q,'w',encoding='utf8').write(d); print(w)
