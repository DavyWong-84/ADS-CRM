cd /tmp/claude-0/s/131350770848/scratchpad/key; P=../clay/venv/bin/python
while pgrep -f "kitchen2.py fin|food2.py fin|fin3.sh" >/dev/null; do sleep 3; done
(nice $P hall.py fin 1 40 hall > fin4a.log 2>&1 & nice $P hall.py fin 1 40 tower chest chest-open > fin4b.log 2>&1; wait); echo FINISHED
