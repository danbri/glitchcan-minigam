#!/usr/bin/env bash
# From lucidleangoose. All training, checkpoints and diagnostic WASM stay
# outside the deployed app. A rejected policy leaves the measurements intact.
set -euo pipefail
dir=${1:?new result folder}
seed=${2:-1401}
cycles=${3:-60}
[[ $seed =~ ^[1-9][0-9]*$ && $cycles =~ ^[1-9][0-9]*$ ]]
mkdir "$dir"
policy=docs/studies/rummage/people-policy.bin
cmp "$policy" docs/people-body/rummage/checkpoints/ana-long3.pi
cargo build --locked --release --manifest-path rummage/Cargo.toml --features hands --bin finger_ppo
cargo build --locked --release --manifest-path rummage/ana-bin/Cargo.toml --target wasm32-unknown-unknown --features hand-trials
export HAND_WASM="$dir/fingers.wasm"
cp rummage/ana-bin/target/wasm32-unknown-unknown/release/ana_bin.wasm "$HAND_WASM"
export DEMONSTRATIONS=${DEMONSTRATIONS:-1}
rummage/target/release/finger_ppo "$dir/hand" "$seed" "$cycles" | tee "$dir/train.log"
checkpoint=$(printf '%s/hand.%04d.pi' "$dir" "$cycles")
unset HAND_EXTERNAL FINGER_POLICY
status=0
for split in validation fingers;do
 node scripts/ana-grip-eval.mjs "$split" "$policy" >"$dir/base.$split.json"
 FINGER_POLICY=$checkpoint node scripts/ana-grip-eval.mjs "$split" "$policy" >"$dir/trained.$split.json"
 node scripts/ana-finger-gate.mjs "$dir/base.$split.json" "$dir/trained.$split.json" || status=1
done
exit "$status"
