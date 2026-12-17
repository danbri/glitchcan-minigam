# After the step in Jubilee Park

[Stand in the southern aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)
· [Compare one walk on two surfaces](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=free)
· [72 paired street runs](walker-response.json)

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
middle and far levels omit local surface lag. WebGL2 uses baked walkers
and skips this response. The comparison study has its own WebGL2 skin shader.

## What we observed on 17 December

The first software WebGPU capture (build `00e50b22`) in the 150-person London market sampled one casual
walker moving at 1.33 m/s. Across eight samples of a stride the shoulder angle
ran from −2.81° to +2.82°. The low torso field moved from −14.16 mm to +9.19 mm
relative to its usual height. At the third sample the abdomen was still
5.57 mm above its moving base while the ribs were 3.11 mm below theirs.
This capture used a following camera and isolated the walker. The Aisle
camera itself stays in place and leaves the other people visible.

## One impact for one crossing

An overlap lasted dozens of frames. Every frame used to push the walker's
pelvis again, shake the bag and count a new bump. The repeated displacement
grew to 1.64 m in a hard crossing. At low speed the solver put both feet
in mid-stance while the pelvis continued to move.

The collision solver now separates the bodies on every overlap. A new
contact can give one kick, proportional to the closing speed along the
contact normal. Sliding past each other adds no kick. A gap of 20 mm
or more ends that contact. Steering used the wrong sign for a character
whose left axis is +X. An obstacle on the left now turns the walker right.
Ignore a person behind the walker unless contact is still in progress.

Against the player the carrier has a body circle and a separate rectangle
over the planned palms. Its centre and half sizes come from the same grip
and body dimensions as the field. Rotate the rectangle with the heading.
Resolve the deeper contact, then repeat during the second crowd iteration.
This replaces an extra 250 mm of radius in every direction for this pair.
The old allowance remains for crowd pairs, other movers and static obstacles.
Hands can lag behind the plan, so the measurements test the rendered box
against the player independently, including the corners.

### What failed

* Changing only the circular allowance changed the failure count even
  when the arms held no box. With 250 mm of extra radius, both arm poses
  needed resets in 7 of 12 westbound crossings. At zero both needed 2 of
  12. Removing clearance left no protection for the parcel.
* Keeping the original path and suppressing the direct root correction
  input to stance reduced westbound resets from 20 to 7. Suppressing only
  the stumble in that same control removed all 20. The shipped solver
  still receives the actual displacement of the root.
* One kick per approach solved the westbound trials alone. Reversing the
  crossing exposed 10 more resets. The steering fix mattered. Cutting off
  steering the instant a touching person passed behind also caused six
  resets. Keep steering until the bodies separate.

### Before and after

We replayed four walkers at 60, 72 and 90 Hz, with and
without a box, on a clear path and across both crossing directions. Each seven-second
run pairs a live response with a control using the same route and original
shoulders. The two-second span measurements start one second in. The next
four seconds include a turn, the optional crossing and a stop.

| Route | Pairs | Runs needing a reset before → after | Total resets before → after |
| --- | ---: | ---: | ---: |
| Clear, both poses | 24 | 0 → 0 | 0 → 0 |
| Westbound, free arms | 12 | 2 → 0 | 4 → 0 |
| Westbound, carrying | 12 | 7 → 0 | 16 → 0 |
| Eastbound, free arms | 12 | 12 → 0 | 63 → 0 |
| Eastbound, carrying | 12 | 12 → 0 | 70 → 0 |

A reset means the pelvis dropped far enough for the stance solver to restore
the planned pose. The table counts the live run of each pair once. In all
72 pairs the root position, heading, ankle and toe
coordinates and sampled vertical foot forces matched exactly. Reset counts
also matched. Wrist coordinates differed by at most 0.077 mm when carrying.
The crossing uses a player of infinite mass moving at 1.65 m/s. Across the
48 crossing runs, the highest stumble fell to 52.8 mm. The smallest gap
between the solved box and the player went from −106.5 mm to +81.2 mm.
Some players start in overlap when introduced at four seconds. The largest
instant correction fell from 376 mm to 125.9 mm. The remaining jump can
still be visible. These tests do not cover every angle or speed.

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
node --test tests/crowd-crossing.test.js tests/walker-surface.test.js tests/tissue-response.test.js
CHROMIUM=/usr/bin/chromium node scripts/people-body-browser.mjs --dist app \
  --kind casual --view quarter --side 2.8 --surface \
  --hash '#london?chars=150&view=market' --out /tmp/stride.jpg
```

The capture logs eight rows in degrees and millimetres. The columns are
shoulder tilt, abdominal offset, rib offset and displacement of the lower
torso in the live field. Which walker is nearest depends on when the camera
starts following. The Node runs have fixed seeds and fixed simulation steps.

For the baseline use a second checkout at `00e50b22` with the same dependencies.
Copy the current `scripts/walker-response.mjs` there and run it against the
old engine. Direction −1 is west, +1 east and 0 clear. The first eight
measurements on the page predate the elbow change. To inspect the new
flexion measurements, see [After the step](../studies/05-figures/README.md#after-the-step).
