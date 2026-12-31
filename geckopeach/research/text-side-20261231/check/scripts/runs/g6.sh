. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
python3 unpack.py k-m.pkl m/teacher 5,6,7,8
for f in now today sharp bright; do nice python3 $C/colour.py m/$f m/teacher m/$f-t; done
H="flock $S/heavy.lock"
hear() { for k in 1 2 3 4 5 6; do $H env MINUTES=15 nice python3 $C/hear.py noise2.npz "$@" 2>&1 | grep -v Warn; [ ${PIPESTATUS[0]} = 0 ] && break; sleep 5; done; }
ctc() { for k in 1 2 3 4 5 6; do $H env MINUTES=15 nice python3 $X/ctc.py noise2.npz "$@"; [ $? = 0 ] && break; sleep 5; done; }
hear h-m.json all now=m/now today=m/today
hear h-m.json zero teacher=m/teacher bright=m/bright sharp=m/sharp now-t=m/now-t today-t=m/today-t sharp-t=m/sharp-t bright-t=m/bright-t
hear h-w.json zero now=w/now half=w/half
$H nice python3 $L/score.py uq-m.json u,q teacher=m/teacher now=m/now today=m/today bright=m/bright sharp=m/sharp 2>&1 | grep -v Warn
$H nice python3 $L/judges2.py sd-m.json teacher=m/teacher now=m/now today=m/today bright=m/bright sharp=m/sharp 2>&1 | grep -v Warn
ctc c-m.json zero now=m/now today=m/today sharp=m/sharp bright=m/bright now-t=m/now-t today-t=m/today-t teacher=m/teacher
ctc c-w.json zero now=w/now half=w/half
ctc c-m2.json all now=m/now today=m/today
echo DONE
