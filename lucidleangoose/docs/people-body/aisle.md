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

## A recovery step

[One foot down](pivot.md) follows the same walker through a fast pivot.
Use the [two views](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html)
to compare the toe with the point carrying the load. The latest 72 controls
still have zero resets. The smallest solved box gap against the player is
71.8 mm in those controls and 2.2 mm across the wider set of 960.

The [braking replay](arrival.md) repeats the player crossing with one
second more approach. The feet need to step after the route stops.
Compare [the ankle trail](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.html)
and the [current 72 controls](walker-response.json) against the
[preceding run](https://github.com/danbri/glitchcan-minigam/blob/55a7aacd/lucidleangoose/docs/people-body/walker-response.json).
The sections below describe their original builds.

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

## Room for a coat

[Compare the cuffs at frame 4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/coat.html?frame=4)
· [Watch the market aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)
· [Before and after measurements](coat-clearance.json)
· [The walking study](../studies/05-figures/README.md#elbow-room)

The pedestrian in the burgundy coat in Dan's first still has a clear sleeve
silhouette all the way to the cuff. Watch our walker face on. The coat used
to swallow the inside of the forearm as the hand passed the waist. Turning
the elbow alone by 45° still left 487 affected frames out of 864 in the
first test. That test sampled the elbow to three quarters of the forearm,
using 32 directions at 99% radius. It did not include the hand.

The [front pair](coat-front.jpg) and [45° view](coat-quarter.jpg) show
person 55 on the same stride. At the eight sampled instants, the shoulder
angle, abdominal height response, rib response and lower torso shift matched
between views and builds to the recorded precision. Frame 4 shows the
exposed cuff. In [frame 3](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/coat.html?frame=3)
the knee cuts through the front of the garment in both builds. Keep this
failure for the next test of the hem shape.

Use the `app` directory at `616a001c` as `OLD` and the one at `a8bdf623` as
`NEW`. The camera follows a walker in the 150-person market and hides the rest.
Check the same id, outfit and stride duration in all three rows. Our stride
was 0.908 s at 1.438 m/s.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/people-body-browser.mjs --dist "$OLD" --dist2 "$NEW" --label Before,After \
  --kind coat --view front --side 2.8 --surface --hash '#london?chars=150&view=market' --out /tmp/coat-front.jpg
node scripts/people-body-browser.mjs --dist "$NEW" --kind coat --view quarter --side 2.8 \
  --surface --hash '#london?chars=150&view=market' --out /tmp/coat-quarter.jpg
```

### Fit

Compute the wrist path from the same hem and hand radii as the field. Let
the wrist come in as it passes the front or back of the coat. For forward
offset z from the chest and clearance R the minimum lateral aim is
`R / sqrt(1 + (0.65 z / R)²)`. Add the prior frame's sideways hem movement
on the outside of a turn. Preserve the planned bend by rescaling the reach.
The mid and near planners both use this path. A solved near body also turns
the elbow plane outward by up to 0.4 rad about the shoulder to wrist line
before the surface samples acceleration. This uses the study's rotation.
It preserves the wrist, flexion and bone lengths and adds no muscle torque.
These two constants are animation choices.

Keep the free wrist relative to the moving socket even when the walk weight
drops to zero. Otherwise one frame of a straight stop at 90 Hz still crossed
the threshold. The correction fades out for sitting, talking, browsing and
lifting a box. A settled grip keeps both external targets. The baked WebGL2
crowd has no live arm fit. No extra field primitives or draw calls.

### What the checks cover

The comparisons below use the same code for measurement on `a43a2ad1` and
`e387d102`. Run the commands in the Lucid Goose directory. For the control,
copy [the measuring script](../../scripts/coat-clearance.mjs) into the old
checkout. It runs the real crowd and field compiler in Node. No GPU is needed.

```sh
node scripts/coat-clearance.mjs
node scripts/coat-clearance.mjs --turn
node scripts/coat-clearance.mjs --stop
node scripts/coat-clearance.mjs --turn --stop
node scripts/coat-clearance.mjs --range
node scripts/coat-clearance.mjs --range --turn
node --test tests/coat-clearance.test.js tests/walker-surface.test.js
```

Six walkers took the same route at 60, 72 and 90 Hz. A turn starts at
1.5 s. Walking samples run from 1 to 3 s. Stop samples start at the stop
command at 2 s and continue to 5 s. Count a frame once if any pair on
either side gives a negative gap. The lowest signed estimate covers all
four queries. The last two rows give 48 builds the same coat style at
72 Hz. These rows include the original six walkers.

| Route | Frames | Frames below zero before | After | Lowest estimate before → after, mm |
| --- | ---: | ---: | ---: | ---: |
| Straight | 2,664 | 2,032 | 0 | −47.96 → 6.28 |
| Turn | 2,664 | 2,454 | 0 | −70.64 → 3.33 |
| Straight then stop | 3,996 | 3,929 | 0 | −46.59 → 7.73 |
| Turn then stop | 3,996 | 3,996 | 0 | −56.17 → 11.32 |
| 48 builds, straight | 6,912 | 5,651 | 0 | −53.59 → 5.27 |
| 48 builds, turn | 6,912 | 6,421 | 0 | −77.81 → 2.38 |

After all surface offsets, sample nine spheres along each forearm and hand
taper. Subtract the local radius from the other region's distance at each
centre. Compare the sleeve with torso and coat, and the hand with coat.
Also sample 49 spheres along the coat against the complete arm. The last
check includes the smooth joins. With a 0.26 rad swivel, the first three
checks passed but the reverse query flagged 23 frames in the turn.
The field at a smooth union is a distance estimate. A negative value is a
warning of possible intersection. Gaps between samples, the bag, the upper
arm against the chest and cloth compression are outside this check.

Repeated the 72 crossing and clear-path pairs. No resets. The foot points,
reactions and minimum box clearance still match the earlier results. The
largest wrist difference between the two loaded controls was 0.077 mm.
The solver still has no feedback from pressure on a sleeve. Quest timing
and the visual change at the boundary with the baked crowd need a device.

## A moving hem

[Look at the forward knee in frame 3](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/coat.html?study=hem&frame=3)
· [Front](hem-front.jpg)
· [45°](hem-quarter.jpg)
· [Measurements](hem-clearance.json)
· [Walk in Jubilee Park](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)

In the first supplied still the pedestrian's burgundy coat has a clean lower
edge. The rounded coat in our [sleeve study](coat.html?frame=3) ended in a
ball that reached below the knees. The leading knee came through the front.
Switch between Sleeve and Hem to hold the same instant of person 55's stride.
The Round view is the lower row of the [earlier capture](coat-front.jpg).
Both cameras and all three versions recorded the same eight shoulder
angles and vertical responses to the precision of the capture log.
The waist seam still shows as a small step, particularly from 45°.

### Fit and failed cuts

A flat cap alone made the turn worse. At the initial sampling density the
old turn had 888 warnings in 2,664 frames. Just changing the primitive
gave 911. Moving the hem about three quarters down the thighs brought
this to 210, with a worst sample 66.56 mm inside a leg. Widening the waist
then left a ledge at the top. Matching the full width of that ledge with
the upper jacket put the sleeve into the torso on 439 of 6,912 turn frames.

In `110bb02a` one capped cone runs from the waist to a plane that follows
both thighs. Knee separation uses up the slack. The edge moves from 60%
towards 43% of the way down the thighs. The damped swing reduces with
the available slack. As both thighs rise together the cloth settles over
the lap. The torso meets the cut at 90% of its top radius. The free wrist
aim allows an extra 1% of height because the widest part of the coat now
passes the cuff. The reach and elbow solver still apply. The cut uses
procedural rules. It cannot develop folds or transmit a load to the legs.

The distant mesh had another problem. Its near-vertical axes used a fixed
horizontal vector that could tilt the rim. In the standing reference the
error at the hem reached 1.92 mm. Both axes across each frustum are now
perpendicular to its length. Tests check both cap planes and all 14 baked
vertices to 0.001 mm. The reference mesh stays at 804 triangles, including
24 for the skirt. The complete near and mid definitions still contain
91 and 60 shapes and 99 parameters. A far walker shares a standing mesh
and has simpler motion. The flat rim does not give it the near cloth solver.
These counts say nothing about headset time.

### What we measured

Run the commands below in `lucidleangoose/`. For the control, copy
[the same script](../../scripts/coat-clearance.mjs) to a checkout of
`70394e13`. Use the [same routes and rates](#what-the-checks-cover).
The last two rows include the original six builds.

| Route | Frames | Trouser warnings, round → cut | Closest cut to leg, mm | Closest arm check, mm | Old ball envelope on cut, warnings |
| --- | ---: | ---: | ---: | ---: | ---: |
| Straight | 2,664 | 1,172 → 0 | 10.41 | 4.76 | 209 |
| Turn | 2,664 | 911 → 0 | 10.41 | 3.20 | 125 |
| Straight then stop | 3,996 | 132 → 0 | 25.89 | 6.33 | 142 |
| Turn then stop | 3,996 | 38 → 0 | 19.01 | 10.76 | 66 |
| 48 builds, straight | 6,912 | 3,407 → 0 | 2.36 | 1.10 | 679 |
| 48 builds, turn | 6,912 | 2,649 → 0 | 0.89 | 1.10 | 554 |

Count each frame with a negative sample once. Check the complete trouser
fields at 13 rings of 48 points between the two ends of each cut. This
includes the knees and excludes cloth beyond the end planes. For the old
cut follow the common tangent and the arc where it meets the lower sphere.
Legs may leave through the bottom. For an absolute minimum below 8 mm,
repeat with 49 rings of 192 points. This caught extra contacts in the
control. Positive samples cannot exclude crossings between samples.

Keep the three sleeve and hand checks. For the reverse arm check the old
49 balls now extend through the flat caps into empty space. The last
column records that estimate separately. Check the complete smooth arms
on both the side and the two discs of the new cut, with eight extra rings
per disc or 32 in the finer pass. No arm check on the new surfaces went
negative. Seed 14 on a turn had the smallest trouser clearance. Retest
that build before changing the pattern. Check the upper arm against the
torso, seated leg coverage and bags separately.

The 72 paired crossing and clear-path checks kept zero foot and reaction
differences and zero falls. The closest parcel gap was 81.2 mm. The largest
loaded wrist difference between surface settings was 0.077 mm rounded up.

```sh
for flags in '' '--turn' '--stop' '--turn --stop' '--range' '--range --turn'
do
  node scripts/coat-clearance.mjs --wall $flags
done
node scripts/walker-response.mjs
node --test tests/coat-clearance.test.js tests/crowd-sdf.test.js
export CHROMIUM=/usr/bin/chromium
for angle in front quarter
do
  node scripts/people-body-browser.mjs --dist app --kind coat --view "$angle" \
    --side 2.8 --surface --hash '#london?chars=150&view=market' --out "/tmp/hem-$angle.jpg"
done
```
