# One controller for Ana · 28 December 2026

[Quick reactions](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/?v=2302ecce#ana?do=push&respond=1) opens the normal Ana world. In settings, change **React to the red light** to **Hide lights from Ana**. Both lights continue to change for the viewer. Allow time for the last visual samples and muscle activity to subside. The two spheres are visual cues, with no contact forces.

## Who controls what

* The live actor owns one instance of `src/engine/ana/controller.wasm`. Balance (including sports and stretches), Moods, Hands, Dance, Bin and Orchard use that instance. Tune is a separate audio module. The old study binaries have no role in the live actor.
* This is hierarchical control. The activity networks still supply skill-specific commands. In `rummage/src/d3/motor.rs` one 240 Hz path combines rapid visual feedback, slower skill requests and balance. The existing allocator converts requested effort to opposing muscle excitations. The solver integrates forces and contact. The responder never sets a joint, velocity or contact. Protective tumbling takes priority over the fast reach.
* Each of the 71 pairs retains a signed difference of recent excitation commands and a running estimate of squared activation. The latter approximates effort. The active actor carries these and the tick count across in-world activity switches. A new scene initializes its physical body and starts an empty sensory queue. Restarting or reloading a world starts a new episode. Continuous physical transitions and joint training of all skills are still open work.
* The optional reaction policy shares 12 parameters between arms. It blends shoulder and elbow requests using angle, speed, motor history, effort and a filtered left/right visual signal. The constrained Hands bench cannot raise an arm. The other activities can enable this experiment from settings. Only the direct Quick reactions link starts it automatically.

## Reusing the eye

`rummage/src/d3/eye.rs` already rendered a 3D scene for Rummage and Orchard. The quick response uses its 8×6 wide and 16×12 central fields with four rays per pixel, from a head-relative gaze. The image samples simplified simulation surfaces, including the body and nearer obstacles. It is independent of the viewer camera and full WebGPU/SDF display. The existing task policies keep their respective image layouts and gaze behaviour.

The scene colours the active light saturated red before intersections are resolved. A fixed red-excess detector pools the resulting pixels by side. Only that measurement reaches the learned response, sampled at 60 Hz and delayed by three frames. Swapping world positions reverses the signal. Occlusion removes it. In Bin and Orchard **Boost fruit colour in Ana’s vision** changes the fruit material for both historical retina layouts. The extra fruit colour is excluded from the lamp detector. Making fruit more conspicuous changes policy inputs and needs evaluation with each existing network.

## Measured response

The deployed local weights in `src/engine/ana/react.json` came from a 14-round search. The subsequent [14 GitHub workers](https://github.com/danbri/glitchcan-minigam/actions/runs/52317038558) each ran 18 rounds of cross-entropy policy search with a revised paired objective, 12 candidates per round and four trials per candidate. The resulting [policies and comparisons](https://github.com/danbri/glitchcan-minigam/tree/165a671a9b5378897793d014c0c603574702529a/52317038558-ana-react) are on `ml/results`. Seed 14 had the best mean comparison loss on the 64 lit trials starting at 221000. The Star exercise was held out of training.

Each trial runs a second simulated body doing the same activity under the same conditions without the visual cue. A hit requires an extra 5 cm of forward wrist travel relative to the shoulder compared with this control. This discounts motion the underlying exercise already produces. Onsets, side and 0–0.55 kg sleeve loads vary. The stretches include level 2 disturbances. Times below are solver time at 240 Hz, independent of rendering speed. Simulation distances are in the solver's reference body units.

Fresh test seeds 341000–341047, both arms, with the deployed weights

| Activity | By 250 ms | During light | Median to 5 cm among hits | Mean peak extra reach |
|---|---:|---:|---:|---:|
| Balance | 21/24 | 24/24 | 229 ms | 26.8 cm |
| Forward reach | 0/24 | 11/24 | 400 ms | 4.8 cm |
| Chair squat | 1/24 | 20/24 | 329 ms | 6.7 cm |
| Star | 18/24 | 24/24 | 223 ms | 20.3 cm |

Median visual delay was 54 ms. No falls in 96 lit trials or their 96 masked counterparts. Every masked trial showed zero extra forward movement. The measure is directional, so it cannot establish perceptual accuracy or graceful movement on its own. An arm already reaching forward has less room for additional forward travel.

GitHub seed 14 increased hits from 79 to 85 and fast hits from 40 to 42. Its worst combined wrist bend increased from 17.01° to 17.55°, opposite-arm displacement from 2.49 to 2.88 mm, and Star travel fell from 20.3 to 18.9 cm. Keep it for research. The studio retains the local weights. The next objective should reward timely, task-appropriate redirection within the remaining range and preserve ongoing grips.

## Continuous replay

The exact preview uses seed 38. Across 30 consecutive standing cues (65 simulated seconds), the deployed policy added 5 cm on all 30, with zero falls. Median delay to that movement was 254 ms. Here each movement is measured relative to the masked body **and** the position difference already present at cue onset. This prevents residual movement from registering as an instant response. These are repeated observations of a single sequence.

The 15 side switches took a median 242 ms. The 14 same-side repeats took 329 ms and none cleared the 250 ms threshold. In the worst case the wrist was still 24.6 cm ahead of the masked wrist at the next onset. Seed 14 brought the repeat median to 296 ms but still missed every same-side deadline. The next training batch should include double cues with varied spacing, score fresh travel from onset and penalize residual offset and wrist loading on return. Keep the simultaneous no-light reference and evaluate retention if either hand is holding something.

## Fruit and regression checks

The four Bin seeds and four crop starts each ran 300 control frames with ordinary and exaggerated colour. Bin lifted once in each condition (seed 1 ordinary, seed 4 boosted) and dropped both. Orchard picked zero in each condition. Neither fell. Colour boosting stays opt-in. The six 180-frame summaries from `ana-hand-skills.mjs` with the response disabled matched the prior task binaries byte for byte. This includes the existing falls during Run and pushed Shadowbox. The controller change does not resolve those falls or establish anatomically correct grasping.

## Reproduction

From lucidleangoose, with Rust's wasm32-unknown-unknown target and the app dependencies installed

```sh
bash scripts/build-ana-controller.sh
cargo test --locked --features hands --manifest-path rummage/Cargo.toml --lib
node tests/ana-motor.test.js
node tests/ana-articulated.test.js
node tests/ana-stretch.test.js
node scripts/ana-vision-check.mjs
node scripts/ana-reactions.mjs
node scripts/ana-grip-eval.mjs comparison docs/studies/rummage/people-policy.bin
node scripts/ana-hand-skills.mjs
cargo build --locked --release --features hands --manifest-path rummage/Cargo.toml --bin react3
rummage/target/release/react3 src/engine/ana/react.json 48 341000 > /tmp/ana-react.txt
```

Each row contains seed, side, activity (0 balance, 1 reach, 2 chair, 3 star), mask, loss, detection tick, movement tick, peak extra reach, opposite-arm movement, maximum wrist bend in degrees, peak wrist speed and fall flag. Ticks are relative to light onset. A missing event has value 999. Exclude those entries from latency medians and count them as misses. The observer records movement after the light too, so use the peak extra reach during illumination for the hit count.
