# Heel contact and braking

Follow-up — [Use the drawn ankle paths for tension and leverage](tendon.md).

21 December 2026 · [Titan feet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=heel&view=side&v=heath-heel-1) · [Wharf crossing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=heel&view=all&v=heath-heel-1) · [Clothed Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=heel&model=human&focus=legs&speed=.5&v=heath-heel-1) · [Anatomy](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=heel&model=sdf&focus=legs&speed=.5&v=heath-heel-1) · [Download MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/heel-response.mp4)

In Titan, switch from **Feet** to **Walk · pair** to remove the overlay.
The gold marks show over 10 N through a heel, ball or tip. The white
triangle follows the centre of pressure. Each mark uses the solved
contacts for that frame. In the solo view, **Turn heel feedback off**
restarts the [previous controller](liftoff.md) with the same request.

## What happened to Mira2

On the earlier walk her heel arrived at about 11° toe-up. Peak braking
occurred on the first loaded forefoot sample in 5 of 22 stances and on
the following tick in 16. The remaining peak came 37 ticks earlier.
The foot pitched down at 74.7°/s on average just before the ball took
load. That led us to test the ankle response as the foot lowers.

[New GPU feedback](../../src/engine/characters/avbd-step.js) samples
the two rear contacts at the start of a tick. Each vertical force
multiplied by its horizontal distance behind the ankle contributes to
the estimated heel moment. Taking both readings before the parallel
warm start keeps them on the same tick. The controller ignores the
horizontal component in this estimate.

On the supporting side after landing, for requests over 0.22 m,
divide the positive heel moment by the nominal ankle stiffness
(960 N·m/rad) and cap the result at 0.06 rad. Scale it by clockwise
foot speed, clamped between zero and 1 rad/s. Subtract that amount
from the equilibrium angle of the antagonistic pair. The dorsiflexors
can then oppose a fast descent. The actuator limits, gravity and ground
reaction still determine the actual rotation. There is no keyframed
heel angle or change to contact force in the renderer.

[Lean](../../lean/VBD.lean) proves `heel_feedback_bound` and
`heel_feedback_release` over rationals. The extra request stays
between 0 and 0.06 rad and its nominal stiffness product cannot exceed
the positive input moment. With no positive moment or no downward
rotation it vanishes. This proves properties of the command only.
It gives no stability, net energy or floating-point guarantee.

## Same 0.25 m request, 20 s at 120 Hz

