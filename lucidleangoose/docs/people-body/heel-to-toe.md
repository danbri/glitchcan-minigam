# Do the shoes follow the solver?

21 December 2026 · [Titan market, feet and loads](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&view=side&v=heath-roll-1)
· [Canary Wharf, all 16](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&view=all&v=heath-roll-1)
· [Download the paired view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/heel-to-toe.mp4)

Choose **Feet** to see the hip, knee, ankle and two ends of each sole on Ana and Mira2.
The right leg is mint, the left blue. Gold means the two contacts at that end of
the shoe together carry over 10 N. The dots mark edge midpoints even under uneven
load. They do not give the centre of pressure. Tap **Pause** and orbit to inspect.
Tap a name for a forward 5 N·s impulse. **Reset** repeats the short trial.

## What controls the walkers

The [plaza](../../scripts/heath-ensemble.mjs) sets starting lanes, delays, a
direction and a distance at which to start braking. The CPU passes these goals
to a single batch of 16 independent [AVBD bodies](../../src/engine/characters/avbd-body.js).
Each gets 11 rigid links, 10 pins and four contact corners per foot, solved at
120 Hz. The [controller](../../src/engine/characters/avbd-step.js) senses sole load,
clearance, ankle separation, body position and velocity. It shifts load, lifts,
swings and places the foot by changing opposing tension demands. Contact ends
the step. Passing the distance threshold prompts a short settling step.
There is no pose clip or lane translation driving the feet. Camera following
and the two counters use an asynchronous readback and may trail the image.

This is a level-ground rig trial. There is no sensing of other people, stalls or
stairs in this mode. The two cities share the same clear lanes. The social scene,
standing test and solo stepping experiments remain separate. These people
walk slowly, with common leg dimensions and limited pelvic motion. The rigid foot
cannot flex at the ball. Soft tissue and clothes respond to the body in one
direction. Enabling them cannot change a joint reaction.

## Independent checks

* The [overlay](../../scripts/heath-contact-view.mjs) reads this frame's GPU
  contacts and published joint centres. Contact and [shoe geometry](../../scripts/heath-cut.mjs)
  share the same 82 mm drop, −55 and +160 mm ends, and 44 mm half width. The
  old boot tread extended past the pads. The sandal was too short. Both now meet
  the front and rear contact midpoints. The outline is rounded. Its extreme
  corners still differ from the four-point contact model.
* The [test](../../scripts/heath-crossing.mjs) decodes four actual packed vertices
  per person, calls the street vertex and placement functions in a GPU compute
  pass, then compares them with the solver's eight raw contact points transformed
  independently into the plaza on the CPU. In [211 samples at 15 Hz](plaza-walk.csv)
  the largest 3D midpoint error was 0.479 µm over 13,504 comparisons. This checks
  coordinate agreement. It gives no bound on real anatomy, pixel accuracy, pavement
  penetration, or slip. All 16 people finished upright after 7–11 steps. The
  minimum horizontal separation using the lane centre lines was 0.98 m.
* The [movie](../studies/picture-house/heel-to-toe.mp4) alternates two bindings
  of the same state with zero time between draws. It shows two simulated seconds
  at half speed. In both views the calf turns around the knee and the shoe about
  the ankle. The SDF bones and tendon paths are illustrative. The joint torque
  comes from an idealized antagonistic pair with a constant lever arm. Distinct
  detailed head and clothing surfaces are available as [fitted splats](surface-splats.md).

## What moves the foot

[Try Mira2 with the right-leg readings](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&model=sdf&focus=legs&speed=.5&v=heath-roll-1).
Open **Step comparison**. Each switch removes one extra demand with the base
muscles still active. The ankle's active moment is 0.047 m times calf tension
minus shin tension, each capped at 3,400 N. The models use bounded tension
springs and damping. They lack measured muscle fibre lengths, activation
kinetics and compliant tendons. The [Lean checks](../../lean/VBD.lean)
cover the algebra of active work, moment and path excursion. They do not
validate WGSL rounding, the controller or the realism of its gait.

| Mira2, means over completed swings after startup | Peak toe down | Toe up on contact | Peak knee bend |
| --- | ---: | ---: | ---: |
| [Previous push-off](pushoff.md) | 4.07° | 2.85° | 36.11° |
| Full | 25.35° | 9.67° | 47.46° |
| Remove extra calf carry | 5.65° | 10.37° | 46.96° |
| Remove extra shin demand | 25.25° | 2.66° | 47.41° |
| Remove extra knee bend | 19.83° | 9.06° | 36.29° |

These are [six-second comparisons](roll-ankle.csv). Absolute shoe pitch includes
the rotation of the shin. Mira2's relative ankle excursion **fell** from 20.69°
to 8.56° (7.02 mm equivalent wrap travel). The mean peak active ankle moment
was 34.80 N·m. The added knee bend matters. All 16 measured full-condition
landings across Ana, Mira2 and Eli loaded the heel more than the forefoot.

The [20-second runs](roll.csv) covered 5.898, 5.501 and 5.744 m respectively.
[Landing intervals](roll-return.csv) show the long double-support phase.
An abrupt transition previously slipped 1.44 mm in a tick. Tapering the demand
reduced the worst loaded tick to 0.06 mm rounded in these steady runs. A 65 mm
last step destabilised two restarts. A 10 mm settling request passed the
[brake, restart and push tests](roll-perturb.csv). Turning off drive or friction
still led to loss of balance. The [six-second cast check](roll-cast.csv) keeps
the original Robin and Nell slots. The plaza trial replaces them with Ana and Mira2.

## Reproduce from lucidleangoose

Use Chromium with WebGPU. The headless tests use software Vulkan.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
TABLE=/tmp/plaza.csv node scripts/heath-crossing.mjs
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --roll
node scripts/heath-ankle.mjs --roll
node scripts/heath-footfall.mjs --roll
node scripts/heath-footfall.mjs --roll --perturb
node scripts/heath-footfall.mjs --roll --cast
node scripts/heath-footfall-batch.mjs --roll
(cd lean && lake build VBD)
npm run verify:lean
HEATH_SHOTS=/tmp/steps node scripts/heath-wardrobe-smoke.mjs --record-roll
ffmpeg -framerate 30 -i /tmp/steps/human%03d.jpg -framerate 30 -i /tmp/steps/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/heel-to-toe.mp4
```

Next measure the real pressure progression and speed against a human gait
reference. A separate forefoot link and toe joint should change contact,
moment and work together. Keep the midpoint checks on both segments.
