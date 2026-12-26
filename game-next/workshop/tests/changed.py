# files of the trial that differ from what the link serves: python3 changed.py <slug> <site dir>  (the list is taken from the last list_files answer in the transcript)
import json,sys,hashlib,os,re
slug,site=sys.argv[1:3]; got=None
for line in open('/root/.claude/projects/-home-user-ADS-CRM/f0806aab-12a4-5f45-a9ca-0ede5febf910.jsonl',encoding='utf-8'):
    if slug not in line or 'sha256' not in line: continue
    def walk(o):
        global got
        if isinstance(o,str) and '"files":[' in o and slug in o:
            try: got=json.loads(o)
            except Exception: pass
        elif isinstance(o,dict): [walk(v) for v in o.values()]
        elif isinstance(o,list): [walk(v) for v in o]
    walk(json.loads(line))
there={f['path']:f['sha256'] for f in got['files']}; here={}
for d,_,fs in os.walk(site):
    for f in fs: p=os.path.join(d,f); here[os.path.relpath(p,site)]=hashlib.sha256(open(p,'rb').read()).hexdigest()
skip=lambda p:p.startswith(('tools/','dev/','shots/'))
send=sorted(p for p in here if not skip(p) and there.get(p)!=here[p]); gone=sorted(p for p in there if p not in here)
print(got['version'],'send',len(send),'KB',sum(os.path.getsize(os.path.join(site,p)) for p in send)//1024,'gone',gone); json.dump(send,open('/tmp/claude-0/s/131350770848/scratchpad/next/send.json','w'))
print(' '.join(p for p in send if not p.startswith('assets/')))
