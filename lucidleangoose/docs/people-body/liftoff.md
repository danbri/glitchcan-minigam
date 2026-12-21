# How the supporting foot responds when the other shoe lifts

21 December 2026 · [Titan, Feet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=smooth&view=side&v=heath-liftoff-1) · [Wharf, all 16](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=smooth&view=all&v=heath-liftoff-1) · [Mira2, half speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=smooth&model=sdf&focus=legs&speed=.5&v=heath-liftoff-1) · [MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/liftoff.mp4)

In Titan, watch Ana's planted shoe as her other foot lifts. Gold marks
a heel, ball or tip carrying over 10 N. The white triangle follows the
centre of pressure. The view reads the current solver contacts, without
temporal smoothing. Change **Feet** to **Walk · pair** to see the people
without the overlay. Use **Reset** after the crossing.

On Mira2's page, open the drawer and use **Compare abrupt transfer** to
repeat the [previous long walk](stride.md) with the same requested reach.
The new experiment uses `stride=smooth`. The short walk and
`stride=long` retain their previous controller code and recordings.

## A discontinuity at the start of swing

A foot can stay flat while its load changes sharply. In the earlier 74 kg
trial, the ground supported Ana with 728 N at tick 639. One tick later
the force fell to 185 N, then rose to 1,013 N. Her other shoe was already
off the ground. The pressure display was showing a real change in the
simulation.

The previous controller moved its lateral balance target from 93.53 to
39 mm in one 1/120 s step when the trailing shoe cleared 19 mm. The
difference alone could change the ankle stabilisation request by about
97 N·m for Ana before actuator limits. This was a change to a control
signal. No joint moved 54.53 mm in one step.

The [revised GPU controller](../../src/engine/characters/avbd-step.js)
measures the lowest of the six corners and pads on the free foot. The
lateral target moves gradually as clearance increases from 5 to 35 mm.
A second ramp takes over when the trailing ankle closes from 160 to
70 mm behind the support ankle, so lowering the approaching shoe does
not reverse the transfer. The larger ramp value wins. This applies to
long steps after the first landing during lift and swing. Balance,
contact and muscle torques still determine the resulting joint angles.

[Lean 4](../../lean/VBD.lean) checks `support_ramp_change`. For a
nondecreasing pair of inputs in [0, 1], the exact cubic smoothstep
increases by at most 1.5 times the input change. This bounds the
controller curve. It gives no bound on physical acceleration, numerical
error or actual contact force.

## Measurements at 120 Hz

The two walks have identical 0.25 m requests. The [load windows](liftoff-lifts.csv)
cover five ticks before to five after entry to swing, excluding the
first lift from rest. For each of 23 events per person per variant,
sum the measured normal forces under both feet, divide by body weight
and take the minimum and the largest absolute change between adjacent
ticks in the window. Average the resulting extrema across events. The
window also catches shocks that move a tick or two earlier or later.

| Person | Minimum support, body weights | Largest one-tick change, body weights | Early pressure retreat, mm | Peak braking force, N |
| --- | ---: | ---: | ---: | ---: |
| Ana | 0.345 → 0.827 | 1.131 → 0.606 | 69.7 → 22.9 | 134 → 53 |
| Mira2 | 0.960 → 0.987 | 0.123 → 0.042 | 35.8 → 41.2 | 140 → 179 |
| Eli | 0.401 → 0.852 | 1.138 → 0.545 | 59.7 → 24.0 | 77 → 54 |

The last two columns use a different interval. For each complete stance,
measure the largest backward movement of the centre of pressure and peak
braking force over its first 65%, then average. The stance must exceed
5% of body weight for at least 250 ms. See the [earlier](stride-loading.csv)
and [current](liftoff-loading.csv) summary values.

**Mira2 brakes harder.** Her support was already relatively even.
She gained little around lift and the heel loading got worse. The
[ankle work](liftoff-work.csv) also shows that easing lateral transfer
did little to reduce the energy taken up by the leading ankle. After
omitting the first two intervals, that ankle absorbed 16.16 J per step
for Mira2 compared with 15.87 J [previously](stride-work.csv).
The [heel feedback experiment](heel-response.md) follows her shoe pitch
speed to ball contact and measures braking impulse for all three bodies. Retain the three individual regressions, including braking,
before considering a change to defaults.

## Numerical controls

* Using a fixed 64 sweeps on the earlier walk still showed individual
  backward pressure movements of 102.7 mm for Ana and 100.1 mm for Eli.
  That trial failed the existing 90 mm maximum, as expected on replay.
* Changing the lateral target alone reduced mean pressure retreat to
  24.6, 39.2 and 24.1 mm for Ana, Mira2 and Eli. Mira2's worst forward
  work residual reached 0.211 J, above the 0.2 J limit. The new controller
  also caps the adaptive stopping threshold at 0.016 N·s in addition to
  the old mass-dependent tolerance. A solve reaching 64 sweeps can
  still exceed that threshold. The largest work residual in the new
  three-person trial was 0.114 J.
* The [three 20 s trials](liftoff-steady.csv) covered 7.53–7.71 m.
  After a [six-second check](liftoff-cast.csv), [all 16 regular street profiles](liftoff-sustained.csv) also stayed
  upright in individual 20 s walks and reached 7.43–7.89 m. This roster
  differs from the crossing, which substitutes Ana and Mira2. In the
  [27 disturbance trials](liftoff-perturb.csv), all driven walkers
  with grip stayed upright, including three restarts. Removing drive
  or friction still produced falls. Peak loaded slip in a driven
  trial with grip was 0.15 mm in one tick. Irregular batch sizes agreed
  at 84 checkpoints over 480 ticks.
