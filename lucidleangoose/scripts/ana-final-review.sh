#!/usr/bin/env bash
# Snapshot only between complete saves. Run from lucidleangoose. A fresh
# directory is required so the live trainer and previous reviews stay intact.
set -eu
night=${1:?training directory}
dir=${2:?new results directory}
mkdir "$dir"
for task in bin pick dance; do
  copied=false
  for attempt in 1 2 3; do
    cp "$night/$task.paths."{pi,vf} "$dir/"
    sleep 1
    if cmp -s "$dir/$task.paths.pi" "$night/$task.paths.pi" &&
       cmp -s "$dir/$task.paths.vf" "$night/$task.paths.vf"; then
      copied=true
      break
    fi
  done
  "$copied" || { echo "Unstable checkpoint for $task" >&2; exit 1; }
done
cp "$night/h09/"{bin.full,dance.rhythm} "$dir/"
export ORCHARD_PI=docs/people-body/rummage/checkpoints/orchard-paths-h09.pi
export PREVIEW=1 TOUCH_FILE="$dir/bin.full" RHYTHM_FILE="$dir/dance.rhythm"
export FRESH=11905 EXTRA=12905 EXTRA_NOISE=7127
for task in pick dance bin; do
  TASKS=$task bash scripts/ana-review.sh "$dir" &
  pids+=("$!")
done
failed=0
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
if ((failed)); then exit 1; fi
node scripts/ana-review.mjs "$dir" > "$dir/results"
test "$(wc -l < "$dir/results")" -eq 34
echo "Complete: $dir/results"
