#!/usr/bin/env bash
# Run from lucidleangoose on a frozen copy, never on live trainer outputs.
set -eu
dir=${1:?checkpoint directory}
for task in ${TASKS:-pick bin dance}; do
  for split in familiar fresh; do
    for variant in app trial; do
      policy="$dir/$task.paths.pi"
      if [[ $variant == app ]]; then
        policy="docs/studies/rummage/$task-paths.bin"
        if [[ $task == dance ]]; then policy=docs/studies/dance/dance-paths.bin; fi
      fi
      (
        if [[ $split == fresh ]]; then export OFFSET=${FRESH:-905} RIM=0.71 JUNK=2 FAMILY=1 NOISE=709; fi
        POLICY="$policy" REVIEW=1 node scripts/ana-transfer.mjs "$task"
      ) > "$dir/$task.$split.$variant.jsonl"
    done
  done
done
