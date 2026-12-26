cd /tmp/claude-0/s/131350770848/scratchpad/key; while [ -d /proc/7247 ]; do sleep 2; done
../clay/venv/bin/python guests.py fin 400 26 2>&1 | grep --line-buffered "DONE\|rror" >> fin/guests.log
