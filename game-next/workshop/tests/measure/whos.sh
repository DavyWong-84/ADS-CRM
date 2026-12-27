#!/bin/bash
# whos.sh <name> "<stages part 1>" "<stages part 2>": 48 focused runs a stage at the matching level: how many are won, and with which dish
S=/tmp/claude-0/s/131350770848/scratchpad; cd $S/fitc; mkdir -p run_$1 out; cp -r $S/next/game/src $S/next/game/tools run_$1/; cp $S/next/game/package.json run_$1/ 2>/dev/null; cd run_$1; rm -f ../out/$1.log; : > ../out/$1.txt
for part in "$2" "$3"; do (for n in $part; do node tools/guardfit.cjs 0/1 who $n > ../out/$1.$n.tmp; cat ../out/$1.$n.tmp >> ../out/$1.txt; rm ../out/$1.$n.tmp; done) & done; wait; echo DONE > ../out/$1.log
