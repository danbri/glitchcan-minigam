# Ana • learning to stretch

28 December 2026 · WIP · [Transfer notes](ana-transfer.md) · [Latest joint training](#joint-exercise-training)

In the shared app, open `#ana?do=push&solver=walk&drill=flow`. Use **Drill** to repeat Star stretch, Forward reach or Chair squat. The individual route values are `star`, `reach` and `chair`. The flow rotates through all three on one continuously simulated body. The count advances after the return to standing. **Stop drill** withdraws the request. Restart resets the episode and random sequence.

**Wait for a steady stretch** is on by default. Turn it off for a fixed rhythm. **Stretch gusts and shoves** starts at Calm. Choose **Build up gradually** to go up one level after three good repetitions, or down one after an imperfect block. A fixed level makes comparisons easier. Changing a practice setting restarts the episode.

## What earns a repetition

| Exercise | Movement goal | What else must happen |
| --- | --- | --- |
| Star | Both wrists travel outwards to roughly shoulder height | Limit forward swing and keep the shoulders level |
| Forward reach | Both wrists reach forward at roughly shoulder width | Keep both feet planted and avoid leaning forward to buy reach |
| Chair | Reach forward while lowering the pelvis about 5 cm | Both knees bend about 0.52 rad beyond standing and then extend again |

The teaching signal uses shoulder-relative wrist positions in metres. The target sweeps an arc of radius 51.5 cm with 6.5 cm of offset on the other horizontal axis. Both sides have to meet the goal at the same time. The learner pays for tracking errors, foot displacement, arm and leg compensation, trunk and head tilt, hand curl away from relaxed, activation, wrist speed and changes in wrist velocity. Wrist acceleration is sampled at 30 Hz. It is one measure of smoothness and cannot establish visual realism.

The rise and return each take 1.25 s. The timed hold lasts 0.9 s. The sensed hold ends after 0.4 continuous seconds of good form or times out at 1.8 s. Both modes require that same 0.4 s of good form plus a steady final 0.25 s of the 0.7 s settling phase. Timeouts earn no hold credit. The checks include both feet bearing load, slow wrists, a quiet centre of mass, head and trunk orientation, knee and elbow alignment, pelvis height and wrist error below 13.4 cm. Even a brief foot displacement of 5 cm or combined wrist bend and deviation of 0.57 rad fails the repetition. These are training tolerances, not clinical norms.

A disturbance has a random horizontal direction, onset and magnitude. A 0.1 s shove or 0.6 s gust delivers a raised-cosine impulse at the chest through the external-force path. The four levels sample 60–100% of 3, 6, 9 and 12 N·s respectively. The policy receives no advance warning. The gust approximates wind as a single resultant force on the torso.

## What learned

The existing 49-link solver supplies the balance reflex and both hands. The lesson defines the phases, grading and a family of feedback controllers. Episodic cross-entropy search fitted 13 shared parameters for shoulder and elbow requests, chair depth, hip and trunk effort, balance feedback, hand tone and resting arm position. Each generation compares 12 entries on the same three timed exercises with common disturbance seeds, retains the best and averages the top four. Training advances from calm to level 3. Level 4 and the continuous sensed sequence are reserved for evaluation.

The policy requests muscle excitation through the usual allocator, including the bilateral tendon controller. Only the common episode initialiser sets the starting joint coordinates. The shared SDF renderer and the other tasks' policies are unchanged. This is a small learned feedback policy. The Bin and Orchard neural networks have yet to learn from it.

## Paired results

For each controller we ran one calm set and 12 fresh seeds at each of four disturbance levels. Each set contains three separate timed trials and one three-part sensed flow. That gives 294 repetitions across 196 episodes. The same seeds are reused across exercises, so the repetitions are correlated.

| Exercise | Starting passes / 98 | Trained passes / 98 | Mean wrist acceleration RMS, m/s², start → trained | Trained mean peak reach of the shorter side |
| --- | ---: | ---: | ---: | ---: |
| Star | 86 | 97 | 13.441 → 0.978 | 50.0 cm |
| Forward reach | 60 | 96 | 0.931 → 0.896 | 50.1 cm |
| Chair | 95 | 96 | 0.932 → 0.876 | 49.2 cm |

Passes went from 241 to 289 with zero falls for either controller. Peak combined wrist deviation went from 16.0° to 12.6°. The average chair descent increased from 4.2 to 4.9 cm. Mean peak reach decreased by 0.4–1.3 cm depending on exercise. The largest smoothness improvement was in Star.

The trained policy passed 142/147 timed trials and 147/147 repetitions in sensed flows. In separate WebAssembly replays of the five timed misses, waiting for stability rescued Star and Reach at seed 304000 and Reach at 303004. Chair still timed out at 304000 and 304011. A 15-repetition WebAssembly flow at the app seed of 38 reached level 4 and passed all 15 without resetting. There has been no device or visual validation of these stretches.

## Reproduce from lucidleangoose

```sh
cargo build --locked --release --features hands --manifest-path rummage/Cargo.toml --bin stretch3
trainer=rummage/target/release/stretch3
"$trainer" train 14 0 > /tmp/tracking.json
"$trainer" train 16 1.2 > /tmp/smooth.json
"$trainer" baseline 12 300000 > /tmp/before.txt
"$trainer" src/engine/ana/stretch.json 12 300000 > /tmp/after.txt
node tests/ana-stretch.test.js
```

The first search prioritised tracking. Its wrist acceleration increased on two exercises. The second added a mean squared acceleration penalty and missed chair holds. We compared blends using 20%, 35% and 50% of the first policy by parameter, with the remainder from the second. All passed 78/78 on the smaller selection set (three seeds per level, base 90000). The saved 20% blend had the lowest mean wrist acceleration. The table uses the separate base 300000 set.

Each output row gives level, exercise (0–2 or 3 for flow), seed, index within the episode, pass, cost per tick, peak bilateral reach, peak pelvis descent, peak combined wrist angle in degrees, peak foot displacement, wrist acceleration RMS, best hold streak and final settle streak. Streaks are in ticks at 240 Hz. A terminated episode prints `fall` in the pass column. Match rows using the first four columns because workers finish in different orders.

## Paced flow · 28 December

Open [Paced flow](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/?v=c84ba4af#ana?do=push&solver=walk&drill=paced). In settings select a weight per forearm and a sensory test. Restart repeats the same draws. **New stretch cues and gusts** changes the seed. Pace cues are simulated inside the exercise and identified in the status text. No device microphone or camera is used. The load changes inertia and mass, with no visible prop.

The teacher generates two events during a 0.7 s preparation phase. Each repetition randomly uses light, taps or both. The intended rise and return each take three times the interval, about 0.94–1.56 s. A single head-relative visual receptor senses a virtual light 2 m ahead with 83 ms latency. Acoustic impulses go through the same causal 16 kHz ear as Dance, followed by a noisy 70 ms delay. An interval detector uses light when available, then sound, then the ordinary 1.25 s pace as fallback. It does not receive the chosen gap. The judge compares the estimate with the gap and requires error ≤50 ms in addition to the existing hold, recovery and form requirements. This measures timing perception. A separate test measures movement.

A uniform distributed load of 0–1 kg per forearm scales each link's mass and principal inertia together at episode initialisation. Gusts imply an approximate air speed from quadratic chest drag. The face sensor integrates pressure from head-relative airflow, including head motion. Shoves supply no wind. Four shoulder antagonist pairs retain a filtered copy of actual requested excitations (about 120 ms) and local effort from squared activations (about 450 ms). This is a limited interoception model. The torso and hands keep their existing controller and the only voluntary drive is muscle excitation. No mass label, future gust or teacher score enters the feedback controller.

The pace detector is hand-written. Cross-entropy search trains five additional feedback gains for fore–aft and lateral wind, command history, local effort and speed-dependent damping. The base stretch policy stays frozen. This is an experiment in the existing studio. These new channels are confined to Paced flow.

### Removing signals

Timed single-exercise trials, seeds 73000–73035, matched across conditions. Three exercises, levels 3–4 and 0, 0.35, 0.7 and 1 kg per forearm. No falls.

| Condition | Passed / 36 | Mean absolute tempo error, ms | Mean shorter reach, cm | Wrist acceleration RMS, m/s² |
|---|---:|---:|---:|---:|
| All | 34 | 3.1 | 50.08 | 0.894 |
| No light | 25 | 58.0 | 50.08 | 0.886 |
| No taps | 23 | 59.4 | 50.08 | 0.904 |
| Neither pace cue | 3 | 166.7 | 50.08 | 0.883 |
| No facial airflow | 34 | 3.1 | 50.08 | 0.894 |
| No command memory | 31 | 3.1 | 49.78 | 0.877 |
| No local effort | 34 | 3.1 | 50.14 | 0.896 |
| All five gains zero | 32 | 3.1 | 49.84 | 0.881 |

The airflow and effort channels have no demonstrated pass benefit. Removing command memory cost three passes on this set, with slightly lower acceleration and shorter reach. The two pace signals have the largest effect because the task explicitly grades detection of the interval.

[Eleven GitHub workers](https://github.com/danbri/glitchcan-minigam/actions/runs/52310401427) ran 28 generations each, 12 candidates × 3 exercises per generation, or 11,088 training trials. [Gains and paired selection data](https://github.com/danbri/glitchcan-minigam/tree/fa2d95ff/52310401427-ana-paced) use 72 common cases, base seed 121000. Seed 1 matched the local 12-generation policy on 70 passes, slightly increased reach and reduced wrist acceleration, with no falls. On 96 additional cases from 185000 both passed 95 with no falls. Mean reach was 50.01 versus 49.99 cm and acceleration 0.874 versus 0.874 m/s². Keep the tested local gains in the preview. The differences are small.

### Does the body change speed?

The preview WebAssembly ran six seeded continuous flows (88000–88005) per condition with level 4 disturbances. Each flow combines three movements on the same body. All 18 repetitions passed at each of 0, 0.35 and 1 kg per arm. No falls. Blocking both timing cues at 0.35 kg gave 3/18 passes and 15 timing misses. Separately removing airflow, command memory or effort left all 18 passing in this sensed flow.

Measure from lift onset to the first sample with both wrists reaching at least 35 cm from the shoulders along the exercise axis. Sample at 30 Hz. At 0.35 kg per forearm the seven faster cues (estimated rise under 1.25 s) took 0.75 s on average, the other eleven took 0.92 s. With the same cases grouped identically and both timing inputs blocked, each group took 0.85 s. Across all loads the shorter side reached at least 48.8 cm on each full-sense repetition. These are small, correlated samples. They establish a physical response to pace in these exercises, not natural movement in the other tasks.

### Reproduction

Run in lucidleangoose. The binary prints seed, exercise, kg per forearm, level, removed input mask, fall, pass, absolute tempo error in ticks, reach, foot drift, wrist angle, RMS acceleration and loss. The mask values below correspond to the table in order. For GitHub runs use the ana-paced job of muscle-practice.yml on the Ana work branch.

```sh
cargo build --locked --release --features hands --manifest-path rummage/Cargo.toml --bin paced3
trainer=rummage/target/release/paced3
"$trainer" train 12 31904 > /tmp/gains.json
"$trainer" src/engine/ana/paced.json 36 73000 0,1,2,3,4,8,16,32 > /tmp/paired.txt
node scripts/ana-paced-score.mjs /tmp/paired.txt
node scripts/ana-paced-check.mjs 6 88000
```

## Joint exercise training

The owner reopened exercise training after the Opus handover. Fruit training stays paused. Use [Paced flow](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/?v=f58c35ee#ana?do=push&solver=walk&drill=paced&quick=1) in the shared studio.

The original pace search froze the thirteen stretch gains. The new trainer learns those thirteen together with five sensory feedback gains and one shoulder drive gain. A single vector runs Star, Forward and Chair in sequence without resetting the simulation, feet, command history or muscle state. This is episodic cross-entropy policy search. The exercise order and movement goals are still supplied by the lesson. Other activities still have separate policies on the same controller.

On sensing the second flash or tap, Ana can start the lift on the next physics tick. The old 168-tick lead remains a timeout if the pair goes undetected. A learned gain scales the rate of the requested lift into shoulder effort. The solver still allocates muscle force. The timestamp of the physical cue is available only to the grader. There are no pose or velocity writes and no changes to rendering.

* Start time includes sensory delay. It runs from the second pulse until **both** wrists have moved 5 cm from their positions at that pulse relative to their shoulders, outward for Star and forward otherwise. The 35 cm measure is absolute reach from the shoulder on the same clock. These differ from the older light-response test comparing one wrist against a hidden-light replay.
* Each seed runs three consecutive exercises. Tests cross 0, 0.35, 0.7 and 1 kg per forearm with disturbance levels 3 and 4, and sensed or fixed holds. A fall or unstable termination fails the entire flow. The report screens for full reach, wrist angles, foot drift, mean per-rep RMS wrist acceleration, passes and speed. Passing these checks cannot establish visual naturalness.
* [First batch](https://github.com/danbri/glitchcan-minigam/actions/runs/52390612266) ran eight seeds. The quickest median was 362.5 ms on selection, but acceleration increased from 0.943 to 1.146 m/s². All eight were held back.
* [Second batch](https://github.com/danbri/glitchcan-minigam/actions/runs/52391161969) ran ten seeds. Each generation compares acceleration and reach against a matched rollout with early release alone. Both batches used 24 generations of 12 policies each, one continuous flow per policy. Checkpoints and per-repetition tables are on `ml/results` under each run number followed by `-ana-flow`.

### Faster response trial · f58c35ee

[Worker 8](https://github.com/danbri/glitchcan-minigam/tree/64c708af/52391161969-ana-flow/seed-8) supplied `flow.json`. It had the quickest median among eligible policies with 95/96 passes. The reference passed 94/96. On the next 64 flows starting at 770000 the candidate lost one pass (190/192 vs 191/192), despite reducing median start time from 667 to 421 ms. Workers 10 and 5 scored 190 and 185 on those flows. Keep the new policy opt-in with `quick=1`. Toggle **Paced flow · faster response trial** off to replay the reference in the same solver.

On 128 additional flows (890000–890127), the chosen policy and reference each ran 384 repetitions. No falls. Neither reached 5 cm within 250 ms on any repetition.

| Measure | Reference | Worker 8 |
| --- | ---: | ---: |
| Passes, Star / Forward / Chair | 126 / 126 / 128 | 127 / 126 / 128 |
| Median time to move 5 cm | 667 ms | 413 ms |
| Median time to reach 35 cm | 1,079 ms | 808 ms |
| Mean of peak bilateral reaches | 50.06 cm | 49.99 cm |
| Mean of peak chair depths | 4.96 cm | 4.88 cm |
| Mean RMS wrist acceleration | 0.929 m/s² | 0.908 m/s² |
| Maximum combined wrist bend and deviation | 12.58° | 12.68° |
| Maximum foot drift | 10.87 mm | 10.85 mm |

The WASM replay through the JS actor passed 18/18 at each of 0, 0.35 and 1 kg per forearm (level 4, seeds 88000–88005). Both versions passed 3/18 when both cue channels were blocked. At 0.35 kg, the trial took a median 429 ms from pulse to 5 cm. The motion grade checks wrist angles, not finger appearance. No grip or hand appearance claim follows from this test.

Reproduce the native comparison from `lucidleangoose`. Use 32 flows starting at 650000 for selection. The confirmation run starts at 890000.

```sh
cargo build --locked --release --features hands --manifest-path rummage/Cargo.toml --bin flow3
runner=rummage/target/release/flow3
"$runner" base 128 890000 > /tmp/base.txt
"$runner" early 128 890000 > /tmp/early.txt
"$runner" src/engine/ana/flow.json 128 890000 > /tmp/joint.txt
python3 scripts/ana-flow-report.py /tmp/base.txt /tmp/early.txt /tmp/joint.txt
node tests/ana-stretch.test.js
node scripts/ana-paced-check.mjs 6 88000 --quick
```

The GitHub job is `ana-flow` in `muscle-practice.yml` on the WIP branch. It has no recursive dispatch and no deployment step. To reproduce a second-batch worker locally, run `"$runner" train 24 601000` for seed 1, adding 1000 for each successive seed. The baseline stays in `stretch.json` and `paced.json` for comparisons.
