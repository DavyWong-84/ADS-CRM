cd /tmp/claude-0/s/131350770848/scratchpad/key; P=../clay/venv/bin/python
for w in lin hui; do $P title.py hero $w lay/try-$w.png .3 8 >/dev/null 2>&1; done; echo tries done
for w in chen lin mei hui; do $P title.py hero $w lay/hero-$w.png 1 40 >/dev/null 2>&1; echo hero $w; done
for l in wok fire fly; do $P title.py $l chen lay/$l.png 1 40 >/dev/null 2>&1; echo $l; done
$P title.py bg chen lay/bg.png 1 48 >/dev/null 2>&1; echo bg
