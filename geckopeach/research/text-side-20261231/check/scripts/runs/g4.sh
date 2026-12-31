. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
until grep -q DONE g1.log; do sleep 3; done
nice node $X/say.mjs pw $S/textside/texts-k.json now,half wk 1
nice node $C/say.mjs pm tk.json mk 5 now=manplain bright=manclear sharp=mansharp today=mancorrect
echo DONE
