# Three figures on the ground

[Open the four anatomical plates](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/).
The two original adult figures use the crowd's biped lengths. The drawings
come from the three-dimensional fields. The earlier ImageGen paintings
below record the starting ideas on 16 December 2026.

[Scale, internal feedback and the physical character study](../../physical-characters-20261216.md)

## Crumb

[Open the street-scale ape](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html)
· [3D field with anatomy](ape.json) · [All 180 trials](ape-gait.json)
· [Capture record](ape-capture.json)

| Stance | Side | Moving | Face |
| --- | --- | --- | --- |
| ![Stance](ape.jpg) | ![Side](profile.jpg) | ![Stride](stride.jpg) | ![Face](face.jpg) |

Choose **Start 3D**, then **Play**. Select a treadmill or one of three
reaches under **Motion**. Drag to orbit. Try the knuckle
camera and quarter speed. Step takes one 72 Hz control tick, with ten
contact solves. Reset restores stance. Change pace to zero to see braking.
Display rate and simulated time can differ. Still frames are available
without WebGPU. The [two adults](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=surface)
use the same viewer and renderer.

### What changed

The [new body](../../../src/worlds/crumb-ape-body.js) and
[field](../../../scripts/fields/crumb-ape.mjs) run the shared anatomy.
The old app patrol and rooftop retain their giant during the migration.
Use these figures as working design values. I could verify no public
source that calibrates this particular ape.

* The scale parameter is 1.42/19. Cast down at x = 0 every 20 mm along z from −0.8 to
  +0.9 m. The settled field reaches about 1.52 m at the crown and 1.47 m
  over the back before z = 0.39 m. Standing upright is a separate test.
* The nominal support mass is 355 kg. The original code uses the trunk
  mass for full support. Head mass is 19 kg. Effective upper arm, forearm
  and hand masses are 5.2%, 3.3% and 0.9% of support mass per side. The
  leg entries are 6.8%, 3.1% and 0.9%. They affect joint inertia and
  gravity. Do not sum them into the support mass a second time.
  Peak force still scales in proportion to support mass. A physiological
  muscle-area fit and a full body inertia balance remain open.
* The shoulder and hip joints move inwards. Shortening the neck and
  spanning the shoulder girdle with a mantle closes the gap to the head.
  The forearm tapers. Four rolled fingers and an inward thumb describe
  a fist. The heel, big toe and four smaller toes follow the foot.
  They share the distal bone. The solver still uses one rounded knuckle
  contact per hand. The fingers cannot yet open or grasp independently.
* At the old tissue frequency the cheek falls about 321 mm below its
  attachment after 3 s standing. Increasing the frequency by the square
  root of the height ratio reduces that drop to 34 mm. This is a
  spring response under gravity. I used the same change on the other
  tissue frequencies. The head needs more facial expression and the
  fur still forms large clumps.
* With the body settled, cast upward through the centres of the first
  three knuckles and each heel. All eight hit the corresponding field
  within 3 mm of the floor. The point between two knuckles can be nearly
  28 mm higher. Surface clearance and a resultant support point have
  different meanings. Check the whole patch when a hand rolls.

### Speed and support

The [bench](../../../scripts/ape-bench.mjs) compares three gaits on the
**same** new body. The original uses a constant 0.71 m stride and 64%
support phase. The studio changes stride from 0.79 to 1.05 m and support
from 60% to 52% linearly between 1 and 2.4 m/s. A third version holds
0.95 m and 54% through 1.8–2.2 m/s. The first 45 runs explored faster
motion. A further 48 examined the middle speeds.

Each row below follows 3 s standing and 3 s at speed. Sample limb ends
for 8 s at 60 Hz, contact at 720 Hz. Slip here is the largest horizontal
spread of near-ground samples in one completed limb cycle divided by
stride. It includes rolling and the threshold for approaching the ground.
See [measuring stance](../../../scripts/stance-contact.mjs). Force is the
sum of upward forces divided by nominal support weight.

