#!/usr/bin/env bash
# From lucidleangoose. All training, checkpoints and diagnostic WASM stay
# outside the deployed app. A rejected policy leaves the measurements intact.
set -euo pipefail
dir=${1:?new result folder}
seed=${2:-1401}
cycles=${3:-60}
# Optional fourth argument is a policy/critic prefix. Start a new optimiser
# and replay bank while retaining the previous policy and value function.
resume=()
if [[ -n ${4:-} ]]; then
  [[ -s "$4.pi" && -s "$4.vf" ]] || { echo "Missing checkpoint pair for $4" >&2; exit 2; }
  resume=("$4")
fi
export PINCH=${PINCH:-0}
case "$PINCH" in
  0) split_name=fingers ;;
  1|precision|contact) split_name=lift ;;
  *) echo 'PINCH must be 0, 1, precision or contact' >&2; exit 2 ;;
esac
[[ $seed =~ ^[1-9][0-9]*$ && $cycles =~ ^[1-9][0-9]*$ ]]
if [[ $PINCH == contact && ${#resume[@]} == 0 ]];then
 echo "Contact adaptation needs an existing hand policy and critic" >&2
 exit 2
fi
mkdir "$dir"
policy=docs/studies/rummage/people-policy.bin
cmp "$policy" docs/people-body/rummage/checkpoints/ana-long3.pi
cargo build --locked --release --manifest-path rummage/Cargo.toml --features hands --bin finger_ppo
cargo build --locked --release --manifest-path rummage/ana-bin/Cargo.toml --target wasm32-unknown-unknown --features hand-trials
export HAND_WASM="$dir/fingers.wasm"
cp rummage/ana-bin/target/wasm32-unknown-unknown/release/ana_bin.wasm "$HAND_WASM"
export DEMONSTRATIONS=${DEMONSTRATIONS:-1}
export REFINE=${REFINE:-0}
printf 'seed=%s cycles=%s PINCH=%s REFINE=%s DEMONSTRATIONS=%s resume=%s\n' \
  "$seed" "$cycles" "$PINCH" "$REFINE" "$DEMONSTRATIONS" "${4:-none}" > "$dir/run.txt"
rummage/target/release/finger_ppo "$dir/hand" "$seed" "$cycles" "${resume[@]}" | tee "$dir/train.log"
checkpoint=$(printf '%s/hand.%04d.pi' "$dir" "$cycles")
unset HAND_EXTERNAL FINGER_POLICY
status=0
for split in validation "$split_name"; do
 node scripts/ana-grip-eval.mjs "$split" "$policy" >"$dir/base.$split.json"
 if (( ${#resume[@]} )); then
   FINGER_POLICY="$4.pi" node scripts/ana-grip-eval.mjs "$split" "$policy" >"$dir/start.$split.json"
 fi
 FINGER_POLICY=$checkpoint node scripts/ana-grip-eval.mjs "$split" "$policy" >"$dir/trained.$split.json"
 node scripts/ana-finger-gate.mjs "$dir/base.$split.json" "$dir/trained.$split.json" || status=1
done
exit "$status"
