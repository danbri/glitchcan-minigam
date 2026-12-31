. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
nice node $X/say.mjs pw $T now,stops,mid,half w 5,6,7,8
mkdir -p k24; nice python3 $R/text-20261229/scripts/say.py $T k-m.pkl --threads 2 --sound24 k24
nice node $C/say.mjs pm $T m 5,6,7,8 now=manplain today=mancorrect sharp=mansharp bright=manclear
nice python3 $R/text-20261229/scripts/say.py $T k-w.pkl --threads 2 --voice af_heart
echo DONE
