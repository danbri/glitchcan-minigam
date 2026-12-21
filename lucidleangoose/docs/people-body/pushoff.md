# Weight transfer and ankle work on the Heath

21 December 2026 · [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&roll=flat&v=heath-roll-1)
· [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&roll=flat&v=heath-roll-1)
· [Mira2 in SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&model=sdf&focus=legs&roll=flat&v=heath-roll-1)
· [Eli in splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=eli&solver=avbd&test=pushoff&model=splat&focus=legs&roll=flat&v=heath-roll-1)
· [Download the six-second WebGPU recording](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/pushoff.mp4)

For the newer controller, see [heel-to-toe comparisons and 16 walkers](heel-to-toe.md).

Watch the back heel as the forward shoe takes weight. Tap **Brake**,
wait for both feet to settle, then **Step**. Tap **Push 5** for a
5 N·s forward shoulder impulse. The drawer links back to the
[short-step trial](footfall.md) with the same person and view.
The clothed surfaces are [adapted meshes](heath-human.md#what-actually-survives-conversion).
The analytical shapes and splats show simpler models on the same load-bearing frames.

## What changed

In the [120 Hz GPU controller](../../src/engine/characters/avbd-step.js)
the leading foot must accept weight before the trailing calf gets its
extra demand. Two smooth ramps use 4–35% of body weight on the leading
foot and a forward ankle separation of 60–150 mm. The product scales a
maximum 0.12 rad increase in requested sole pitch. The knee yields by
1.25 times that amount. Hip and ankle offsets compensate for the extra
bend. The request ends on entry to the lift phase.

The equilibria only change the tension demands of opposing paths.
Only contact and the bounded joint forces change motion. The ankle
pair uses a 47 mm moment arm, with up to 3,400 N per path.
[Lean](../../lean/VBD.lean) checks the pitch cancellation and equivalence
between active ankle work and the signed change of the two path lengths.
Those statements concern the equations. They give no guarantee of stability.

The new trial requests a 180 mm ankle separation. Each person's existing
pace preference biases the forward balance reference and their arm
preference scales the shoulder demand. Two profiles that used to move
identically now differ. In [six seconds](pushoff-cast.csv) Mira travelled
1.579 m and Leon 1.547 m. All 16 profiles took six or seven steps in
independent GPU workgroups. The crowd still shares leg lengths and a
controller. The streets retain their previous motion systems.

## Did the ankle do useful work?

[Eight seconds of measurements](pushoff-ankle.csv) from the two GPU
render records per person. Each transfer starts at the sample confirming
a new landing, and ends at the last sample with at least 10 N on the
trailing shoe before the next swing. The toe wins if its two corners
carry more load than the heel pair at the last sample. Pitch is the
shoe's angle at that instant. The work columns sum positive and negative
parts separately using final active torque times the change in relative
foot and shank angle. Shear integrates the signed forward ground reaction
of the trailing shoe. The table reports means over completed transfers.

| Person | Toe wins, short → new | Pitch, degrees | Positive work, J | Forward impulse, N·s |
| --- | ---: | ---: | ---: | ---: |
| Ana | 2/8 → 9/9 | 0.07 → 8.07 | 1.95 → 5.32 | 1.45 → 2.06 |
| Mira2 | 0/8 → 9/9 | −0.31 → 4.12 | 2.73 → 3.33 | 3.02 → 0.02 |
| Eli | 2/8 → 9/9 | 0.03 → 7.10 | 1.61 → 4.47 | 1.19 → 1.13 |

There is clear heel rise. Forward propulsion remains mixed. Extra
joint work can also lift the body or rotate a limb. In the reach-only
control the longer command, arm variation and balance bias stayed on.
Removing the coupled calf and knee response cost Ana and Eli support
at ticks 362 and 334. Mira2 kept walking and her hip actually travelled
53 mm further without the response. Her trailing impulse was −1.42 N·s.

## Why it still looks cautious

Following the [step-to-step analysis](https://underactuated.csail.mit.edu/simple_legs.html#rimless_wheel)
and [centre of pressure dynamics](https://underactuated.csail.mit.edu/humanoids.html#zmp_def)
in Russ Tedrake’s *Underactuated Robotics*, sample the state when
the new shoe accepts load. Compare successive landings instead of
matching a frame of a walk cycle. [Short-step data](footfall-return.csv)
and [push-off data](pushoff-return.csv) cover all completed intervals
in the 20-second trials. An event uses the actual force sample, one
tick before the controller acknowledges it. All 11 masses contribute
to the centre and velocity. No velocity is imposed.

| Person | Steps/min, short → new | Travel per step, cm | Both feet loaded | New mean landing speed → mean minimum, m/s |
| --- | ---: | ---: | ---: | ---: |
| Ana | 63.3 → 73.0 | 17.1 → 25.1 | 17.0% → 12.8% | 0.292 → 0.215 |
| Mira2 | 65.4 → 71.1 | 18.3 → 24.0 | 21.5% → 15.8% | 0.283 → 0.217 |
| Eli | 63.5 → 71.8 | 17.0 → 24.6 | 15.5% → 13.6% | 0.268 → 0.211 |

Both feet count as loaded above 10 N each. There were zero flight ticks.
Ana spent an average 115 ms shifting, 71 ms lifting, 424 ms swinging
and 213 ms placing. Her mean braking and forward impulses per step
were −15.17 and +15.27 N·s across both shoes. The body still loses
speed during the step and must regain it. Weight transfer alone cannot
explain the low cadence. The controller waits for clearance, moves the
ankle reference at a fixed rate, waits for the foot to slow, then lowers
it. The extra calf demand begins only once the new foot has landed.

For a reduced comparison integrate `9.81 * (COM.x − CoP.x) / COM.y`
on the level floor over each step. CoP uses the normal forces at the
eight actual corners. This approximation neglects vertical acceleration
and changing angular momentum. Its mean absolute error in forward speed
change was 0.0122, 0.0082 and 0.0056 m/s for Ana, Mira2 and Eli. The
ground impulse divided by mass had errors of 0.0004, 0.0050 and
0.0016 m/s against solved velocity. Finite solver residuals matter.
One velocity coordinate is insufficient to establish orbital stability.

**Next experiment.** Use measured speed and remaining ground clearance
to overlap swing and lowering. Try earlier calf recruitment before
impact with a rolling forefoot. Measure speed at successive landings
after perturbations in several phases, including lateral pushes.
Retain slip, fall and ankle work checks. Validate against recorded gait
before putting this controller in the streets.

## Limits and failures

* [Twenty seconds](pushoff.csv) from rest after warmup gave trunk travel
  of 5.935, 5.491 and 5.733 m. Peak loaded corner motion per tick was
  0.09, 0.07 and 0.03 mm. The [earlier definition](footfall.md#measurements)
  excludes first and last contact. Alma reached 1.36 mm in the wider cast.
* Immediate braking on the longer step left the trailing leg in the air
  and all three tipped. A 105 mm settling request still lost Eli on
  restart. The 65 mm request passed [three brake times, restart, reverse
  start and a 5 N·s push](pushoff-perturb.csv). Ana reached 1.33 mm of
  single-tick slip during the restart trial. Removing friction or muscle
  drive led to falls. Ana’s passive collapse reached a 64.27 N·s residual
  at the iteration cap, so that collapse is numerically unreliable.
* Holding the short-step increment constant in WGSL is important.
  Moving the multiplication to runtime rounded it differently and
  changed Eli's 20-second count. The corrected run reproduced all rows
  of [the archived CSV](footfall.csv) exactly on Chromium SwiftShader.
  Single-tick and batched push-off matched all 2,016 words at 84 checkpoints.
* A multi-component assignment at WGSL line 550 compiled here but failed
  on the user's browser. Both study bundles now write the full sense
  vector. The [regression test](../../tests/heath-wgsl.test.js) covers the
  offending code. The original device remains untested.
* The avatar still has a rigid shoe, two rotations per link, a rigid
  head and no pelvic yaw. The skirt hides knee motion from the front.
  A shared underlying facial scan limits variation. These are exploratory
  muscle controls and do not establish production solver fidelity.

## Cost and reproduction

One simulated second for three people after a three-second lead-in,
using the [restored-state protocol](footfall.md#cost-and-scope).
Wall time in ms on Chromium SwiftShader excludes rendering and compilation.

| Sweeps | Four samples | Median |
| --- | --- | ---: |
| 16 | 409, 297, 291, 299 | 298 |
| 32 | 591, 492, 660, 465 | 541.5 |
| 64 | 1148, 842, 834, 942 | 892 |
| Adaptive | 555, 437, 484, 502 | 493 |

The interactive trial uses adaptive sweeps. Hardware and Quest frame
times are unknown. Run from `lucidleangoose/` with Lean and WebGPU.

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
RETURNS=/tmp/short.csv node scripts/heath-footfall.mjs
RETURNS=/tmp/push.csv node scripts/heath-footfall.mjs --pushoff
node scripts/heath-footfall.mjs --pushoff --cast
node scripts/heath-footfall.mjs --pushoff --perturb
node scripts/heath-ankle.mjs
node scripts/heath-footfall-batch.mjs --pushoff
node scripts/heath-sweep-cost.mjs --pushoff
HEATH_SHOTS=/tmp/views node scripts/heath-wardrobe-smoke.mjs --pushoff
HEATH_SHOTS=/tmp/push node scripts/heath-wardrobe-smoke.mjs --pushoff --record
ffmpeg -framerate 24 -i /tmp/push/step%03d.jpg -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -movflags +faststart /tmp/pushoff.mp4
```
