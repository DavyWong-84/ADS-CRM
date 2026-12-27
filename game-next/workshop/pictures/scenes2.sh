cd /tmp/claude-0/s/131350770848/scratchpad/key; until grep -q "DONE stall-3" fin/scenes.log 2>/dev/null; do sleep 2; done
../clay/venv/bin/python scenes.py fin 1 28 stall-kopitiam stall-daichow stall-restaurant 2>&1 | grep --line-buffered "DONE\|rror" >> fin/scenes.log
