# the outfits and the result-page figures in final quality, four at a time
S=/tmp/claude-0/s/131350770848/scratchpad; cd $S/key
for w in chen lin mei huicap; do (nice $S/clay/venv/bin/python heroes.py $S/hap/h5 640 24 $w:apron $w:batik $w:fortune $w:good $w:try > $S/hap/h5b-$w.log 2>&1) & done; wait; grep -h Error $S/hap/h5b-*.log; echo done
