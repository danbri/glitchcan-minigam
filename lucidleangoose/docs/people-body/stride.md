# A longer step, checked against the solved body

21 December 2026 · [Titan feet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=long&view=side&v=heath-stride-1) · [Wharf, all 16](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=long&view=all&v=heath-stride-1) · [Mira2 at half speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=long&model=sdf&focus=legs&speed=.5&v=heath-stride-1) · [Download MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/stride.mp4)

The [follow-up experiment](liftoff.md) eases the load change at lift-off
and reports where the result regressed. This page records the original long walk.

In **Feet**, watch the heel lift while the forefoot still bears weight. Gold
marks an individual heel, ball or tip carrying over 10 N. The white triangle
tracks the centre of pressure. Switch to **Walk · pair** to hide the overlay.
**All 16** shows the short crossing and the different stopping distances.
Use **Reset** to repeat it. In the solo drawer **Compare shorter stride**
keeps the toe joint and knee response. The previous [shorter walk](loading.md)
is still the default for links with `loading=1`.

## One instant in three views

| Clothed | SDF | Gaussian splats |
| --- | --- | --- |
| ![Mira2 with lifted sandal](../studies/picture-house/stride-human.jpg) | ![Solved anatomy and foot](../studies/picture-house/stride-sdf.jpg) | ![Same pose with Gaussian falloff](../studies/picture-house/stride-splat.jpg) |

## What follows the solver

The AVBD solve runs on WebGPU. Each of the 16 people has their own
articulated body, contact state and balance controller. The drawer and street
buttons choose commands. The foot positions, load, toe bend and joint angles
come back from the solve. Each ankle, knee and hip has a bounded pair of
actuators. The anatomical display shows their routed paths and activation.
It is a schematic. The actuator model uses idealised moment arms.
The rendered muscle shapes do not determine contraction force. Cloth and
soft tissue motion do not feed back into this gait.

* The [crossing check](../../scripts/heath-crossing.mjs) ran the street
  vertex functions on the actual packed shoes at 211 sample times for
  each of 16 people. It compared six sole landmarks per person to the
  corresponding midpoints of the contact pairs. Worst difference across
  20,256 comparisons was **0.481 µm**. The largest error for 5,667
  pressure markers independently recomputed from loads was **0.591 µm**.
  These are world coordinates, before pixel rounding. The test covers the
  landmarks, not every vertex of a garment. [Per person results](stride-plaza.csv).
* On the phone layout the [browser test](../../scripts/heath-wardrobe-smoke.mjs)
  switched Mira2 from SDF to clothed, splats and back to SDF at zero
  elapsed time. All **1,032** 32-bit words of the persistent solver state
  and both sides of the published pose were identical. The next timed step
  changed them. The test reads the buffers for comparison. Rendering uses
  them directly. Rotating to the side initially cropped the leading toes
  at 390 × 680. The longer walk now reserves 0.90 m across the leg view.
* The comparison movie draws clothing, then SDF from the same state with
  zero elapsed time before the second draw. 120 pairs sampled at 60 Hz,
  played at 30 fps. The skirt obscures much of the knee. In the [Titan
  still](../studies/picture-house/stride-titan.jpg) the joint overlay stays
  visible through it. [Wharf still](../studies/picture-house/stride-wharf.jpg).

## What changed and what got worse

The [controller](../../src/engine/characters/avbd-step.js) now accepts a
0.25 m reach request in this trial, up from 0.18 m. This is an internal
target. Measured forward travel between contacts can be larger. After the
first landing, once the free ankle passes the support, the controller uses
40 ms of measured shoe velocity to anticipate extension. The balance target
moves faster past the supporting ankle. The ankle releases its extra
dorsiflexion demand earlier at higher mass, where the existing feedback
gain is higher. A restart with staggered feet shortens the first reach by
the measured gap, down to a minimum of 0.18 m. These are tuned heuristics.

| Walker | Mean COM speed, m/s | Steps/min | Mean early pressure retreat, mm | Worst retreat on longer walk, mm |
| --- | ---: | ---: | ---: | ---: |
| Ana | 0.295 → 0.371 | 68.6 → 72.3 | 36.5 → 69.7 | 87.7 |
| Mira2 | 0.299 → 0.385 | 71.6 → 71.4 | 20.6 → 35.8 | 49.1 |
| Eli | 0.290 → 0.369 | 69.0 → 72.0 | 62.3 → 59.7 | 86.4 |

[Short trials](loading.csv) · [Long trials](stride-loading.csv) ·
[Pressure, knee and moment curves](stride-curves.csv) · [Slip and pin errors](stride-steady.csv)

All three reached 23 landings over 20 s. The speed gain comes mostly from
longer steps. Pressure still moves backward too far during early stance,
especially for Ana, who barely passed the existing 70 mm mean limit.
Peak knee flexion was 47.5–47.8°. The [CMU walk](heath-walk-reference.md)
had 108.68 steps/min and 73.4° peak right knee flexion. That is one different
walk, with cadence estimated from knee peaks. These bodies still take slow,
guarded steps.

The [27 disturbance trials](stride-perturb.csv) include a 5 N·s shove,
three brake timings, restart, and starting with the opposite foot.
All six passive and zero-friction controls lost balance. The other 21
stayed up. Peak loaded slip in a single tick was 0.60 mm in the three
steady trials, 0.61 mm on restart and 1.31 mm for Eli starting with the
opposite foot. Changing dispatch sizes produced zero difference over
84 checkpoints in 480 ticks.

