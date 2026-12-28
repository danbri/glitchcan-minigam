# Independent finger control for Ana

28 December 2026 · Bin research on the 49-link solver

**Keep the deployed policy.** Independent control removes a common cause of the empty squeeze. It still loses grips, and pressure alone misses awkward joint combinations. [Earlier comparison](ana-grip-ppo.md) documents the original failure.

## What changed

The experimental Bin actor uses the existing visual and balance network for the body. Its three closing outputs and common finger co-contraction output are discarded. The right hand bypasses the old precision-grip template. The arm network still receives its familiar compressed hand observations.

The [finger network](../../rummage/src/d3/fingers.rs) takes 136 inputs. These include all 23 measured angles and speeds, activation and relative force in 34 tendons, separate self-pressure and external pressure for each digit and the palm, the estimated core location in palm coordinates and seven previous arm commands. It never gets the true target position or a label identifying the core. The judge has access to both.

The 20 digit outputs request signed effort from the existing muscle allocator. A local damping reflex uses the same allocator. Seven bounded corrections to the arm and wrist commands allow a second reach. Only muscle tension, passive tissue and external forces move the articulated body. No pose playback, direct velocity edits, grasp attachment or SDF changes.

[Training](../../rummage/src/bin/finger_ppo.rs) uses clipped PPO with 12 environments, 64 decisions per update and eight physical substeps per decision. Each run used 60 updates, giving 184,320 PPO decisions across four runs. The count excludes teacher examples and scoring.

- **Scratch** starts the new network with small random weights. The body policy is frozen throughout.
- **Demo** and **Repeat** first fit muscle requests inferred from real solver rollouts of the previous controller. Only approaches reaching at least four successive opposed samples contribute, and samples with 8 N or more internal pressure are discarded. This teacher can still pass on poor joint coordination. Demo uses seed 1401 and Repeat uses 2579.
- **Refine** also varies core size by ±8%, keeping density constant and resettling the props. It asks the teacher for labels in private copies of states reached by the learner. This tests two changes together. Scratch and Refine use seed 1401.

Training continues after a miss or loss. A replay bank retains physical state including joint velocities, tendon state, visual belief and object motion. Up to 35% of starts are drawn from missed or lost attempts when available. Demonstration runs also practise from pre-contact and held states. The reward pays for opposition, lift, continued hold and one regrasp after opening. Unloaded activation and self-pressure cost more away from the core. **A practice hold can start with the core already in hand.** Only fresh-start evaluations count towards acceptance.

## Human measurements

