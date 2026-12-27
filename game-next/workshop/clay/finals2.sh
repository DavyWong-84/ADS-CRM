# start screen and road figures in final quality
S=/tmp/claude-0/s/131350770848/scratchpad; cd $S/key; mkdir -p $S/hap/t2 $S/hap/rd2; export HEROES=new AS_hui=huicap
(for w in chen lin; do $S/clay/venv/bin/python title2.py hero $w hawker $S/hap/t2/hero-$w.png 1 32; done > $S/hap/t2/a.log 2>&1) &
(for w in mei hui; do $S/clay/venv/bin/python title2.py hero $w hawker $S/hap/t2/hero-$w.png 1 32; done > $S/hap/t2/b.log 2>&1) &
($S/clay/venv/bin/python pieces.py $S/hap/rd2 1 32 hero-chen hero-lin hero-mei hero-hui > $S/hap/t2/c.log 2>&1) & wait; grep -h "Error" $S/hap/t2/*.log; echo finished
