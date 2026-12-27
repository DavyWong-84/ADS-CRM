# what goes on the live link: S/live, packed from S/next/game as it is (flags.js TRIAL = false)
set -e
S=/tmp/claude-0/s/131350770848/scratchpad; G=${GAME:-$S/next/game}; L=$S/live
grep -q 'TRIAL = false' $G/src/flags.js
rm -rf /tmp/claude-0/s/131350770848/scratchpad/live; mkdir -p $L/tools
cp -r $G/assets $G/vendor $G/index.html $L/; cp $G/tools/pubcheck.cjs $L/tools/
ESBUILD=$S/esb/node_modules/esbuild node $G/tools/pack.cjs $G $L
