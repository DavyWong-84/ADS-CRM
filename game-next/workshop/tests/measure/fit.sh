#!/bin/bash
# fit.sh <name> <stages> [what]: the difficulty of some stages, in four parts at the same time
S=/tmp/claude-0/s/131350770848/scratchpad; cd $S/fitc; rm -rf run_$1; mkdir -p run_$1 out; cp -r $S/next/game/src $S/next/game/tools run_$1/; cp $S/next/game/package.json run_$1/ 2>/dev/null; true
cd run_$1; rm -f ../out/$1.log; IFS=, read -ra all <<< "$2"; : > ../out/$1.txt
for part in 0 1 2 3; do list=""; for i in "${!all[@]}"; do [ $((i % 4)) = $part ] && list="$list,${all[$i]}"; done; [ -n "$list" ] && node tools/guardfit.cjs 0/1 ${3:-fit} ${list#,} >> ../out/$1.txt 2>> ../out/$1.err & done; wait; echo DONE > ../out/$1.log
