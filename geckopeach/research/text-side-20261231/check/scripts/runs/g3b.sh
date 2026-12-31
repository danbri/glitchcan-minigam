. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
flock $S/heavy.lock nice python3 $L/judges2.py sd-w.json heart=w/heart now=w/now stops=w/stops mid=w/mid half=w/half 2>&1 | grep -v Warn
until grep -q DONE g7.log; do sleep 5; done
F="recording=rec/recording own=rec/own o=rec/o a=rec/a h=rec/h t=rec/t w=rec/w k=rec/k"
flock $S/heavy.lock nice python3 $L/score.py uq-r.json u,q $F 2>&1 | grep -v Warn; flock $S/heavy.lock nice python3 $L/judges2.py sd-r.json $F 2>&1 | grep -v Warn
echo DONE