| Speed | Original minimum trunk y | Studio minimum y | Worst spread, original → studio | Studio mean spread | Studio peak force |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1.0 m/s | 0.975 m | 0.984 m | 6.2% → 5.7% | 3.2% | 1.78 |
| 1.5 m/s | 0.979 m | 0.983 m | 23.2% → 5.5% | 3.1% | 2.11 |
| 2.0 m/s | 0.987 m | 0.970 m | 7.5% → 22.8% | 4.3% | 4.42 |
| 2.4 m/s | 0.131 m | 0.982 m | 100.5% → 6.6% | 2.8% | 3.52 |
| 3.1 m/s | −0.030 m | 0.982 m | 100.3% → 13.9% | 1.8% | 3.52 |

The final two original runs collapsed. Their foot numbers describe a
failed pose. The working linear version still has a problem at 2 m/s.
Holding the middle stride fixed brought the worst spread there to 6.4%.
On nine additional speeds that version raised the worst spread from 23%
to 29.3% and the mean of the nine maxima from 10.3% to 12.0%. At
1.1 m/s alone, 5.8% became 29.3%. Keep the linear version. Investigate
the support transition at solver frequency before adding more speed rules.

Each candidate also ran 27 starts and stops. Accelerate at 2 m/s² to 1.5,
2.4 or 3.1 m/s, ask for −0.5, 0 or +0.5 rad/s from 4 to 6 s, brake
at 8 s, stop the test at 12 s. Repeat at 60, 72 and 90 Hz. The selected
gait kept trunk y above 0.965 m throughout. It also reached 6.03 times
support weight in one run. In the worst run for low support, the total
time under 2% weight was 77.8 ms. Check for repeated impacts. Turning the
ground velocity is a treadmill test. A free-body street dodge and carrying
loads are still to come. This study gives no hardware frame-rate claim.

### Reaching with three supports

[Try the middle reach](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?task=reach)
· [54 trials](ape-reach.json) · [Controller](../../../src/worlds/crumb-ape-reach.js)
· [Measurement](../../../scripts/ape-reach.mjs)

Use **Start 3D** and **Play**. Watch the shift across the shoulders.
Turn off **Correct aim** and replay. The orange marker has a radius of
25 mm. The readout measures the distance from a point between the folded
middle fingers to its centre. The hand remains closed. The marker carries
no weight and exerts no force.

Stand for 3 seconds, then reach for 3 seconds with the trunk free.
Use both hands in turn and three heights (350, 600 and 820 mm) at 60,
72 and 90 Hz with 720 Hz contact. At each control update count a limb
as loaded when in contact with upward force over 1% of support weight.
Form the hull of those ends and measure the projected centre of mass
against it. To pass, the pad must stay inside the marker throughout the
last half second, with the other three limbs loaded and positive margin.

| Who sets the joint targets | Passes | Median of largest final half-second errors |
| --- | ---: | ---: |
| Walking stance overrides the supporting joints | 0/18 | 103.2 mm |
| Whole-body control | 6/18 | 60.3 mm |
| Whole-body control with pad feedback | 18/18 | 1.65 mm |

All three keep the ground solver. After 0.65 s of unloaded reach the
third integrates the measured position error at 3/s, limiting the offset
to 100 mm per axis. It adjusts the next aim. The arm still works through
its muscles. This tests position feedback. The [internal effort study](../../physical-characters-20261216.md)
asks a different question.

Four corrected reaches at 90 Hz briefly had negative margin during the
lift. That alone cannot tell us whether the body will fall. Examine the
support impulses between control updates. The whole-body controller also
adds 143.42 kg of limb mass and 19 kg of head mass to 355 kg when computing
balance, while the ground solver supports 355 kg in total. Resolve the two
conventions before using the result to size a payload. A working grasp
still needs an opening thumb, a contact patch and a load path into the arm.

### Repeat

From lucidleangoose with Node 24 and the project dependencies installed.

```sh
node scripts/fields/crumb-ape.mjs
node scripts/ape-bench.mjs > docs/studies/05-figures/ape-gait.json
node scripts/ape-reach.mjs > docs/studies/05-figures/ape-reach.json
node --test --test-isolation=none tests/ape-reach.test.js tests/crumb-ape.test.js tests/effort.test.js tests/greeting.test.js
CHROMIUM=/usr/bin/chromium node scripts/crumble-studio.mjs docs/studies/05-figures/ape-shots.json --out /tmp/ape
node_modules/.bin/esbuild scripts/figure-room.mjs --bundle --minify --supported:template-literal=false --format=esm --outfile=docs/studies/05-figures/room.js
```

