# After the step in Jubilee Park

[Stand in the southern aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)
· [Compare one walk on two surfaces](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=free)
· [48 paired street runs](walker-response.json)

Watch a person walk across the lane. The shoulder above the supporting foot
drops slightly. The arm keeps swinging while the abdomen and the cloth over
the leg are still responding to the last step. In the study, try the side view
at half speed. Both figures share the shoulder motion. The one on the right
also has the delayed surface.

## From the study to the street

The study and the live walker use the same shoulder controller. During each
frame the street walker accumulates the upward impulses at the left and right
soles, including time with neither foot on the ground in the time average.
Divide their difference by the impulse of body weight over that interval.
The next frame moves the shoulder sockets and their arm targets together.
The drive eases out while sitting, stopping or bringing the hands to a box.

Each of [eleven damped responses](../studies/05-figures/README.md#after-the-step)
measures the acceleration between two joints. The crowd samples in world axes,
so the response includes braking and turns. A discontinuity in the origin
clears the motion history. Street compliance is 1.35 for all these walkers.
The setting is an animation choice, independent of a person's appearance.

The study blends offsets into a mesh. The street uses the same offsets on
existing SDF control points. The low torso blends 74% abdomen and 26% hip.
The upper torso follows the ribs. Each calf has its own field centre. The
thigh, upper arm and forearm move through their tapers. The wrist, hand,
knee, ankle and shoe stay on the authored points of the solved pose.
Surface offsets never enter navigation, contact forces or the X-ray joints.
The box follows the hands. This scene still has no downward box load.

Only the near casual and coat anatomies have this response. The live field
slots remain capped at four on the phone and Quest tiers and twelve on desktop.
There are no additional primitives, material channels or draw calls. The
middle and far levels retain their previous motion. WebGL2 uses baked walkers
and skips this response. The comparison study has its own WebGL2 skin shader.

## What we observed on 17 December

A software WebGPU capture in the 150-person London market sampled one casual
walker moving at 1.33 m/s. Across eight samples of a stride the shoulder angle
ran from −2.81° to +2.82°. The low torso field moved from −14.16 mm to +9.19 mm
relative to its usual height. At the third sample the abdomen was still
5.57 mm above its moving base while the ribs were 3.11 mm below theirs.
This capture used a following camera and isolated the walker. The Aisle
camera itself stays in place and leaves the other people visible.

For the paired runs we replayed four walkers at 60, 72 and 90 Hz, with and
without a box and with and without a crossing pedestrian. Each seven-second
run pairs a live response with a control using the same route and original
shoulders. The two-second span measurements start one second in. The next
four seconds include a turn, the optional crossing and a stop.

| Route | Pairs | Pairs needing a reset | Resets per version |
| --- | ---: | ---: | ---: |
| Clear, free arms | 12 | 0 | 0 |
| Clear, carrying | 12 | 0 | 0 |
| Crossing, free arms | 12 | 2 | 4 |
| Crossing, carrying | 12 | 7 | 16 |

A reset means the pelvis dropped far enough for the stance solver to restore
the planned pose. In all 48 pairs the root position, heading, ankle and toe
coordinates and sampled vertical foot forces matched exactly. Reset counts
also matched. Wrist coordinates differed by at most 0.077 mm when carrying.
The crossing uses an infinite-mass person collider moving across the route.
The longer contact with a wide load is a useful next balance test. The
existing recovery is visible in both versions.

A separate Node 24.22.3 probe replayed the added operations for four people
on this cloud CPU. Median thread time was 6.4 µs per four-person frame.
The 95th percentile of 40 batch averages was 14.8 µs. This measures shoulder
updates, contact sampling, response integration and point shifts in isolation.
It excludes the existing anatomy solve, field compilation, uploads and drawing.
Headset timing and calibration against recorded human motion remain open.

## Reproduce from lucidleangoose/

```sh
node scripts/walker-response.mjs > /tmp/walk.json
cmp /tmp/walk.json docs/people-body/walker-response.json
node scripts/walker-response.mjs --cost
node --test tests/walker-surface.test.js tests/tissue-response.test.js
CHROMIUM=/usr/bin/chromium node scripts/people-body-browser.mjs --dist app \
  --kind casual --view quarter --side 2.8 --surface \
  --hash '#london?chars=150&view=market' --out /tmp/stride.jpg
```

The capture logs eight rows in degrees and millimetres. The columns are
shoulder tilt, abdominal offset, rib offset and displacement of the lower
torso in the live field. Which walker is nearest depends on when the camera
starts following. The Node runs have fixed seeds and fixed simulation steps.