* The [actual crossing](liftoff-plaza.csv) completed 106 steps across
  16 people. All stopped upright. Over 211 samples each, the maximum
  world-space discrepancy for heel, ball and tip landmarks on the
  packed shoes was 0.483 µm. Across 5,684 pressure markers it was
  0.526 µm. Independently, six SDF and splat landmarks on Mira2 agreed
  to 0.147 µm over 240 frames. [Toe compliance test](liftoff-moment.csv).
  The [crossing test](../../scripts/heath-crossing.mjs) selects the packed
  shoes for each outfit and runs the production garment and world transforms.
  Repeating it with Canary Wharf outfits, including the phone props and
  the garment support settings, produced the same CSV at the precision
  shown. Both scenes share lane transforms. These figures measure binding consistency. They do not establish anatomical accuracy.

## One step in three views

| Clothing | SDF | Splats |
| --- | --- | --- |
| ![Sandals and skirt](../studies/picture-house/liftoff-human.jpg) | ![Foot and leg primitives](../studies/picture-house/liftoff-sdf.jpg) | ![Splat landmarks](../studies/picture-house/liftoff-splat.jpg) |

Switching views while paused on a 390 px wide screen preserved all
1,032 words of AVBD state. Each of the [120 pairs in the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/liftoff.mp4)
uses a single shared state for the two renderings. Two seconds of
simulation at 60 samples per second play back in four seconds at 30 fps.
The rendered surfaces differ. The test compares attachment points and
contacts, without requiring the skirt or the diagnostic primitives to
fit a pressure patch exactly.

[Titan contact view](../studies/picture-house/liftoff-titan.jpg) ·
[Canary Wharf crossing](../studies/picture-house/liftoff-wharf.jpg)

## Cost and limits

The same three 0.25 m commands ran together for one simulated second
on Chromium with SwiftShader. Wall time includes submission and the
wait for GPU completion. It excludes compilation, pose readback and
drawing. Each controller got one warm-up, then the order alternated.

| Controller | Four times in ms | Median in ms |
| --- | --- | ---: |
| Earlier long walk | 541, 587, 451, 388 | 496 |
| Gradual transfer | 567, 460, 487, 453 | 473.5 |

The runs overlap substantially. This sample cannot establish a speedup
or predict performance on Quest or iPhone. The first browser run timed
out after 30 seconds waiting for a pause tap while rendering the crowd
on software Vulkan. With 120 seconds allowed for browser actions, pause,
portrait view, scene change, reset and a push passed. The 180-second
simulation state timeouts and physical acceptance bounds stayed in place.

These are still slow, guarded walks on separate flat lanes at about
0.38 m/s. The walkers do not collide with one another. The destinations are authored. The simulation uses AVBD rigid links with
bounded antagonist pairs, passive toe flexion and contact feedback.
Rendered muscle volumes and soft tissue do not supply the joint forces.
The [tetrahedral VBD baseline](vbd.md) runs separately. No comparison
with a proprietary Houdini solve has been performed.


## Reproduction

Run from `lucidleangoose/` with dependencies installed. Set `CHROMIUM`
to the Chromium executable. These scripts used software Vulkan.

```sh
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
LIFTS=/tmp/before.csv WORK=/tmp/long.csv node scripts/heath-loading.mjs --stride
cmp /tmp/long.csv docs/people-body/stride-work.csv
LIFTS=/tmp/after.csv WORK=/tmp/work.csv TABLE=/tmp/loads.csv node scripts/heath-loading.mjs --smooth
{ cat /tmp/before.csv && tail -n +2 /tmp/after.csv; } > /tmp/lifts.csv
cmp /tmp/lifts.csv docs/people-body/liftoff-lifts.csv
TABLE=/tmp/cast.csv node scripts/heath-footfall.mjs --smooth --cast
TABLE=/tmp/sustained.csv node scripts/heath-footfall.mjs --smooth --cast --sustained
TABLE=/tmp/steady.csv node scripts/heath-footfall.mjs --smooth
TABLE=/tmp/perturb.csv node scripts/heath-footfall.mjs --smooth --perturb
node scripts/heath-footfall-batch.mjs --smooth
TABLE=/tmp/moment.csv node scripts/heath-toe.mjs --smooth
node scripts/heath-toe-bind.mjs --smooth
TABLE=/tmp/plaza.csv node scripts/heath-crossing.mjs --smooth
TABLE=/tmp/wharf.csv node scripts/heath-crossing.mjs --smooth --wharf
cmp /tmp/plaza.csv /tmp/wharf.csv
node scripts/heath-sweep-cost.mjs --smooth
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --smooth
node scripts/heath-streets-smoke.mjs --offline-gpu --smooth
VIEW=mira2-sdf HEATH_SHOTS=/tmp/phone node scripts/heath-wardrobe-smoke.mjs --smooth
HEATH_SHOTS=/tmp/film node scripts/heath-wardrobe-smoke.mjs --record-roll --smooth
ffmpeg -framerate 30 -i /tmp/film/human%03d.jpg -framerate 30 -i /tmp/film/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/liftoff.mp4
```


For the fixed-budget control, run
`TRACE=/tmp/fixed.json node scripts/heath-loading.mjs --stride --fixed64`.
It writes the trace before reporting the expected pressure regression.
