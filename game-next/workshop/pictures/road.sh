# the final pictures of the level page: streets, stalls, owners, plates -> key/fin/road
cd /tmp/claude-0/s/131350770848/scratchpad/key; P=../clay/venv/bin/python; O=fin/road; mkdir -p $O
$P pieces.py $O 1 48 stall-hawker stall-kopitiam stall-daichow stall-restaurant hero-chen hero-lin hero-mei hero-hui plate-gold plate-dull > road1.log 2>&1
$P street.py $O 1 48 hawker kopitiam daichow restaurant > road2.log 2>&1
grep -h "DONE\|Error" road1.log road2.log; echo FINISHED
