# A flexible forefoot in the 16-person walk

21 December 2026 · [Titan market, feet and loads](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&toe=1&view=side&v=heath-toe-1)
· [Canary Wharf, all 16](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&toe=1&view=all&v=heath-toe-1)
· [Mira2, half speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&toe=1&model=sdf&focus=legs&speed=.5&v=heath-toe-1)
· [Download the paired MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/forefoot.mp4)

[Follow-up · knee loading and the pressure reversal](loading.md) adds a
measured centre of pressure to the same street view and retains this version
for comparison.

In **Feet**, watch the trailing heel come up while the ball and toe stay down.
Gold marks over 10 N across a pair of contacts. Mint and blue distinguish
right and left. Pause and orbit to see where the ankle and knee actually sit
inside the clothing. Tap a name to push that person forward by 5 N·s.
The solo leg view reports right shoe pitch, toe bend relative to that shoe,
ankle and knee angles, and the separate ball and tip loads. **Try rigid sole**
in the drawer restores the [previous walk](heel-to-toe.md) and its controller settings.

## What changed in the body

The [GPU block](../../src/engine/characters/avbd-forefoot.js) adds a passive
metatarsophalangeal hinge per foot to the spatial AVBD experiment. At 120 Hz
it solves translation, pitch, roll and toe extension in one local step. The
distal pad has no independent inertia. Its mass remains in the foot. A 28 N·m/rad
spring, 3.2 N·m·s/rad damper and soft end stops approximate a joint and shoe
together. These are engineering assumptions without subject-specific calibration.

* Six contacts per foot give two each at the heel, ball and tip. The ball and
  tip rotate together about an axis 100 mm forward and 60 mm below the ankle.
  Each contributes a force, a moment and a column of the local contact Jacobian.
  The sweep updates the contact multipliers after both colours. The sum over all
  12 contacts enters the linear impulse check. Clearance includes all six on the
  swinging side. Only level ground is enabled in this walking controller.
* The [controller](../../src/engine/characters/avbd-step.js) reduces trailing
  plantarflexor demand in lift in proportion to measured toe extension. This
  changes ankle muscle recruitment. It never rotates the mesh independently.
  The earlier antagonists still use fixed lever arms. There is no active toe
  muscle, articulated toe fan or coupled volumetric calf here.
* For extension θ, the local gradient includes kθ + c(θ − θ₀)/dt and
  the contact terms Jᵀλ. The diagonal includes k + c/dt and the contact
  penalty times JᵀJ. Translation elimination leaves a symmetric three-angle
  system. [Lean 4](../../lean/VBD.lean) proves the final elimination
  (`VBD.toe_schur`, given exact pitch/roll solves and nonzero pivot) and the
  implicit spring and damper energy identity (`VBD.toe_elastic_work`).
  These rational identities leave floating point, active set changes and
  convergence to numerical tests. The [tetrahedral VBD baseline](vbd.md)
  remains a separate solver. This experiment makes no claim of Houdini parity.

## What the rendered points mean

[The fitted surface](../../scripts/heath-human.mjs) uses the published bend
for the forward tread and blends it over the 30 mm behind the joint.
[A cap vertex and seam](../../scripts/heath-cut.mjs) put the ball of the
shoe on the bend line even in Mira2's sandals. The depth pass and fitted
splat sampler use the same vertex function. The anatomy view rotates the
distal ellipsoids through the same angle. [The street overlay](../../scripts/heath-contact-view.mjs)
reads the solver's raw world points and forces each frame.

