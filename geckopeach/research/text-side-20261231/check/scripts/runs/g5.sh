. /tmp/claude-0/s/771556418488/scratchpad/textchk/env.sh
until grep -q DONE g2.log; do sleep 3; done
nice python3 $Q/parts.py pics woman mel-q.json lp 0/1 o
nice python3 $X/people.py mel-q.json pk-q/parts.json times-q.json arm-q.json
nice python3 $X/people.py mel-a.json pk-a/parts.json times-a.json arm-a.json k-a.pkl wa/now/5 slt,clb,eey,lnh
until grep -q DONE g4.log; do sleep 3; done
nice node $X/arms.mjs pw arm-q.json aq 5,6 o,a,b,c,d,f,h,x,t
nice node $X/arms.mjs pw arm-a.json aa 5,6 o,p,a,h,t,w,x,slt,clb,eey,lnh,z
echo DONE