| Person | Peak braking (N) | Braking impulse (N·s) | Pre-contact pitch rate (°/s) | Heel to ball (ms) | Pressure retreat (mm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ana | 52.8 → 50.3 | 4.14 → 4.59 | 30.1 → 37.7 | 264 → 302 | 22.9 → 18.9 |
| Mira2 | 179.3 → 111.1 | 9.48 → 8.96 | 74.7 → 43.8 | 184 → 214 | 41.2 → 28.0 |
| Eli | 54.1 → 56.7 | 4.43 → 5.20 | 44.6 → 43.0 | 322 → 354 | 24.0 → 26.4 |

Read each row left to right from `stride=smooth` to `stride=heel`.
The [134 observations](heel-contact.csv) cover 23 complete stances per
condition for Ana and 22 each for Mira2 and Eli. The stance threshold is
5% of body weight sustained for at least 250 ms. First ball contact
means over 10 N. Pitch rate uses the last full tick before that sample.
For each stance, take the largest opposing force, integrate the braking
component only and measure maximum backward pressure travel over the
first 65%. The table averages those stance measures. [Earlier loads](liftoff-loading.csv) · [Current loads](heel-loading.csv).

**Mira2's mean peak fell 38%, but impulse fell only 5.5%.** Her mean
heel angle changed from −10.71° to −10.63°. Ana and Eli both accumulated
more braking impulse. The time from heel to ball contact increased for
all three. The new trial stays opt-in. Next test a shorter response
near the ball, tracking braking impulse and heel duration together.
Do not tune to the peak alone.

In exploratory nine-second trials, a stronger knee bend alone still
left Mira2 near 177 N. Applying ankle resistance independent of heel
load brought her near 135 N and Ana near 69 N. Those exploratory
variants were discarded. The table uses the full trials and retains
all startup stances that meet the criteria.

## What the pictures can show

| Clothing | SDF | Splats |
| --- | --- | --- |
| ![Mira2 in sandals](../studies/picture-house/heel-response-human.jpg) | ![Same solved legs](../studies/picture-house/heel-response-sdf.jpg) | ![Splat records](../studies/picture-house/heel-response-splat.jpg) |

The [film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/heel-response.mp4) pairs the clothed view and the SDF
view at exactly the same state, 120 samples over two simulated seconds
played at half speed. Switching among the three views while paused
left all 1,032 solver words unchanged. The [SDF and splat test](../../scripts/heath-toe-bind.mjs)
compares six foot landmarks to the paired pressure corners over
240 frames. Its largest offset was 0.153 µm or less. The colour blend in
the live AVBD SDF and splat views now varies linearly from the base
colour to gold with the actuator's normalized tension. We checked
16 records per frame, covering three sagittal pairs and one lateral
hip pair on each side. Of the 3,840 samples, 263 would have hit the
old colour ceiling (2.4× for sagittal paths and 3× for lateral ones).
The largest absolute error in a linear RGB channel was under 0.000000059.
This test compares the records before lighting and compositing. Read
the numeric pull for torque. Older films preserve their original palette.

The drawn muscle paths are anatomical guides. The AVBD ankle uses
a constant 47 mm lever for both directions. The earlier anatomical
model uses different guide radii for the plantarflexors and
dorsiflexors (43 and 29 mm), with angle-dependent lines of action.
The [anatomical binding](../../src/engine/characters/reflex-bind.js)
does not compute the AVBD torques. Measured agreement at the shoes
does not establish that the drawn tendons reproduce the actuator
leverage. The muscle and fat volumes still need two-way coupling.
This experiment makes no claim of Houdini parity.

## Cross-checks

* [Titan](../studies/picture-house/heel-response-titan.jpg) and [Canary Wharf](../studies/picture-house/heel-response-wharf.jpg) used the same
  [16-person crossing](heel-plaza.csv). All stopped upright after 106
  total steps. The largest sampled error was 0.485 µm at the actual
  shoe vertices and 0.543 µm over 5,670 pressure markers. Both outfit
  sets gave identical CSV results. The routes use separate flat lanes.
* In the [individual 16-person roster](heel-cast.csv), which has Robin
  and Nell in place of Ana and Mira2, all stayed up for 20 s. Travel
  ranged from 7.415 to 7.858 m. Worst one-tick loaded slip rose from
  0.55 to 1.32 mm (Anna). [Three reference walks](heel-steady.csv)
  still run at about 0.38 m/s. This is a slow, guarded gait.
* The [27 disturbance trials](heel-perturb.csv) kept all driven walkers
  with grip upright. Removing muscle drive or friction caused falls.
  Irregular batching agreed over 84 checkpoints. [Support transitions](heel-lifts.csv) · [Ankle work](heel-work.csv) · [Toe compliance](heel-toe.csv).

## Solver cost on software Vulkan

Three simultaneous walkers, one simulated second per trial. Each run
used one warm-up per variant and four measurements with alternating
order. Timings include submission and completion. They exclude pipeline
creation, reading poses and drawing.

| Run | Previous, ms | With heel feedback, ms | Medians, ms |
| --- | --- | --- | --- |
| 1 | 538, 479, 494, 538 | 829, 601, 628, 679 | 516 → 653.5 |
| 2 | 538, 475, 561, 565 | 556, 795, 489, 729 | 549.5 → 642.5 |

Median cost rose by 27% and 17% in these two runs. The spread is large.
These are Chromium SwiftShader timings. Hardware GPU and Quest 3 cost
remain unmeasured.

## Reproduction

Run these commands from `lucidleangoose/` with Node dependencies installed
and `CHROMIUM` set to the browser executable.

```sh
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
TRACE=/tmp/liftoff.json node scripts/heath-loading.mjs --smooth
TRACE=/tmp/heel.json LIFTS=/tmp/lifts.csv WORK=/tmp/work.csv TABLE=/tmp/load.csv node scripts/heath-loading.mjs --heel
node scripts/heath-landing.mjs /tmp/liftoff.json /tmp/heel.json > /tmp/contact.csv
cmp /tmp/contact.csv docs/people-body/heel-contact.csv
TABLE=/tmp/steady.csv node scripts/heath-footfall.mjs --heel
TABLE=/tmp/cast.csv node scripts/heath-footfall.mjs --heel --cast --sustained
TABLE=/tmp/perturb.csv node scripts/heath-footfall.mjs --heel --perturb
node scripts/heath-footfall-batch.mjs --heel
TABLE=/tmp/moment.csv node scripts/heath-toe.mjs --heel
node scripts/heath-toe-bind.mjs --heel
TABLE=/tmp/titan.csv node scripts/heath-crossing.mjs --heel
TABLE=/tmp/wharf.csv node scripts/heath-crossing.mjs --heel --wharf
cmp /tmp/titan.csv /tmp/wharf.csv
node scripts/heath-sweep-cost.mjs --heel
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --heel
node scripts/heath-streets-smoke.mjs --offline-gpu --heel
VIEW=mira2-sdf HEATH_SHOTS=/tmp/phone node scripts/heath-wardrobe-smoke.mjs --heel
HEATH_SHOTS=/tmp/film node scripts/heath-wardrobe-smoke.mjs --record-roll --heel
ffmpeg -framerate 30 -i /tmp/film/human%03d.jpg -framerate 30 -i /tmp/film/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/heel-response.mp4
```

The byte comparisons use the same Chromium and SwiftShader build.
Different hardware may change contact timing. The regression limits
in [heath-landing.mjs](../../scripts/heath-landing.mjs) apply to these
three fixtures. They have no clinical interpretation.
