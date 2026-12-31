. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
run() { for k in 1 2 3 4; do flock $S/heavy.lock env MINUTES=15 nice python3 $X/more.py noise2.npz "$@"; [ $? = 0 ] && break; sleep 5; done; }
run z-m.json all now=m/now today=m/today
run z-m0.json zero now=m/now today=m/today teacher=m/teacher bright=m/bright sharp=m/sharp now-t=m/now-t today-t=m/today-t bright-t=m/bright-t sharp-t=m/sharp-t
run z-w.json zero now=w/now half=w/half
echo DONE
