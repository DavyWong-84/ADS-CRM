cd /tmp/claude-0/s/131350770848/scratchpad/kit; Q=${Q:-64}; n=0; A=(); B=(); C=(); D=()
for x in "$@"; do case $((n%4)) in 0) A+=($x);; 1) B+=($x);; 2) C+=($x);; 3) D+=($x);; esac; n=$((n+1)); done
run() { [ $# -gt 0 ] && ../clay/venv/bin/python kit.py raw $Q 4 $* 2>&1 | grep -i "error\|trace\|line "; }
run ${A[@]} & run ${B[@]} & run ${C[@]} & run ${D[@]} & wait
