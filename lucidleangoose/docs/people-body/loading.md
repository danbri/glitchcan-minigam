# Where is the weight on each shoe?

21 December 2026 · [Titan market, Feet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&toe=1&loading=1&view=side&v=heath-load-1)
· [Canary Wharf, all 16](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&toe=1&loading=1&view=all&v=heath-load-1)
· [Mira2, anatomy at half speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&toe=1&loading=1&model=sdf&focus=legs&speed=.5&v=heath-load-1)
· [Download Mira2’s paired MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/loading.mp4)

In **Feet**, watch the white triangle under each shoe. Its tip marks the
centre of pressure of the loaded foot. It should move from the heel toward
the toes. A gold dot marks a heel, ball or tip pair bearing more than 10 N.
The triangle disappears when the whole foot bears 10 N or less. A dot is
the midpoint of an edge. The triangle can move sideways along it when
one corner carries more load. Pause and orbit to see the difference.

Use **Push 5 N·s** on Ana or Mira2 to perturb one person. In the solo view,
**CoP x** is the right foot's fore-aft pressure coordinate in mm relative to
its ankle. Positive means forward. In the drawer, **Compare earlier weight
transfer** keeps the flexible toes and changes the controller. **Try rigid
sole** changes both the shoe and the controller. The [earlier experiment](forefoot.md)
is still accessible with `toe=1` alone.

## The weight was going back onto the heel

The [20-second trials](loading.csv) use the same three bodies and commands
on level ground. A stance starts above 5% of body weight and ends when the
force drops to or below it. Exclude incomplete intervals and intervals
shorter than 250 ms. Within the first 65% of each stance, take the largest
backward movement from any earlier pressure peak. Measure at 120 Hz before
averaging. A ten-percent sample grid missed brief changes. The [mean curves](loading-curves.csv)
are for visual inspection, with nearest samples at 1% intervals.

| Walker | Mean backward travel, mm | Worst after, mm | Mean rise in heel share, percentage points | Mean peak knee bend during loading | Mean peak braking force |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ana | 159 → 36 | 56 | 98 → 21 | 12.6° → 15.4° | 264 → 130 N |
| Mira2 | 156 → 21 | 37 | 97 → 13 | 17.0° → 21.7° | 159 → 123 N |
| Eli | 157 → 62 | 84 | 98 → 38 | 11.7° → 15.4° | 221 → 111 N |

There were 66 complete stances before and 64 after. The heel share is an
independent check because the ankle itself moves when the shoe pitches.
Eli still rocks back appreciably. These are engineering measurements on a
simplified foot. No pressure plate data was used to tune or validate them.

The [GPU controller](../../src/engine/characters/avbd-step.js) previously
advanced the balance reference twice, with a hold in between. The revised
reference slows as it passes the measured stance ankle. Its maximum advance
during the weight shift is 54 mm ahead of that ankle, within the 65 mm
lift gate. This moves a feedback target. Contact and internal torques still
determine the actual forward velocity.

On landing the filtered fraction of the load on the lead foot recruits up
to 0.11 rad of extra knee flexion demand. Dorsiflexor demand opposes the
shoe slapping down. The two offsets release as the reference passes the
ankle. Both act through the existing antagonistic pairs. They use fixed
moment arms with bounded tensile forces. The offsets, gates and requested
step length are heuristics. No joint angle or body position is prescribed.

## What failed

* Moving the balance reference alone left over 100 mm of reversal in the
  short trials. Applying all the knee demand immediately let Eli's heel
  slip 2.15 mm in one loaded tick. Ramping it with measured load reduced
  that to 0.32 mm in the [steady trials](loading-steady.csv).
* Ana's final free shoe hovered a few millimetres above the floor while the
  trunk rolled past it. She fell after restarting at tick 601, losing
  balance at tick 755. Increasing supporting knee flexion demand by 0.05 rad
  during the last short placement let the shoe reach the floor sooner.
* Using the total landing count to detect incoming load let the first lift
  after a restart drag the toe by up to 3.21 mm in a tick. A GPU flag now
  tracks whether there has been a landing since the last rest. In the
  [27 trials](loading-perturb.csv), peak slip over the three stop and restart
  runs was 0.07 mm. All 21 driven trials stayed upright. Removing drive or
  friction led to six losses of balance as expected.

## What the screen actually measures

[![Two walkers with their support points in Titan](../studies/picture-house/loading-titan.jpg)](../studies/picture-house/loading-titan.jpg)

The [white pointer](../../scripts/heath-contact-view.mjs) reads the six
current solved positions and normal forces for its foot. It weights the
positions in 3D before applying the lane transform and camera. It uses no
readback or separate animation clock. The solo readout groups pairs at the
same longitudinal coordinate and subtracts the ankle position. That text
is sampled asynchronously, so it can trail the rendered frame. A force
centre describes the net moment of vertical forces on flat paving. It can
lie **between** contact patches.