| Test | Measurement |
| --- | --- |
| [16-person crossing](forefoot-plaza.csv) | 211 samples × 16 people × 6 edge midpoints. Largest discrepancy between packed shoe vertex and independently transformed raw contact midpoint was 0.480 µm. All 16 reached their brake points and stopped upright. |
| [Anatomical SDF and Gaussian records](../../scripts/heath-toe-bind.mjs) | Rotated the local bottom of each heel, ball and tip by its output quaternion. Largest discrepancy in 1,440 comparisons was 0.145 µm. Native trigonometry initially gave 5.86 µm. Sharing the solver polynomial fixed this. |
| [Finite-difference virtual work](forefoot-moment.csv) | Recomputed toe moments from raw multipliers and double-precision position differences. At the default stiffness the 95th percentile torque imbalance was 0.0224 N·m, peak 0.110 N·m. With 12, 28 and 120 N·m/rad the loaded peak bends were 14.78°, 14.30° and 11.80° respectively. |
| [Irregular frame batches](../../scripts/heath-footfall-batch.mjs) | All 2,144 state words agreed at 84 checkpoints across 480 ticks and two people. |

These are checks of coordinates and mechanics. The rendered shoe is rounded.
Its heel and toe edge midpoints match, while the extreme corners of the
rectangular contact patches can extend outside the material. The markers
identify the midpoint even when the load is asymmetric. They do not measure
the centre of pressure. The movie draws the shoe and anatomy from one state
with zero simulation time between the two views.

## What still looks wrong

The [20-second walks](forefoot.csv) covered 5.82–6.30 m with 23 landings each.
Peak displacement per tick at a corner loaded above 20 N on consecutive samples
was 0.29 mm. Peak pin gap was 0.45 mm. In the [27 shorter tests](forefoot-perturb.csv)
Ana, Mira2 and Eli stayed upright during the push, braking, restart and
opposite-side starts. Disabling muscle drive or friction caused all six
negative controls to lose balance. The plaza uses staggered starts, fixed
lanes and a braking distance. The bodies cannot collide with one another.

Walking at about 0.30 m/s is slow. [Pressure over 66 stances](forefoot-pressure.csv)
shows a second problem. At first load all three land on the heel. By 10% of
stance the ball bears 75–88% of the vertical force. At 30% the heel carries
98–100% again. This reversal needs investigation even though the vertices
match. Each stance begins and ends at 5% body weight. We omit partial intervals
and those shorter than 250 ms. Percentages average per-stance shares of
vertical load. The last 100% tip share is a fraction of a small unloading force.

Next compare the measured pressure trace, knee yielding and walking speed to a
recorded human trial. Check whether braking at each placement drives the early
reversal. Keep the release and contact checks when changing recruitment.

## Failed trials and cost

With the rigid shoe's forward bias and a lightly damped hinge, Ana and Eli
fell within six seconds. Moving the axis down to the floor also failed. We
kept the raised axis, reduced the forward bias, increased damping and let
the ankle respond to bend. Before the ankle response the same 20-second
test still saw 1.56 mm of loaded motion in one tick. An inactive contact
could alternate between penetration and release. Retaining curvature within
3 mm of the floor stabilised those sweeps without adding a force in the air.

Chromium SwiftShader, three simultaneous walkers, adaptive sweeps, same commands,
one simulated second, four interleaved samples after warm-up. The rigid run
took 533, 432, 550 and 468 ms (median 500.5 ms). Flexible took 510, 620, 542
and 688 ms (median 581 ms). The 16% median difference is noisy. This excludes
rendering, compilation and readback. It gives no device frame rate for Quest or iPhone.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-vbd-check.mjs
node scripts/heath-toe.mjs
node scripts/heath-toe-bind.mjs
TRACE=/tmp/feet.json node scripts/heath-footfall.mjs --toe
node scripts/heath-forefoot-pressure.mjs /tmp/feet.json
node scripts/heath-footfall.mjs --toe --perturb
node scripts/heath-footfall-batch.mjs --toe
node scripts/heath-crossing.mjs --toe
node scripts/heath-sweep-cost.mjs --toe
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --toe
HEATH_SHOTS=/tmp/feet node scripts/heath-wardrobe-smoke.mjs --record-roll --toe
ffmpeg -framerate 30 -i /tmp/feet/human%03d.jpg -framerate 30 -i /tmp/feet/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/forefoot.mp4
```
