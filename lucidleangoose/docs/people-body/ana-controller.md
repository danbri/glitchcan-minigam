# One controller for Ana · 28 December 2026

**31 December 2026.** [The v3 audit](ana-control-postmortem.md) found joint requests upstream of muscle recruitment. Training is stopped. Follow [current owner decisions](../../skills/ana-holosuite/SKILL.md) before reusing the dated instructions or results below.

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

## Training repeated reaches on GitHub

Run `muscle-practice.yml` on `wip/ana-anatomical-paths` with job `ana-recover`, 14 seeds and a 25 minute training limit per seed. Each worker starts from the live weights and runs 20 rounds of 12 candidates. Each candidate faces two repeats and one switch with varied forearm loads and cue spacing. The judge uses a masked twin and subtracts the offset present at the second onset. A miss counts as 136 ticks. All policy changes affect muscle requests only.

The workflow ranks candidates on eight common seeds by falls then mean loss. Only the winner and live weights run on the fresh set. Each run saves its training seeds, round checkpoints, policies, comparison rows, validation seed and decision on `ml/results` under `<run-id>-ana-recover`. The job summary also contains the decision. The workflow never publishes a policy. Review `scripts/ana-recovery.py` for the thresholds.

[Run 52337315605](https://github.com/danbri/glitchcan-minigam/actions/runs/52337315605) saved [280 checkpoints and the comparison](https://github.com/danbri/glitchcan-minigam/tree/7608827b5860ed4e89c9cc35871804194cd2c33a/52337315605-ana-recover). **Hold seed 10.** On 48 fresh same-arm pairs, median latency improved from 342 to 288 ms. Neither policy cleared 250 ms on a repeat. This set varies loads and spacing, unlike the 329 ms continuous preview replay. On 48 switches the candidate reduced average fresh travel from 24.9 to 21.3 cm. Mean RMS forward wrist acceleration rose from 0.99 to 1.21 m/s². Both retained one core for three seconds in eight Bin trials with lights. No falls. [Full report](https://github.com/danbri/glitchcan-minigam/blob/7608827b5860ed4e89c9cc35871804194cd2c33a/52337315605-ana-recover/review/report.md).

For the next search, include switch travel and acceleration relative to the live controller in candidate selection. The existing absolute penalties allowed faster recovery to outweigh those losses.

## Successive GitHub training cycles

[The first continuous run](https://github.com/danbri/glitchcan-minigam/actions/runs/52346039692) starts the `ana-loop` job of `muscle-practice.yml` on `wip/ana-anatomical-paths`. It reads seed 10 from the previous study as a research starting point. The deployed weights remain the reference. Each cycle uses 14 workers with 16 rounds of 12 policies per worker, and a 25 minute training timeout per worker. GitHub performs the learning, comparison, verification and handoff. No model call is needed to queue a successor.

The extra six parameters learn how to maintain effort, recruit opposing muscles after a light fades, and react to a new cue while previous activity subsides. They use two fading traces of the delayed visual drive, shared bilaterally. Previous 12-weight policies have six zero gains and keep their behaviour. The muscle allocator still handles all effort requests. Rebuild the unified controller before evaluating new weights. An old WebAssembly module has insufficient space for them.

Each trial compares reach, wrist bend and acceleration with the live response on identical inputs. Workers vary exploration size and the cost of moving less smoothly. On a common set, rank candidates by response time with penalties for limited travel, acceleration, wrist bend, unwanted movement and misses. Seed the next generation with the best comparison policy so far, the current winner and alternatives. Keep some workers exploring from the original. The comparison archive is separate from the studio weights.

**Stopping rule.** Only the selected candidate is evaluated on fresh paired cues, single cues and masked controls, plus a fixed Bin test including an actual three-second hold. A pass requires the median same-arm response to reach 5 cm of new travel within 250 ms. See `review` in `scripts/ana-recovery.py` for the simultaneous limits on other skills. A second independent set including fresh Bin scenes must also pass. Both sets require retention at least as good as the live model. These are quantitative screens. Inspect the animation before adopting any new weights.

**Storage and oversight.** Each run saves checkpoints and `review/{report.md,ranking.json,state.json}` under `<run-id>-ana-loop` on `ml/results`. Only a completed HOLD with durable storage dispatches a successor. A PASS stops for review. No automatic deployment. To pause, set repository Actions variable `ANA_STOP` to `1` before the continuation job, or cancel the current run. To resume after a pause or infrastructure failure, clear the variable, check for an existing active run, then dispatch `ana-loop` with the last saved HOLD run ID in `previous`. A value of 0 starts a separate search from the recovery study. Check the transfer and decision logic with `python3 tests/ana-recovery.py` and sensory behaviour with `node tests/ana-motor.test.js`.

After the confirmation set, passing candidates must also sustain the 250 ms median over the 14 same-arm repeats in the 30-cue studio replay with no falls or misses. The replay reads the same solver samples without loading the renderer. All 30 reference rows matched the original actor replay byte-for-byte. See [the most recent completed report](https://github.com/danbri/glitchcan-minigam/blob/ml/results/ana-training.md) and follow its link to the raw trials.

## Red signal stability

A two-cue replay of cycle 4 showed the delayed red measurement jumping between roughly 0.25 and 1.0 while the same lamp stayed active. As the head moves, the lamp crosses samples on the coarse retina. A second acceleration peak followed these changes. The search now learns two additional parameters for contrast compression before the existing motor filter. The response to measured red intensity `x` is `x (1 + k p) / (1 + k x)`, where `k` is the strength and `p` is the unchanged intensity. This monotone map preserves darkness and operates only on delayed measurements. The detector, occlusion rules and visual telemetry remain unchanged. Old 12- and 18-weight files use zero compression. The 20-weight models require the matching controller build. New runs include both unmodified starts and alternative contrast settings. The release criteria remain the same.

The continuous check also compares peak and RMS acceleration in three dimensions across both wrists. It samples physical positions at 30 Hz over the full 65 seconds, including returns, using second differences that span cue boundaries. Both readings must stay within 5% of the reference. This catches a sharp isolated jerk that the earlier mean forward acceleration could miss.

## Protecting the rest of the repertoire

[Cycle 7](https://github.com/danbri/glitchcan-minigam/actions/runs/52352441260) made 48 of 48 same-arm deadlines but lost six hits on single cues. Five came from Chair. Repeated-reach training now includes an additional single cue per rollout. A 16-round worker covers each arm three times in Chair and three times in Forward reach, once in Star and once in Balance. The reward compares fresh travel and latency with the deployed policy under matched starting conditions.

Each worker also replays 16 common exercise seeds starting at 530000, both arms with and without sight. Selection charges separately for hits lost in each exercise so a gain elsewhere cannot erase the loss. Previous checkpoints can still seed the search. The older comparison scores omit these exercises and are excluded from the new ranking. None of these rows belongs to either independent validation set.

## Interrupted lift regression

[Cycle 9](https://github.com/danbri/glitchcan-minigam/actions/runs/52354163054) met the timing target on both draws. In the fresh Bin set it lost the core 0.10 s after the lift in scene 2326108206, with a 0.71 m rim and no junk. The live policy retained it at three seconds. Individual replays reproduced both outcomes. Of the four cycle winners from 6 through 9, only cycle 8 kept this hold.

Every worker now runs that scene with the actual WebAssembly controller and lights. It is an explicit comparison example. It cannot count as independent evidence. Prefer candidates that keep the grip without falling, then rank by movement quality and speed. If all drop it, continue the search. The other eight fixed Bin scenes and eight fresh confirmation scenes still apply. Check the per-worker interruption.json for the first loss after lifting and the three-second retention test. Reproduce from lucidleangoose with

```sh
REACT_POLICY=src/engine/ana/react.json node scripts/ana-grip-eval.mjs interruption docs/studies/rummage/people-policy.bin
```

## Smooth repeated movement

[Cycle 10](https://github.com/danbri/glitchcan-minigam/actions/runs/52355316849) reached 250 ms on both paired draws. Peak three-dimensional acceleration in the uninterrupted studio replay rose from 7.58 to 8.72 m/s² while RMS decreased. The median repeat also took 256 ms in the replay.

The paired reward now penalises increases in peak three-dimensional acceleration from 30 Hz second differences of both wrist positions. Each GitHub worker additionally runs a 65 s comparison sequence (seed 530101) with the same number of repeats and switches as the studio, in a different order and with different onsets. Selection measures how long it takes to move 5 cm, the reach, peak and RMS acceleration, wrist bend, falls and misses. A low average cannot cancel a peak penalty. The final uninterrupted replay still uses the original studio sequence (seed 38) and limits.

## Tactile feedback during a visual interruption

[Cycle 13](https://github.com/danbri/glitchcan-minigam/actions/runs/52358367360) made all 96 repeat deadlines, then dropped the core 1.2 seconds after lifting it in scene 2734720206. This second interrupted lift joins the first as a known comparison case. A pass now requires both holds plus the original tests. A gain on another scene can no longer offset losing a live three-second hold on either validation set.

A 21st gain allows the controller to moderate the extra shoulder and elbow effort on the loaded side. The input uses the smaller of the thumb and finger contact loads from the previous simulation step, including friction. It can also respond to self-contact. The signal saturates with force (half strength at 1 N) and is filtered over 55 ms on rising pressure and 200 ms on release. Only the additional effort requested by the light response changes. The ongoing skill, muscle allocation, contact forces and visual sensing are unchanged. Both hands share the gain and keep separate pressure histories. No part of the motor reads the grip evaluator.

Alternate GitHub workers vary the gain between 0 and 1. The others inherit it from earlier weights. Selection evaluates both holds before comparing speed and smoothness. A zero gain reproduces the earlier response and is the default for 12-, 18- and 20-weight policies. An isolated replay of cycle 13 with gain 0.75 recovered the second hold and lost the first, so a fixed gain would be premature. To rebuild the matching WebAssembly module, run scripts/build-ana-controller.sh.

[The original cycle 14](https://github.com/danbri/glitchcan-minigam/actions/runs/52359530113) passed the older one-scene test. The rebuilt module reproduced the full studio replay byte for byte. It also reproduced the loss in the newer scene at 1.2 s, so those weights were withheld. [The tactile search](https://github.com/danbri/glitchcan-minigam/actions/runs/52360906939) resumed from cycle 13. Use run IDs to distinguish the two cycle 14s.

Only 3 of 14 policies on each of the first two tactile runs kept both interrupted lifts. To separate the effect of pressure feedback from all other changes, each GitHub worker now tries its original gain and 0, 0.35, 0.7 and 1 on **the same reach**. Rank by falls, retained lifts, duration capped at six seconds per scene, then unusual digit postures, wrist bend and acceleration. Archive each alternative under touch/. Re-run every comparison with the selected gain before screening against the live policy. No test scene is included in this gain search.

## Verified response for comparison

[Cycle 16, worker 6](https://github.com/danbri/glitchcan-minigam/actions/runs/52363013569) passed on d0cf6a77, before the later same-reach gain search. The [archived report](https://github.com/danbri/glitchcan-minigam/blob/03864359/52363013569-ana-loop/review/report.md) contains the paired trials, independent confirmation and uninterrupted replay. The exact policy in src/engine/ana/react-trained.json enables tactile feedback with gain 1. Open [Trained reach](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/#ana?do=push&respond=trained) or [Reference](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/#ana?do=push&respond=1) for the same two lamps and sequence. The optional trained link leaves the 12-weight reference and other activities unchanged.

For each cue, measure 5 cm of new wrist travel relative to the shoulder after subtracting the matching masked movement and the offset at onset. Median same-arm time was 246 ms and 250 ms on two sets of 48. 72 of 96 repeats met 250 ms individually. The 30-cue sequence gave 250 ms compared with 329 ms for the reference. The peak wrist acceleration dropped from 7.58 to 7.21 m/s² and RMS from 1.44 to 1.42 m/s². Both known interrupted lifts were retained. In the 16 other Bin trials the trained policy retained two cores for three seconds and the reference retained one. Grasping remains unreliable. These are measurements in simulation time. They do not assess the appearance of the rendered hand or device frame rate.

Reproduce the two archived files with

```sh
node scripts/ana-reactions.mjs src/engine/ana/react-trained.json
REACT_POLICY=src/engine/ana/react-trained.json node scripts/ana-grip-eval.mjs interruption docs/studies/rummage/people-policy.bin
```

## After the picnic

Open `#ana?do=bin&story=picnic` in the studio. The exercise uses the same actor, body, renderer, motor and trained Bin policy as Rummage. The reaction lights start off. Replay repeats the layout. Next bin cycles through three selected examples (68, 83 and 54, with one, two and one paper balls). These are demonstrations selected from a layout search, so the results give no estimate of performance on unseen bins.

The Bin policy searches, grips and lifts. After the hand has dipped below the rim, opposing finger and thumb pressure above it enables a separate feedback controller. It uses the known crate location and the hand's measured position and speed. The arm Jacobian converts a capped horizontal correction into requests for the existing muscle allocator. The fingers begin opening when the projected hand path clears the rim over the crate, or after losing contact. The core remains a free rigid body throughout. Only the scorer looks at its coordinates to check for a landing inside the crate at under 0.12 m/s for 12 consecutive control steps. A release alone is insufficient.

A default crosswind acts on the torso two seconds into the trial, after the brief lead-in. Gust replaces it with a pulse from the other direction. The leaves illustrate the impulse. The controller gets no wind timing signal. On the opening layout, release began at control step 83 under the default wind, 84 in calm air and 89 with Gust at step 60. Gust at step 9 caused a miss. Closing the eyes or disabling touch prevented the lift during the seven-second test. Run `node tests/ana-cleanup.test.js` to reproduce these comparisons with the shipped solver. Transfer is feedback-controlled and the destination is supplied. Learning the transfer, locating unfamiliar crates and recovering dropped objects remain open tasks.

**Unselected bins** starts at seed 41000 and advances by one on Next bin, alternating one and two paper balls. Replay keeps the current seed. With the default gust, over 210 control steps per layout, the first 24 consecutive layouts produced 15 grips, 10 cores above the rim, 8 switches to carry, 4 settled landings and zero falls. The counters measure separate events. This is a fixed diagnostic set now. Use new seeds to evaluate future training. Reproduce with `node scripts/ana-cleanup-eval.mjs`.

The preview includes a silent WebGPU capture of the first example. The actor advanced in 1/24 s increments and the browser rendered one frame for each increment. The recording shows simulation time, independent of rendering throughput on a phone.