* [16-person check](loading-plaza.csv) across 211 samples per person over
  14 seconds. All 16 reached their brake distances and came to rest. The
  [test](../../scripts/heath-crossing.mjs) ran the shipping vertex and
  pressure functions on the GPU, then reconstructed the points from raw
  contact positions and multipliers in double precision. Across 5,516
  loaded foot samples the largest error in the projected scene point or
  solo longitudinal coordinate was 0.457 µm. Across 20,256 fitted footwear
  landmarks the largest error was 0.483 µm. Those are differences between
  representations in model space, independent of the physical accuracy of
  the shoe or the display resolution.
* The anatomical SDF and Gaussian records agreed with the corresponding
  contact midpoints to 0.130 µm over 1,440 comparisons on Mira2.
  The [movie](../studies/picture-house/loading.mp4) takes 120 pairs of
  frames with zero time advancement between the two views, covering two
  simulated seconds in four seconds of playback. The skirt hides much of
  the knee action, so use the right panel to see that joint.
* [Toe virtual work](loading-moment.csv) against independent perturbations
  of the toe angle gave a peak absolute residual of 0.052 N·m at 28 N·m/rad.
  The [batch test](../../scripts/heath-footfall-batch.mjs) changed frame
  boundaries and matched all 2,144 state words at 84 checkpoints over
  480 ticks.
* [Lean 4](../../lean/VBD.lean) proves that aggregating the three pairs
  preserves the first moment about the ankle under a common translation
  (`sole_centre_moment`) and that the cubic recruitment ramp is monotone
  within its clamped interval (`load_ramp_order`). Exact rational proofs do
  not cover GPU rounding, stability or the plausibility of the feedback law.
* Checked at 700 × 540 and 390 × 815 in the street scenes, and at 390 × 680
  in the anatomy view. The [Wharf overview](../studies/picture-house/loading-wharf.jpg)
  shows the starting layout. Browser checks included pause, orbit, camera
  and scene changes, shoulder impulse, braking, restarting and reset. Without
  WebGPU these links offer a capture of the selected scene and the paired MP4.

## Limits and next test

The bodies still walk slowly at 0.29–0.30 m/s and 69–72 steps/min. Peak knee
flexion was about 47°. The [CMU 02_01 comparison](heath-walk-reference.md)
gives 109 steps/min, 1.41 leg lengths/s and 73° peak right knee bend in
a faster walk. It supplies no pressure measurement. The street walkers
follow independent straight lanes with staggered starts, fixed destinations
and no collisions between people. The load response uses the articulated
AVBD solver. The [tetrahedral VBD baseline](vbd.md) runs separately.
This walk does not yet couple volumetric muscle or fat back to joint forces.
It establishes no equivalence with Houdini.

Next measure where the forward velocity is lost in double support. Compare
the fore-aft work of each leg and ankle against the change in centre of mass
velocity over complete strides. Test longer steps at matched speed and with
a perturbation before increasing the shared default. Retain the pressure,
loaded slip, restart and visual checks, particularly for Eli.

## Cost and reproduction

Chromium SwiftShader, three walkers, 120 ticks per timing, no rendering,
pipeline compilation or readback inside the timing. Four interleaved samples
after warm-up took 486, 526, 532 and 440 ms with the earlier flexible sole
(median 506 ms), and 576, 488, 531 and 480 ms with loading (median 509.5 ms).
The 3.5 ms difference is well within the run-to-run variation. We have no
Quest or iPhone frame rate from this experiment.

The 63 related Node tests passed. The separate tetrahedron check again
measured a maximum coordinate difference of 1.60 × 10⁻⁷ m against its
double precision reference in the 20-step test. Its separate floor test
still showed 2.81 mm peak overlap.

From `lucidleangoose/` with Lean 4, Lake, Node, Chromium and ffmpeg available, run

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node scripts/build-heath-screen.mjs
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-vbd-check.mjs
PATHS=/tmp/before.csv node scripts/heath-loading.mjs --previous
PATHS=/tmp/after.csv node scripts/heath-loading.mjs
node scripts/heath-footfall.mjs --loading
node scripts/heath-footfall.mjs --loading --perturb
node scripts/heath-footfall-batch.mjs --loading
node scripts/heath-toe.mjs --loading
node scripts/heath-toe-bind.mjs --loading
node scripts/heath-crossing.mjs --loading
node scripts/heath-sweep-cost.mjs --loading
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --loading
node scripts/heath-streets-smoke.mjs --offline-gpu
VIEW=mira2-sdf HEATH_SHOTS=/tmp/phone node scripts/heath-wardrobe-smoke.mjs --loading
HEATH_SHOTS=/tmp/film node scripts/heath-wardrobe-smoke.mjs --record-roll --loading
ffmpeg -framerate 30 -i /tmp/film/human%03d.jpg -framerate 30 -i /tmp/film/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/loading.mp4
```
