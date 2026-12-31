. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
for k in q a; do t=$([ $k = q ] && echo $T || echo ta.json)
nice python3 $Q/parts.py times woman $t times-$k.json; nice python3 $Q/parts.py sounds woman mel-$k.json times-$k.json pk-$k oto,oxo; done
nice python3 $R/text-20261229/scripts/say.py ta.json k-a.pkl --threads 2 --voice af_heart
nice node $X/say.mjs pw ta.json now wa 5
echo DONE
