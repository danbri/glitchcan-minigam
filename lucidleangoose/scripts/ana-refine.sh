#!/usr/bin/env bash
# Refine frozen actors only. Each output records the corresponding initial
# gains in its first line. Launch with the same lock as ana-mixed.sh.
set -eu
dir=${1:?new output directory}
saved=docs/people-body/rummage/checkpoints
for task in bin dance pick; do
  mode=(RETAIN=1 SUSTAIN=1 MIXED=1)
  case $task in
    bin)
      policy=docs/studies/rummage/bin-paths.bin
      init=$(node --input-type=module -e "import {gains} from './src/engine/ana/transfer.js';console.log(JSON.stringify(gains.bin))")
      mode+=(WIDTH=0.09 REACH=1) ;;
    dance)
      policy=$saved/dance-paths-h02-mixed.pi
      init=$(cat "$saved/dance-paths-h02-mixed.json")
      mode=(FLUID=1 WIDTH=0.18 RANGE_GOAL=0.22) ;;
    pick)
      policy=$saved/orchard-paths-h03.pi
      init=$(cat "$saved/orchard-paths-h03-mixed.json")
      mode+=(WIDTH=0.08) ;;
  esac
  env "${mode[@]}" INIT="$init" SEED=7181 ROUNDS=${ROUNDS:-52} POLICY="$policy" \
    node scripts/ana-transfer.mjs "$task" train > "$dir/$task.refine"
done
