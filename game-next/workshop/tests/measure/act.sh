#!/bin/bash
# act.sh <name> <free|month|full> <days>: what a player earns of tickets and materials, day by day (counted as it comes in)
S=/tmp/claude-0/s/131350770848/scratchpad; cd $S/fitc; rm -rf run_$1; mkdir -p run_$1 out; cp -r $S/next/game/src $S/next/game/tools run_$1/
cd run_$1; python3 -I - <<'P'
p='src/game/staff.js'; s=open(p,encoding='utf8').read(); a="export function addStock(save, id, count) {"; assert s.count(a)==1
s=s.replace(a,a+" if (count > 0) { const g = (globalThis.__gain ??= {}); g[id] = (g[id] ?? 0) + count; }"); open(p,'w',encoding='utf8').write(s)
p='tools/freeplayer.cjs'; s=open(p,encoding='utf8').read(); a="    rows.push({ day,"; assert s.count(a)==1
s=s.replace(a,"    rows.push({ gain: { ...(globalThis.__gain ?? {}) }, day,"); open(p,'w',encoding='utf8').write(s)
P
node tools/freeplayer.cjs 1 $3 1 json pace $2 > ../out/$1.json 2> ../out/$1.err; echo DONE $? > ../out/$1.log
