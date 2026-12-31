. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
H="flock $S/heavy.lock nice python3"
until [ -f k-w.pkl ]; do sleep 2; done; sleep 3; python3 unpack.py k-w.pkl w/heart
F="heart=w/heart now=w/now stops=w/stops mid=w/mid half=w/half"
$H $L/score.py uq-w.json u,q $F 2>&1 | grep -v Warn
$H $L/judges2.py sd-w.json $F 2>&1 | grep -v Warn
echo DONE
