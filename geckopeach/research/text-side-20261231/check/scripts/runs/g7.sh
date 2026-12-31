. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
H="flock $S/heavy.lock nice python3"
until grep -q DONE g3.log && grep -q "^t$" g5.log; do sleep 5; done
F=$(for a in o a b c d f h x t; do echo $a=aq/$a; done)
$H $L/score.py uq-q.json u,q $F 2>&1 | grep -v Warn; $H $L/judges2.py sd-q.json $F 2>&1 | grep -v Warn
until grep -q DONE g5.log; do sleep 5; done
F=$(for a in o p a h t w x slt clb eey lnh z; do echo $a=aa/$a; done)
$H $L/score.py uq-a.json u,q $F 2>&1 | grep -v Warn; $H $L/judges2.py sd-a.json $F 2>&1 | grep -v Warn
echo DONE