The [room source](../../../scripts/figure-room.mjs) imports the app's
field stage and mechanics directly. The study bundles them for loading
on demand by a static web page. [Three.js licence](THREE-LICENSE.txt).
The [images](ape-capture.json) came from the studio during development,
before the source commit. The recorded revision is the parent, with local
changes. The four JPEG hashes identify the exact captures.

### Art direction


![Crumb, knuckles and palm](crumb.png)

[Original three-quarter view](../../img/crumble-c-three-quarter-20261215.jpg)
· [Side view](../../img/crumble-c-side-20261215.jpg) · [Prompt](crumb.txt)

The original giant field has a gap in the silhouette between the crown and shoulder,
a nearly tubular forearm and a rounded mass at the wrist. Bring the head
back into the shoulder girdle, show the wrist narrowing above folded fingers,
set the heel down and put the head, hips and hands on one physical scale.
Keep the copper crown and silver saddle. The painting suggests a shape.
Use the contact solver to decide where the knuckles can actually go.
Check from the side and below as well as this view.

## The greeting

![Two anatomical figures and their raised palm, bent knee and supporting foot](surface.png)

[Bone landmarks](skeleton.png) · [Muscle and tendons](muscle.png) · [Selected fat pads](fat.png)
· [Surface](surface.png)

Dan confirmed the adult space-message figures and asked for an unclothed
anatomy study. The gesture recalls the [Pioneer plaque](https://science.nasa.gov/resource/pioneer-plaque/).
The [Voyager Golden Record](https://science.nasa.gov/mission/voyager/golden-record-contents/images/)
includes anatomy images. These are original adult subjects in a new pose.
The 1.82 m figure raises his right hand. The 1.68 m figure drops the right
hip and lifts the right heel. Both have simplified pelvic anatomy.

The [sculpt](../../../scripts/fields/greeting.mjs) poses the limbs using
[shared segment lengths](../../../src/engine/characters/biped.js). The
elbow determines the wrist path. A two-link solve places the knee.
The shoulder line opposes the pelvic tilt. The same landmarks drive all
four fields. Each of the four long fingers has three segments. The thumb
is separate. Principal muscle shapes follow the bones, and narrower
paths indicate tendons. Selected fat volumes change the contour over
the muscle layer. The outer study blends a subset of these volumes.

The [chalk renderer](../../../scripts/figure-chalk.mjs) casts orthographic rays
against the same field program that the studio compiles. Surface normals,
depth changes and the nearest material determine highlights, chalk marks
and hatching. The enlargements use independent cameras on the palm, knee
and ankle. All four sheets share a scale and deterministic paper grain.
The web viewer compares the resulting images. It does no ray tracing on the phone.

**Limits.** These are sculptural studies. Ribs, vertebrae, facial planes,
hands and attachment paths are approximate. The four fields are separate
views with common landmarks. They are not nested anatomical segmentations.
A skin membrane, muscle-driven motion, hand pressure and actual load
distribution have yet to be solved. The feet, wrist and shoulder still
show some hard joins. Compare with the muscle-driven people before using
these shapes in the street. The [geometry tests](../../../tests/greeting.test.js)
check both sides, bone lengths, floor clearance, four distinct fingers
and finite bounds. The right heel on the second adult clears the ground
by about 27 mm. A heel position cannot prove a support force.

Rebuild from lucidleangoose with Node 24 and the project dependencies.

```sh
node scripts/figure-studies.mjs
node --test --test-isolation=none tests/greeting.test.js
for view in skeleton muscle fat surface
do
  node scripts/figure-chalk.mjs "$view" "docs/studies/05-figures/$view.png" 1080
done
CHROMIUM=/usr/bin/chromium node scripts/crumble-studio.mjs docs/studies/05-figures/shots.json --out /tmp/greeting
```

The [original clothed painting](greeting.png) and its [prompt](greeting.txt)
record the earlier direction. The image generator rejected the unclothed
drawing. The plates above use the field models and a new code renderer.
