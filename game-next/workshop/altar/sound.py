# The clip's sound: the game's own music and its own short effects, laid where the scene says. python3 sound.py <seconds> <out.wav>
import json,re,subprocess,sys,numpy as np
G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'; R=44100; T=float(sys.argv[1])
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(R),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
s=load(G+'assets/sound/effects.mp3'); m=load(G+'assets/sound/daichow.mp3'); js=open(G+'src/audio/sprite.js').read(); cut={k:(float(a),float(b)) for k,a,b in re.findall(r'(\w+): \[([\d.]+), ([\d.]+)\]',js.split('LOOP_CUTS')[0])}
knock=np.argmax(np.abs(s[:int(.3*R),0])>.05)/R-.1
USE=dict(roti=('toss',.5),noodle=('pour',.55),ball=('plop',.55),pop=('tap',.22),done=('coin',.2),boom=('fever',.9),win=('win',.9),cards=('levelup',.8),take=('buy',.8),boss=('angry',.9),warn=('error',.7),late=('reject',.45),help=('happy',.9),cheer=('add',.7),pot=('lid',.9))
USE['break']=('perfect',.9)
n=int(T*R); out=np.zeros((n+R*4,2),np.float32); b=np.tile(m,(int(n/len(m))+2,1))[:n]*.34; f=int(.4*R); b[:f]*=np.linspace(0,1,f)[:,None]; b[-3*f:]*=np.linspace(1,0,3*f)[:,None]; out[:n]+=b; last={}
for k,t,v in json.load(open('f/heard.json')):
    if t>=T-.2 or k not in USE: continue
    if t-last.get(k,-9)<(.16 if k=='done' else .09): continue
    last[k]=t; name,g=USE[k]; a,l=cut[name]; c=s[int((a+knock)*R):int((a+l+knock)*R)]*g*(.6+.4*v); i=int(t*R); out[i:i+len(c)]+=c
out=np.tanh(out[:n]*1.15); subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(R),'-i','-',sys.argv[2]],input=out.astype(np.float32).tobytes(),check=True); print(round(knock,3),float(np.abs(out).max()))
