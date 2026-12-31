#!/usr/bin/env bash
# Run inside lucidleangoose. Adjacent workers use the same training seed.
set -euo pipefail
out=${1:?absolute output path}
slot=${2:?runner number}
minutes=${3:?time limit}
[[ "$out" = /* && "$slot" =~ ^([1-9]|1[0-4])$ && "$minutes" =~ ^[1-9][0-9]{0,2}$ ]]
mkdir -p "$out"
seed=$((5101 + (slot - 1) / 2))
export PRE_SLIP=$(((slot - 1) % 2)) PINCH=contact REFINE=1 DEMONSTRATIONS=1
export HAND_WASM="$PWD/rummage/ana-bin/target/wasm32-unknown-unknown/release/ana_bin.wasm"
policy=docs/studies/rummage/people-policy.bin
start=docs/people-body/rummage/checkpoints/ana-fingers-contact
cmp "$policy" docs/people-body/rummage/checkpoints/ana-long3.pi
unset FINGER_POLICY HAND_EXTERNAL RUSTFLAGS
echo "seed=$seed PRE_SLIP=$PRE_SLIP cycles=320"
sha256sum "$start.pi" "$start.vf" "$policy"
rustup target add wasm32-unknown-unknown
cargo build --locked --release --manifest-path rummage/Cargo.toml --features hands --bin finger_ppo
cargo build --locked --release --manifest-path rummage/ana-bin/Cargo.toml --target wasm32-unknown-unknown --features hand-trials
work=$(mktemp -d)
status=0
timeout "${minutes}m" rummage/target/release/finger_ppo "$work/hand" "$seed" 320 "$start" || status=$?
if (( status != 0 && status != 124 )); then exit "$status"; fi
# Save matched actor + critic pairs before evaluation, even after a timeout.
for step in 0080 0160 0320; do
  if [[ -s "$work/hand.$step.pi" && -s "$work/hand.$step.vf" ]]; then
    cp "$work/hand.$step."{pi,vf} "$out/"
  fi
done
score() {
  local label=$1
  for split in validation slip; do
    local result="$out/$label.$split.json"
    node scripts/ana-grip-eval.mjs "$split" "$policy" > "$result"
    node -e 'const {totals,means:m}=require(process.argv[1]); console.log(process.argv[1],JSON.stringify({...totals,wrist45:m.wrist45,empty:m.emptyPress,reach:m.reachM,acc:m.accRms}))' "$result"
    if [[ $label != base ]]; then
      # Rejection is a valid measurement. A crashed evaluator or gate is not.
      node scripts/ana-finger-gate.mjs "$out/base.$split.json" "$result" > "$out/$label.$split.gate" || {
        [[ -s "$out/$label.$split.gate" ]] || return 1
      }
    fi
  done
}
score base
FINGER_POLICY="$start.pi" score start
for step in 0080 0160 0320; do
  if [[ -s "$out/hand.$step.pi" ]]; then
    FINGER_POLICY="$out/hand.$step.pi" score "$step"
  fi
done
exit "$status"
