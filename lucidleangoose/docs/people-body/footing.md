# A floor that gives way under one foot

21 December 2026 · Earth −1 · Hampstead Heath

[Watch the five-second MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/footing.mp4) or use WebGPU to try [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=drop&v=heath-footing-1), [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=drop&v=heath-footing-1), [Mira2’s legs as an SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=drop&model=sdf&v=heath-footing-1) or [the whole body](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=drop&focus=whole&v=heath-footing-1).

1. Tap **Drop right**. Mint marks the subject’s right foot. Amber marks the left. The numbers are normal forces in newtons.
2. Watch the *other* knee. As the left leg takes the load, that knee bends. This lets the right foot reach the lower plate.
3. Tap **Load reflex on** to disable that response and reset. Repeat the drop. [Start here for the control](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=drop&reflex=off&v=heath-footing-1).
4. Use **Reset** to restore the level floor. The drawer sets the drop to 10, 20 or 30 mm, changes the view, and lets you push the shoulder. Drag to orbit. Playback starts at quarter speed.

| Level | Right unloaded | Support regained | Side view |
| --- | --- | --- | --- |
| ![Mira2 level](footing/sdf-level.jpg) | ![Gap under the right foot](footing/sdf-air.jpg) | ![Left knee flexes](footing/sdf-bend.jpg) | ![Both feet loaded](footing/sdf-side.jpg) |

| Ana unloaded | Ana recovered | Mira2 recovered | Mira2 full length |
| --- | --- | --- | --- |
| ![Ana unloaded](footing/ana-air.jpg) | ![Ana recovered](footing/ana-recovered.jpg) | ![Mira2 in sandals](footing/mira2-recovered.jpg) | ![Whole body](footing/mira2-whole.jpg) |

## Measured response

After two seconds at rest, lower one plane by 20 mm in one step. First load is the first 120 Hz step after release with more than 5 N on the lower foot. Loads below are samples at three seconds. The optional feedback is the only controller difference between rows for the same person.

| Subject | Load reflex | First load | Lower foot | Higher foot |
| --- | --- | ---: | ---: | ---: |
| Ana, 74 kg | Off | No contact within 3 s | 0 N | 730 N |
| Ana | On | 342 ms | 347 N | 382 N |
| Mira2, 110 kg | Off | 692 ms | 174 N | 908 N |
| Mira2 | On | 300 ms | 516 N | 567 N |

Ana’s unsupported foot still had a 1.47 mm gap at three seconds in the control. Mira2 recovered some contact even without the new response. The initial feedback gain caused oscillation after landing. In Ana’s 20 mm trial the lower load swung from 237 N at 500 ms to 424 N at 625 ms. A slower response near equal support and a term for the difference between current and filtered pressure reduced that swing to 336 and 331 N. These are measurements of the simulation. No human force-plate recordings were used to calibrate it.

### Combined disturbances

All 40 trajectories passed in Chromium with SwiftShader. Each trajectory ran for 360 steps after the drop. Two level controls, two trials with feedback off and eight single-drop trials covered Ana and Mira2. Sixteen more trials used the original street profiles, alternating sides. The lower foot exceeded 5 N in 275–350 ms. For each successful drop with feedback enabled, each foot carried 40–60% of total ground force throughout the last second. Maximum joint separation and penetration across the 40 runs were 0.905 and 0.891 mm respectively. The checks include finite state, friction limits, force direction, no load on the missing surface and no anticipatory bend.

The other twelve trials added a ±11 N·s horizontal shoulder impulse on step 12, 36 or 60 of a 20 mm drop. The table gives horizontal trunk travel in mm after 18 integration steps including the impulse, relative to the same drop without a push. The last trunk angles differed from the unpushed controls by at most 0.36° after rounding.

| Step | Ana backward | Ana forward | Mira2 backward | Mira2 forward |
| ---: | ---: | ---: | ---: | ---: |
| 12 | −28.47 | 30.37 | −21.24 | 21.48 |
| 36 | −27.95 | 25.20 | −18.08 | 19.25 |
| 60 | −26.06 | 23.94 | −17.17 | 18.47 |

## Where the response comes from

- The host supplies two support heights and a switch to the [standing solver](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/avbd-body.js). A change to the height moves the contact plane for both pads on that side. The unilateral normal reaction can vanish on the first step.
- The GPU controller reads the previous heel and toe reactions. It computes the signed force imbalance between feet and filters it. For an initially level stance the imbalance must persist past a 50 ms gate. The controller has no input for drop height, time or side. Switching this response off leaves gravity, the ankle controller and the existing muscle drives active.
- A bounded change in the preferred bend of each leg acts through opposing tensions at the hip, knee and ankle. Segment poses follow from forces and constraints. The angular biases sum to zero for a leg, leaving its net preferred foot angle unchanged. The actual ankle and foot remain free to rotate. The host reads force samples for the display only.
- [Lean 4](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/lean/VBD.lean) checks the translation invariance of the floor residual and the sum of the three angular biases in exact arithmetic. It does not prove controller stability or validate WGSL execution.

This is a sagittal experiment on two horizontal planes. A common hip point prevents a lateral fall. The visible plates mark the two planes, which have no simulated edges. No forward step, pelvis roll, shoe deformation or general terrain collision is solved here. The SDF is an anatomical proxy. [Street standing](avbd-ensemble.md) still uses level ground. Walking uses the earlier controller. There is no Quest timing or Houdini equivalence claim.

Next, add a lateral pelvis degree of freedom and measure whether a single loaded foot can actually support the moving centre of mass. Include a case outside the support region where recovery needs a step.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-ensemble-check.mjs
HEATH_SHOTS=/tmp/feet node scripts/heath-wardrobe-smoke.mjs --footing
HEATH_SHOTS=/tmp/fields node scripts/heath-wardrobe-smoke.mjs --foot-sdf
HEATH_SHOTS=/tmp/streets node scripts/heath-streets-smoke.mjs --ensemble
mkdir -p /tmp/film
FOOT_TRACE=/tmp/film/loads.json node scripts/heath-footing-check.mjs
HEATH_SHOTS=/tmp/film node scripts/heath-wardrobe-smoke.mjs --record-footing
node scripts/heath-footing-film.mjs /tmp/film /tmp/footing.mp4
```

The [numeric test](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/heath-footing-check.mjs) records every physics step in GPU memory and reads the trajectory after the run. The [MP4 export](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/heath-footing-film.mjs) uses those loads from the matched trials. It takes frames from the live SDF renderer at one 120 Hz step per moving frame, with 14 extra start frames and 15 extra end frames. FFmpeg with libass and DejaVu Sans encodes 150 frames at 30 fps.
