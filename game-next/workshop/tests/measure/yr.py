import json,sys,collections
S='/tmp/claude-0/s/131350770848/scratchpad/fitc/out/'
for n in sys.argv[1:]:
    if n.startswith('w'):
        rows=[json.loads(l) for l in open(S+n+'.txt') if l.startswith('{')]; by=collections.defaultdict(lambda: collections.defaultdict(list))
        for r in rows: by[r['stage']][r['dish']].append(r)
        for st in sorted(by): print(n,st, sum(x['won'] for v in by[st].values() for x in v),'of',sum(len(v) for v in by[st].values()), {k:f"{sum(x['won'] for x in v)}/{len(v)} r{sum(x['wave'] for x in v)/len(v):.0f}" for k,v in by[st].items()})
        continue
    rows=json.load(open(S+n+'.json'))['rows']; by={r['day']:r for r in rows}
    print(n,'stages',[(d,by[d]['stage']) for d in (14,21,30,45,60,75,90,105,120,150,180,240,300,365) if d in by])
    for d in (30,60,90,120,180,240,300,365):
        if d in by: r=by[d]; print('  day',d,'L',r['level'],r['passed'],'gear',r['gear'],'sk',r['skills'],'staff',r['staff'],'shops',r['shops'],'power',round(r['power']),'rep',round(r['rep']),'food',sum(r['ups']) if isinstance(r['ups'],list) else r['ups'],'coins',r['coins'],'runs',r['runs'])
