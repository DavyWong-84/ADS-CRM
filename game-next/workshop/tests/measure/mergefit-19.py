# python3 -I mergefit-19.py [write] <found files>: spreads what was found for a sample of stages over all hundred (same kind of stage, between its neighbours), as so much of the old numbers
import json,re,sys,math,subprocess
R='/tmp/claude-0/s/131350770848/scratchpad/next/'
old=[0.849,0.86,1.69,1.32,1.62,1.18,1.4,1.84,1.24,1.95,1.12,1.33,2.11,1.65,2.71,1.5,1.77,2.54,1.64,2.77,1.74,1.8,3.14,2.11,3.92,2.06,2.27,3.86,2.3,3.4,2.53,2.59,4.7,2.71,4.79,2.99,3.23,5.56,3.28,4.03,3.31,3.53,6.24,4.16,6.55,3.79,4.21,6.64,3.93,5,3.94,4.04,7.03,4.45,8.03,4.18,4.87,7.6,4.31,5.36,4.66,4.43,8.05,5.56,8.71,4.54,5.6,8.12,4.55,5.76,5.05,4.53,8.07,5.58,9.02,4.53,5.53,8.24,4.59,5.79,5.46,4.73,8.7,5.47,8.71,4.99,5.46,9.26,5.22,6.1,5.46,5.44,9.65,5.46,8.65,5.68,5.46,9.76,5.82,6.45]
kinds=dict(plain=[1,2,11,21,31,41,51,61,71,81,91],thick=[3]+list(range(8,100,5)),quick=[4,7]+[a for b in range(10,100,10) for a in (b+4,b+7)],small=list(range(5,100,10)),big=list(range(10,101,10)))
kind={n:k for k,l in kinds.items() for n in l}
found={}
F=[a for a in sys.argv[1:] if a!='write']
for line in [l for f in F for l in open(f)]:
    if line.startswith('{'):
        o=json.loads(line); found[o['stage']]=o       # later lines win
src=open(R+'game/src/game/guard-data.js').read(); oldrate=[float(x) for x in re.search(r'  rate: \[([^\]]*)\]',subprocess.run(['git','-C',R,'show','HEAD:game/src/game/guard-data.js'],capture_output=True,text=True).stdout)[1].split(',')]
def ratio(n,key='tough',old=old):
    k=kind.get(n,'many'); pts=sorted((m,math.log(o[key]/old[m-1])) for m,o in found.items() if kind.get(m,'many')==k)
    # the same kind of stage nearby says something too: one alone is off by a quarter
    if key=='tough' and n>10: raw=pts; W=lambda d: math.exp(-(d/8)**2); pts=[(m,sum(W(m-j)*v for j,v in raw)/sum(W(m-j) for j,_ in raw)) if m>10 else (m,u) for m,u in raw]
    if n<=pts[0][0]: return pts[0][1]
    for (a,u),(b,v) in zip(pts,pts[1:]):
        if a<=n<=b: return u+(v-u)*(n-a)/(b-a)
    return pts[-1][1]
new=[round(found[n]['tough'],2) if n<=10 and n in found else float('%.3g'%(old[n-1]*math.exp(ratio(n)))) for n in range(1,101)]
rate=[float('%.3g'%(oldrate[n-1]*math.exp(ratio(n,'rate',oldrate)))) for n in range(1,101)]
if __name__=='__main__':
    for n,o in sorted(found.items()): print(n,kind.get(n,'many'),'old',old[n-1],'new',o['tough'],'x',round(o['tough']/old[n-1],2),'won',round(o['won'],2),'goal',round(o['goal'],2),'rate',o['rate'])
    print(new)
    if 'write' in sys.argv:
        f=R+'game/src/game/guard-data.js'; s=open(f).read(); s,k=re.subn(r'  tough: \[[^\]]*\]','  tough: ['+', '.join(f'{x:g}' for x in new)+']',s); assert k==1; s,k=re.subn(r'  rate: \[[^\]]*\]','  rate: ['+', '.join(f'{x:g}' for x in rate)+']',s); assert k==1
        out=subprocess.run(['node',R+'game/tools/guardfit.cjs','table'],input='\n'.join(json.dumps(o) for o in found.values()),capture_output=True,text=True).stdout
        for key in ('power','rep','crowd'):
            line=re.search(r'  '+key+r': \[[^\]]*\]',out)[0]; s,k=re.subn(r'  '+key+r': \[[^\]]*\]',line,s); assert k==1,key
        open(f,'w').write(s)
