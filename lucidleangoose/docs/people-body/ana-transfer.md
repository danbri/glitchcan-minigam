# Ana • anatomical skill transfer

Opt in with `#ana?do=bin&solver=paths`, `#ana?do=pick&solver=paths` or `#ana?do=dance&solver=paths`. These use CPU WASM. Balance retains the WebGPU comparison. The existing network requests effort through virtual opposing pairs. The allocator activates muscles with bounded rates. Only tension along the 84 paths contributes voluntary moments to the solve. Guides and moment arms remain provisional. Keep the shared fields, tissue and appearance changes independent.

## Starting checkpoints, 27 December

Direct transfer gave five falls in six dance cases and no successful lifts. PPO resumed from dance-policy, orchard-policy and the ana-state critic/policy for Bin, followed by output group tuning on cases 1–3. These six-case comparisons include tuning cases.

| Test | Original pairs | Paths |
|---|---:|---:|
| Dance upright 12 s | 6/6 | 6/6 |
| Dance family 1 upright | 6/6 | 5/6 |
| Orchard win | 6/6 | 1/6 |
| Orchard noise 283 win | 5/6 | 0/6 |
| Bin win | 5/6 | 0/6 |

Bin managed six grip ticks on seed 3. Check finger guides, closure and retention during lift. Standing alone is insufficient. Compare wrist travel, beat response and RMS wrist jerk (third difference at 30 Hz in m/s³, sensitive to impacts and episode length). Compare matching intervals before judging fluidity.

## Resume and evaluate from lucidleangoose

Use Rust 1.90 with wasm32-unknown-unknown, Node and the project dependencies. On the training machine run

```sh
export PATH=/tmp/cargo/bin:$PATH CARGO_HOME=/tmp/cargo RUSTUP_HOME=/tmp/rust
bash scripts/ana-night.sh /workspace/ana-night 1798447860
```

The lock prevents duplicate runs. Stop by 08:51 UTC on 28 December. The script resumes each local .paths.pi and .paths.vf pair or seeds from the app policy with a fresh critic. New training penalizes activation changes and spikes in angular jerk. The local directory contains live files. Copy between saves and keep the matching critic and gains when promoting a candidate.

```sh
cargo test --locked --manifest-path rummage/Cargo.toml --features paths --lib paths::tests
sh scripts/build-ana-paths.sh
node scripts/ana-transfer.mjs
FAMILY=1 node scripts/ana-transfer.mjs dance
NOISE=283 node scripts/ana-transfer.mjs pick
POLICY=/workspace/ana-night/bin.paths.pi node scripts/ana-transfer.mjs bin
node --test tests/ana-{anatomy,paths,paths-gpu}.test.js tests/muscle-body.test.js
npm run build
```

POLICY uses transfer.js gains unless INIT supplies a JSON array. Vary rim, junk, family and noise. Check rendered motion before promoting. Retain previous weights on regressions. Fetch before saving to the WIP branch. No release.

## Exploded anatomy

Open Anatomy → Explode on Ana, or open `atlas/` on the built site. Reassemble, drag the separation slider or step through the ten landmarks. The plate shows a fixed frontal reference pose. Bones, muscles and schematic organs come from the same SDF bricks as the figure. Ghost bones and a skull provide registration. Separation is a display transform only. Live forces remain in the Anatomy panel. Rebuild the projections after changing the fields with `node scripts/layers/ana-atlas.mjs` (ImageMagick with WebP support).

## Walking and balance

Use `#ana?do=push&solver=walk` in the studio. **Stop walking** withdraws the request. The reflex must complete the last step and regain balance. **Walk** starts a fresh 30-second request. In Settings, enable **Walk beyond 30 seconds** to test continuous gait. **Push** defaults to 8 N·s in this mode. The existing JS audit and WebGPU comparisons keep their own routes.

The anatomical Rust/WASM solver uses the original voluntary step and capture-point reflexes. Cross-entropy search trains a 17-parameter feedback policy on episodic return with alternating lead legs, then a second search evaluates perturbations in the browser WASM. The policy requests timing, foot placement, pressure targets and reflex gains. It cannot write poses, velocities, contact impulses or joint torques. All voluntary effort goes through recruitment and the 84 path tensions. The existing rendering and geometry stay shared.

The saved policy is the candidate scoring 4.32487 in the second search. A later candidate scoring 6.18139 survived the short strength variations but fell at 21.3 s on the longer unperturbed walk. Keep the longer test as a selection gate.

* At nominal strength the saved policy made 38 alternating landings and progressed 2.20 m in the 30 s request followed by 15 s of balance. It remained upright. Peak lateral displacement was 9.2 cm. Integrated load-weighted horizontal contact speed was 0.224 m. This is a slow short-step gait with measurable slip.
* Progress uses the least advanced of pelvis and ankles relative to the starting ankle. Count a landing only after unloading below 10 N, lifting the ankle past 95 mm above the floor, advancing over 50 mm, loading above 40 N and alternating sides. Sample at 60 Hz, solve at 240 Hz.
* Continuous walking fell after 46.1 s. A 1% strength increase or a sideways push can still spoil a walk. From standing, four cardinal 8 N·s pushes passed, three of four at 15 N·s passed and all four at 30 N·s failed. These are deterministic checks on one body. Robustness and natural speed remain open.

From lucidleangoose with the toolchain above, use a fresh log for each run. Keep training outputs outside the checkout. Promotion is manual after checking long walks, deliberate stops, perturbations and slip.

```sh
sh scripts/build-ana-paths.sh
cargo build --locked --release --manifest-path rummage/Cargo.toml --features paths --bin walk3
POLICY="$(cat src/engine/ana/walk.json)" rummage/target/release/walk3 90 > /tmp/stride.log
node scripts/ana-walk-train.mjs /tmp/stride.log 120 > /tmp/webwalk.log
POLICY="$(tail -1 /tmp/webwalk.log | cut -d' ' -f2-)" node scripts/ana-walk.mjs
node --test tests/ana-walk.test.js
```
