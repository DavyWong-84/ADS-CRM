cd /tmp/claude-0/s/131350770848/scratchpad/key; P=../clay/venv/bin/python; A=../altar; mkdir -p $A/f
( $P $A/altar.py where $A/f/where.json 1 1; $P $A/altar.py runes $A/f/runes.png 1 6; for i in 0 1 2 3; do $P $A/altar.py shop $A/f/shop$i.png 1 40 $i; done; $P $A/altar.py pillars $A/f/pillars.png 1 24; echo SHOPDONE ) > $A/f/a.log 2>&1 &
( $P $A/orders.py $A/o 42 16 bag cup box; echo ORD1 ) > $A/f/b.log 2>&1 &
( $P $A/orders.py $A/o 42 16 hurry tiffin; VIEWS=front,side,back $P $A/orders.py $A/o 88 16 king; echo ORD2 ) > $A/f/c.log 2>&1 &
wait
$P $A/altar.py bg $A/f/bg.png 1 48 > $A/f/d.log 2>&1; echo ALLDONE >> $A/f/d.log