[Leap Motion sample recordings](https://github.com/leapmotion/leapjs-playback/tree/4ff4b5b3730fcf3c99e14129b76d65cac8ce2651/recorder/recordings) supply a weak movement prior. [The extractor](../../scripts/ana-finger-reference.mjs) verifies SHA-256 hashes, resamples by timestamp to 30 Hz and measures the unsigned bend between the proximal and middle finger bones. Spread is the difference between the most and least bent fingers in a frame. The thumb is excluded.

| Clip | Frames | Median bend | 95th percentile bend | 95th percentile speed | 95th percentile spread |
|---|---:|---:|---:|---:|---:|
| Waiting | 90 | 22.60° | 33.25° | 133.46°/s | 21.76° |
| Grab | 99 | 46.20° | 80.46° | 193.50°/s | 12.54° |
| Pinch | 70 | 15.57° | 54.08° | 53.99°/s | 41.69° |

The reward uses soft excess costs for waiting bend, speed above the waiting or grab reference and spread above the waiting or pinch reference. Near a grasp the fingers may curl freely. These three short optical recordings include tracker noise. They cannot establish population limits, wrist anatomy or human contact forces. No recording is played in the app.

## Fresh-start results

Seeds 731–738 were used for validation and 18201–18216 for the development comparison. We ran the two retained experiments and the current controller on another 24 cases, seeds 30101–30124. All Bin trials started from standing. There were no falls.

| Cases | Controller | Grip | Lift | Kept | Empty squeeze | Mismatch | Wrist >45° | Thumb extension | Reach | Wrist acceleration |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 8 | Current | 6 | 2 | 1 | 20.94% | 0.31 | 11.2% | 24.7% | 0.62 m | 4.92 m/s² |
| 8 | Scratch | 0 | 0 | 0 | 0.00% | 0.45 | 26.0% | 0.0% | 0.56 m | 4.71 m/s² |
| 8 | Demo | 2 | 0 | 0 | 0.00% | 0.77 | 5.1% | 1.4% | 0.59 m | 5.04 m/s² |
| 8 | Repeat | 1 | 1 | 1 | 0.03% | 0.68 | 10.0% | 2.8% | 0.58 m | 4.69 m/s² |
| 8 | Refine | 4 | 0 | 0 | 0.00% | 0.23 | 8.3% | 7.9% | 0.60 m | 4.94 m/s² |
| 16 | Current | 12 | 5 | 2 | 9.50% | 0.18 | 5.9% | 11.4% | 0.60 m | 4.72 m/s² |
| 16 | Scratch | 0 | 0 | 0 | 0.00% | 0.48 | 41.7% | 0.0% | 0.60 m | 4.57 m/s² |
| 16 | Demo | 4 | 1 | 1 | 0.00% | 0.67 | 7.3% | 4.2% | 0.58 m | 4.85 m/s² |
| 16 | Repeat | 5 | 1 | 0 | 0.02% | 0.57 | 10.5% | 2.4% | 0.59 m | 4.78 m/s² |
| 16 | Refine | 8 | 4 | 1 | 1.53% | 0.23 | 7.2% | 11.2% | 0.59 m | 5.05 m/s² |
| 24 | Current | 18 | 5 | 2 | 22.19% | 0.27 | 5.2% | 22.6% | 0.59 m | 4.92 m/s² |
| 24 | Demo | 6 | 2 | 1 | 0.01% | 0.63 | 5.9% | 4.7% | 0.58 m | 4.96 m/s² |
| 24 | Refine | 10 | 2 | 0 | 0.00% | 0.22 | 7.7% | 11.5% | 0.59 m | 5.10 m/s² |

On the last 24 cases Refine kept reach, removed heavy empty pressure and reduced thumb extension. It also spent more time past 45° at the wrist, moved more abruptly and lost both lifts. Pressure alone cannot grade hand shape. Demo had even more finger mismatch despite very little pressure. No candidate passed the paired screen. The next training target is sustained opposing grip during the transition from grasp to lift, with separate credit for fresh acquisitions and holds that start from a saved grip.

The shared actor check sampled 180 frames per activity. Changing the Bin weights left the recorded motion metrics for Orchard, Dance, Run, Box and Breakfall identical, with fixed Orchard sensory noise. The run still fell during this test, the boxing trial included an intentional push, and the breakfall drill did not register a fall. These observations do not demonstrate that those separate controllers can recover reliably.


Each trial lasts 12 seconds with extra time for confirming late holds. A lift uses the solver's win signal. Keeping it requires another 90 uninterrupted observations above the rim with opposing grip. Empty squeezing counts frames with over 20 N of internal pressure, no grip and the wrist over 21 cm from the core. Mismatch is the average number of fingers with disproportionate knuckle, middle or tip curl, a screening heuristic. A transient loss of contact may be counted as a regrasp. The gate also checks motion extent, acceleration, falls, wrist limits, speed and thumb extension.

[Measurements and checkpoint hashes](rummage/checkpoints/ana-fingers.json) include per-case scores. The policy and critic pairs `ana-fingers-demo` and `ana-fingers-refine` are research checkpoints. The app never imports them by default. Use fresh seeds for further selection.

## Repeat the checks

Run from `lucidleangoose` with Rust, wasm32-unknown-unknown and Node. Use new output folders. A nonzero exit after scores with a list of reasons means the paired screen rejected the policy. No command publishes a candidate.

```sh
bash scripts/ana-finger-ppo.sh /tmp/ana-demo 1401 60
# Other runs use DEMONSTRATIONS=0 for Scratch, seed 2579 for Repeat, or REFINE=1 with seed 1401 for Refine.
cargo test --locked --manifest-path rummage/Cargo.toml --features hands --bin finger_ppo --test hand_audit
node tests/ana-articulated.test.js
node scripts/ana-hand-skills.mjs
export HAND_WASM=/tmp/ana-demo/fingers.wasm
export FINGER_POLICY=docs/people-body/rummage/checkpoints/ana-fingers-demo.pi
node scripts/ana-hand-skills.mjs
node scripts/ana-grip-eval.mjs confirm docs/studies/rummage/people-policy.bin
```

For the reference table, put `Waiting-110fps.json.lz`, `grab.json.lz` and `pinch-57fps.json.lz` from the pinned source in a separate directory with `lz-string@1.5.0` installed there. Run `node scripts/ana-finger-reference.mjs /path/to/directory`.

The existing Bin actor accepts `fingerTrial: { wasm, policy }` as an optional field in its options object. Supply local byte buffers for the hand-trials build and the policy. The shared actor check uses this route. Other activities use their own controllers. These are numerical checks of the simulation and actor, with no assertion about the rendered silhouette.
