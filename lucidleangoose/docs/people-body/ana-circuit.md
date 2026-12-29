# Ana · Mixed practice

Open the [eight-stage circuit](https://danbri.github.io/glitchcan-minigam/ana-preview/studio/?v=602ff77c#ana?do=push&solver=walk&drill=circuit) on a WebGPU device. In settings, **Mixed practice · next movement** queues a single change after the current movement settles. **New stretch cues and gusts** starts another seeded trial. **Push** adds an external impulse. The trainer uses simulated cues. Neither a timestamp nor future shove data enters the motor control loop.

## What is shared

The circuit is an opt-in experiment on the same 49-link body, renderer and SDF as the other activities. One 27-value policy runs one 240 Hz simulation. It combines 13 whole-body feedback gains, five sensory and command feedback gains, shoulder speed compensation and eight controls for onset, lateral loading and damping, dance amplitude, guard, elbow extension and stride. It reuses the lower-level step reflex and the saved walk calibration. The walking code can request a step without advancing the solver or creating a second actor. The eight stages retain balance, foot contacts, muscle activation and motor history. No joint pose, root transform or velocity is prescribed.

The lesson supplies movement goals and order. The controller learns through episodic cross-entropy policy search. This is a shared feedback policy with scripted goals. It does not learn choreography, tactics or opponent perception. The dance is a short beat-paced sway with alternating sweeps. Combat here means shadowboxing, without contact or an opponent. The separate dance and sports activities still have their own policies.

| Stage | Evidence used by the grader |
| --- | --- |
| Star, forward reach, chair | The [original timing and posture checks](ana-stretches.md#joint-exercise-training). Both wrists must move 5 cm relative to their respective shoulders from the second physical cue. Only these three stages count toward the 250 ms comparison. |
| Right and left transfer | The loaded side reaches laterally while the other reaches forward. At least 57% filtered ground reaction on the intended foot and over 12 mm centre-of-mass displacement in that direction during the steady hold. Both feet stay loaded. |
| Shove recovery during each transfer | A 100 ms chest impulse after a random delay with random direction and magnitude, up to 12 N·s at level 4. To pass, achieve 60 consecutive upright ticks with both feet loaded and centre-of-mass speed below 0.13 m/s within 1.2 seconds of the end of the shove. The 250 ms minimum observation window for recovery is separate from the cue reaction target. |
| Dance | Two outward-and-back sweeps per hand plus weight shifts to both sides. |
| Shadowbox | At least two extensions and retractions per wrist. This checks excursion, not fist quality or strike effectiveness. |
| Walk | Both feet must lift and land, the midpoint must advance at least 10 cm, and Ana must regain stable support. Corrective steps can extend the final settling phase. The next stretch has its own planted-foot reference. |

## Training and checks

[First search](https://github.com/danbri/glitchcan-minigam/actions/runs/52437147652) ran two cycles of 24 generations on ten workers. The quickest selection median of 279 ms lost holds. The three warm starts under `docs/people-body/circuit/` are unmodified checkpoints from [the saved run](https://github.com/danbri/glitchcan-minigam/tree/e44e2a33/52437147652-ana-circuit). File names give worker number and cycle. After a three-lap replay revealed that a corrective step could overlap the next hold, the walker was given more time to settle. The [second search](https://github.com/danbri/glitchcan-minigam/actions/runs/52437901994) trained nine workers with the revised walk grading, full circuits, post-walk transitions and three penalties for excess acceleration. Compare candidates on the same solver revision.

Run from `lucidleangoose`.

```sh
cargo test --release --locked --manifest-path rummage/Cargo.toml --features hands --lib d3::stretch
cargo build --release --locked --manifest-path rummage/Cargo.toml --features hands --bin flow3
runner=rummage/target/release/flow3
"$runner" current 64 1123000 0 circuit > /tmp/ana-reference.txt
"$runner" src/engine/ana/circuit.json 64 1123000 0 circuit > /tmp/ana-trial.txt
python3 scripts/ana-circuit-report.py /tmp/ana-reference.txt /tmp/ana-trial.txt
node tests/ana-stretch.test.js
node scripts/ana-circuit-check.mjs 38 3
```

`current` loads the previous faster paced-flow gains and initial values for the eight extra controls. The comparison charges a terminated circuit all eight failures and three 3-second response timeouts. Acceleration is the mean of per-repetition RMS wrist acceleration on the three original lifts in completed circuits. Physical measurements cannot certify visual naturalness.

The GitHub `ana-circuit` job starts from the checked-in candidate. Each worker searches up to eight times for 24 generations, evaluating and retaining its better checkpoint after each cycle. Workers have a wall-clock budget. A reserved confirmation set tests the winner only. The workflow saves weights, paired tables and decisions to `ml/results` and never deploys a candidate. A 250 ms median alone cannot pass. The worker must also preserve reach, acceleration, posture, all stage counts and recovery against the reference on both sets. A human still needs to inspect movement.

## Trial and limits · 29 December 2026

[Run 52437901994, worker 7, cycle 2](https://github.com/danbri/glitchcan-minigam/tree/89f841e8/52437901994-ana-circuit/seed-7) supplied the exact `circuit.json`. It earned 180 of 192 stage passes on the selection set. The first 64 additional circuits (1123000–1123063) exposed a stance problem. On the first walk of a three-lap WASM replay, a later correction of about 8 cm spoiled the next holds. Build `602ff77c` asks the trailing foot to close toward the standing width. The step reflex can refuse the request. It improved walk passes from 54 to 62 on those 64 circuits. At seed 38, 0.35 kg on each arm, level 3, the live controller completed three uninterrupted laps and passed 22/24. Two shadowboxing stages missed a second right-hand extension and retraction. No camera or playback change is involved.

[Automatic search](https://github.com/danbri/glitchcan-minigam/actions/runs/52438821040) began on `ee78e5da`, before that last foot-placement change. Retest any saved weights on the current stance controller before considering them for use.

### Confirmation · independent seeds 1427000–1427095

To reproduce this table use `96 1427000` instead of `64 1123000` for both evaluation commands above. All 96 circuits on each policy completed. Each had one push in each of the two asymmetric stages. Both policies achieved the stability criterion following all 192 pushes. A stable recovery can still fail the separate load, wrist, timing or hold requirements.

| Measure | Prior gains in circuit | Mixed practice |
| --- | ---: | ---: |
| Median cue to 5 cm, both wrists | 413 ms | 333 ms |
| Successful responses within 250 ms | 0/288 | 0/288 |
| Median cue to 35 cm | 813 ms | 779 ms |
| Mean peak reach, shorter side | 50.02 cm | 49.60 cm |
| Mean RMS wrist acceleration | 0.910 m/s² | 0.923 m/s² |
| Star / forward / chair passes | 94 / 95 / 96 | 89 / 93 / 96 |
| Right / left transfer passes | 89 / 86 | 77 / 83 |
| Dance / shadowbox / walk passes | 77 / 90 / 92 | 83 / 90 / 90 |
| All passes | 719/768 | 701/768 |
| Falls | 0 | 0 |

The 250 ms target remains open. This is an experimental choice in the drill menu. The old paced-flow default is unchanged. The additional 64 circuits used during development had one termination on the trial and two on the reference. A clean confirmation set does not establish that Ana cannot fall.
