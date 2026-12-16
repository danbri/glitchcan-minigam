# Three figures on the ground

[Open the four anatomical plates](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/).
The two original adult figures use the crowd's biped lengths. The drawings
come from the three-dimensional fields. The earlier ImageGen paintings
below record the starting ideas on 16 December 2026.

[Scale, internal feedback and the physical character study](../../physical-characters-20261216.md)

## Crumb

![Crumb, knuckles and palm](crumb.png)

[Original three-quarter view](../../img/crumble-c-three-quarter-20261215.jpg)
· [Side view](../../img/crumble-c-side-20261215.jpg) · [Prompt](crumb.txt)

The current field has a gap in the silhouette between the crown and shoulder,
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
