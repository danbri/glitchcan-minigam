#!/bin/bash
# The device test (README.md section 10): the final voices on texts S, then h1t against a1 for bdl and slt on V.  dev.sh <texts-s.json>
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; export OMP_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; O=$W/dev; mkdir -p $O/s
[ -f $O/s/new-man/info.json ] || { $N node ../join/say.mjs $W/bin/fin.bin $1 $O/s/new-man seed=0 voice=M5; $N node ../join/say.mjs $W/bin/fin.bin $1 $O/s/new-woman seed=0 voice=wr7; for v in man woman; do $N node ../join/say.mjs $W/old-voices.bin $1 $O/s/old-$v seed=0 voice=$v; done; } > /dev/null
$N python3 device.py $O $(for v in new-man old-man new-woman old-woman; do echo $v=$O/s/$v; done)
q() { for k in none speaker room both; do echo "## $k"; $N python3 ../speakers/score4.py --pair $O/$2+$k $O/$1+$k 2>&1 | grep -v -i warn; done; }
q new-man old-man; q new-woman old-woman; echo VOICES-END
for s in bdl slt; do for n in h1t a1; do d=$O/s/$n-$s; mkdir -p $d; [ -f $d/x ] || $N node ../join/say.mjs $W/bin/$n.bin /home/user/wt-diff-dl/port/val-text.json $d seed=0 voice=$s > /dev/null; $N python3 device.py $O $n-$s=$d; done; q h1t-$s a1-$s; done; echo END
