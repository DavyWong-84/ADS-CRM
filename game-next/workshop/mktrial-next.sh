# a copy of the game with the trial switch on: S/trialsite (made by this script, rebuilt each time)
set -e
S=/tmp/claude-0/s/131350770848/scratchpad; G=${GAME:-$S/next/game}; T=$S/trialsite
rm -rf "$S/trialsite"; mkdir -p $T/tools; cp -r $G/src $G/assets $G/vendor $G/index.html $T/; cp $G/tools/pubcheck.cjs $T/tools/
printf '// 试玩版: the same game with every level open and its own save.\nexport const TRIAL = true;\n' > $T/src/flags.js
sed -i 's#<title>[^<]*</title>#<title>头家来一碟 · 试玩版</title>#' $T/index.html
# what waits for a nod: other pictures under the same names
[ -d $S/next/pending ] && cp -r $S/next/pending/. $T/
# one program file and one style sheet instead of ~200 (a link holds at most 512 files): S/trialsite keeps the sources, S/t is what goes on the link
rm -rf /tmp/claude-0/s/131350770848/scratchpad/t; mkdir -p $S/t/tools; cp -r $T/assets $T/vendor $T/index.html $S/t/; cp $G/tools/pubcheck.cjs $S/t/tools/
ESBUILD=$S/esb/node_modules/esbuild node $G/tools/pack.cjs $T $S/t