A larger reach alone reduced cadence. Longer extrapolations without matching
weight transfer led to falls in 10 of 12 short trials. Lowering the hip
further also caused falls. Ramping the swing target with knee recruitment
looked stable at first, then Eli fell at tick 1,552. The earlier fixed
advance survived but Eli fell after a restart. This is why the test includes
the full 20 s and staggered restarts. All 16 stopped upright over 14 s on
separate flat lanes. The route, delay and stopping targets are authored.
There is no person-to-person contact or general obstacle avoidance in this test.

## Where forward speed goes

The [work calculation](../../scripts/heath-stride-work.mjs) follows
successive opposite touchdowns. Use complete stances of at least 250 ms
above 5% body weight and reject interruptions. At 120 Hz multiply each
foot's forward impulse by the mean of the two adjacent forward COM
velocities. Include both feet even if one is below the support threshold.
The sum plus the measured residual gives the change in forward COM kinetic
energy. [Lean 4](../../lean/VBD.lean) proves the algebra in `VBD.step_work`
over rationals given impulse balance. This does not prove the WGSL solver or
its floating-point accuracy. The independent WebGPU check retained up to
0.172 J of residual per step in the longer trial.

Mean change of forward velocity in m/s, omitting the first two intervals
per person for startup. [Short data](stride-baseline.csv) · [Long data](stride-work.csv)

| Walker | Both feet supporting, short → long | One foot supporting, short → long |
| --- | ---: | ---: |
| Ana | +0.044 → +0.031 | −0.047 → −0.031 |
| Mira2 | +0.040 → +0.045 | −0.040 → −0.045 |
| Eli | +0.041 → +0.027 | −0.041 → −0.027 |

These walkers gained speed during double support and lost it during
single support on average. Forward COM work differs from local work at a
sticking shoe. The ankle columns separately integrate active moment times
the change of relative joint angle. They omit passive torques and cannot
give metabolic cost. Next compare the leading ankle's negative work and
pressure retreat at matched speed with a less abrupt loading response.
Keep the restart and reverse-foot cases, and test other masses before
considering any change to the default.

## Checks and cost

The earlier controller and the new option compile separately. Selecting
the old values in a shared runtime expression changed the first measured
step by 2 µm and Eli's mean pressure retreat by almost 2 mm. The original
WGSL controller is now byte identical to the one at `bbd97504`.
The short trial's forward work CSV matched the baseline byte for byte.
The long work and crossing files also matched after isolating the variants.

A separate [binding test](../../scripts/heath-toe-bind.mjs) transformed
the lower surface of six SDF and Gaussian records by their output
quaternions. Across 1,440 checks the largest error was 0.164 µm.
[Changing the toe spring](stride-moment.csv) from 12 to 120 N·m/rad
reduced peak bend above 100 N from 13.03° to 9.22° for Ana.

Chromium SwiftShader, three bodies, 120 ticks per sample after warm-up.
The 0.18 m run took 424, 660, 440 and 667 ms (median 550 ms).
The 0.25 m run took 508, 437, 524 and 561 ms (median 516 ms).
Samples were interleaved. The difference is smaller than the timing
variation. This measures submission through queue completion, excluding
rendering, shader compilation and readback. No hardware GPU, Quest or
iPhone timing was available.

Lake built VBD and checked the generated plans. The related Node run passed
65 tests and skipped the Chromium ball test, which passed separately.
The separate [tetrahedral VBD check](vbd.md) measured 1.60 × 10⁻⁷ m
maximum coordinate error against its double precision reference after
20 steps and 2.81 mm peak overlap in its floor test. This study makes
no claim of parity with Houdini.

Run from `lucidleangoose/` with dependencies installed. Set `CHROMIUM`
to the Chromium executable. These scripts used software Vulkan.

```sh
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-vbd-check.mjs
node scripts/build-heath-screen.mjs
WORK=/tmp/short.csv node scripts/heath-loading.mjs
cmp /tmp/short.csv docs/people-body/stride-baseline.csv
WORK=/tmp/long.csv TABLE=/tmp/loading.csv PATHS=/tmp/path.csv node scripts/heath-loading.mjs --stride
TABLE=/tmp/steady.csv node scripts/heath-footfall.mjs --stride
TABLE=/tmp/perturb.csv node scripts/heath-footfall.mjs --stride --perturb
node scripts/heath-footfall-batch.mjs --stride
TABLE=/tmp/moment.csv node scripts/heath-toe.mjs --stride
node scripts/heath-toe-bind.mjs --stride
TABLE=/tmp/plaza.csv node scripts/heath-crossing.mjs --stride
node scripts/heath-sweep-cost.mjs --stride
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --stride
node scripts/heath-streets-smoke.mjs --offline-gpu --stride
VIEW=mira2-sdf HEATH_SHOTS=/tmp/phone node scripts/heath-wardrobe-smoke.mjs --stride
HEATH_SHOTS=/tmp/film node scripts/heath-wardrobe-smoke.mjs --record-roll --stride
ffmpeg -framerate 30 -i /tmp/film/human%03d.jpg -framerate 30 -i /tmp/film/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/stride.mp4
```
