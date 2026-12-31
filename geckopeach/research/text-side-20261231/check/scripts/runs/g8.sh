. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
nice node $X/arms.mjs pw arm-a1.json aa 5,6 slt1,clb1,eey1,lnh1
nice node $X/say.mjs pw ta.json stops,mid,half wb 5,6
nice node $X/say.mjs pw ta.json now wb 5,6
H="flock $S/heavy.lock nice python3"
F=$(for a in slt1 clb1 eey1 lnh1; do echo $a=aa/$a; done; for a in now stops mid half; do echo $a=wb/$a; done)
$H $L/score.py uq-a.json u,q $F 2>&1 | grep -v Warn; $H $L/judges2.py sd-a.json $F 2>&1 | grep -v Warn
echo DONE
