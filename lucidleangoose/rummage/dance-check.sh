#!/bin/bash
# Checks of a dancer that are too heavy for a busy machine; run by the job dance-check of muscle-practice.yml, one part for each seed (parts from 11 on are older checks, for a run by hand). dance-check.sh <part>
set -e; P=../docs/people-body/dance; T=$P/steps/teacher.txt
case $1 in
  11) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/v5.pi $P/steps/w1.pi $P/steps/x6.pi $P/steps/y1.pi; do ./target/release/examples/still $f; done; ./target/release/examples/still $P/steps/v5.pi $T ;;
  12) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; done; for n in final steps/x6 steps/x4 steps/x3; do echo "push, $n"; PUSH=14 ./target/release/dancefeat3 $P/$n.pi 40 4 page 60; done ;;
  13) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/w1.pi $P/steps/x6.pi; do ./target/release/examples/still $f - 1; done
     for g in 2.5,2.5,1.0,0.12,0.25 2.5,2.5,0.3,0.12,0.25 2.5,1.0,0.3,0.12,0.25 2.5,1.0,0.3,0.06,0.25 2.5,0.5,0.15,0.06,0.35 2.5,2.5,1.0,0.03,0.25 1.5,0.6,0.2,0.12,0.35 1.5,0.6,0.2,0.05,0.35; do echo "== gains $g"; ARMG=$g ./target/release/examples/still $P/steps/v5.pi $T 1 | grep -E "music|1.5 s|2.0 s|3.0 s|stop"; done ;;
  14) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; ./target/release/dancefeat3 $P/final.pi 40 4 $set 60; done ;;
  1|2|3|4|5) cargo build --release --example falls 2>&1 | tail -20; g=(0,0,0 0.12,3000,60 0.14,3000,60 0.14,6000,120 0.10,6000,120); export GUARD=${g[$(($1 - 1))]}; echo "guard $GUARD"; for n in z2 z1; do for set in page practice; do ./target/release/examples/falls $P/steps/$n.pi 160 4 $set; done; done; ./target/release/dancefeat3 $P/steps/z2.pi 40 4 page 60 ;;
esac
