# Ana · Why does the empty hand stay closed?

28 December 2026 · Bin experiments on the 49-link body. The playable weights and renderer are unchanged.

## What the solver shows

Replay seeds 9042 and 9053 with the original policy. Ana never establishes an opposing grip on the core. For all 90 samples in the last three seconds, the right hand presses against itself above 20 N, the wrist is more than 21 cm from the core and the thumb tip is extended past 10°. In 9056 she briefly finds a grip and later spends 86 of those 90 samples in the same pressure condition. On the 16 held-out trials, the mean share of samples with thumb tip extension past 10° rises from 6% in the first three seconds to 20% in the last three. The problem is concentrated in particular attempts.

The hand has 23 axes and 34 tendon drives per side. The Bin network still uses three closing commands for the right hand (index, three grouped fingers, thumb). See `two_of`, `share_out` and `keep_shape` in [hand.rs](../../rummage/src/d3/hand.rs). Its condensed touch input can register pressure between its own fingers. The actual grip test in [task.rs](../../rummage/src/d3/task.rs) requires opposing contacts on the core. An empty squeeze cannot earn that grip directly. Training also resets at episode boundaries while the interactive solver can continue after a drop.

The traces demonstrate a physical posture problem. They do not establish that Bin training caused the hand seen in other skills. Joint spacing measures the articulated model only. Skin bindings, SDF appearance and device rendering need a separate check against these same frames.

## Protocol

Each run starts from `ana-long3.pi` (identical to `people-policy.bin`) and its value network. Each PPO update uses 64 decisions per environment and eight solver substeps per decision. Compare within each group. The groups differ in exploration, batch size and teacher weight.

- A uses seed 613, 16 environments, noise scale 0.55, 30 updates each. **control1** uses the original reward. **cost1** adds a soft cost on both hands for nearing coupled wrist limits, mismatched finger curl, excessive unloaded closure, thumb extension and tendon activation changes. It relaxes the unloaded curl cost near the core.
- B uses seed 917, 24 environments, noise scale 0.40, teacher weight 0.10, 40 updates each. **control2** uses 35% of the soft cost. **touch2** also filters self-contact from the policy's touch input in training and evaluation. **pressure2** instead keeps normal touch and adds a graded self-pressure penalty above 8 N when ungripped and beyond 18 cm. The penalty saturates at 28 N and 24 cm. No penalty sets a joint coordinate, velocity or muscle activation.
- **base0** is the current policy. **base1** is the same policy with filtered touch, a validation-only test of changing sensation without retraining.

We tested the last policy from each run. Validation used seeds 731–738. The held-out comparison used all five endpoints and the baseline on 9041–9056 with four rim heights and varying clutter. Use fresh seeds for the next decision. This is a small diagnostic with one training seed per group.

## Results

| Policy | Validation lifts / kept (8) | Held-out lifts / kept (16) | Empty squeeze | Last 3 s | Reach (m) | Wrist acceleration (m/s²) | Hand joint speed (°/s) | Falls |
|---|---|---|---|---|---|---|---|---|
| base0 | 2 / 1 | 4 / 4 | 12.9% | 19.5% | 0.58 | 4.62 | 81.3 | 0 |
| control1 | 3 / 1 | 4 / 2 | 8.6% | 17.5% | 0.60 | 5.19 | 106.3 | 0 |
| cost1 | 1 / 1 | 7 / 1 | 21.1% | 33.5% | 0.59 | 4.97 | 96.6 | 0 |
| control2 | 1 / 0 | 2 / 0 | 22.5% | 24.9% | 0.59 | 4.77 | 82.1 | 0 |
| touch2 | 1 / 0 | 1 / 0 | 13.2% | 18.5% | 0.61 | 5.77 | 136.8 | 0 |
| pressure2 | 1 / 0 | 4 / 0 | 24.6% | 36.5% | 0.60 | 4.89 | 90.1 | 0 |

Keep the current controller. Training longer with the original reward produced the strongest new three-second retention on this comparison (control1), but half the retained lifts were lost relative to baseline and joint speed rose. The empty-pressure result for control1 reversed across splits (24% vs 21% on validation and 9% vs 13% on held-out cases). The pressure penalty also reversed relative to its matched control. Filtering touch reduced pressure relative to control2 while increasing joint speed and failing to recover retention. Counting lifts alone would have favoured cost1 despite six failures to hold.

[Per-trial measurements and policy hashes](rummage/checkpoints/ana-grip-ppo.json) include phase breakdowns and both wrists. Maximum change in sampled parent-to-child origin distance across held-out runs was below 0.0002 mm. The [control1 policy](rummage/checkpoints/ana-grip-control1.pi) and [critic](rummage/checkpoints/ana-grip-control1.vf) are research checkpoints only. Neither is loaded by the app. Repeating the first five updates of both touch runs produced byte-identical policy files.

A lift requires the solver's win signal. Retention requires a further 90 consecutive 30 Hz observations with opposing grip and core centre at or above the rim. Motion and pressure cover the first 12 seconds. Empty squeeze is the mean fraction of frames with over 20 N of summed right-hand internal normal contact, no opposing grip and wrist distance above 21 cm. Reach measures peak wrist displacement from the start. Acceleration and joint speed are RMS values from frame differences, averaged across trials. These thresholds flag replay candidates. They are not clinical measures of naturalness.

## Next training regime

1. Give the network separate self-pressure and external touch inputs per digit alongside measured joint angles, speeds and tendon loads. Preserve the arm policy initially. Learn small corrections to finger flexor and extensor drives through the existing muscle system. Test a zero correction against the original policy before retraining.
2. Replay misses and drops from physical states, keep simulating for several seconds and train reopening, reorientation and a second attempt. Include clean holds and deliberate release to avoid teaching constant opening. Vary core size, orientation, clutter and rim height.
3. Score approach, hold and recovery separately. Measure time to release empty pressure after a miss, successful regrasp, force during a stable hold and motion relative to human hand traces. Require retained grips, reach and fall rates to hold up across multiple training seeds before accepting lower acceleration or fewer closed fingers.
4. Compare wrist and fingertip markers with the rendered surface at matching simulation ticks in Bin, Run and Box. A WebGPU laptop can help with that visual check. The contact failures above reproduce in CPU WebAssembly.

## Reproduction

From `lucidleangoose` with Rust, wasm32-unknown-unknown, Node and Linux coreutils, use a fresh result directory.

```sh
out=$(mktemp -d)
bash scripts/ana-grip-ppo.sh "$out" reward 613 30
bash scripts/ana-grip-ppo.sh "$out" touch 917 40
bash scripts/ana-grip-ppo.sh "$out" pressure 917 40
cargo test --locked --manifest-path rummage/Cargo.toml --features hands --bin train3 --test hand_audit
cargo build --locked --manifest-path rummage/ana-bin/Cargo.toml --target wasm32-unknown-unknown --release --features hand-trials
export HAND_WASM=rummage/ana-bin/target/wasm32-unknown-unknown/release/ana_bin.wasm
for split in validation final; do
  HAND_EXTERNAL=0 node scripts/ana-grip-eval.mjs "$split" docs/studies/rummage/people-policy.bin "$out"/reward-613-?.0030.pi "$out"/{touch,pressure}-917-0.0040.pi
  HAND_EXTERNAL=1 node scripts/ana-grip-eval.mjs "$split" "$out"/touch-917-1.0040.pi
done
HAND_EXTERNAL=1 node scripts/ana-grip-eval.mjs validation docs/studies/rummage/people-policy.bin
```
