#!/bin/bash
# Checks of a dancer that are too heavy for a busy machine; run by the job dance-check of muscle-practice.yml, one part for each seed (parts from 11 on are older checks, for a run by hand). dance-check.sh <part>
set -e; P=../docs/people-body/dance; T=$P/steps/teacher.txt
case $1 in
  11) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/v5.pi $P/steps/w1.pi $P/steps/x6.pi $P/steps/y1.pi; do ./target/release/examples/still $f; done; ./target/release/examples/still $P/steps/v5.pi $T ;;
  12) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; done; for n in final steps/x6 steps/x4 steps/x3; do echo "push, $n"; PUSH=14 ./target/release/dancefeat3 $P/$n.pi 40 4 page 60; done ;;
  13) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/w1.pi $P/steps/x6.pi; do ./target/release/examples/still $f - 1; done
     for g in 2.5,2.5,1.0,0.12,0.25 2.5,2.5,0.3,0.12,0.25 2.5,1.0,0.3,0.12,0.25 2.5,1.0,0.3,0.06,0.25 2.5,0.5,0.15,0.06,0.35 2.5,2.5,1.0,0.03,0.25 1.5,0.6,0.2,0.12,0.35 1.5,0.6,0.2,0.05,0.35; do echo "== gains $g"; ARMG=$g ./target/release/examples/still $P/steps/v5.pi $T 1 | grep -E "music|1.5 s|2.0 s|3.0 s|stop"; done ;;
  14) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; ./target/release/dancefeat3 $P/final.pi 40 4 $set 60; done ;;
  21|22|23|24|25|26) # the teacher of stage 11: turn of the chest, straighter knees (sixth number of the teacher), longer leg
     w=(0,0 0.12,1.5 0.2,1.5 0.2,3 0.2,1.5 0.2,1.5); k=(0.4 0.4 0.4 0.15 0.15 0.0); l=(0.855 0.855 0.855 0.855 0.87 0.88); n=$(($1 - 21)); export TWIST=${w[$n]} LEG=${l[$n]}; t=$(awk -F, -v OFS=, -v k=${k[$n]} '{$6 = k; print}' $T); echo "== twist $TWIST, knees ${k[$n]}, leg $LEG, teacher $t"
     for set in page practice; do TEACH=$t ./target/release/dancefeat3 $P/steps/v5.pi 80 4 $set 60; done; unset TWIST LEG; [ $1 = 21 ] && ./target/release/dancefeat3 $P/final.pi 40 4 page 60 && ./target/release/dancefeat3 $P/steps/z1.pi 40 4 page 60 ;;
  1|2|3|4|5|6) # the songs of the app (dance-page/songs.sh): the same 60 for each network, with and without half tempo above 150 beats a minute
     l=("final:0 steps/a1:0 steps/a1:150 final:150" "steps/z1:0 steps/z1:150 steps/a2:0 steps/a2:150" "steps/z2:0 steps/z2:150 steps/a3:0 steps/a3:150" "steps/z6:0 steps/z6:150 steps/a4:0 steps/a4:150" "steps/z5:0 steps/z5:150 steps/a5:0 steps/a5:150" "steps/x6:0 steps/a6:0 steps/a6:150")
     for x in ${l[$(($1 - 1))]}; do bash dance-page/songs.sh $P/${x%:*}.pi 1 60 ${x#*:}; done ;;
esac
