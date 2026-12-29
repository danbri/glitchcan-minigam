#!/usr/bin/env bash
# Run from lucidleangoose. Paired four-core budget or a follow-up on the same control.
# Example: bash scripts/ana-grip-ppo.sh /tmp/bin-trials touch 917 40
set -euo pipefail
dir=${1:?output folder}
experiment=${2:?reward, touch or pressure}
seed=${3:?seed}
export PPO_CYCLES=${4:-40}
arms=(0 1)
export HAND_PRESSURE=0
case "$experiment" in
  reward) export HAND_BATCH=16 CALM=0.55 ;;
  touch) export HAND_BATCH=24 CALM=0.40 TEACH=0.10 ;;
  pressure)
    # Reuse the touch control with the same seed, steps, teacher and noise.
    arms=(0)
    export HAND_BATCH=24 CALM=0.40 TEACH=0.10 HAND_PRESSURE=1 ;;
  *) exit 2 ;;
esac
[[ $seed =~ ^[1-9][0-9]*$ && $PPO_CYCLES =~ ^[1-9][0-9]*$ ]]
mkdir -p "$dir"
exec 9>"$dir/training.lock"
flock -n 9 || exit 1
prefix=docs/people-body/rummage/checkpoints/ana-long3
cmp docs/studies/rummage/people-policy.bin "$prefix.pi"
cargo build --locked --manifest-path rummage/Cargo.toml --release --features hands --bin train3
pids=()
for arm in "${arms[@]}"; do
  out="$dir/$experiment-$seed-$arm"
  [[ ! -e "$out.stdout" ]] || { echo "Existing results at $out" >&2; exit 1; }
done
for arm in "${arms[@]}"; do
  if [[ "$experiment" == reward ]]; then
    export HAND_COST=$arm HAND_EXTERNAL=0
  else
    export HAND_COST=0.35 HAND_EXTERNAL=$arm
  fi
  out="$dir/$experiment-$seed-$arm"
  # The fixed cycle count usually ends first. Checkpoints every 5 updates.
  timeout 930 rummage/target/release/train3 "$out" 15 "$seed" 2 "$prefix" >"$out.stdout" 2>&1 &
  pids+=("$!")
done
status=0
for pid in "${pids[@]}"; do wait "$pid" || status=1; done
for arm in "${arms[@]}"; do
  file=$(printf '%s/%s-%s-%s.%04d.pi' "$dir" "$experiment" "$seed" "$arm" "$PPO_CYCLES")
  [[ -s "$file" ]] || { echo "Incomplete run, missing $file" >&2; status=1; }
done
exit "$status"
