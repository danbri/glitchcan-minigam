#!/bin/bash
# fin.sh <set name> <texts.json>: the final voices, four renders, `ear`, S sounds, likeness (80 clips), words
cd $(dirname $0); W=/home/user/wt-diff-dl/g4four; export OMP_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2; N="nice -n 10"; V=$W/$1; T=$2; mkdir -p $V; f() { grep -v -i warn; }
OLD=${OLD:-$W/old-voices.bin}; [ -f $OLD ] || git show 2dec178a6:geckopeach/data/net-voices.bin > $OLD
python3 ../speakers/persons.py $W/h1t.pkl $W/fin.json $(grep -h "^wr[67]=" $W/c-woman.txt) M5=b50:.4,r51:.4,s39:.2 > /dev/null; python3 -c "
import json; j=json.load(open('$W/fin.json')); [v.update(dips=0) for k,v in j.items() if v['sections']<42]; json.dump(j,open('$W/fin.json','w'))"
$N python3 ../../../tools/export-net.py $W/h1t.pkl $W/bin/fin.bin --bits 8 --voices $W/fin.json > /dev/null
for k in 0 1 2 3; do for v in bdl slt M5 ${WOMEN:-wr6 wr7}; do [ -f $V/$v-s$k/info.json ] || $N node ../join/say.mjs $W/bin/fin.bin $T $V/$v-s$k seed=$k voice=$v > /dev/null; done
for v in man woman; do [ -f $V/old-$v-s$k/info.json ] || $N node ../join/say.mjs $OLD $T $V/old-$v-s$k seed=$k voice=$v > /dev/null; done; done
$N python3 ../speakers/score4.py --pair $V/bdl $V/M5 2>&1 | f; $N python3 ../speakers/score4.py --pair $V/old-man $V/M5 2>&1 | f; w=$(for v in ${WOMEN:-wr6 wr7}; do echo $V/$v; done); $N python3 ../speakers/score4.py --pair $V/slt $w 2>&1 | f; $N python3 ../speakers/score4.py --pair $V/old-woman $w 2>&1 | f; echo EAR-END
$N python3 ../speakers/hiss.py $V/{old-man,M5,bdl,slt,old-woman}-s0 $(for v in ${WOMEN:-wr6 wr7}; do echo $V/$v-s0; done); echo HISS-END
$N python3 like80.py $V M5 old-man ${WOMEN:-wr6 wr7} old-woman; echo LIKE-END
$N python3 ../join/words.py $T $V/bdl-s0 $V/M5-s0 $V/M5-s1 $V/old-man-s0 $V/slt-s0 $(for v in ${WOMEN:-wr6 wr7}; do echo $V/$v-s0 $V/$v-s1; done) $V/old-woman-s0 2>/dev/null | grep "^[a-z0-9]*/" | cut -c1-200; echo END
