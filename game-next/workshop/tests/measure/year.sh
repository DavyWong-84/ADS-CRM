#!/bin/bash
# year.sh <name> <who> <days> [pace|-] [hours]: a year of a player, from the game as it is now
S=/tmp/claude-0/s/131350770848/scratchpad; cd $S/fitc; rm -rf run_$1; mkdir -p run_$1 out; cp -r $S/next/game/src $S/next/game/tools run_$1/; cp $S/next/game/package.json run_$1/ 2>/dev/null
cd run_$1; node tools/freeplayer.cjs ${5:-1} $3 1 json ${4:-pace} $2 > ../out/$1.json 2> ../out/$1.err; echo DONE $? > ../out/$1.log
