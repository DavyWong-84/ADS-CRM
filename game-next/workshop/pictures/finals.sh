cd /tmp/claude-0/s/131350770848/scratchpad/key; P=../clay/venv/bin/python; L=fin/log.txt; mkdir -p fin; : > $L
$P kitchen.py fin 1 36 stove wok-iron wok-enamel wok-porcelain wok-gold fire-a fire-b in-prawn in-kwayteow in-yellowmee in-sprout in-egg in-oyster in-chive in-radishcake in-darksoy in-sambal on-ckt on-hokkien on-ohchien on-carrotcake on-carrotcake_black shelf awning counter 2>&1 | grep "DONE\|rror" >> $L
$P food.py fin 448 36 d_ckt d_hokkien d_ohchien d_carrotcake d_carrotcake:black i_kwayteow i_yellowmee i_prawn i_sprout i_egg i_darksoy i_oyster i_chive i_radishcake i_sambal 2>&1 | grep "rror" >> $L; echo FOOD >> $L
for l in zh th; do $P sign3d.py $l lay/sign-$l.png 1 40 2>&1 | grep "rror" >> $L; echo SIGN $l >> $L; done
$P kitchen.py fin 1 40 street 2>&1 | grep "DONE\|rror" >> $L; echo ALL >> $L
