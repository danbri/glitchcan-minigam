#!/bin/bash
# Checks of a dancer that are too heavy for a busy machine; run by the job dance-check of muscle-practice.yml, one part for each seed. dance-check.sh <part>
set -e; P=../docs/people-body/dance; T=$P/steps/teacher.txt
case $1 in
  1) cargo build --release --example still 2>&1 | tail -3; for f in $P/final.pi $P/steps/v5.pi $P/steps/w1.pi $P/steps/x6.pi $P/steps/y1.pi; do ./target/release/examples/still $f; done; ./target/release/examples/still $P/steps/v5.pi $T ;;
  2) for set in page practice; do TEACH=$(cat $T) ./target/release/dancefeat3 $P/steps/v5.pi 40 4 $set 60; done; for n in final steps/x6 steps/x4 steps/x3; do echo "push, $n"; PUSH=14 ./target/release/dancefeat3 $P/$n.pi 40 4 page 60; done ;;
esac
