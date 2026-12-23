#!/bin/bash
# One short stage of the orchard practice on CI (job orchard-stage). stage.sh <out folder> <minutes> <seed>. Edit STAGE for the next one.
# Short stages, because a running job cannot push: each stage ends with a table and a checkpoint on the branch ml/results. Record: ../docs/people-body/orchard-pick.md
set -eo pipefail; out="$1"; min="$2"; seed="$3"; export TREE=1 STEPS=1 SOFT=0; c=../docs/people-body/rummage/checkpoints; STAGE=lessons
exam() { INNER=1 ./target/release/exampick3 "$1.pi" 4 100 "$2" short | tee "$out/exam.txt"; }
case "$STAGE" in
  lessons) export WRIST=5 ROLL=1; INNER=1 ./target/release/lessons3 "$c/ana-clean" "$out/policy" "$min" 4 "$seed" 1; exam "$out/policy" 7600000000 ;;
  practice) les="$c/orchard-lessons-$seed"; export FAIR=1 TEACH=0.3 KNOCK=1 STRIKE=2 TEACHER="$les"; if (( seed % 2 )); then export GROW=1 NEAR=1; fi
    STATE=1 ./target/release/train3 "$out/policy" "$min" "$seed" 4 "$c/orchard-now-$seed"; exam "$out/policy" 7700000000 ;;
esac
