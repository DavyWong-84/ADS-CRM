import json,re
exec(open('/tmp/claude-0/s/131350770848/scratchpad/next/changed.py').read().split("skip=lambda")[0].replace("sys.argv[1:3]","('32964144-ccfc-48a9-9209-a2eef54ac36b','/tmp/claude-0/s/131350770848/scratchpad/t')"))
new=set(json.load(open('send.json')))
there.update({p:here[p] for p in here if p in new and p.startswith('assets/') and not p.startswith(('assets/staff','assets/delivery'))})   # the pictures sent in the first half
send=[p for p in here if not p.startswith('tools/') and there.get(p)!=here[p]]; gone=[p for p in there if p not in here]
print(len(send),[p for p in send if 'staff' not in p]); print(len(gone)); print(json.dumps(sorted(gone)))
