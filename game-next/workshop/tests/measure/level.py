# python3 level.py <rounds> <first seed>: four half years at a time (both players, two seeds), then each stage as much easier or harder as tries were needed there against what the plan allows
import json,re,subprocess,sys,math,os,shutil
S='/tmp/claude-0/s/131350770848/scratchpad/'; G=S+'next/game/'; F=S+'fitc/'
PLAN=[(1,1),(6,8),(9,14),(12,21),(15,30),(21,45),(26,60),(31,75),(35,90),(40,105),(44,120),(50,150),(55,180),(64,250)]
def days(n):
    for (a,u),(b,v) in zip(PLAN,PLAN[1:]):
        if a<=n<=b: return (v-u)/(b-a)
rounds,seed=int(sys.argv[1]),int(sys.argv[2])
for k in range(rounds):
    jobs=[]
    d=F+f'run_lv{k}'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d)
    for x in ('src','tools'): shutil.copytree(G+x,d+'/'+x)
    if os.path.exists(G+'package.json'): shutil.copy(G+'package.json',d)
    for who in ('full','free'):
        for s in (seed+2*k,seed+2*k+1): jobs.append((who,s,subprocess.Popen(['node','tools/freeplayer.cjs','1','183',str(s),'json','-',who],cwd=d,stdout=open(f'{d}/{who}{s}.json','w'),stderr=subprocess.DEVNULL)))
    tries={}; say=[]
    for who,s,p in jobs:
        p.wait(); o=json.load(open(f'{d}/{who}{s}.json')); n={}; won=set()
        for g in o['got']:
            n[g['stage']]=n.get(g['stage'],0)+1
            if g['won']: won.add(g['stage'])
        by={r['day']:r['stage'] for r in o['rows']}; say.append(f"{who}{s} "+' '.join(str(by.get(x)) for x in (14,21,30,45,60,75,90,105,120,150,180))+' | most tries '+' '.join(f'{a}:{b}' for a,b in sorted(n.items(),key=lambda t:-t[1])[:7]))
        for st,c in n.items():
            if st not in won and c<8: continue      # not long enough there to say anything
            tries.setdefault(st,[]).append((math.log(c/((days(st) or 6)*(5 if who=='full' else 3*2.2)))+.58,1 if who=='full' else .5))
    step=.13/(1+.3*k); src=open(G+'src/game/guard-data.js',encoding='utf8').read(); t=re.search(r'  tough: \[([^\]]*)\]',src); v=[float(x) for x in t[1].split(',')]; adj={}
    for st,l in tries.items():
        if st>8: adj[st]=max(-.3,min(.2,-step*sum(a*w for a,w in l)/sum(w for _,w in l)))
    top=max(adj); tail=sum(adj.get(n,0) for n in range(top-11,top+1))/12
    w=[float('%.3g'%(x*math.exp(adj.get(i+1,tail if i+1>top else 0)))) for i,x in enumerate(v)]
    src=src.replace(t[0],'  tough: ['+', '.join(f'{x:g}' for x in w)+']'); open(G+'src/game/guard-data.js','w',encoding='utf8').write(src)
    print(f'round {k}\n '+'\n '.join(say)+'\n  '+' '.join(f'{a}:{math.exp(b):.2f}' for a,b in sorted(adj.items()))+f' tail {math.exp(tail):.2f}',flush=True)
print('DONE',flush=True)
