cd /tmp/claude-0/s/131350770848/scratchpad/key; while [ -d /proc/7591 ]; do sleep 2; done
L=""; for w in chen lin mei hui; do for p in point good try; do L="$L hero-$w-$p"; done; done
../clay/venv/bin/python scenes.py fin 1 28 $L stall-1 stall-2 stall-3 2>&1 | grep --line-buffered "DONE\|rror" >> fin/scenes.log
