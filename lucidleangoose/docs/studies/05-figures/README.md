# Figures on the ground

[Open the four anatomical plates](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/).
The two original adult figures use the crowd's biped lengths. The drawings
come from the three-dimensional fields. The earlier ImageGen paintings
below record the starting ideas on 16 December 2026.

[Scale, internal feedback and the physical character study](../../physical-characters-20261216.md)

## Inside a stride

[Open the muscle study](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html) · [Download MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.mp4) · [Offline ZIP](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.zip) · [Model and checks](../../people-body/muscle-walk.md)

Compare one walk at three levels of contractile pull in the surface model.
The same calf model drives near WebGPU fields in [Jubilee Park](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle&chars=150).

## Half a stride

[Compare 99 from an angle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=99&frame=425&view=oblique)
· [Look down on 75](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=75&frame=341&view=plan)
· [Save the companion film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.mp4)
· [Repeat the contact tests](../../people-body/phase.md#quick-replay)

A and B start their turn on different feet. Pause on a peak and save the
drawing as an SVG, or make a quarter-speed WebP loop from every recorded
pose. The MP4 follows the earlier [arrival experiment](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html).
The [pose data](phase.json) include both sets of 18 joints and the time
each forefoot point held load before its peak frame.

## After the stop

[Compare step 377](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.html)
· [Watch from Earth⁻¹](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.020843&lat=51.502137&body=earth-1&height=6.5&range=34&heading=346&pitch=7&show=recovery)
· [Download the film, 24 s](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.mp4)
· [Replay notes and all measurements](../../people-body/arrival.md)

Does the foot come underneath a walker when the route stops and the
player keeps pushing? The side view of walker 23 shows the left ankle
behind the hip. At step 378 the older solver resets. The 60° angle
separates the legs. Compare walker 41 as well. The new right foot
scrapes forward even with weight on the ball. Try Before slip and Slip.

The film draws the solved world joints with tapered ink strokes. Width,
colour, the head and the floor grid are illustrative. The dots and paths
come from the engine. The camera tracks the midpoint of the two pelves
at 249 pixels per metre. It turns 60° and looks down 0.23 radians in
the second view. Both replays run at 72 Hz. Show all 144 frames from
4 to 6 s once per angle at 24 fps. No interpolated frames or generated
motion. The bottom plots show the positive deficit below the planned
pelvis height with a break at a reset. Extra is the forward speed
credited to a recovery step. Its cap is the walker's preferred pace
minus their route speed.

To reproduce, use the current `scripts/walker-response.mjs` in both
trees. `OLD` points to the `lucidleangoose` directory in a disposable
checkout of `55a7aacd` with dependencies installed. Run from the revised
tree. Keep the film and poster in a fresh output directory during review.

```sh
cp scripts/walker-response.mjs "$OLD/scripts/crossing-replay.mjs"
node "$OLD/scripts/crossing-replay.mjs" --motion > /tmp/old-motion.json
node scripts/walker-response.mjs --motion > /tmp/new-motion.json
mkdir -p /tmp/recovery
CHROMIUM=/usr/bin/chromium node scripts/crossing-film.mjs /tmp/old-motion.json /tmp/new-motion.json /tmp/recovery --proof
CHROMIUM=/usr/bin/chromium node scripts/crossing-film.mjs /tmp/old-motion.json /tmp/new-motion.json /tmp/recovery
```

After selecting a film, update its entry in the programme, thumbnail,
ZIP size in the dock, the links on this page and the app build. Run the viewer and download checks.

```sh
node scripts/picture-house/thumbs.mjs
node scripts/study-downloads.mjs
node_modules/.bin/esbuild scripts/picture-house/house.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/picture-house/house.js
CHROMIUM=/usr/bin/chromium node scripts/study-downloads-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/picture-house-smoke.mjs
```

## After the step

[Free walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=free)
· [Play the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=inertia)
· [MP4, 18 seconds, 6.0 MB](after-step.mp4) · [38 walk records](after-step.json).

Look at the heel as it comes down. Follow the shift across the pelvis, then the
return of the abdomen. Use Closer or Half speed to see the motion. The film shows
the same adult twice in the same colour and at the same time. Only the right surface
has an independent response. Both sides of the interactive Carry trial include
that response. The original Twelve walks film preserves the earlier surface.

The early film used the same palm targets with and without weight. That comparison
hid normal arm swing. In the Free walk trial the palms have neither a parcel target nor
a load. At each update, the average vertical force under the right foot minus that
under the left foot, divided by body weight, drives the tilt of the shoulder line.
The target stops at ±0.053 radians. A damped response at 16 rad/s moves the arm
sockets and targets before the next solve. The hips still follow the gait planner.
No motion of the skin feeds back into the foot placement.

The early free walk measured too little elbow bend. The outward and
forward biases lengthened the arm, and shoulder motion could put the
wrist target beyond reach. Set direction first, scale it to the chosen
elbow bend and swing the free wrist about the live shoulder. Carrying
retains both external wrist targets. In Figure II at 1.15 m/s and 72 Hz,
the left elbow was under 10° for 176 of 288 frames and the right for
200. After the change, neither arm dropped below 10°. Median flexion
went from 4.03° and 4.00° to 25.97° and 24.11°. These are angles measured
at the solved joint centres before the clearance fit below.
The [market trials](../../people-body/aisle.md) also test what happens
when someone crosses the walker's path.

### Turn the empty hand

[Pause on Figure A](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/carriers.html?walk=free&figure=A&angle=25&speed=1.15&compliance=1.65&frame=74&slow=1&play=0)
and look at the hand on the right of each image. The carry mesh starts
with palms up. Aligning the hand with the solved wrist and fingertip left
the roll around that axis unspecified. At frame 126 of the film, the
walker's left palm pointed up and forward, as if still offering the parcel.

For free walks, project an inward direction with a small rearward bias
onto the plane across the hand. Rotate about the wrist-to-tip axis to
face that way. Give the forearm half its own corresponding roll to ease
the transition at the wrist. This is an art choice for the study mesh.
It leaves the joint solution, loaded carry and street hands alone.

In actor axes (+X left, +Y up, +Z forward), the left palm normal at
that frame changed from (0.033, 0.695, 0.718) to (−0.990, −0.138, 0.012).
The thumb now points forward. Test both hands, the loop join and
the original loaded grip with [the skin transforms](../../../tests/walker-palms.test.js).

### Elbow room

[Play Figure VII at half speed](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/carriers.html?walk=free&compare=arms&figure=VII&angle=0&compliance=1.65&frame=156&slow=1&speed=1.15&play=1)
· [Pause at the waist](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/carriers.html?walk=free&compare=arms&figure=VII&angle=0&compliance=1.65&frame=156&slow=1&speed=1.15&play=0)
· [36 comparisons](arm-clearance.json).

Select **Elbows** in Free walk. On the left the forearm can disappear into
the body. On the right the elbow comes out to pass the waist and the wrist
swings back towards the hip. The tissue setting applies to both. Select
**Joints** to see the path through the surface. Try III, where the elbow
moves up to 18 mm sideways but the wrist follows exactly the old path.
Eight figures needed no change. Turn Elbows off to compare tissue response
on the fitted walk. The film uses that view.

The free arms previously shared one gesture, including on four figures
with the same skeleton and different surfaces. We found overlap on four
of the twelve profiles. Turning off surface motion still left the forearm
inside the torso. Widening only the wrist targets could clear the samples,
but it held the hands too far away from the thighs. On VII that test used
an outward setting of 1.10. The fitted walk uses 0.68.

The [fit](../../../scripts/carriers/fit-arms.mjs) runs once when the mesh
is baked. At 1.15 m/s it checks every sixth frame and every fourth vertex
in four arm regions. The target margin along X is 0.4% of standing height.
The search first tries elbow rotation, then adds outward wrist aim and
some extra bend. It keeps a passing upper bound. A different motion can
have a different best fit. The three numbers stay with the mesh in
`walk/cast.json`. No strength, mass or gait timing is inferred from appearance.

Before the muscle solve, the [swing adjustment](../../../src/engine/characters/arm-clearance.js)
shortens the target by subtracting the squared reach lost to a small bend
from the squared shoulder-to-wrist distance. After the solve the forearm
and elbow turn together around that same line. This last rotation preserves
both segment lengths, flexion and wrist position. It is kinematic. The
muscle solver has no independent shoulder swivel and feels no new torque.
The surface response samples the adjusted pose. This fit is confined to
the Free walk study. Loaded trials and street walkers keep their existing poses.

Minimum signed lateral clearance in mm across both arms at 0.90, 1.15
and 1.40 m/s follows. The two outer speeds were held out of fitting.

| Figure | Original, slow | Fitted, slow | Original, middle | Fitted, middle | Original, fast | Fitted, fast |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| II | −66.4 | 6.5 | −66.4 | 7.5 | −65.8 | 9.5 |
| III | −2.5 | 9.2 | −3.4 | 8.6 | −5.1 | 5.7 |
| IV | −39.8 | 10.9 | −39.0 | 10.9 | −39.1 | 10.3 |
| VII | −85.3 | 6.4 | −84.6 | 7.3 | −85.7 | 7.2 |

The [check](../../../scripts/carriers/free-clearance.mjs) reconstructs the
two-bone skin blend and local offsets on the CPU. For each selected arm
vertex a ray through the moving torso along X finds the nearest crossing
and uses parity to test for overlap. Ambiguous rays are skipped. A negative
value means inside. This is lateral distance, which can exceed the distance
to the nearest surface. We tested every vertex in the elbow and middle
forearm regions on all 288 frames of each fitted walk with Soft response.
The lowest clearance across the twelve figures was 4.8 mm on V at 1.40 m/s.
The check can miss intersections between vertices or frames. Upper arms
and tissue compression are outside this test.

An additional pass takes the palm and fingers beyond the wrist and tests
them against the closed mesh of the leg on the same side. Sampling every
eighth frame at 1.15 m/s gave 18.0 mm. We then checked every selected
hand vertex on all 288 frames of all twelve figures at three speeds.
The minimum lateral gaps at 0.90, 1.15 and 1.40 m/s were 17.4, 17.0 and
16.3 mm. The smallest was at Rest's right hand in frame 71. No sampled
hand vertex was inside the corresponding leg in the 10,368 frames.
Repeat with `node scripts/carriers/free-clearance.mjs all 1 1 1.4 --hands`,
substituting 0.9 and 1.15 for the other two speeds.

The phone check also caught a hand crossing the dividing line in Closer.
Both views now fit the projected arms over the whole recording with one
scale. This keeps the camera still during a stride.

### What the two images share

Each of the eleven sites takes its acceleration from two nearby joints.
In metres and seconds the displacement relative to that moving base satisfies
`x″ + 2 ζ ω x′ + ω² x = −a` on each axis. Integrate at the control rate with
implicit midpoint. The rest shape includes gravity. Damping ratio is 0.48.
At the middle setting the abdomen uses 2.45 Hz, the ribs 3.9 Hz and the forearms
6.6 Hz. Firm and Soft vary compliance. The separate 2× soft setting doubles the
visible displacement for inspection. The film uses Soft, with no extra gain.
The parameters are art controls and have no dependency on sex, perceived health
or strength. This is a one-way response to motion. It does not solve internal
pressures, volume conservation or tissue contact. Skin can still intersect.

The shader adds eleven vectors per figure (132 bytes) and the inverse height to
the existing joint transforms. Weight falls off towards the joints. The hands
and feet get no local displacement. The mesh and index buffers stay fixed.
Both views share one recording. Scrubbing jumps to an already integrated state.
For replay, compare every joint and both hand tips near matching stride phases.
Minimise the difference in position and two-frame travel across the join.
Keep the original samples. The slider still reaches every frame.

### Measurements

The 12 adult profiles at 0.90, 1.15 and 1.40 m/s completed four seconds each at
72 Hz without a fall. Figure II at 1.15 m/s adds 60 and 90 Hz runs. At 72 Hz
its pelvis travelled 78.58 mm sideways, its left wrist travelled 455.25 mm fore
and aft and the shoulder drive covered 5.79 degrees. Values are peak to peak.
The fitted elbow medians were 30.11° on the left and 28.50° on the right.
The largest error at the replay join across these 38 recordings was 27.71 mm
relative to the next measured sample. Some motion at the seam remains.

| Site on figure II | Axis | Local travel, mm | Base RMS acceleration, m/s² | Response RMS acceleration, m/s² |
| --- | --- | ---: | ---: | ---: |
| Abdomen | vertical | 26.04 | 2.45 | 1.65 |
| Rib cage | vertical | 16.02 | 2.46 | 2.19 |
| Left thigh | forward | 28.05 | 4.57 | 3.29 |
| Left calf | forward | 23.74 | 10.58 | 8.83 |
| Left upper arm | forward | 10.81 | 1.59 | 1.38 |
| Left forearm | forward | 10.26 | 3.06 | 3.19 |

These are software results at the response centres before blending the skin.
RMS uses second differences at ±4 ticks of the 72 Hz recording. The browser
test separately reads the rendered outline in each half of the same WebGL
canvas and checks for differences across a series of steps. The tissue tests
check settling and identical contact forces and joint paths across two settings.
Hardware timing and validation against human motion capture remain open.

### Reproduce

Run from `lucidleangoose/`. Use a fresh output directory for the film.

```sh
node scripts/carriers/fit-arms.mjs
node scripts/carriers/free-clearance.mjs all 8 1 --hands
node scripts/carriers/measure-fit.mjs > docs/studies/05-figures/arm-clearance.json
node scripts/carriers/measure-tissue.mjs > docs/studies/05-figures/after-step.json
node --test tests/carrier-*.test.js tests/tissue-response.test.js tests/walker-*.test.js
node_modules/.bin/esbuild scripts/carriers/play.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/05-figures/carriers.js
CHROMIUM=/usr/bin/chromium node scripts/carriers/film.mjs /tmp/step-frames --free
ffmpeg -framerate 36 -i /tmp/step-frames/%04d.jpg -frames:v 648 -c:v libx264 -threads 3 -preset medium -crf 17 -pix_fmt yuv420p -movflags +faststart docs/studies/05-figures/after-step.mp4
cp /tmp/step-frames/0126.jpg docs/studies/05-figures/after-step.jpg
CHROMIUM=/usr/bin/chromium node scripts/carriers/smoke.mjs /tmp/step-check
```

Use `node scripts/study-downloads.mjs` to refresh the ZIP and check every
entry against the original MP4. If the poster changes, regenerate the
programme thumbnails and the standalone copy. Frame 126 is still Figure A
and reproduced the previous poster byte for byte in this pass.

## The same weight

[Compare the walks](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=carriers)
· [Film on the pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=weight)
· [Twelve walks, MP4, 24 s, 7.2 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/carriers.mp4)
· [156 trials](carriers.json)
· [Download 17 films · ZIP · 54.1 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lucid-goose-films.zip)

Pause on [frame 152 of VII](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/carriers.html?figure=VII&frame=152&play=0&bones=1).
Try the front and side views. The two figures are the same adult.
The arrows mark equal downward forces on the two hands. The length of the
gold bar under each foot follows the frame’s mean vertical ground reaction.
The bar sits under the foot for legibility and does not locate a pressure centre.
Choose **Save plate as PNG** for the current view. A standalone URL records
the settings and paused frame. WebGL 2 draws the surface. A device without
it can still show joint motion and the measured forces.

### One skeleton, four surfaces

At 8 s in the film, profiles I–IV share an uninterrupted eight-second
take. Each stays on screen for two seconds. The new surface arrives in
mid-stride. Every joint and muscle sample in the standard four-second
test is identical across those four profiles. The eight other adults
also take both roles. The same controls work on all twelve.

The crowd’s biped supplies segment lengths, joint limits, muscles and
stance contact. Stature and the widths between shoulders and hips come
from the sitter. Age 34, gait seed 57 and build 0.5 hold style and mass
index fixed across the comparison. Support mass varies with stature.
The tissue volumes are deliberately absent from this mass estimate.
Arm force scales peak sagittal muscle forces. We assign no strength,
personality or health status from appearance. This is an animation
experiment with uncalibrated actuators.

The actor follows a horizontal route at 1.15 m/s. The controller aims
for the same underhand gesture on both sides of the plate. Half of
the load acts down at the midpoint of each hand segment. Its moment
enters the corresponding joints. The hands remain unconstrained, so
this tests a force and the response of the body. A box, its inertia
and a grasp would need additional contacts. Height, roll and pitch
respond to gravity and the ground. The plate centres each actor on
the route. The four-second replay has a cut on repeat.

### Elbow clearance

The crowd box’s 0.13-stature grip put elbows through the abdomen.
Widening to 0.36 put the centre lines clear while the outer surfaces
still crossed. We now choose 0.46 for everyone. This changes leverage,
so all published numbers use the final gesture.

The clearance script tests the deformed mesh near the elbow and
forearm against the torso field. It inverts the blended trunk pose
iteratively at each query. Values are signed field estimates in mm.
For VII at 10 kg and 1× we checked all 3,010 selected vertices on all
288 frames. The closest approach was on frame 152.

| Wrist gap / stature | Minimum mm | Frames with overlap |
| ---: | ---: | ---: |
| 0.36 | −29.34 | 288 |
| 0.42 | −4.22 | 10 |
| 0.44 | +3.51 | 0 |
| 0.46 | +10.86 | 0 |

Across all twelve at 0.46 the cheaper check sampled every fifth frame
and every fourth selected vertex. None of those samples overlapped.
The same coarse test missed the failure at 0.42. This is a local
diagnostic. The skin has no full self-collision or tissue compression.

### What the load changed

Each take warms up for one second, including a half-second force ramp.
Measure the next four seconds at 72 Hz with nine physics steps per frame.
The experiment crosses twelve profiles with 0, 5 and 10 kg at three
arm settings. Repeat the 0 and 10 kg trials at 1× at both 60 and 90 Hz.
Pair each loaded trial with its own empty control. Read a negative drop
as a small rise. The film annotations refer to these four-second means.

| Arm force | Mean drop range, 10 kg | Flexor samples at ≥99% activation |
| --- | ---: | ---: |
| 1× | 0.27 to 111.95 mm | 10.5 to 100% |
| 1.5× | −1.92 to 18.54 mm | 0 to 80.4% |
| 2× | −1.88 to −1.01 mm | 0 to 1.5% |

All 156 finished without a fall, vertical reset or balance assist.
Seven had brief intervals with neither foot above 1% body weight,
at most 6.35 ms total in one walk. The worst absolute discrepancy
between vertical impulse and change in momentum was below 3 × 10⁻¹⁰ N·s.
The ledger includes both feet, both hands, gravity, trunk damping,
direct vertical force and resets.

At 1× the 10 kg hand drop differed by at most 0.42 mm when changing
the update rate. Foot impact is less stable. The maximum combined
support averaged over any 50 ms on I was 1,943 / 1,445 / 1,395 N
at 60 / 72 / 90 Hz. The rolling window integrates fractional end
samples. The raw 72 Hz substep peak was 3,775 N. Keep that value as
a solver diagnostic. Check touchdown speed and the target update
before treating these peaks as calibrated ground forces.

### Reproduce

Run from `lucidleangoose/` with the repository dependencies installed.
The first command bakes the same surface fields used in the static
studies. The rest pose aligns each palm with the forearm. A 14-transform
palette drives the packed skin. The page loads only the selected surface
(about 0.54–0.85 MB) and submits it twice without streaming a new vertex
buffer. The most detailed pair uses 140,920 triangles. The page solves
both takes on a settings change and plays the recorded joint frames.
These are software checks on the study page, with no Quest timings.

```sh
node scripts/carriers/bake.mjs
node scripts/carriers/measure.mjs
node scripts/carriers/clearance.mjs
node scripts/carriers/clearance.mjs .36,.42,.44,.46 VII 1 1 1
node --test tests/carrier-*.test.js
node_modules/.bin/esbuild scripts/carriers/play.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/05-figures/carriers.js
CHROMIUM=/usr/bin/chromium node scripts/carriers/smoke.mjs /tmp/walk-review
CHROMIUM=/usr/bin/chromium node scripts/carriers/film.mjs /tmp/walk-film
cp /tmp/walk-film/0024.jpg docs/studies/05-figures/carriers.jpg
ffmpeg -v error -y -framerate 24 -i /tmp/walk-film/%04d.jpg -frames:v 576 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart -threads 3 docs/studies/05-figures/carriers.mp4
node scripts/picture-house/thumbs.mjs
node_modules/.bin/esbuild scripts/picture-house/house.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/picture-house/house.js
node scripts/study-downloads.mjs
```

## The first 200 milliseconds

[Open in the Picture House](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=landing)
· [90 ms, before the switch](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/landing.html?mode=middle&tick=54&play=0)
· [Brake earlier at the same instant](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/landing.html?mode=brake&tick=54&play=0)
· [Step data](landing.json)
· [912 runs](transfer.csv)

![The left sole and the two ground reactions at 106.7 ms](landing.jpg)

At 90 ms the left foot is already carrying 2,517 N, with another
668 N on the right. Advance one step. Only now does the left sole
switch from the middle to the ball. It returns to the middle at
106.7 ms, the highest instantaneous reading. Press **Impact** to
see it or **Play** to run all 120 physics steps in six seconds.

This is figure I, 10 kg, 1× arm force, 1.15 m/s. The plate starts
4.600 seconds into the simulation including the one-second warm-up.
The controller updates 60 times per second, with ten solves per update.
Its clock labels the start of each solve. The knee, ankle and three
sole points are recorded before integration, projected along the route
with the virtual belt motion removed. The anatomy around them is an
illustration. The dots are one contact radius below the pad centres.
Depth below the ground line measures compression of the soft contact.

### Three replays

| Left foot condition | First positive force in clip | Highest total force | Highest 50 ms mean in clip | Highest 50 ms mean in 4 s |
| --- | ---: | ---: | ---: | ---: |
| Current | 88.3 ms | 3,958 N | 1,943 N | 1,943 N |
| Hold the middle for 65 ms | 88.3 ms | 3,248 N | 1,849 N | 1,849 N |
| Brake earlier | 148.3 ms | 1,968 N | 1,289 N | 1,391 N |

**Hold the middle** changes only the choice of contact. Both feet
normally share one set of sole dimensions. The first probe accidentally
changed the selection preference for both and gave 1,801 N. Discard
that result. Clone the left sole only and add 100 mm to the middle
point’s selection preference from 85 ms up to 150 ms. Its actual
height and rest shape stay put. The generator checks identical
force histories and the same trunk, joint, muscle and foot state
through the step immediately preceding the intervention. The early
burst survives without switching. The later peak changes.

**Brake earlier** changes the planned swing trajectory throughout
the walk. The original forward target has zero speed relative to
the walker at the end of swing. During stance it moves backward
at walking speed. For the last quarter of swing we add a small
forward offset that returns to zero with the required backward
speed. If the fraction remaining is `v`, the offset in metres is
`cycleLength × (1 − duty) × v × (1 − v/0.25)³`. The correction,
its slope and its acceleration all vanish where it joins the
original swing. Lift-off uses the opposite sign at the other end.
The stance target stays unchanged. This intervention changes the
approach, so the foot arrives in a different state.

### Why the normal force rises again

The fields under `peak.rows` record three passes over the left
contact at the highest single reading in each clip. The normal
velocity is vertical and positive upward. Each pass pushes the
foot up first, then applies friction. The joint geometry couples
those directions. For the current walk at 106.7 ms the friction
impulse slows horizontal motion and also drives the contact down
again. The right foot then contributes before the next pass.

| Pass | Before push (m/s) | After push | After left friction | Accumulated left vertical impulse (N·s) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | −0.692 | −0.052 | −0.424 | 3.255 |
| 2 | −0.410 | −0.174 | −0.343 | 4.454 |
| 3 | −0.343 | −0.232 | −0.314 | 5.020 |

Divide the last impulse by 1/600 s for 3,012 N on the left.
The right contributes 946 N at that step. Over the strongest
50 ms the corresponding means are 1,197 and 747 N, rounded
independently. Use the total from unrounded samples.

### Timing and transfer

In the same walk, starting the gait a quarter of a control frame
later reduces the 60 Hz peak mean to 1,467 N. Another test keeps
the controller rates and uses 720 physics steps per second at all
three. These are simulation rates, separate from display timing.

| Controller Hz | Normal solver Hz | 50 ms peak at normal rate | 50 ms peak at 720 Hz |
| ---: | ---: | ---: | ---: |
| 60 | 600 | 1,943 N | 1,474 N |
| 72 | 648 | 1,445 N | 1,429 N |
| 90 | 630 | 1,395 N | 1,398 N |

The fixed rate costs 20% more solves at 60 Hz. Leave the existing
schedule in place. The data include all four starting offsets, in
quarters of a control frame, at each pair of rates.

The [transfer sweep](transfer.csv) pairs each control with a
lift-off change, a landing change and both. The 108 loaded walks
are nine distinct physical profiles × three rates × four offsets.
I–IV share one physical profile. The 120 faster, unloaded tracks
reuse the [84 straight](../../people-ankle-after-20261216.csv)
and [36 fast and turning](../../people-ankle-turns-20261216.csv)
cases. Pair by `case_id`. The roll and slip measures sample poses
at the controller rate. Force, sliding time, sink and gaps use
every substep. BW is the walker’s weight excluding the hand load.
Sliding time sums both feet while each carries more than 2% BW.
The support gap counts combined loads below 2% BW.

**Keep the existing crowd gait.** Braking only on landing lowered
the combined 50 ms peak in 91/108 loaded cases and 94/120 faster
tracks. On those faster tracks the median single-foot peak rose
from 4.29 to 4.71 BW and toe slip at the 95th percentile rose on
81 tracks. On seed 71, age 42, 1.4× pace, 72 Hz, −0.6 rad/s,
the combined peak fell from 3.497 to 3.474 BW while toe slip rose
from 8.5 to 94.2 mm. Keep this turn alongside the 60 Hz landing
as a counterexample. Neither result is a clinical measurement.

Run from `lucidleangoose/` to regenerate the evidence and plate.
The last step updates the preview and menu when the image changes.

```sh
node scripts/carriers/landing.mjs
node scripts/carriers/transfer.mjs
node --test tests/carrier-*.test.js
node_modules/.bin/esbuild scripts/carriers/plate.mjs --bundle --format=esm --minify --outfile=docs/studies/05-figures/landing.js
CHROMIUM=/usr/bin/chromium node scripts/carriers/plate-smoke.mjs /tmp/landing
cp /tmp/landing/landing.jpg docs/studies/05-figures/landing.jpg
node scripts/picture-house/thumbs.mjs
node_modules/.bin/esbuild scripts/picture-house/house.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/picture-house/house.js
```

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

### Are Crumb's bones plausible for a gorilla?

[Move the arm over the side view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/ape-bones.html)
· [Measurements](ape-bones.json) · [Rebuild](../../../scripts/ape-bones.mjs)

Crumb has high shoulders, a short neck, a bent knee and a nearly straight
arm in support. Those are useful features of a knuckle walker. The arm
is disproportionately long even for a gorilla. We inherited that relation
from the giant. It survived the change of scale.

| Chain | Proximal link | Distal link | Sum |
| --- | ---: | ---: | ---: |
| Shoulder to wrist | 538 mm | 523 mm | 1,061 mm |
| Hip to ankle | 359 mm | 344 mm | 703 mm |

The intermembral index is 100 times the sum of humerus and radius lengths
divided by the sum of femur and tibia lengths. Our links between joints
give a proxy of 151.06. The
[comparison table](https://en.wikipedia.org/wiki/Intermembral_index#Primate_species)
gives 116 for *Gorilla gorilla*, citing
[Fleagle](https://doi.org/10.1002/9781119179313.wbprim0189).
We checked the secondary table. The proxy and the bone measurements
use different endpoints. The difference is large enough to investigate.

After three seconds settling under gravity, the right shoulder is at
1.251 m and the wrist at 0.196 m. Leave the trunk, legs, angles and
hand fixed relative to their parents. Multiply each arm link by
116 / 151.06. The wrist and its knuckles rise 245 mm. This is a geometric
test in a frozen pose. A fresh gravity solve would move the rest of the
animal. The slider leaves the existing silhouette in place for comparison.

The walking rig fixes the shoulder centres to one trunk. The reach adds
abduction. The shoulder blades have no independent motion and the forearm
cannot turn the palm. A bar represents the pelvis. Four visible knuckles
share a hand segment and one rounded support. These limits matter when
Crumb reaches, catches or turns. First fit shoulder and hip positions
and all four link lengths together. Then check the wrist angle, ground
load and reach under gravity. [Ito et al.](https://doi.org/10.1007/s10329-026-01300-0)
describe a CT and dissection study with anatomical axes and knuckle-walking
motion. We have their abstract. Their individual bone measurements remain
to be checked. This comparison leaves both rigs unchanged.

### Support after the change

[Compare the standing loads](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/ape-bones.html#support)
· [Results](ape-fit.json) · [Experiment](../../../scripts/ape-fit.mjs)

Hold mass, gait rules, muscle parameters, contact settings and control
fixed. Use a fresh body for each trial. Leave the studio and the street
game alone. In modes three and four the sum of the arm and leg lengths
stays fixed. Divide it in the ratio 1.16 to 1. Preserve the ratio within
each chain. In the last mode move each attachment vertically by the
change in the length of its chain. That move preserves its straight
downward reach. Gravity determines whether a bent limb carries weight.

| Trial | Arm | Leg | Shoulder y | Hip y | Standing hand share |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 1,061 mm | 703 mm | 262 mm | −291 mm | 46.3% |
| Arms only | 815 mm | 703 mm | 262 mm | −291 mm | 0% |
| Split the change | 947 mm | 817 mm | 262 mm | −291 mm | 0% |
| Also move attachments | 947 mm | 817 mm | 148 mm | −177 mm | 46.4% |

Attachment heights are relative to the trunk. For each of 60, 72 and
90 Hz, settle for three seconds and measure the next 720 contact solves.
Hand share is the vertical impulse at both hands divided by that at all
four limbs. Both hands were loaded for every sample in the first and
last rows. Neither hand took weight in either middle row.

Compare the first and last rows at 1, 1.5, 2, 2.4 and 3.1 m/s. Allow
three seconds at speed, then observe four seconds. Across 15 trials per
body the lowest trunk height was 0.968 and 0.982 m respectively. The
largest upward ground reaction was 4.68 and 3.75 times body weight.
This maximum hides individual increases. At 1 m/s and 72 Hz the peak
rose from 1.78 to 1.82 times body weight.

Run the same three reach targets with each hand at the three control
rates. The largest error over the final half-second fell from 2.36 to
1.91 mm. The smallest late support margin fell from 101 to 90 mm.
The probe found no loss of support in those 36 trials. The targets and
controller come from the [reach study](#reaching-with-three-supports).

This is a mechanical candidate. The ribs, shoulder blades, pelvis,
muscle paths, inertias and external shape still need a joint fit.
Test visible hand contact, turns and braking. A good solve cannot
validate gorilla anatomy.

```sh
node scripts/ape-fit.mjs > docs/studies/05-figures/ape-fit.json
node --test --test-isolation=none tests/ape-bones.test.js tests/ape-reach.test.js
```

### Why the new fit is still experimental

[Loaded trials](ape-fit-hold.json) · [Rebuild](../../../scripts/ape-fit-hold.mjs)
· [Existing posture control](#holding-high)

Repeat the high hold at x = ±0.27, y = 0.80, z = 0.88 m. Keep the test
mass at 35.5 kg. Try both hands at 60, 72 and 90 Hz. Use the existing
approach, three-second hold and release checks without changing thresholds.

| Body | Posture | Passes | Worst error during hold | Least margin during hold |
| --- | --- | ---: | ---: | ---: |
| Current | Neutral | 0/6 | 107.1 mm | 50.8 mm |
| Current | Adjusted | 6/6 | 16.8 mm | 86.0 mm |
| Revised attachments | Neutral | 3/6 | 44.0 mm | 51.1 mm |
| Revised attachments | Adjusted | 4/6 | 14.2 mm | −219.1 mm |

The last row kept the hand within 15 mm, yet failed on **both sides at
90 Hz**. On the right we counted 52 bad support samples on approach and
51 on release. On the left the counts were 90 on approach, 26 while
holding and 23 on release. The mass stayed in the grip. The negative
margin describes the current support polygon. It does not measure how
far the body moved. The next experiment isolates the missing support.

```sh
node scripts/ape-fit-hold.mjs > docs/studies/05-figures/ape-fit-hold.json
```

### Which way does the muscle pull?

[Compare the right hip](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/ape-bones.html#hip)
· [84 trials](ape-levers.json) · [Experiment](../../../scripts/ape-levers.mjs)
· [Lever drawings](../../../scripts/ape-hip.mjs)

Crumb can stand and still have a muscle on the wrong side of a joint.
The revised rig raises the hip 114 mm. The hip flexor keeps its old
attachment on the trunk. With the thigh bent in stance the line of pull
passes behind the hip. It would swing the thigh backwards.

| Old attachment | Flexor moved up 114 mm |
| --- | --- |
| ![A pull behind the hip](hip-roots.svg) | ![A pull in front of the hip](hip-flexor.svg) |

Measure the right hip after settling, then two seconds at 72 Hz. The
straight line gives a moment arm of −14.2 mm. Use the pull from the
thigh to the simulated muscle belly and it gives −23.4 mm. Raise the
flexor origin with the hip. The two values become +70.4 and +65.8 mm.
The shaded bone outlines are schematic. The markers come from the
anatomy and the calculation uses all three coordinates.

Repeat at 60, 72 and 90 control steps per second on the treadmill.
Test 0, 0.8, 1.1, 1.5, 1.9, 2.45 and 3.1 m/s. Let the speed settle for
two seconds and measure both sides for three more. Each muscle pair gives
9,324 samples per fit. Adjacent frames are related. The counts describe
these traces, not the probability of a slip or injury.

| Attachment choice | Flexor, straight / belly | Gluteal, straight / belly |
| --- | ---: | ---: |
| Earlier long arms | 0 / 0 | 252 / 236 |
| Revised limbs and roots | 7,980 / 8,127 | 0 / 0 |
| Move both origins with the hip | 0 / 0 | 62 / 23 |
| Move only the flexor | 0 / 0 | 0 / 0 |

Count a sample if the turning effect is zero or opposite to the drive.
Cross the vector from the joint to the insertion with a unit pull at
the insertion. Project onto the axis of increasing angle. The plain
leg hinges turn towards +Z about the trunk’s negative X axis. For the
straight path, [check the sign independently](../../../tests/ape-levers.test.js)
from minus the change of endpoint distance per radian at ±0.00001 rad.
Use the coordinates. The reported fibre length already uses the drive’s
assumed lever. The action through the belly measures the direction of
the lower tendon of the CPU soft layer. A GPU guide can differ.

The hip drive still uses +89.7 mm for the flexor at every angle.
For every speed and rate the three revised bodies have identical traces
of trunk state, joint angles and rates, contact anchors and forces at the
sampled times. Moving the origin repairs the direction in the drawing.
It does not improve the controller. The experiment does not include
abduction, an external load or a moving pelvis within the trunk.

Four other straight paths still reverse in the last fit. The counts
are 2,918 at the knee extensor, 2,010 at the wrist flexor, 18 at the
wrist extensor and 426 at the deltoid. Check a tendon path over the
kneecap and around the wrist before using these lengths to drive torque.
Keep this change in the experiment until the surface and contacts agree.

```sh
node scripts/ape-levers.mjs > docs/studies/05-figures/ape-levers.json
node scripts/ape-hip.mjs
node --test --test-isolation=none tests/ape-levers.test.js
CHROMIUM=/usr/bin/chromium node scripts/cast-smoke.mjs
```

### How a tendon turns

[Replay the walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/tendons.html)
· [Measured angles](ape-routes.json) · [Geometry](../../../src/engine/characters/hinge-tendon.js)
· [Experiment](../../../scripts/ape-routes.mjs)

Keep both attachments on the bones. When the line between them meets
a round guide, take a tangent from each attachment and follow the arc
between the two points of contact. Release when the line clears the
guide. Stay on the selected side through a deep bend. Choosing the
smaller angle anew would let the tendon jump through the joint.
The viewer fixes the upper bone and projects along the hinge axis.

| Muscle and most adverse frame | Straight reversals | Of these, beyond the limits | Guided reversals | Guided lever in the intended direction |
| --- | ---: | ---: | ---: | ---: |
| [Knee extensor](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/tendons.html?part=vas&speed=2.45&take=L72&frame=128) | 2,918 | 0 | 0 | 39.92–39.94 mm |
| [Wrist flexor](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/tendons.html?part=ffl&speed=3.1&take=R72&frame=175) | 2,010 | 1,665 | 0 | 33.63–55.00 mm |
| [Wrist extensor](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/tendons.html?part=fex&speed=3.1&take=L90&frame=79) | 18 | 14 | 0 | 26.82–54.87 mm |

Use the flexor-only hip fit. Repeat the seven speeds and three control
rates above. Each row covers 9,324 samples on both sides. The 126
replays include every sample. The red trace gives the straight lever
and the green trace gives the guided lever. Both are positive when the
pull turns the joint the intended way. Select **Weakest pull** to find
the minimum straight lever for one recording. The links in the table
use the minimum across all recordings. The first version only showed
the right limb at 72 Hz. It hid all five wrist extensor reversals at
that rate. They were on the left.

The straight path agrees with the original three-dimensional cross
product to within 0.000001 mm. To include the lateral displacement
between anchors, unroll the cylinder. If the two tangent lengths and
arc in the side view add to S and the lateral offset is X, the full
length is √(S² + X²). While in contact the magnitude of the moment
arm is radius × S divided by that length. Otherwise use the straight
pull. The [tests](../../../tests/hinge-tendon.test.js) check minus the
length derivative, the direction of force on the insertion, continuity
at release and the three-dimensional clearance. One rejected pose used
to leave the sampler at a new endpoint with the previous length. The
solver now validates both before changing the saved curve.

**Limits.** The hinge has a circular guide of trial radius 40 mm at
the knee and 33.63 mm at the wrist. These are geometric assumptions.
The knee guide stands in for the action of the kneecap. It has no
independent translation or friction. The fixed knee drive assumes
74.74 mm. The insertion lies only 49.09 mm from the axis. A guide as
large as the nominal arm would engulf the insertion. The next experiment
tests how much support the smaller arm can give.

In 1,679 of 9,324 wrist samples the joint went past a soft limit.
The lowest angle was −104.6° against a nominal −68.8°. The highest
was +69.9° against +57.3°. The springs push back after a crossing.
We kept the excursions in the replay. The wrist still had reversals
within its range. The knee never exceeded its limits in this sample.
This experiment leaves the game, the drive, the soft tissue and the
original inspection model unchanged.

From lucidleangoose run the following commands.

```sh
node scripts/ape-routes.mjs > docs/studies/05-figures/ape-routes.json
node --test --test-isolation=none tests/hinge-tendon.test.js tests/ape-levers.test.js
CHROMIUM=/usr/bin/chromium node scripts/ape-routes-smoke.mjs
```

### Driving the lift

[Replay The other hand](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/drive.html)
· [Split screen film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/drive.mp4)
· [456 trials](ape-drive.json) · [Script](../../../scripts/ape-drive.mjs)

![The weight hangs from the left hand. The arrow shows the reaction at the right hand.](drive.jpg)

The shared muscle solver accepts an optional `wrapRadius` in metres for a
muscle across adjacent segments at a hinge. The authored fibre length and
slack still give the length at rest. Add the change in path length since
rest. Use the signed moment arm from the same path for torque sharing,
shortening speed and joint torque. A change to segment length or splay
requires new tangents. Inspection reports the current direction at the
insertion and keeps the force sample before integration separate.
The visible soft tissue still attaches to the muscle belly.

One early run failed when a virtual wrist target passed the end of a
single winding. The target length now stops at the end of that winding.
A physical angle can go past the joint's soft stops. The path still
rejects an actual crossing of the winding seam. With the larger guide
and guided wrists, 87 muscle commands reached this boundary during
walk starts. None did in the measured three seconds or the lifts.
These counts are per muscle per solve. No physical angle reached the seam.

Every drive uses the same 355 kg body with the revised hip flexor. Each
lift starts on four pads. Settle and task rates each take 60, 72 and
90 Hz. Test all nine pairs on both sides with a suspended mass of 35.5 kg.
The hand has three seconds to reach the handle, three to carry the load
and one to release it. Check support on all 5,040 steps of each trial.
When the reaching hand is free the other three pads must each carry over
1% of body weight and the centre must stay inside their support triangle.
Require a grip without force limiting, at most 25 mm error at transfer
and under load, a clean release and a landing.

| Knee extensor | Wrist pair | High lifts | Eight other targets |
| --- | --- | ---: | ---: |
| Original fixed 74.7 mm | Fixed | 18/18 | 48/48 |
| Fixed 40 mm | Fixed | 6/18 | — |
| Guide 40 mm | Fixed | 6/18 | — |
| Original fixed 74.7 mm | Guided | 18/18 | 48/48 |
| Guide 40 mm | Guided | 9/18 | — |
| Guide 40 mm, lower insertion | Guided | 9/18 | — |
| Guide 55 mm, lower insertion | Fixed | 18/18 | — |
| Guide 55 mm, lower insertion | Guided | 18/18 | 48/48 |

A dash means untested. The extra reaches use matching rates. All failures
in the table occurred on approach. Shortening the fixed arm reproduced
the loss of support. Moving the insertion from 20 to 40 mm down the shin
increased its distance from the axis from 49.1 to 60.1 mm. That made the
55 mm guide possible. Moving the insertion alone did not fix the 40 mm
guide. Leave strength unchanged.

With the lower insertion and guided wrists the [small guide](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/drive.html?drive=lower&frame=15)
lost all force under the right hand for 45 steps from step 174 of the
72 Hz left reach. The pad stayed in contact. At the [same instant](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/drive.html?drive=refit&frame=15)
the large guide kept the hand loaded. In its 18 high lifts the worst
minimum was 103.9 N and the largest error under load was 13.1 mm.
The replay draws 30 poses per second, in millimetres, with samples along
the left knee tendon. The graph keeps the lowest force in each group of
12 solves. Only the red intervals contain a support failure. A low force
while the reaching hand is still loaded need not fail.

Each of 168 treadmill tests uses a two second start and a three second
sample at 720 Hz. Both wrists give 90,720 readings per drive. The original
drive had 16,317 readings outside a soft stop. The large guide with guided
wrists had 20,415. The largest overshoot fell from 35.9° to 30.0° and
peak upward force from 4.52 to 3.14 times body weight. Wrist guides alone
gave 3.25. Take the root mean square activation over six muscles in each
lift. The mean over the 18 lifts rose from 10.6% to 12.6%. This is a control
signal. It does not estimate metabolic cost.

These are test dimensions. They do not establish a gorilla's anatomy.
The new drive stays off by default. Check the wrist stops, turns and
braking into the reach before trying it in the street.

From lucidleangoose run

```sh
node scripts/ape-drive.mjs > /tmp/ape-drive.json
cmp /tmp/ape-drive.json docs/studies/05-figures/ape-drive.json
node --test --test-isolation=none tests/hinge-{drive,tendon}.test.js tests/ape-drive.test.js
CHROMIUM=/usr/bin/chromium node scripts/ape-drive-smoke.mjs --frames /tmp/other-hand
ffmpeg -framerate 30 -i /tmp/other-hand/%04d.jpg -vf scale=in_range=full:out_range=tv -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart docs/studies/05-figures/drive.mp4
ffmpeg -ss 8.4 -i docs/studies/05-figures/drive.mp4 -vf 'crop=800:570:800:100' -frames:v 1 -q:v 3 docs/studies/05-figures/drive.jpg
```

### Return serve

[Play in the Picture House](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=volley)
· [At the knuckles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?volley=1&camera=hand&serve=54)
· [Watch Eleven milliseconds](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=strike)
· [Download MP4, 7 s, 2.5 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/volley.mp4)
· [Download 17 films · ZIP · 54.1 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lucid-goose-films.zip)

![Crumb meets a striped practice ball above South Dock](volley.jpg)

Press **Serve**, then **Strike** when the moving marker reaches green.
Space or a tap on the scene also works. Aim for the moving bot. Try
letting a serve go by to see how close it gets to the hand.
Wide runs at half speed. The three close views run at quarter speed.
**Strike** in the replay strip stops the shot under load. Step once
to see the direction change, then resume to see where the ball lands.

The bot starts a 340 g hollow ball of radius 100 mm on a free arc.
Crumb holds on three supports. A tap requests a 27-tick arm movement
towards the same point every time. Timing changes the contact point,
the velocity there and the angle of the return. The colour cue only
reports a measured interval. The deck judges the ball centre on
descent using the same swept crossing as the parcel game.

#### Eight steps in contact

The collision query minimises distance to each tapered finger or palm
link minus its interpolated radius. Use the deepest of the 24 links
as a single patch. At that patch, the velocity of the ball surface
includes spin. The segment Jacobian gives the velocity of the hand.
The two bodies receive opposite forces through the same point halfway
across the overlap. The reaction reaches the trunk and joints. The
normal law in SI units is `24000 × depth × max(0, 1 − 0.152 × normalSpeed)`.
Sliding friction is limited by both 0.42 times normal force and a
conservative estimate of the impulse needed to remove slip.

In [57 trials](ape-volley.json), all eight taps from 32 to 39 inclusive
landed on the deck. Taps 31 and 40 both fell short. Overall 35 went
to the quay and 14 over the edge, counting the untouched serve. The
recorded tap at 35 produced a peak normal force of 532 N, a maximum
combined compression of 16.17 mm and a departure spin of 3.38 rad/s.
Eight 720 Hz steps gave 11.11 ms of contact. The ball crossed the deck
1.528 s after launch, 107 mm across and 364 mm along from centre.
The data file includes every impulse for the recorded strike and a
summary for each possible input. The sweep checks linear momentum
at every airborne step, accounting for gravity and hand force.

The separate [clearance check](../../../scripts/ape-volley-clearance.mjs)
excludes both palms and compares the physical sphere to the body field
at 5,752 pre-integration poses plus the six landing poses. The nearest
shape was the reaching forearm throughout. The minimum conservative
gap was 62.76 mm after allowing for field blends. That covers no swing
and taps 20, 31, 35, 39 and 50 at solver boundaries. It excludes fur
and does not bound the gap between samples.

A faster early stroke sent the ball beyond the bot. Giving the arm
more time also left a problem with passive returns. Moving the waiting
fist back 13 cm let an untouched ball fall clear. A vertical drop of
the original tilted case would bring the sleeve down on the back of
the fingers before the hand could close. That needs a different
approach path and contact against the posts as well as the bar.

The contact parameters and mass distribution are design values.
The hand holds a fixed curl. The solver treats it as one moving
segment with distributed shape and a single resultant force. Do
not read the peak as a measured load on one little finger. Half the
overlap drives a volume-preserving squash of the ball. The hand skin
does not indent. There is no air drag, rolling or bounce on landing.
The receiving surfaces absorb the ball. A successful landing keeps
the measured offset on the moving deck. A free catch and a second
strike remain open.

#### Reproduce the film

The cameras sample one live attempt. The first tap starts the serve
and the second requests a swing at tick 35. The [shot list](../../../scripts/delivery/strike.mjs)
counts elapsed 720 Hz physics steps. Film frames 56–87 show steps
520–551 before integration, including every contact sample. Frame 76
is the 54th control tick. The shadow projection and the WebGL view
use the same hand and trajectory. The film omits the gameplay trail.

From `lucidleangoose/` run the following commands with a fresh output
directory. Add `--board` for three test frames per camera interval.

```sh
node --no-warnings scripts/ape-volley.mjs > /tmp/volley.json
cmp /tmp/volley.json docs/studies/05-figures/ape-volley.json
node --no-warnings scripts/ape-volley-clearance.mjs
node --test tests/{ball-strike,volley,picture-house}.test.js
CHROMIUM=/usr/bin/chromium node scripts/delivery/film.mjs /tmp/volley --strike
ffmpeg -framerate 24 -i /tmp/volley/%04d.jpg -frames:v 168 \
  -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset slow -pix_fmt yuv420p -crf 21 -maxrate 2700k -bufsize 3800k \
  -g 48 -keyint_min 8 -force_key_frames 1,2,2.333333,3.666667,4.666667,5.5 \
  -movflags +faststart docs/studies/05-figures/volley.mp4
ffmpeg -i /tmp/volley/0076.jpg -q:v 3 -frames:v 1 docs/studies/05-figures/volley.jpg
node scripts/picture-house/thumbs.mjs
node scripts/study-downloads.mjs
node_modules/.bin/esbuild scripts/delivery/play.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/05-figures/delivery.js
node_modules/.bin/esbuild scripts/picture-house/house.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/picture-house/house.js
CHROMIUM=/usr/bin/chromium node scripts/delivery/volley-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/study-downloads-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/picture-house-smoke.mjs
```

### On the return

[![The parcel leaves Crumb’s fingers over South Dock](return.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=return)

[Take a seat](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=return)
· [MP4, 3.7 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/return.mp4)
· [Play the scene or save the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1)
· [Download 17 films · ZIP · 54.1 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lucid-goose-films.zip)

The bot passes once. Crumb waits. Watch the thumb on the way in
and the case on the way out. The arrows on the label tell you how
far it turns. At the cinema select **Full film** for the video controls
and **Study** to try the same throw. On the study page choose
**Download film · MP4** to keep a copy.

The silent short samples one live attempt. Reach, Grip and Throw land
on control ticks 0, 116 and 470. The hand lets go at tick 526.
Each cut in [the shot list](../../../scripts/delivery/return.mjs) is
an instruction to move the camera. The actor and case keep their
state. At 24 frames per second, advancing three control ticks per
frame gives real time. A single tick shows the grip and flight at
one third speed. Every intermediate tick still feeds the trail.

An early wide view cut off the incoming bot. Moving behind the shoulder
shows the missed opportunity, but exposes a limit in the set. At the
end of the pier the water extends to an empty horizon. The maker's
next pass should try the same angles against the placed Canary Wharf
scene and check how much extra city geometry the street budget allows.

From `lucidleangoose/`, add `--board` to the first command for three
frames per shot at half resolution. Use a separate directory for that
preview. The full capture makes 288 frames.

```sh
CHROMIUM=/usr/bin/chromium node scripts/delivery/film.mjs /tmp/return
ffmpeg -framerate 24 -i /tmp/return/%04d.jpg -frames:v 288 \
  -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset slow -pix_fmt yuv420p -crf 22 -maxrate 2400k -bufsize 3600k \
  -g 48 -keyint_min 12 -force_key_frames 1.5,2.75,4.25,7.166667,8.416667,9.333333 \
  -movflags +faststart docs/studies/05-figures/return.mp4
ffmpeg -i /tmp/return/0222.jpg -q:v 3 -frames:v 1 docs/studies/05-figures/return.jpg
node scripts/picture-house/thumbs.mjs
node scripts/study-downloads.mjs
node --test tests/{return-film,picture-house}.test.js
CHROMIUM=/usr/bin/chromium node scripts/study-downloads-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/picture-house-smoke.mjs
```

### Line of sight

[Compare the five cameras](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=gaze)
· [See the generated target](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/gaze.html?view=release&plate=art)
· [Play with the face camera](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?carry=1&camera=face&pickup=192)

Can we see where Crumb is looking as the parcel leaves the hand?
Drag the divider across the eyes. **Concept** jumps to the release
frame. **After** shows that moment with the new skin. Pick **Reverse**
to inspect the same head from the other side. **Play in 3D** opens a
paused game. Choose **Resume** and throw on green. **Face** toggles
the quarter-speed portrait camera in all the delivery games.

| Original frame 222 | ImageGen proposal | New realtime render |
| --- | --- | --- |
| [![Original release](gaze/before-release.jpg)](gaze/before-release.jpg) | [![Generated study](gaze/concept.png)](gaze/concept.png) | [![Revised release](gaze/after-release.jpg)](gaze/after-release.jpg) |

The [source movie](return.mp4) remains available with its original
rendering. We gave ImageGen a single JPEG from the original sequence,
frame 222, with this [brief](gaze/prompt.txt).
The artist's version changes the forearm, the thickness of the grip,
the placement of the eyes and the lighting. We took the joined brow,
dark skin around the eyes and tapered hairline back to the renderer.
The camera, finger positions and case still come from the simulation.
The concept is shown separately. The live game never loads its pixels.

| Lift at tick 192 | After |
| --- | --- |
| ![Earlier brow and cheek](gaze/before-three.jpg) | ![Blended skin and moving eyes](gaze/after-three.jpg) |

#### How the face moves

The [offline sculpt](../../../scripts/delivery/sculpt.mjs) uses the
same skull and muzzle regions as the [street ape](ape.json). The
surface-net grid samples more densely near the muzzle. We recompute
normals in metres after mapping vertices back to the head frame.
The skin covers the eye rims, brow, nose and chin. We left the
corneas and dark mouth line separate. The pose still comes from the
ordinary head frame. The two simulated cheek pads each offset their
part of the surface from its settled position. The lower jaw follows
the hinge when driven. Delivery keeps it closed.

We build 6,100 short locks once from a fixed seed. A triangle's area and
hair mask determine how many roots it carries. The locks share the
skin draw and cheek displacement. Iris positions follow the parcel
in head coordinates, with horizontal travel capped at 8 mm and vertical
travel at 4 mm. The two eyes share an aim. There is no blink, attention
model or independent convergence yet. The portrait shadow uses the
original outline. The previous 3D shapes also serve as fallback if
the [baked geometry](ape-face.bin) is unavailable.

#### Measurements and rejected versions

The first pass fused the skull but left bright separate cheeks, protruding
eyes and old hair roots sticking through the forehead. Rebinding the
skin and hair to the cheeks removed the seams. A deeper nostril cut
put four faces on each of two edges. Reducing the cut depth from 19
to 14 mm and widening its short radius from 9 to 10.5 mm restored
paired edges on the closed surface. The test checks every edge.

| Software WebGL at 1280 × 720 | Before | After |
| --- | ---: | ---: |
| Front and three-quarter lift, triangles | 133,463 | 131,644 |
| Release, triangles | 136,377 | 134,558 |
| Release, draw calls | 19 | 20 |
| Turn and reverse, triangles | 131,887 | 130,068 |
| Dynamic instance attributes per updated pose, bytes | 11,220 | 9,000 |

The new file costs 239,668 bytes. The indexed surface and hair use
642,256 bytes of static geometry buffers. Four updated instance arrays
carry 15 floats per instance, down from 132 skin and 55 hair instances
to 100 and 50. These counts exclude uniforms, driver traffic and the
initial static upload. They cannot predict Quest frame time.

The [capture record](gaze/capture.json) gives both cameras and measured
poses for each pair. Play the fixed rack with Reach at 0, Grip at 116,
Throw at 470. At tick 530 the case has been free for four ticks.
The release image from the previous renderer reproduced the source
JPEG byte for byte on this system. Another GPU can differ. The two renders
must agree on the camera, simulated head, hand and case in every view.

```sh
node --no-warnings scripts/delivery/sculpt.mjs /tmp/ape-face.bin
cmp /tmp/ape-face.bin docs/studies/05-figures/ape-face.bin
CHROMIUM=/usr/bin/chromium node scripts/delivery/gaze.mjs /tmp/line-of-sight
node --test tests/{face-shell,gaze-study,picture-house}.test.js
CHROMIUM=/usr/bin/chromium node scripts/delivery/gaze-smoke.mjs
```

### On the move

[Play](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?moving=1)
· [Shadow](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?moving=1&view=shadow)
· [Step through the close](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?moving=1&camera=hand&pickup=94)
· [Download the trials](ape-feed.json)

In the [Picture House](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=carry),
choose **Moving rack** under *Hold the weight*. Press **Reach** to
start the rail. Wait for green, then press **Grip** before the timer
runs out. Let Crumb raise the case. Press **Throw** on the next green.
Try **Hand · ¼×** to see the thumb close. **Fixed rack** brings you back.
On a paused replay, **Open page** in the cinema carries the camera,
projection and tick into the new tab.

#### What changes when the handle moves

The magnetic support starts at rest, 117 mm behind the transfer line.
It accelerates for 0.4 s, runs at 60 mm/s, then brakes to rest 45 mm
past the line. The rail continues after handoff. Crumb has to match
the handle while closing the hand. The case travels 15 mm during that
quarter second, over seven times the allowed gap.

The slip readout gives the larger of the two relative speeds between
hand and handle. Each comparison includes the velocity due to rotation
at that point. Both anchors must be within 2 mm and moving within
25 mm/s of their pads to start closing. At transfer the same tests
run again, along with a check that all four fingers and the thumb touch
the sleeve. The solver inherits the case pose and motion. Its next step
applies the grip forces, torques and gravity. Finger poses are kinematic.
This is a guided pickup. Free interception still needs impact response.

| Measurement | First green Grip | Last green Grip |
| --- | ---: | ---: |
| Grip tick after Reach at 72 Hz | 85 | 136 |
| Transfer tick | 103 | 154 |
| Relative speed at transfer | 1.5495 mm/s | 0.3723 mm/s |
| Minimum clearance to sleeve before Grip | 0.816 mm | 0.542 mm |
| Peak grip couple | 5.205 N·m | 5.387 N·m |
| Landing beyond deck centre along the lane | 409 mm | 346 mm |

Both use the first Throw cue at tick 292. Changing the timing of Grip
alone shifts the landing. The deck extends 460 mm each way along the
lane. Scoring uses the case centre when its lowest point reaches deck
height. No model of a bouncing box or a stable landing follows.

All 52 green Grip times delivered on the first Throw cue. Sixteen
additional trials varied the starting delay and throw timing, including
two repeated controls. During loaded steps every trial kept three
supports and stayed below the 500 N and 5.5 N·m grip limits. Throwing
at tick 226 missed. Waiting through tick 137 without gripping left the
case on its support. The trials measure the simulation in solver time.

The geometry tests check the first and last green pickups at 720 Hz.
The closest approaches to the case and the upright were 3.33 mm and
2.82 mm. We measure tapered links against the bar and the case, so small
differences at the blended skin surface are possible.

```sh
node --no-warnings scripts/ape-feed.mjs | cmp - docs/studies/05-figures/ape-feed.json
node --test tests/{handle-capture,moving-transfer,pickup-geometry,rack-clearance}.test.js
CHROMIUM=/usr/bin/chromium node scripts/delivery/smoke.mjs
NO_WEBGL=1 CHROMIUM=/usr/bin/chromium node scripts/delivery/smoke.mjs
```

### Hold the weight

[![Crumb lifts the parcel clear of the rack at South Dock](carry.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1&view=shadow)

[Play at South Dock](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=carry)
· [3D](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1)
· [Shadow](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1&view=shadow)
· [Download both trials](ape-carry.json)

Press **Reach**, then **Grip** on green. The support pulls away as soon
as the hand closes. Let the first **Throw** cue go by. The bot will
come back. Keep an eye on the elapsed time and the torque in the grip.
Pause to see which fingers are touching. **Step +1** advances 1/72 s.
You can also jump straight to [the lift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1&camera=follow&pickup=178),
[the wind-up](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1&camera=hand&throw=27)
or [the landing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&carry=1&camera=follow&throw=97).

#### Why the case rolls

Two compliant points along the bar allow the parcel to turn about
their common axis. Under gravity the tilted case swings back towards
the wrist. In the free-roll comparison the centre falls 230 mm during
the lift. The case can pass through the arm. We rejected that motion.

The [handle solver](../../../src/engine/characters/handle-grip.js)
now accepts an optional second pair of sites across the 32 mm grip.
When the hand closes, it records that diameter in the case frame.
As the two frames turn apart, a spring and damper oppose the relative
turn. Equal and opposite forces on the hand transmit the couple through
the arm. The case receives the opposite torque. The spring has an
angular stiffness of 34 N·m/rad near rest, damping of 1.2 N·m·s/rad and
a 5.5 N·m cap. All four forces share a 500 N budget on their magnitudes.
These are controller settings. The 409 N peak includes the two opposing
forces, so it cannot be read as weight or an animal strength measurement.

#### What survived the test

On the first green cues the handler takes 2.5 kg at tick 134. The
case dips 18.6 mm, then rises about 14 cm above the pickup. The grip
couple peaks at 5.44 N·m and settles near 2.6 N·m. During lift, hold
and wind-up the five digits touch on all 1,990 sampled contact steps.
Three supports stay loaded. Across pickup through landing, the smallest
separation bounds are 8.87 mm to the case and 3.88 mm to the posts.
The deepest overlap with the sleeve is 1.94 mm, rounded up.

Throwing directly from the raised hand fell short. Lowering the hand
over 41 ticks gives the stroke room. The grip softens over the first
five swing ticks. Release preserves linear and angular momentum. The
bot's cue accounts for the extra time. The first flight takes 557 ms.
Both ends of each of the first two green windows score. A throw between
them misses. Nothing adjusts the case to help it land.

The fingers are still posed around the bar. The torque is an aggregate
reaction. There is no individual finger friction, fatigue, active
regrasp, or collision response between the case and forearm. Clearance
checks sample the field primitives, excluding fur and smooth blends.
The old [supported pickup](#off-the-rack) and [five throws](#night-delivery)
remain separate controls with their original timing.

#### A minute on the other hand

Each run starts when Throw becomes available and ends with a successful
delivery. The first run scored even though the supporting hand had
crept across the quay. Friction stayed below its limit. The repeated
error came from leaving a small tangential velocity after each solve.

| Starting impulse | Passes | Wait | Peak movement of knuckle centre | Travel at skin |
| --- | ---: | ---: | ---: | ---: |
| Zero | 3 | 60 s | 82.464 mm | 87.695 mm |
| Zero | 12 | 5 s | 0.069 mm | 0.034 mm |
| Previous force × step duration | 3 | 60 s | 0.494 mm | 0.008 mm |

The centre can move a little as the knuckle rolls. The last column
integrates the magnitude of the contact point's horizontal speed after
each solve. During the 43,200 steps of the long hold the solver still
projects onto the normal and friction limits every pass. It discards
the prior reaction after separation, a change of sole point, remapping
or sliding. Only the loaded wait opts in. Compare both approaches and
the short twelve-pass reference with [ape-wait.mjs](../../../scripts/ape-wait.mjs).

```sh
node --no-warnings scripts/ape-carry.mjs | cmp - docs/studies/05-figures/ape-carry.json
node --no-warnings scripts/ape-wait.mjs
node --test --test-isolation=none tests/{handle-torsion,contact-warm-start,crumb-delivery,pickup-geometry,rack-clearance}.test.js
```

### Off the rack

[![Crumb reaches for a parcel held above the quay](rack.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1)

[Play at South Dock](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=rack)
· [Play directly](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1)
· [Shadow view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&view=shadow)
· [Download the contact trace](ape-pickup.json)

Start with **Reach**. The number above Crumb is the larger of two gaps
between the wrist's load sites and the bar. When both are within 2 mm,
**Grip** turns green. Tap too early and the case stays on the rack.
After the hand closes, time **Throw** to the moving bot. Tap the picture,
press Space or use the same button for all three actions.

#### Watch the thumb

[Pause halfway through closure](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&camera=hand&pickup=125).
Four fingers are touching. Step six times to see
[the thumb arrive](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?rack=1&camera=hand&pickup=131).
The five lights use the signed distance from each digit to the rubber
sleeve. They show contact. The two springs still carry the force.

| First-cue replay at 72 Hz | Tick |
| --- | ---: |
| Reach begins 180 mm from the handle | 0 |
| Both sites within 2 mm, grip commanded | 116 |
| Little finger touches | 117 |
| Ring finger touches | 122 |
| Middle and index fingers touch | 123 |
| Thumb touches | 131 |
| Closure finishes, contact check passes | 134 |
| Throw starts and the fixture retracts | 171 |
| First frame in free flight | 187 |
| Parcel aboard | 227 |

The [arm controller](../../../src/worlds/crumb-delivery.js) moves its
target over 50 ticks and keeps the feedback correction as the target
moves. The first attempt reversed the open-hand pose at the bar and
put the index fingertip 30 mm into the case. A straight approach that
overwrote the feedback correction also hit the grip. Crumb now starts
half open, above and behind the bar, 46° from the back of the wrist.
The fingers follow its measured position progressively during a 250 ms
closure. At the end all five digits have to touch, with at most 3 mm
of overlap and both sites still aligned. Recessing the thumb pad by
4 mm in a test leaves four contacts and prevents attachment.

The [contact reader](../../../src/engine/characters/bar-contact.js) tests
15 moving tapers against the rounded sleeve. It bisects the slope of the
gap along each link. A separate ternary search gave the same contact
decisions and differed by less than 0.0005 mm in the first-cue test.
This is numerical agreement on the same shapes. Skin and finger forces
remain open modelling problems.

The [pickup test](../../../tests/pickup-geometry.test.js) sampled 1,900
contact steps through landing at 720 Hz. The smallest separation bounds
were 8.87 mm to the solid case and 2.56 mm to a handle post. Grip overlap
peaked at 2.02 mm. At least three supporting pads carried over 1% of body
weight each. The two spring forces peaked at a combined 175.79 N.
The [rack check](../../../tests/rack-clearance.test.js) continues through
the return, covering 2,790 steps. Five boxes enclose the fixture. The
magnetic head touches the rubber boot at rest and travels 105 mm in
120 ms on release. The smallest bound from the ape to the rack was
54.02 mm. Checks cover sampled primitives and omit hair and field blends.

The rack is a fixed support. The arm holds its pose between grip and
throw while the bot runs. The magnetic force and friction at each
finger are unmodelled. Once the throw starts, the same grip, body,
flight and landing solvers drive both games. The first cue scored after
waiting 0, 30, 100 or 235 ticks to grip. The off-cue throw missed.

From `lucidleangoose/` regenerate the reference trace and run the tests.
The build and browser checks below cover both modes.

```sh
node --no-warnings scripts/ape-pickup.mjs | cmp - docs/studies/05-figures/ape-pickup.json
node --test --test-isolation=none tests/{delivery-rack,pickup-geometry,rack-clearance}.test.js
```

### Night delivery

[![The case rolls out of Crumb’s hand](spin.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=follow&throw=25)

[Play inside the Picture House](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=delivery)
· [Play directly](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html)
· [Play in silhouette](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?view=shadow)
· [Read the flight data](ape-delivery.json)

Throw five 2.5 kg parcels to a moving cargo bot. Tap the scene, use
the button or press Space. P pauses. Each parcel makes the bot a little
faster. The marker estimates where the bot will be when the parcel
comes down. Aim for the middle of the bar.

**Inspect a throw.** [Start on the last loaded tick](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=follow&throw=15).
Press **Step +1** to let go. The case already has a velocity and a spin.
Step again to see the bar turn away. Resume at ¼ speed or select
**Wide** to play at normal speed. Switch to
[Shadow view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?view=shadow&camera=follow&throw=25)
to check the outline. Both views run the live controller. A link with
`throw=0…144` replays from the first green cue and stops that many
control ticks after input. Stepping updates the link.

#### Which finger lets go first?

[![The thumb has swung out from under the crossbar](hand.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=hand&throw=15)

[Grip +8](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=hand&throw=8)
· [Release +15](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=hand&throw=15)
· [Spin +25](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=follow&throw=25)
· [Landing +56](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html?camera=follow&throw=56)

These four stops appear below the first throw. Each starts the simulation
again at the first green cue. **Hand** tracks the wrist at quarter speed.
Tap **Follow** to ride with the parcel from the same instant. **Step +1**
advances the controller by 1/72 s, including ten contact solves.

The [bar hand](../../../src/engine/characters/bar-hand.js) places the
knuckles in the wrist frame. Each finger wraps three fixed lengths around
the bar in its own bending plane. The thumb aims at the lower rear of the
bar, then swings below the near post. At release the hand retains the
last measured bar axis and opens independently of the falling load.
The finger endpoints drive both the 3D field primitives and the ink view.
In 3D the last two bones orient the nail as the finger curls.

The first pass cleared the box but the little finger entered a post by
5.735 mm. Moving that knuckle inward and delaying the spread of the fingers
cleared it. The [hand test](../../../tests/bar-hand.test.js) checks all 24
tapered parts against the two posts, the metal bar and its rubber sleeve
at 720 Hz. It minimises the gap from a sphere along each taper in the
coordinate frame of the case. Five cue-timed throws gave 2,784 samples
before touchdown. Negative gaps mean overlap of the undeformed surfaces.

| Measurement | Result |
| --- | ---: |
| Smallest gap to either post | 2.24 mm |
| Deepest overlap with the crossbar | 2.03 mm |
| Thumb last within 1 mm of the bar | Tick 10.6–10.7 |
| Last finger within 1 mm of the bar | Index, tick 15.3 |
| Least clearance from the bar from tick 16 to landing | 8.02 mm |

All five digits touch through tick 9. The thumb has over 9 mm of air at
tick 15 while the four fingers are still within 1 mm. The two contact
sites below still carry the load. The finger motion is kinematic. The
overlap tolerance of 3 mm allows for a soft pad, with no local tissue
simulation or individual finger forces.

#### From a case that hangs to an underhand throw

The first version held the case upright under one point. An abrupt
4.5 kg attempt reached the 500 N grip limit and went wide. A lighter
2.5 kg case and a 12-tick swing worked. The [original benchmark](ape-delivery-point.json)
survives as `--point`. Its first throw travelled for 876 ms.

Two grip points 88 mm apart let the bar roll. Each contact takes half
the spring stiffness. The sum of the two force magnitudes is limited
to 500 N, so a pure turning couple still costs effort. The stance
solver samples both pads before advancing the object once. Each hand
reaction acts back through the limb's joint Jacobian. The opposite
forces change the case velocity and angular momentum. In free flight
the world angular momentum stays constant. The angular velocity varies
with the orientation of the three unequal principal moments of inertia.

A close camera rejected a promising 5/5 throw. The hanging case swung
back through the forearm. A tapered arm check found roughly 13 cm of
overlap. The new feed holds the centre of the bar at a fixed location,
19° across the tilted hand. The case tips 135° forward over the palm
until input. Raising the bar from 160 to 174 mm above the centre of
the case cleared an additional collision with a folded knuckle.

The [clearance test](../../../tests/delivery-clearance.test.js) checks
the solid case, including the rubber base and straps, against all 132
primitives at each 72 Hz pose and 2,800 contact steps across five throws.
The smallest separation bound was 22.80 mm at the right index finger
on the first throw, one substep after tick 16. The corresponding
minimum for the right arm was 108.64 mm. This test excludes the handle,
hair, smoothed field blends and motion between samples.

The new hand command aims at (−0.282, 1.064, 1.250) m, with +Y up and
+Z along the lane. It opens the grip on tick 15. The first release
velocity is (0.154, 1.962, 4.014) m/s. Only gravity acts on the centre
during flight. The dots sample past positions every 1/24 s. The cue
assumes a 563 ms flight. The moving bot never consults the parcel.

| When to throw | Original point | Two contacts, original aim | Two contacts, new aim |
| --- | ---: | ---: | ---: |
| First green cue | 5/5 | 0/5 | 5/5 |
| Bot near the lane centre, outside cue | 0/5 | 0/5 | 0/5 |
| As soon as possible | 3/5 | 0/5 | 2/5 |

With the new aim the case reached deck height after 563–568 ms.
Release spin ranged from 13.63 to 13.86 rad/s. The peak combined
grip force was 180.91 N, peak moment 6.07 N m and largest handle
separation 15.7 mm. No step hit the force limit. All 8,800 contact
substeps between input and landing kept three pads above 1% of body
weight each. Minimum total normal force was 0.946 body weights.
A further 60 throws fired early or late in the cue at simulated
24, 30, 60, 72, 90 and 120 Hz display cadences all scored.

**Limits.** The settled body waits at pickup. A fresh parcel appears
at the feed after the empty hand returns. Only the throwing hand
has articulated fingers. The case has uniform density,
a light handle and a conservative square-edged support hull. A descending
case scores if its centre is above the deck when its lowest point crosses
the top. The catch absorbs translation and spin and preserves the landing
offset. There is no bounce, side collision or transfer of momentum to
the motorised bot. In the JSON, flight time and offsets refer to the
deck crossing. Impact orientation and support depth refer to the first
surface actually struck, including the ground on a miss.

#### Live rendering and replay

[![The wide view across the quay](delivery.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/delivery.html)

The WebGL 2 view reads the shapes and bone frames of [the street
ape](ape.json). One draw places the ellipsoids and tapered limbs.
Another adds tufts rooted in the local frames. The joins are harder
than the blended field in the [anatomy viewer](studio.html). The
case is one bevelled mesh. Its GLSL uses the same `cell`, `scour`
and `abrasion` functions as the [wire wool study](../02-metal/).
The lens shares the cinema sky, office lights and reflected water.
The wide view costs 19 draws and 136,453 triangles. The opening rack
view costs 21 draws and 136,873 triangles. The longest trail
adds one draw and 640 triangles. The separate water reflection updates
after a resize, camera cut or 10 cm of camera movement. These are
renderer counts in software Chromium. Headset timing remains open.

The silhouette projects the ellipsoid axes, tangent outlines of the
tapered limbs and the rotating boxes of the parcel. It also runs on
Canvas 2D when WebGL 2 is unavailable. Both views draw from the same
parcel history.

From `lucidleangoose/` rebuild the game, regenerate the measurements
and capture the posters. Then regenerate the [cinema programme](../../sprint-20261216.md).

```sh
node --no-warnings scripts/ape-delivery.mjs > docs/studies/05-figures/ape-delivery.json
node --no-warnings scripts/ape-delivery.mjs --point | cmp - docs/studies/05-figures/ape-delivery-point.json
node --no-warnings scripts/ape-delivery.mjs --old-aim > /tmp/old-aim.json
node --test --test-isolation=none tests/{crumb-delivery,delivery-clearance,bar-hand,handle-grip,box-support,landing-pad,segment-load}.test.js
node_modules/.bin/esbuild scripts/delivery/play.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/05-figures/delivery.js
CHROMIUM=/usr/bin/chromium node scripts/delivery/smoke.mjs /tmp/night-delivery
NO_WEBGL=1 CHROMIUM=/usr/bin/chromium node scripts/delivery/smoke.mjs /tmp/shadow-delivery
cp /tmp/night-delivery/{delivery,spin,hand,rack}.jpg docs/studies/05-figures/
```

### Through the floor

[![Two views looking up through the contact plate](press.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.html)

[Inspect the new stride at 300 ms](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.html?scene=reserve&tick=216)
· [Film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=glass)
· [MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.mp4)
· [All 480 runs](ape-press.json).

The two takes use the same longer shift. On the right, the arm supporting
Crumb can ask for more downward force. Watch the right hand on the
[initial reach](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.html?scene=reach&tick=182).
At the same instant the readings are 0 and 1,668 N. The controller can
request at most 418 N of extra effort at the pad. The figures on screen
are the resulting ground reactions, which include the body in motion.

**Keep the correction experimental.** We used nine stops that had
failed with one or both previous timings to try pressure targets. A
first pass using the end of the last segment applied the wrong lever
arm. We moved the calculation to the folded knuckles. With 6.5% or 9%
of body weight, support still failed after release at 1.55 m/s and 90 Hz.
At 12% that example passed. Cutting the gain in half lost it again.
This search used the original stops, so we tested fresh ones separately.

| Paired set | Longer shift | With extra press | Gained | Lost | Failed both ways |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original 168 | 163 | 167 | 4 | 0 | 1 |
| New 72 | 68 | 67 | 0 | 1 | 4 |

[The pre-test commit](https://github.com/danbri/glitchcan-minigam/commit/30c964d3e394b7ae06df20a1bf1472c88ba02809)
fixes the 12% setting, original scoring and reserve cases. Speeds were
1.20, 1.42, 1.64 and 1.86 m/s. Brake delays of 3/32, 7/16 and 25/32
of a stride gave distinct rounded frames at 60, 72 and 90 Hz. We tested
both hands. The target, level floor and test body stayed the same.
Each pair starts from the same approach and uses the same control rate.
All 480 runs kept the 35.5 kg parcel in a single-point grip. A failed
lift here broke a support criterion. There was no dropped parcel.

* At [3.543 s under load](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/press.html?scene=hold&tick=2551)
  the combined centre is 2.30 mm outside the triangle on the left and
  3.24 mm outside on the right. The duration outside grows from 242 to
  410 solver steps. Across the original 168 stops, total failed samples
  rise from 375 to 410 even as more individual lifts pass.
* The fourth chapter was selected after scoring. In that new right-hand
  reach the hand falls below threshold at tick 216 instead of 231. Both
  hands are below threshold for seven steps. The first go command is
  still at tick 240. The corrected take needs the other hand sooner.
* The glass view exposed a blind spot. The original test permits the
  reaching hand to stay loaded for up to 2.5 s. While it is loaded, the
  test skips the triangle check. We added a separate `waiting` count and
  repeated every run. All prior scores and replay samples matched.
  In 66 of the 68 new passes without extra pressure, the projected
  centre was on or beyond an edge at least once during that interval.
  The figure with pressure was 64 of 67. In both groups 37 passes
  also spent time with fewer than three loaded pads. These events can
  overlap within a run. A static projection cannot decide whether a
  moving body will recover. Compare horizontal momentum, contact
  impulse and slip before extending the pass criterion.

**Implementation.** `createPadPress` reads the last contact's vertical
reaction, using zero for a missing contact. It converts a positive
shortfall into joint torque via the point Jacobian at the sole. It
adds only to the muscle request. The activation, strength and contact
limits remain in force. The shared controller skips this request if
the limb has no hold or has a pending reach. Only the comparison sets
`aim.press`. The helper currently assumes one pad and a level floor.

Each trace gives 721 samples in an inclusive one-second window, starting
at `start`. Each row stores a loaded bit mask, extra request in newtons,
signed margin in hundredths of a millimetre (null below three contacts),
the projected centre in mm (x,z), then (x mm, z mm, vertical N) for the
left hand, right hand, left foot and right foot, in that bit order.
The count uses unrounded reactions above 1% of body weight and contact.
The 10 cm glass grid, rings and lines annotate point measurements.
They do not measure the pressure distribution across skin.

The print uses the [previous film's tools](#the-weight-of-a-hand).
Run from `lucidleangoose/` with about 2 GiB free. The first command
simulates all 240 pairs. The print independently replays the eight
featured takes and checks every stored value before drawing them.

```sh
node scripts/ape-press.mjs > /tmp/ape-press.json
cmp /tmp/ape-press.json docs/studies/05-figures/ape-press.json
node --test --test-isolation=none tests/{pad-press,ape-reserve,ape-press}.test.js
scratch=$(mktemp -d)
node scripts/weight-film/glass.mjs "$scratch"
node scripts/weight-film/glass.mjs "$scratch" --check
node scripts/weight-film/floor-print.mjs "$scratch" 31 204 348 470
node scripts/weight-film/floor-print.mjs "$scratch"
CHROMIUM=/usr/bin/chromium node scripts/ape-press-smoke.mjs
```

The silent 24 s film contains four chapters. A chapter slows one
second to five, with a one-second pause at the selected step. The
numbers in the player can move one 720 Hz step at a time. The film
uses the closest sampled pose. These are offline images with a
software contact solver. Headset timing remains unmeasured.

### The weight of a hand

[![Crumb reaches for a suspended yellow parcel](shift.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=shift)

[Watch at South Dock](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?film=shift)
· [MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shift.mp4)
· [Download 17 films · ZIP · 54.1 MB](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lucid-goose-films.zip)

Watch the knuckles on the ground. Crumb brakes from 2 m/s and reaches
with the right hand. The film rewinds and slows the same move down.
The clock starts at the request to reach. Crumb on the left shifts the
body from 1.65 to 2.43 s. The right starts earlier and ends later,
from 1.45 to 2.65 s. At nine seconds of screen time we hold
[the instant at 2.45 s](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?stop=fast&rule=both&tick=1764#release)
for an extra second. The left hand carries **30 N** in the first take
and **172 N** in the second. Mint means the solver sees contact and
more than 1% of body weight. Amber marks a pad below that test.
The left fist looks planted in both close views.
Only the second supplies enough force to count as support.

The 35.5 kg parcel stays suspended until the grip closes at 3 s.
The last shot follows the longer take through release at 6 s and
landing. The provisional body mass is 355 kg. Fingers follow the
hand pose. The load acts at a single point in the handle and the
model omits finger torque. See [the two regressions](#when-does-the-hand-let-go)
before adopting this shift.

**How to print another take.** The camera reads the same 114 field
primitives, 308 shape channels and eight-part test weight as the studio.
The two seven-second simulations run with a 72 Hz controller and 720 Hz
contact solves. Each replays the two saved 361-sample windows, checking
the command, reaching force, pad positions and load flags. The film reads
left-hand force directly from that solver. The archive stores the flag
and position for this hand. Its numeric force comes from the replay.

The offline renderer samples the compiled ellipsoids, tapered limbs
and rounded boxes. At tick 1764 it checks 366 distances in each pose
against the JavaScript sampler, with a 0.01 mm tolerance. The largest
difference here was under 0.00016 mm. The moving coat, skyline, lighting,
ground rings and brushed enamel are a film treatment. The software
checks say nothing about frame times on a headset.

From `lucidleangoose/` with the usual Node dependencies, a C++17 compiler
(`g++`), FFmpeg with libx264, DejaVu Sans and Mono, Liberation Serif and
about 2.1 GiB of scratch space, run

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100
node --test --test-isolation=none tests/weight-film.test.js
scratch=$(mktemp -d)
node scripts/weight-film/plates.mjs "$scratch"
node scripts/weight-film/project.mjs "$scratch" 81 131 216 383
node scripts/weight-film/project.mjs "$scratch"
ffprobe -v error -show_streams "$scratch/shift.mp4"
```

Review the PNGs and movie before copying `shift.jpg` and `shift.mp4`
to this directory. The silent H.264 print is 384 frames at 1280 × 720
and 24 fps. Regenerate the [programme thumbnails and ZIP](../../sprint-20261216.md#thursday--south-dock-picture-house).
Keep the binary poses and uncompressed camera images in scratch space.

### When does the hand let go?

[Step through the right hand losing load](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?stop=fast&rule=both&tick=164#release)
at 2 m/s and 72 Hz. The hand has just reached 0 N. Its contact flag
stays on for another 60 ticks. The command to reach follows six ticks
after that. A contact candidate allows a small gap between the pad and
the surface. A loaded pad has to supply over 1% of body weight as well.

[Jump to 2.45 seconds](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?stop=fast&rule=both&tick=1764#release).
The left hand unloads here. Neither hand carries enough for the next
160 ticks (222 ms). Use the two replay windows to separate the first
event from this later loss. The clock starts at the request to reach.
Each step is 1/720 s. The feet remain on the ground.

The controller normally checks the body's projected centre of mass
against the triangle of intended holds. It can now also check the
remaining contacts. Each needs to carry load. For this body we ask for
40 mm inside each tested triangle. A hand already clear of contact
can go immediately. A 0.9 s timeout can also start a reach. No first
command in these trials needed the timeout.

| Rule | First 72 | Next 48 | New 48 | Unloaded before command | Contact flag already off at command |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plan | 67 | 44 | 46 | 152 | 111 |
| Pads | 68 | 41 | 42 | 132 | 8 |
| Both | 71 | 44 | 46 | 167 | 116 |
| Both, once | 71 | 44 | 46 | 167 | 116 |

Each rule uses the eased angles, extra wait and wrist tracking from
[Taking the weight](#taking-the-weight). The first three columns count
complete lifts. The last two count events across all 168 trials per rule.
The new cases use 1.35, 1.55, 1.75 and 1.95 m/s, a delay of 5/16 or
13/16 of a stride, both hands and 60, 72 and 90 Hz. These are software
control rates. All 672 trials held the same 35.5 kg parcel.

* Measured pads alone recovered four lifts and lost ten. Reject that
  rule on its own. Requiring both tests recovered four and lost none.
  Keeping permission once granted made no difference for the combined
  test. It never withdrew permission. Leave the street defaults alone.
* [The 1.3 m/s left reach](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?stop=left&rule=both&tick=220#release)
  at 72 Hz now waits 220 ticks. Load had already dropped at tick 203.
  At 60 Hz the loaded hold still spends 241 ticks outside, by at most
  2.4 mm, with all three pads carrying weight. Keep that failure.
* All six other failures on the combined rule lose support from both
  hands during approach. Two start within the first 300 ms. The other
  four start after 2.4 s, near the end of the posture change. A
  contact test by itself cannot control either shift.

**Posture timing.** [Try the longer shift at 2.45 s](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?stop=fast&rule=both&tick=1764&shift=long#release).
Toggle **Longer shift** to see the same instant with and without the
other hand carrying weight. Its load completes the support triangle
and the projected centre sits 86 mm inside. The posture still ends
25 mm back and pitched by 0.04 rad. The grip still closes at 3 s.

We screened three alternatives on the seven failures from **Both**.
The original shift ran from 1.65 to 2.43 s. Starting 0.20 s sooner
recovered one. Ending 0.20 s later instead recovered three. Moving
both ends to 1.45 and 2.65 s recovered all four late misses. We then
ran this last timing on the other 161 stops. Two right-hand trials
regressed at 1.55 m/s and a delay of 13/16. At 60 Hz one approach
tick failed. At 90 Hz 20 release ticks failed. The new total was
163/168 (71, 47, 45). All 168 parcels stayed gripped. This comparison
reuses the data that suggested the timing. Reserve new cases for the
next test. [All 182 posture trials](ape-shift.json).

[Download all four runs](ape-release.json). Each `gaps` pair gives
the first tick with neither hand loaded and the first tick after it.
`release` records the state for the first go decision. The two replay
windows start at ticks 0 and 1620. Each frame records the command,
contact flag, load flag, hand force in newtons, signed margin in mm,
projected centre in mm, three pad centres in mm and a bit mask of
loaded pads. The hand force is rounded after testing the unrounded
value. A null margin means at least one of the three pads lacks load.
The diagram uses contact samples. The controller evaluates its
separate support tests only at the slower command rate.

```sh
node scripts/ape-release.mjs > /tmp/ape-release.json
cmp /tmp/ape-release.json docs/studies/05-figures/ape-release.json
node scripts/ape-shift.mjs > /tmp/ape-shift.json
cmp /tmp/ape-shift.json docs/studies/05-figures/ape-shift.json
node --test --test-isolation=none tests/reach-support.test.js tests/ape-release.test.js
CHROMIUM=/usr/bin/chromium node scripts/ape-handover-smoke.mjs
```

### Taking the weight

[Open the force plate in South Dock](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/?study=plate)
or compare [the original stop](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?take=original&pose=1)
with [the revised stop](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html?take=both&pose=1).
At 98.6 ms the simulated ground supplies 0 N in one and 2,972 N in the
other. In the second, the right hand and left foot are taking the load.
The two poses look similar. A pad can be very close to the floor and
carry no weight.

![Crumb holding the 35.5 kg parcel above the force plate](plate-both-4.jpg)

The right-hand example uses 1.5 m/s, a delay of three quarters of a
stride before braking and 72 control updates a second. The first two
poses use the stop clock. The next four use the start of the reach.
The revised controller waits 819 ms here, the original 347 ms. The
plot shows the first 216 samples at 720 Hz, with each force rounded to
the nearest newton. The large readout rounds the sum. A ring lights
above 1% of body weight. The body mass of 355 kg is provisional.

**Protocol.** Use the [same 72 stops](ape-transfer.json), including both
hands, 60, 72 and 90 Hz control and speeds of 1.3, 1.5, 1.7 and 1.9 m/s.
Use the turned wrist and precise arm tracking throughout. Release the
trunk on the same step in every paired run. Keep pad anchors, muscle
activation and actual angles. Ease the limb angle error from zero to
full strength over 160 ms with a minimum-jerk curve. Apply support
torque and velocity feedback from the start. The separate wait test
requires at least 100 ms of consecutive centre-of-mass speeds below
0.08 m/s. All cases require four loaded pads for 72 contact ticks and
time out after 1.5 s. The trial continues after a timeout and records a
failure. The [392 rows](ape-handover.json) keep the outcomes separate.

| Change | Complete lifts | Low support before reach | Both hands unloaded during approach | Peak transfer force / body weight | Mean wait |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 56/72 | 8 | 12 | 4.06 | 633 ms |
| Wait | 61/72 | 8 | 6 | 4.06 | 724 ms |
| Ease angles | 60/72 | 0 | 7 | 2.85 | 510 ms |
| Both | 67/72 | 0 | 2 | 3.04 | 649 ms |

Low support means total vertical force below 2% of body weight on any
transfer tick. The complete lift also checks readiness, support through
approach, hold and release, the 25 mm error limit, grip, force limit,
free fall and landing. All 392 trials held the parcel without reaching
the 500 N limit. Each grip uses a single point. The visible fingers
and toes have no individual contact solver.

Both changes together recovered 15 lifts and lost four. On 48 fresh
stops at 1.4, 1.6, 1.8 and 2 m/s with delays of 3/16 and 11/16 of a
stride, they recovered five lifts and lost three (42 to 44 passes).
All four remaining failures came at 2 m/s. The last eight rows force
the final belt speed to exactly zero at 1.5 m/s and 72 Hz. All eight
passed with or without that change. In these files, `phase` sets a
delay. Use `actualPhase` to check the recorded gait at braking.

**A persistent miss.** [View the support triangles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html#triangle).
At 1.3 m/s, 72 Hz, 9/16 delay and a left reach, the combined controller
lets the hand go at tick zero. The projected centre is 41 mm inside the
target triangle and 98 mm outside the triangle under the other pads.
The other three stay loaded for all 2,160 hold samples. The combined
body and parcel centre stays 3.6 to 49.1 mm outside. Waiting alone
delays permission by 250 ms. The hold then has 35.0 to 45.2 mm of
positive margin. This is a static support check. It does not predict
a fall. Test a release decision based on measured pads next.

Rebuild from `lucidleangoose/` with the local Chromium path. Compare
the JSON byte for byte. The twelve stills use the same 308 rig channels
per pose as **Turn in 3D**. Raster output can differ across GPUs.

```sh
node scripts/ape-handover.mjs > /tmp/ape-handover.json
cmp /tmp/ape-handover.json docs/studies/05-figures/ape-handover.json
node scripts/ape-triangle.mjs
node scripts/ape-triangle.mjs --svg > docs/studies/05-figures/triangle.svg
node --test tests/ape-handover.test.js
node_modules/.bin/esbuild scripts/figure-room.mjs --bundle --minify --supported:template-literal=false --format=esm --outfile=docs/studies/05-figures/room.js
export CHROMIUM=/usr/bin/chromium
node scripts/ape-handover-smoke.mjs --capture /tmp/plate
node scripts/ape-handover-smoke.mjs
node scripts/picture-house-smoke.mjs
```

### Forty-six millimetres

[Stop at the catch](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/grip.html?b=track&frame=90)
· [Download the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/grip.mp4)
· [240 runs](ape-grip.json) · [Bench](../../../scripts/ape-grip.mjs)

![The right arm as the parcel support lets go](grip.jpg)

Crumb has stopped with both feet too far forward for the planned stance.
In the filmed run the average rear pad is 156 mm ahead of its target.
When the grip closes, the hand is 46.0 mm low. The inverse kinematics
asks for an elbow angle of 2.20 rad and a wrist angle of −1.20 rad.
Both are at their limits. The actual elbow reaches 1.95 rad. The parcel
falls. Increasing the position correction cap from 100 to 150 mm in a
pilot recovered none of the three misses. A separate attempt to step
back one foot at a time lost support on the other limbs. Keep the same
walk, stop and pad anchors for all four comparisons below.

Give the hand another way to face the handle. Request a wrist angle of
+0.55 rad relative to the forearm for the entire reach. In the final take
the elbow now reaches 1.69 rad. The pad closes 2.01 mm from the handle.
The hand stays within 13.6 mm of the original target during three seconds
under load. This is one solution for this handle and this rig. A general
grasp planner still needs hand clearance, orientation and finger contact.

| Command | Held all 3 s | Trials at force cap | Full pass | Largest gap at close | Arm corrections |
| --- | ---: | ---: | ---: | ---: | ---: |
| Free wrist | 45 | 2 | 33 | 46.2 mm | 1,772,208 |
| Turn wrist | 48 | 8 | 33 | 5.1 mm | 710,367 |
| Fine aim | 48 | 0 | 40 | 2.4 mm | 1,174,085 |
| Turn and follow | 48 | 0 | 40 | 2.7 mm | 21,487 |

Each row uses the same 48 Ease down stops as [The last step](#the-last-step).
Both hands, 60, 72 and 90 Hz control, 1.5 and 1.9 m/s and four offsets
per speed. The offsets delay braking by a fraction of a stride rounded
to controller frames. Compare `actualPhase` across rows with the same
speed, side, offset and rate. Equal offsets at different rates can give
different phases. There is no pose reset. The 355 kg body, mass distribution,
posture, muscles, turn limits, point grip, release at 6 s and 35.5 kg
parcel stay fixed. The handle is at (±0.27, 0.80, 0.88) metres. The
25 mm capture radius, 500 N cap and the full stop and lift verdict are
unchanged. A catch alone cannot pass the test.

**Where the work went.** Turning the wrist caught every parcel but hit
the force cap eight times. The fine solve lowers the stopping tolerance
from 20 to 0.25 mm for both position and the weighted orientation residual
in the damped least squares iteration. It keeps the same 12 iterations
per seed. A stopping tolerance is not a guarantee of final accuracy.
The optional `reach.track` tries the previous command first. It copies
only this chain and clips each target to the current limits. It accepts
that branch if the position error and weighted angle error both fall
below 0.002 in solver units. Otherwise it tries the usual seeds. The
ordinary walk, hold and reach keep their previous settings.

All 23,837 reaching arm commands in the last row could use the previous
command as a starting point. The last column counts Jacobian corrections
over all seeds of that arm only, including failed attempts. It excludes
contact, supporting limbs, drawing and allocations. This gives a
reproducible work count. Measure frame time separately on the headset.

**What remains.** Six approaches lose three-pad support or a positive
margin at some point. Four transfers briefly go below 2% of body
weight. Two trials have both faults. On 24 extra stops at 1.3 and
1.7 m/s, offsets 1/16 and 9/16, both the original and final solve
pass the same 16. The final arm holds every load with no force clipping.
Check individual support forces through the weight shift before trying
this in the street. The first free sample can have a positive margin
even when a later sample fails.

**A rejected timing change.** [Explore the 72 paired trials](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/grip.html#balance).
The [diagnostic](../../../scripts/ape-transfer.mjs) repeats the tracked
arm with and without a 300 ms minimum-jerk blend of the horizontal
balance target from the four-pad centre to the three-pad centre plus
the usual lean. It changes only the reach phase. The original reach
gate stays in place. [Times in the data](ape-transfer.json) are zero-based
contact ticks at 720 Hz. `go` is the first command to reach, `free` the
first unloading of the reaching hand, `both` the first sample with both
hands unloaded. Each pad must carry more than 1% of body weight.
`doubleLoss`, `bad` and `low` are counts of samples.

Of 72 starts, 12 lost pressure on both hands during the reach.
In nine that loss began before the reach command. At 1.5 m/s, 72 Hz,
right hand and ¾-stride delay, the two hands first unloaded together at
tick 177. The reach began at tick 210. The slower shift removed every
double loss, yet six approaches still failed. It raised total passes
from 56 to 58 by recovering seven and losing five. Both versions kept
all 72 parcels. Check the actual support triangle through the shift and
the earlier brake transfer separately before changing the controller.

**Reading the trace.** `first` and `close` compare the controller's planned
margin with the body centre over the remaining loaded pads at the observed
substep. The controller's plan is sampled at the start of its control
frame. During the loaded interval the verdict also accounts for the
parcel mass. Only the filmed case retains the 30 Hz trace. Each row has
six XYZ points in millimetres, grip force in newtons and parcel state.
The points are shoulder, elbow, wrist, distal tip, grip pad and parcel
centre. Each starts a 24-substep interval. Force can peak between frames.
The upper cross in the replay follows the handle. It sits 160 mm above
the parcel centre. The case and the arm contours are schematic.

```sh
node scripts/ape-grip.mjs > /tmp/ape-grip.json
cmp /tmp/ape-grip.json docs/studies/05-figures/ape-grip.json
node scripts/ape-transfer.mjs > /tmp/ape-transfer.json
cmp /tmp/ape-transfer.json docs/studies/05-figures/ape-transfer.json
node --test --test-isolation=none tests/{limb-precision,ape-grip,ape-transfer,ape-stop,ape-swing,picture-house}.test.js
CHROMIUM=/usr/bin/chromium node scripts/ape-grip-smoke.mjs --frames /tmp/catch
ffmpeg -framerate 24 -i /tmp/catch/%04d.jpg -vf scale=in_range=full:out_range=tv -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart docs/studies/05-figures/grip.mp4
ffmpeg -ss 4 -i docs/studies/05-figures/grip.mp4 -vf 'crop=800:660:800:110' -frames:v 1 -q:v 3 docs/studies/05-figures/grip.jpg
```

### The last step

[Compare five stops](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/swing.html)
· [Watch the split screen](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/swing.mp4)
· [522 trials](ape-swing.json) · [Bench](../../../scripts/ape-swing.mjs)

![Crumb’s raised hand after the belt has stopped](swing.jpg)

**Decision.** Keep the change off by default. The previous experiment
showed 20,415 wrist samples past a soft stop. All occurred while the hand
was off the ground. The new swing and stop controls can remove those
excursions. The load on the elbows and the following reach still need work.

**147 straight trials.** Start each run with the larger knee guide,
the lower insertion and the guided wrists from the previous study.
The 21 runs per controller include standing and six speeds from 0.8 to
3.1 m/s, each at 60, 72 and 90 Hz. Keep three seconds after a two second
start. Both wrists give 90,720 samples per controller. Peak load is the
largest total upward ground force in multiples of body weight.

| Change from Free target | Wrist samples past a stop | Largest excess | Peak load | Runs below 0.9 m trunk height |
| --- | ---: | ---: | ---: | ---: |
| Free target | 20,415 | 30.0° | 3.14 | 0 |
| Reduce lift fraction from 0.25 to 0.15 | 15,045 | 26.3° | 4.62 | 0 |
| Limit wrist command | 8,053 | 7.8° | 6.54 | 0 |
| Limit and redistribute | 9,361 | 17.4° | 6.16 | 3 |
| Limit with 0.18 rad margin | 2,708 | 10.3° | 5.47 | 3 |
| Aim 6% ahead in the swing | 21,066 | 27.9° | 3.14 | 0 |
| Room and timing, margin and lead together | 0 | 0° | 3.46 | 0 |

An optional `limb.swingLimit` specifies one hinge index and an inward
margin in radians. It changes the motor target only during the planned
swing. `redistribute: 0` leaves the other commands unchanged. A value of
1 solves again with the limited hinge held at the bound. The solver uses
a rank-one update of the existing inverse. The [tests](../../../tests/swing-limit.test.js)
compare it with an independent joint-space solution. This improves the
local fit to the target. In motion it put the trunk as low as 0.20 m.
We rejected it. Rest angles, forces and soft limits stay the same.

**135 changes of speed.** Each of five controllers gets 27 twelve-second
runs. Accelerate at 2 m/s² to 1.5, 2.4 or 3.1 m/s. From seconds four to
six, turn at −0.5, 0 or +0.5 rad/s. Brake from second eight. Use all
three rates. Log the first four seconds, turn, exit and braking separately.
Observe pad speed relative to the moving ground before and after impulses.
The belt solver omits lateral yaw for arms without abduction. The slip
below measures motion relative to that belt. It is not world-space drift.

The step frequency goes to zero with forward speed. Walking amplitude
can take seconds to decay. In the [72 Hz straight run](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/swing.html?a=timed&b=ease&frame=200),
the belt stops 1.55 s into the brake. With Room and timing, the right arm
keeps lifting while the clock stays in swing. At 3.33 s its knuckle pad
is 68.4 cm above the ground. With Ease down the hand carries 794 N.

* Plant at rest resets the remaining walking command at a full stop.
  It leaves the pose and velocity to the muscles and the contact solver.
* Reduce lift scales the requested swing height down linearly below
  0.5 m/s. It acts on all four limbs, including the minimum lift.
* Ease down combines the two options. All three start from Room and timing.

| Controller | Max gap under either hand after stop | Max force after stop | Longest wait for four loaded pads | Hand slip over all 27 runs | Lift passes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Free target | 12.9 cm | 5.04 | 2.23 s | 9.56 m | 39/48 |
| Room and timing | 68.5 cm | 5.25 | 2.16 s | 4.32 m | 37/48 |
| Plant at rest | 10.7 cm | 5.91 | 0.24 s | 4.72 m | 31/48 |
| Reduce lift | 4.4 cm | 1.90 | 0.43 s | 4.89 m | 35/48 |
| Ease down | 4.4 cm | 2.98 | 0.42 s | 4.06 m | 33/48 |

The wait ends after 100 ms with every pad carrying over 1% of body weight.
A later loss is possible. With Reduce lift, one pad lost pressure as late
as 2.28 s after the stop. With Ease down the last loss was at 0.32 s.
The replay shows the right hand in one run. The table takes the worst
stop over all 27. The poses and reactions come from the same 60 samples
per second. The solver records the verdict on all 720 steps per second.

Count a landing at the first loaded sample after at least eight solves
away from contact. Use downward and tangential pad speed just before
the impulse. Integrate the tangential speed after impulses over all
loaded samples for slip. From Free target to Ease down the landing
count changed from 1,037 to 1,035. Mean closing speed fell from 1.27
to 1.12 m/s and tangential speed from 4.01 to 2.98 m/s.
Wrist crossings fell from 107,984 to zero over 466,560 samples.
Elbow crossings rose from 168,687 to 183,752. Total force fell below
2% of body weight on 294 steps, up from 17. These are totals over all
27 runs, including acceleration, turning and braking.

**240 lifts after braking.** Use the existing short heel shift, the
rig with abduction, 1.5 and 1.9 m/s approaches, four braking phases,
both hands and three rates. Transfer to whole-body control on the
stopped belt without a reset. Each run must regain support, pass the
transfer and pass the high hold. All 48 Ease down trials reached the
ready state. Only 45 kept the load, and 33 passed all tests. All three
grip failures were at 60 Hz. Start with the right hand at 1.5 m/s and
phase offset 0.75, then both hands at 1.9 m/s and offset 0.375.
The hold test uses a different controller after the stop. The faster
settling on the belt does not predict a successful handover.

From lucidleangoose run

```sh
node scripts/ape-swing.mjs > /tmp/ape-swing.json
cmp /tmp/ape-swing.json docs/studies/05-figures/ape-swing.json
node --test --test-isolation=none tests/{swing-limit,ape-swing,ape-drive,ape-stop}.test.js
CHROMIUM=/usr/bin/chromium node scripts/ape-swing-smoke.mjs --frames /tmp/step
ffmpeg -framerate 24 -i /tmp/step/%04d.jpg -vf scale=in_range=full:out_range=tv -c:v libx264 -pix_fmt yuv420p -crf 19 -movflags +faststart docs/studies/05-figures/swing.mp4
ffmpeg -ss 9 -i docs/studies/05-figures/swing.mp4 -vf 'crop=800:570:0:100' -frames:v 1 -q:v 3 docs/studies/05-figures/swing.jpg
```

### Starting on four pads

[Compare the force curves](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/ape-bones.html#balance)
· [204 trials](ape-balance.json) · [Experiment](../../../scripts/ape-balance.mjs)

Use the revised attachments throughout. Repeat the high hold with each
hand. Independently choose the rate for the three seconds of settling
and the rate for the next seven seconds. Each can be 60, 72 or 90 Hz.
Keep contact physics at 720 Hz. Use the [same verdict](#holding-high)
on all 5,040 steps from the start of the approach through one second
after release. For eight other targets, use the same rate for both parts.
The last two targets come from the original holdout set.

| Start and heel shift | High target | Eight others | Worst error under load across both sets |
| --- | ---: | ---: | ---: |
| Rest pose, 55 mm | 12/18 | 26/48 | 14.9 mm |
| Rest pose, 40 mm | 18/18 | 45/48 | 16.2 mm |
| Four pads, 55 mm | 18/18 | 48/48 | 14.3 mm |

All six original failures on the high target followed a **90 Hz start**.
A 60 Hz reach after a 90 Hz start failed. A 90 Hz reach after a 60 Hz
start passed. The supporting hand still had a contact candidate and its
requested share was at least 29.9%. Its measured force fell below 1% of
body weight (34.8255 N). This removed one vertex from the polygon. With
both clocks at 90 Hz the left-hand lift lost right-hand support for
139 samples, 85 of them at zero force. The longest continuous dip lasted
96 ms. During those dips, the centre stayed at least 75 mm inside the
triangle through the three intended pads. That geometric check cannot
replace the test of actual forces.

In the original start the rig lands, slips and settles. The supporting
right hand ended at z = 573, 601 and 619 mm across the three rates.
In the new start it ended at 472, 473 and 473 mm. The starting hand
target is 450 mm. With both rates at 90 Hz the minimum right-hand
force rose from zero to 83.6 N. Across all 66 new trials the minimum
was 71.5 N and the least margin while loaded was 77.9 mm.

**Mechanics.** Set `grounded: true` on the study reach or hold. Divide
weight by four times the pad stiffness to estimate 2.24 mm of compression.
Use IK to aim each pad at that depth. The knuckle contact lies off the
hand axis, so rotate the last link and its limits for the solve, then
transform the angle back. The revised rig actually starts with 0.48 mm
of compression at the hand and 2.24 mm at the foot. Store the actual
positions as the previous pad locations and friction anchors, with zero
force. The first physics step solves the load. The optional `groundPose`
in the shared anatomy accepts one pad per limb on level ground. It
preserves the neutral gait, the rest angles and muscle strength.

**Rejected alternatives.** The shorter shift passed the high target but
lost three other holds on support. We also tried easing off the heel
shift by up to half when pressure fell below 10% of body weight. A
150 ms filter let the command change gradually. All six matched-rate
high holds lost support on release. Raising the number of contact
iterations in a separate diagnostic left losses on approach and release.

The charts store the minimum in each group of 12 solves. The test
uses unrounded forces before grouping. The studio still uses the
original body. A standing start belongs at creation only. A moving
animal must brake and find support from its existing pose.

```sh
node scripts/ape-balance.mjs > docs/studies/05-figures/ape-balance.json
node --test --test-isolation=none tests/ape-{balance,bones,hold,reach}.test.js
CHROMIUM=/usr/bin/chromium node scripts/cast-smoke.mjs
```

### Walking into the reach

[Inspect the footprints](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/ape-bones.html#braking)
· [216 trials](ape-stop.json) · [Rebuild](../../../scripts/ape-stop.mjs)

Use the revised attachments, shoulder fibres for climbing and abduction
on all four limbs. Keep one `createApeStance` instance throughout. The
3D studio still loads separate studies when the user changes motions.

1. Settle for three seconds. Accelerate the belt at 2 m/s². Brake at
   the same rate after eight seconds plus a fraction of a stride at
   speed. Round the extra time to a whole control tick. The plotted
   fraction is the extra distance as a share of stride length. The
   record also gives the actual left arm phase at braking.
2. At zero belt speed disable both gait stance and swing targets. Keep
   contact physics running. The controller aims for the same four
   nominal holds as in the standing test. The pads can slip. Preserve
   joint angles and rates, activations, friction anchors, trunk state
   and the simulation clock.
3. Try the 35.5 kg high hold with each hand at 60, 72 and 90 Hz. Record
   the pad positions and forces just before the command, then the first
   loss of load on another limb while the reaching hand is free. Measure
   parcel flight from the actual release time.

**Two verdicts.** The task alone uses the previous seven-second checks,
including support margin. The combined result also requires all four
pads above 1% body weight for the last 100 ms, centre of mass speed
below 8 cm/s at the latest controller sample and no total force below
2% body weight from belt stop to command. The speed check uses one
sample. Run the task even on timeout so we can see where a later
success could hide an early fault.

| At 1.5 m/s · four stride offsets | Task alone | Ready at command | Transfer and task |
| --- | ---: | ---: | ---: |
| Copy trunk height, wait 0.4 s | 0/24 | 0/24 | 0/24 |
| Usual controller height, wait 0.4 s | 12/24 | 0/24 | 0/24 |
| Usual height, wait for support | 15/24 | 24/24 | 14/24 |
| Allow for pad pressure, wait for support | 17/24 | 24/24 | 17/24 |
| Also reduce heel shift from 55 to 25 mm | 20/24 | 24/24 | 20/24 |

The whole-body controller aims each holding limb 100 mm below its pad
centre to press against the ground. Copying the actual trunk height
into its target added this extension on top of the measured posture.
The last two rows subtract the same 100 mm from the initial height
request. Only the requested pose changes at the instant of transfer.

With the last rule the wait was 0.46 to 1.01 s. Two approaches at
60 Hz lost another support. At 72 Hz with a quarter-stride offset
both hands took the weight within 2 mm of the target. The weight stayed
attached, but the hands then missed the 25 mm limit under load. Peak
errors were 55.6 mm and 53.8 mm. The largest transfer force was 5.74
times body weight. The pass rule has no upper limit on force.

| Held-out speeds · offsets ⅛, ⅜, ⅝ and ⅞ | Task alone, fixed wait | Task alone, last rule | Transfer and task, last rule |
| --- | ---: | ---: | ---: |
| 1.1 m/s | 9/24 | 19/24 | 17/24 |
| 1.9 m/s | 8/24 | 15/24 | 15/24 |

At both additional speeds every fixed wait failed readiness. The last
rule timed out at 1.5 s twice at 1.1 m/s and four times at 1.9 m/s.
The largest transfer force reached 5.87 body weights. The worst error
at 1.9 m/s was 114.9 mm. The belt dictates the deceleration. Walking
and braking share one load record and lie outside the combined score.
We still need to test a street stop with forward momentum. Reduce
transfer impulses and check whether the other three pads can take
the load before committing to a reach.

```sh
node scripts/ape-stop.mjs > docs/studies/05-figures/ape-stop.json
node --test --test-isolation=none tests/ape-{balance,hold,reach,stop}.test.js
CHROMIUM=/usr/bin/chromium node scripts/cast-smoke.mjs
```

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
  gravity. The reach controller uses `totalMass` to put the remaining
  192.58 kg at the trunk centre when it balances the body. The ground
  solver still carries all 355 kg.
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
| Walking stance overrides the supporting joints | 0/18 | 121.9 mm |
| Whole-body control | 6/18 | 55.7 mm |
| Whole-body control with pad feedback | 18/18 | 1.59 mm |

All three keep the ground solver. After 0.65 s of unloaded reach the
third integrates the measured position error at 3/s, limiting the offset
to 100 mm per axis. It adjusts the next aim. The arm still works through
its muscles. This tests position feedback. The [internal effort study](../../physical-characters-20261216.md)
asks a different question.

### The other hand

[Compare balances](ape-support.json) · [Experiment](../../../scripts/ape-support.mjs)

Watch the supporting hand as the reaching arm swings up. Every 1/720 s
the bench reads the reaction before integration, forms the support hull
and checks the centre of mass. Count time with a nonpositive margin while
the reaching hand is unloaded. Count any return to that hand during the
last half second as a loss too. A moment outside the hull need not cause
a fall. This measures a particular task of bearing weight on three limbs.

* The first balance calculation added the limbs and head to 355 kg,
  giving 517.42 kg. Four of 18 trials lost margin. The longest loss was
  117 ms. Counting the masses once improved the worst final error from
  17.22 to 3.13 mm, but eight trials lost margin, one for 174 ms.
  Sampling just at the control rate caught only three of those eight.
* Increasing the arm servo period from 0.44 to 0.95 s left the long
  loss. Of six shifts tested for the high reach, the smallest forward
  shift with continuous support was 25 mm. At eight other locations
  that fixed shift prevented all 21 observed losses in 48 trials, but
  final accuracy fell from 47/48 passes to 40/48.
* The model now eases the shift out over half a second starting 0.75 s
  after lift. This beat simply increasing the correction cap to 150 mm
  for the close targets. The 100 mm cap remains. All 18 original targets
  kept positive margin through the lift (minimum 50.46 mm). Their worst
  final error was 2.36 mm and peak reaction was 1.301 times weight.
  Over the final half second the vertical impulse was 1740.76–1741.32 N·s.
  The static expectation is 1741.28 N·s.
* The temporary shift passed all 48 trials at the other eight locations
  (worst error 19.07 mm). At six new positions chosen after the change,
  all 36 trials passed. The worst error was 23.82 mm, close to the
  25 mm limit. Both sets maintained support. The [354 rows](ape-support.json)
  include rejected settings and repeat runs of some targets.

The three-second trial starts from rest on level ground. The shift is
specific to this stance and these forward targets. Reaching sideways
and turning need separate tests.

### Taking weight through the hand

[Try the hold](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?task=hold)
· [132 trials](ape-hold.json) · [Bench](../../../scripts/ape-hold.mjs)
· [Controller](../../../src/worlds/crumb-ape-hold.js)

![Crumb holding the 35.5 kg test weight at 5.5 seconds](hold.jpg)

Choose **Start 3D**, then **Skip to hold** and **Play**. The test weight
starts suspended. Its support releases it at 3 s. At that instant a point
between the two middle knuckles must be within 25 mm of the handle to
take the weight. At 6 s the hand releases it. Try both hands and watch
the other arm take the load. The **Knuckles** camera follows the target.
The readout measures hand error from the requested point, independent
of how far the handle has stretched away from the hand.

The [segment load](../../../src/engine/characters/segment-load.js)
computes point velocity and applies the same force through the arm
joints and trunk. The [virtual work test](../../../tests/segment-load.test.js)
perturbs each coordinate by ±0.000001, measures the actual point and
checks the change in velocity in one free substep. Include abduction,
trunk pitch and roll, both arms and a leg without abduction. An oblique
load on the second leg segment must leave its distal joint alone.

The [grip](../../../src/engine/characters/point-grip.js) uses a spring
of 18,000 N/m with damping, a 500 N limit and separation at 75 mm.
Every contact step exchanges opposite impulses. Opening only removes
the force. The weight keeps its own velocity and falls to the first
inelastic floor contact. Its handle is 160 mm above its centre. This
is a translating mass. Finger closure, pressure distribution, spin,
collision with the body and a pickup from the floor remain open. The
strength, stiffness and 355 kg body mass are working values.

#### What failed

* Treating the hand as fixed when computing damping produced force
  oscillations. For 35.5 kg at the far point, left hand at 72 Hz,
  vertical force jumped by as much as 602 N between successive solves
  in the final half second. The grip hit its limit on 1,485 of the
  2,160 loaded steps. Using the reduced mass alone led to a drop.
* Bound the damper by 0.9 divided by the substep time times the combined
  inverse mass. Use the sum of the rotational contributions as an upper
  bound for any direction. This controls reversal from damping alone.
  The arm still lost the far weight until it anticipated the load.
* Request a muscle torque opposing the expected weight at the measured
  hand. Increasing the position and velocity gains together sometimes
  caused another force spike. Keep the reach period at 0.44 s. Increase
  only the velocity gain by a factor of 1 + 100 times the parcel to body
  mass ratio during the hold. At 35.5 kg this is 11. This is a fit for
  this rig. The muscles retain their activation delays and force limits.
* **Anticipate weight** changes just the opposing torque. With it off,
  the 12 heavy trials still held, but peak hand error rose to 59–66 mm.
  Damping still uses the known mass in both cases. Inferring an unknown
  weight from touch will need a separate experiment.

#### Results

Each row includes both hands at x = ±0.36 m, y = 0.60 m, z = 0.74 or
0.91 m, repeated at 60, 72 and 90 Hz. Check every ground solve at
720 Hz. Require positive balance margin with exactly three other limbs
loaded, hand error within 25 mm, no grip loss and no force limiting.
Compute the margin for the combined body and weight. All 48 trials
passed, including 12 empty controls.

| Load | Worst hand error over 3 s | Peak grip | Least margin | Mean upward ground force over final 0.5 s |
| ---: | ---: | ---: | ---: | ---: |
| Empty | 0.73 mm | 0 N | 100.6 mm | 3482.5–3482.6 N |
| 3.55 kg | 2.16 mm | 40.0 N | 107.2 mm | 3517.3–3517.4 N |
| 17.75 kg | 8.32 mm | 216.5 N | 90.3 mm | 3656.6–3656.9 N |
| 35.5 kg | 17.07 mm | 446.6 N | 41.6 mm | 3830.8–3832.4 N |

At 72 Hz, left hand, 35.5 kg, increasing z by 170 mm increased mean
shoulder torque magnitude from 147.5 to 207.8 N·m and wrist torque
from 23.2 to 24.8 N·m. At the far target the right hand went from
622 N immediately before transfer to 1173 N averaged over the final
half second. The trunk shifted up to 23.7 mm horizontally. The largest
vertical momentum residual was below 0.000001 N·s in the standard trials.
That checks the solver's translational model, including trunk damping
and gravity. It cannot validate anatomical inertia. The separate
[release test](../../../tests/ape-hold.test.js) gives the weight lateral
velocity and checks that opening preserves it.

At three fresh positions with the heaviest parcel, 12 of 18 passed.
All six **High** trials at [±0.27, 0.80, 0.88] m held the weight but
missed the target by 59–91 mm in the final half second. The elbow
flexor reached full activation. Use these failures as the control below.

### Holding high

[Try the high hold in 3D](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?task=hold&posture=high).
Select **Start 3D**, then **Skip to hold**. Switch **Shift back and lower
the shoulders** off and on. Each change replays the simulation to the
same instant. Watch the angle at the elbow and the height of the weight.

| Neutral · 87 mm from target | Adjusted · 1 mm from target |
| --- | --- |
| ![Neutral posture, the weight hangs low](high-neutral.jpg) | ![The shoulders move back and the weight rises](high-shift.jpg) |

Both images show the left hand at 5.50 s, 72 Hz, with the same camera
and a 35.5 kg test weight. Distances are from the pad to the target in
three dimensions. The handle still uses a single compliant contact on
the folded hand. This test does not demonstrate a grasp.

Change the balance target 55 mm towards the heels and request 0.04 rad
of forward pitch. Start at 1.65 s and blend over 0.78 s. The trunk can
move freely. Both runs use the same muscle strength, damping and grip.
An arm muscle can still reach full activation.

| High target · both hands at 60, 72 and 90 Hz | Passed | Worst error over 3 s | Worst error in final 0.5 s | Least loaded margin |
| --- | ---: | ---: | ---: | ---: |
| Neutral | 0/6 | 107.05 mm | 90.92 mm | 50.81 mm |
| 80 mm back alone | 2/6 | 15.95 mm | 3.66 mm | 85.71 mm |
| 55 mm back with pitch | 6/6 | 16.77 mm | 1.36 mm | 85.96 mm |
| Same move starting at 1.20 s over 1.25 s | 5/6 | 22.72 mm | 10.67 mm | 87.85 mm |

The 80 mm move looks best by peak error alone. It fails the support
check during approach or after release in four runs. The earlier move
also fails that check after release in one run. Measure all 5,040
contact steps over seven seconds. Once the reaching hand is free,
check for three loaded supports and a positive balance margin. Require
the hand to be free after 2.5 s. At 3 s start the loaded checks above,
including distance at transfer. At 6 s release the weight. Check its
velocity against free fall on the first free step, then check it lands
within a second.

[All 120 trials](ape-posture.json) include two targets held out of
tuning. At [±0.30, 0.79, 0.90] m the shift took the pass count from
1/6 to 6/6. At [±0.29, 0.81, 0.86] m it went from 0/6 to 2/6. The
worst adjusted miss there was 45.4 mm. At the original far target it
cost one good approach. Offer this comparison only for the heavy,
anticipated High hold. Test feedback from elbow effort and ground
support before using it elsewhere.

### Repeat

From lucidleangoose with Node 24 and the project dependencies installed.

```sh
node scripts/fields/crumb-ape.mjs
node scripts/ape-bench.mjs > docs/studies/05-figures/ape-gait.json
node scripts/ape-reach.mjs > docs/studies/05-figures/ape-reach.json
node scripts/ape-support.mjs > docs/studies/05-figures/ape-support.json
node scripts/ape-hold.mjs > docs/studies/05-figures/ape-hold.json
node scripts/ape-posture.mjs > docs/studies/05-figures/ape-posture.json
node --test --test-isolation=none tests/segment-load.test.js tests/ape-hold.test.js
node --test --test-isolation=none tests/ape-reach.test.js tests/crumb-ape.test.js tests/effort.test.js tests/greeting.test.js
CHROMIUM=/usr/bin/chromium node scripts/crumble-studio.mjs docs/studies/05-figures/ape-shots.json --out /tmp/ape
node_modules/.bin/esbuild scripts/figure-room.mjs --bundle --minify --supported:template-literal=false --format=esm --outfile=docs/studies/05-figures/room.js
CHROMIUM=/usr/bin/chromium node scripts/figure-room-smoke.mjs --capture-hold
CHROMIUM=/usr/bin/chromium node scripts/figure-room-smoke.mjs --capture-posture
CHROMIUM=/usr/bin/chromium node scripts/figure-room-smoke.mjs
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

### More than one build

[Compare the pair](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/#surface)
with [four more adults at one scale](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/#proportions).
Switch between bones, muscle, fat and surface. Look at the interval between
the last rib and the hip. Compare it with the space between the arm and
the waist. The drawings keep each person's camera and stance fixed.

![Four adults at a common scale](proportions.png)

[Bones](proportions-skeleton.png) · [Muscle](proportions-muscle.png) · [Fat](proportions-fat.png)

Dan wanted the woman to have her own anatomy and both figures to have
more character. We had tied too much of the shape to the raised hand.
The woman's shoulder joints now span 19.8% of stature and the hip joints
span 11.7%. For the man the spans are 21.89% and 11.1%. The chest narrows
independently of the pelvis. An oblique attachment joins each breast to
the upper chest. The fuller part lies lower, with a small difference
between the two sides. The flank blends into the outer thigh. We set
the direction of the head and the weight shift separately.

The [four further studies](../../../scripts/fields/sitters.mjs) use the
same limb rules. Heights are 1.55, 1.64, 1.79 and 1.91 m before posing.
Change the shoulder width, hip spacing, rib cage, waist, abdomen, breast,
seat, thigh and calf at the source. The [head](../../../scripts/fields/portrait.mjs)
carries its own jaw, brow, nose and hair. Rays from the front locate
the eyes, lips and surface marks on each sculpt before export.
These are artist's choices for six individuals. Health, capacity and
effort need their own evidence. No shape parameter rates beauty or health.

The first narrow chest let the sternum through. Increasing chest depth
to 6.45% of stature covered it. The first calf control changed a thigh
muscle. It now acts on the two heads of the calf. Turning a relaxed
hand also stretched its length axis by 7.6%. We now construct three
perpendicular unit axes at the wrist. The [shape tests](../../../tests/figure-shape.test.js)
check these controls, arm and leg lengths, and the ends of the radius
and ulna under the skin of the four wrists in the original pair.

### Shadow theatre

[Cast eight shadows](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html)
· [Trace bones at 41°](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html?light=turn&trace=1)
· [Compare profiles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html?light=side)

Can you still distinguish the cast without the costumes, dialogue or
skin colour? Dan wanted room for the breadth of human form and for the
exaggeration of popular art. We tried two experiments in the same
[fields](../../../scripts/fields/greeting.mjs) that draw the greeting.

1. Hold the skeleton and stance fixed. Four adults have exactly the same
   bony landmarks, head, height and gesture. Change the muscles and
   tissue over them. Compare I with II in profile, then III with IV.
2. Give four more adults a different frame and gesture each. Push V and
   VIII beyond natural proportions. Heroic shoulders can go with wide
   hips or a compact stance. Use the same controls for all eight.

The [profiles](../../../scripts/fields/cast.mjs) specify shoulder and hip
spacing, the direction of each arm, the distance between the feet, knee
bend and head turn. Regional controls include the deltoids, upper arms,
trapezius, back, thighs, seat and calves. A lower abdominal pad alone
looked like a ball in profile. Add tissue across the flanks and lower
back. Its projection can vary separately from the abdominal wall.
These controls describe appearance. Hunger is an internal state. A
character of any build can be hungry, capable, tired or recovering.
The shadows contain no diagnosis, strength assignment or casting rule.

The [projector](../../../scripts/figure-shadows.mjs) casts parallel rays
from a vertical screen through the signed distance fields. The spacing
between faint rules is 0.5 m. Each cell covers 2.08 m vertically with
600 pixels. The edge uses four subpixel samples. Twelve sheets cover
three light directions and four layers. The viewer can trace the bones
over another layer. Anatomy and shadow use the same three-dimensional
shapes. The light changes in steps. These are baked projections.

| Projected area in square metres | I | II | III | IV |
| --- | ---: | ---: | ---: | ---: |
| Front | 0.511 | 0.661 | 0.633 | 0.685 |
| Side | 0.298 | 0.414 | 0.328 | 0.387 |

The rows use the occupied pixel centres before edge smoothing. II and
III differ by about 5% from the front and 26% from the side, relative
to III. A single view hid most of the difference.

**What failed.** In the first front projection, at least 1,647 pixels of bone
showed outside the skin across the eight adults. On the leanest build
the iliac crest reached a field value of +29 mm. The shins, sides of
the knee and base of the neck needed cover too. We added soft tissue
at those landmarks in the underlying model and drew the greeting and
motion study again. The dark ink used to indicate cavities in the skull
is excluded from the bone shadow.

The [tests](../../../tests/cast.test.js) compare the actual sheets.
The four skeleton shadows in the first row match pixel for pixel in all
three directions. A pixel counts as a miss if the bone covers at least
three quarters of it while the surface covers at most one quarter.
There are now zero misses across all eight adults at each angle.
Three projections cannot prove complete containment in three dimensions.
The wrist joins, the lean figures' hip contours and the shoulder caps
still look abrupt. Test bending, seated poses and a loaded reach before
turning these studies into a moving cast.

Rebuild the shadow and Crumb comparisons from lucidleangoose.

```sh
node scripts/ape-bones.mjs
for layer in skeleton muscle fat surface
do
  for light in front turn side
  do
    node scripts/figure-shadows.mjs "$layer" "$light"
  done
done
node --test --test-isolation=none tests/ape-bones.test.js tests/cast.test.js
CHROMIUM=/usr/bin/chromium node scripts/cast-smoke.mjs
```

### Who waves first?

[Cast two people at Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html#reply)
· [Watch all eight in 19 seconds](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/reply.mp4)
· [Read each fit](cast-motion.json)

[![VII raises a hand to V across the sunset at Canary Wharf](reply.jpg)](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html#reply)

1. [Let VII lead](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html#reply).
   Choose **Swap lead** to give the first line to V. Neither person has
   to change shape or place to take the other role.
2. [Start I and II together](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/shadows.html?cast=I,II&cue=together&tick=80#reply).
   Move the slider slowly. They have the same bones. The upper arm on
   II stays farther out at rest. The two hands reach the same height.
3. Pause and copy **Link to this frame** into a review. It records left
   and right, who leads and time in hundredths of a second. Describe
   the contour you want to change. Compare the bones and tissue in the
   fixed views above it. Keep the link for the next render.

The [fitter](../../../scripts/cast-motion.mjs) gives the right arm of
each adult the original greeting. It preserves the opposite shoulder
height, gesture, head, leg positions and tissue settings. A shared
motion forced the arm into two bodies. Three shoulder blades also
failed the rib check. Both problems occurred at the low end of the
gesture. Keep the high pose. First reduce forward collar rotation in
one-degree steps until the rib test gives at least 2 mm. Then reduce
arm lowering until the elbow test gives at least +4 mm. Construct a fresh
rig at each new lowering angle. The roll of the upper arm depends on
that reference pose.

| Adults | Collar forward | Arm lowering | Original problem |
| --- | ---: | ---: | --- |
| I, III, IV, VI | 8° | 50° | None detected |
| II | 8° | 43° | Elbow |
| V | 5° | 50° | Shoulder blade |
| VII | 6° | 37° | Both |
| VIII | 3° | 50° | Shoulder blade |

Check all 49 poses on each body. Sample the right ribs at intervals
of at most 1 mm. Subtract the larger end radius from the distance to
the blade. The lowest result after fitting is +2.61 mm. At the elbow
sample the fields of the arm and adjacent body on a 6 mm grid. Take
the larger value at each point and retain the lowest of those values.
A negative value identifies a point inside both. On VII this changed
from −13.57 to +4.41 mm. This value is a local indicator. It does
not measure a physical gap. Bone surface samples on the blade and
arm remained inside the skin by at least 9.21 mm and 1.55 mm
respectively. These probes cannot rule out contact elsewhere.

The [projector](../../../scripts/cast-frames.mjs) uses a 26° parallel
view and 2.16 m per 400 pixels for everyone. The first crop cut into
the broad figures. Moving the origin sideways left room for the hand.
The [player](reply.js) selects from 49 projections of each moving
3D field. The left figure is seen from the back of its shadow screen.
The screen stays still and the feet stay on a common line. The film
cuts from VII and V to III and II, then I and IV. VI and VIII finish
together. The cuts use the same stage and timing as the player.

The [tests](../../../tests/cast-motion.test.js) check link lengths, the
opposite arm, face, legs, pose count and lower pixels. A fixed trunk
makes these comparisons easy. It also makes the performance stiff.
Try a glance, a delayed hand opening and a small shift of weight next.
Check the new support forces before taking that motion into the street.
These are posed fields and baked shadows. They do not measure muscle
effort, active balance or headset performance.

Rebuild from lucidleangoose with Chromium, Playwright and FFmpeg.

```sh
node scripts/cast-motion.mjs > docs/studies/05-figures/cast-motion.json
printf '%s\n' I II III IV V VI VII VIII | xargs -P 3 -n 1 node scripts/cast-frames.mjs
node --test --test-isolation=none tests/cast-motion.test.js tests/cast.test.js
CHROMIUM=/usr/bin/chromium node scripts/cast-film.mjs
CHROMIUM=/usr/bin/chromium node scripts/cast-smoke.mjs
```

### Follow a joint through the layers

Open the [bent knee](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=muscle&focus=knee),
[palm](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=muscle&focus=palm)
or [heel](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=fat&focus=foot).
Choose **Start 3D**. Drag to turn and change **Layer** to compare the
same view. The drawings above work without WebGPU.

In the first study a straight band passed behind the kneecap. With the
right knee bent, this left a visible step. The quadriceps tendon now
meets the upper pole of the patella. A shorter patellar ligament joins
the lower pole to the tibia. Each layer uses the same patella. Cast 101
parallel rays from the front in 1 mm steps over the central 100 mm of
each knee. In the muscle field the largest depth change between adjacent
hits fell from 12.55 to 0.65 mm on the bent knee. Each trace now crosses
the two attachments in order, with the kneecap between. The regression
test also checks that the patella lines up with the bone study within
1 mm at the central ray. This tests surface continuity and registration.
It cannot validate tracking as the joint flexes.

The heel cord narrows above the ankle, then widens again at its insertion.
The attachment follows the heel when the foot lifts. In the palm the
four flexors fan out. The enlargements include the finger tendons and
the pad on the inside of the knee. The soft layer over the chest follows
the pectoral plane and the waist blends into the pelvis.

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
and finite bounds. A heel position cannot prove a support force.

### The raised shoulder

[Compare the back in chalk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/#shoulders)
or [turn the shoulder in 3D](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=muscle&focus=back).
Follow the bony ridge to the acromion at the outer end of the collarbone.
The pose with the raised arm puts the lower tip of the scapula farther
from the spine. All three drawings use the same camera.

| [Bone](back-skeleton.png) | [Muscle and tendon](back-muscle.png) | [Surface](back-surface.png) |
| --- | --- | --- |
| ![Two scapulae seen from behind](back-skeleton.png) | ![The muscles of the upper back](back-muscle.png) | ![The right shoulder raised](back-surface.png) |

At df8cd27 the shoulder blades were ovals. Cast from behind, over a
rectangle centred on the neck horizontally and extending from 0.5% of
stature above the neck to 16% below it. Use a half width of 11.5% and
a grid step of 0.5% of stature. Of 1,983 skeletal hits, 272 gave a
surface field value above +0.002 m. All 272 came from the blades.
The skin did not cover the bone.

The revised bone uses three thin triangular fields, a lateral border,
a ridge, an acromion and a socket. The collarbone now meets the acromion.
The first muscle pass gave the back two sharp triangular patches. Blend
the cuff and trapezius into the same rib cage as the front of the chest.
The posterior deltoid crosses from the back of the blade to the upper arm.

That fixed the outside and left an intersection inside. The back
corners of the upper ribs crossed the blades. Moving those corners
forwards and inwards gave the following sampled clearances. The model
now has 12 rib pairs. Seven reach the sternum, three join the margin
above them and the last two pairs have free ends.

| Arm | Blade surface samples | Least rib clearance |
| --- | ---: | ---: |
| Man, raised right | 1,402 | 16.3 mm |
| Man, left | 1,512 | 4.4 mm |
| Woman, right | 1,236 | 14.0 mm |
| Woman, left | 1,236 | 10.9 mm |

The [tests](../../../tests/greeting.test.js) isolate one blade at a time.
Cast from six directions on a 6 mm grid. At all 5,386 hits the surface
field value is below −0.001 m. The same check passed for 3,802 skeletal
hits across the two chests from front and back, and another 7,732 hits
on the four other adults. For the clearance column,
sample each rib centreline at intervals up to 1 mm and subtract the larger
end radius from the field value for the whole blade. Require more than
2 mm at each sample. These are checks on two posed approximations.
Field values near a blend can differ from exact distance.

### The arm in motion

[Watch the three layers rise together](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/#lift)
or [move the arm in 3D](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=muscle&focus=back).
The [rig](../../../src/engine/characters/arm-lift.js) turns the collarbone about
its joint with the sternum. The blade tracks its outer end. The shoulder
socket moves with the blade. The upper arm turns about its long axis so
the bent elbow faces forwards at the bottom. Muscle attachments travel
with their own bones. We redraw each crossing muscle between its two ends.

[Ludewig and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311/)
measured 12 adults using sensors on bone pins. Across three planes of
elevation the scapula averaged 39° of upward rotation and 21° of posterior
tilt. We used these directions for a shorter gesture. From the low pose
to the greeting we chose 15° of upward rotation, 6° of tilt, 4° of
clavicle elevation and 8° of retraction. The trunk stays still.

The [measurement script](../../../scripts/arm-lift.mjs) samples 49 equally
spaced settings. In the [results](arm-lift.json), arm elevation runs from
14.8° to 61.5° and elbow flexion from 15° to 110.8°. The smallest sampled
rib clearance is 5.03 mm. At each setting we also test 1,402 points on the
right blade and 5,376 on the arm bones. The smallest inward field values
in magnitude are 10.43 mm and 2.96 mm respectively. Advancing the
collarbone by 12° as we lowered the arm gave −5.80 mm of rib clearance
at the bottom. We rejected that motion.

We also [tested all six chalk figures](lift-builds.json) one at a time.
Set each right arm to the greeting, preserve that person's frame and
stance, then move through the same 49 settings. The smallest rib gap
was 3.06 mm on B. The smallest sampled arm cover was 0.97 mm on the
woman from the pair. Check the thin cover before using this motion
in a close view. At 12° the blade crossed the ribs in three figures.
The other three still had positive clearance. One pose on one person
would have been a poor guide to the limit.

The [film](lift.mp4) samples the same path with a smooth start and stop,
then reverses it. It uses 49 fresh field renders and holds at each end.
It runs for 4.67 s at 24 frames per second. Only the man's right arm
moves. This is prescribed joint motion. We have yet to solve for muscle
forces, cartilage contact, soft tissue lag or balance during a reach.

### What carries the heel?

[See the sections together](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/#heels)
or [turn the supporting foot](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/studio.html?view=fat&focus=foot).
The two feet belong to the same 1.68 m adult. Each section follows the
axis of the foot, from the back of the heel towards the toes. The line
across the page is ground level. The bracket measures the vertical gap
between the bottom of the calcaneus and the outer pad on one ray.

An upward ray at the heel centre originally found only 0.68 to 0.98 mm
of soft tissue below the bone. It nearly touched the ground. The new
heel raises the calcaneus and the Achilles insertion together. The pad
spreads in both horizontal directions in stance. The product of its
three radii stays constant for a given stature, so the ellipsoid keeps
its volume before blending. The top stays fixed relative to the bone.

[The Heel-Pad Compressibility](https://doi.org/10.1097/00003086-199403000-00026)
reports loaded and unloaded lateral radiographs for 400 people. The
indexed abstract gives 18.70 ± 2.46 mm unloaded and a compressibility
index of 0.53 ± 0.09. For these two poses we chose 18.7 mm lifted and
10 mm planted, roughly the product of the two means. These are modelling
targets. The samples have different poses and no measured forces.
Measurement method matters. An [ultrasound study](https://doi.org/10.1259/bjr.71.851.10434909)
on 15 volunteers found a substantial difference between protocols.

The [section renderer](../../../scripts/heel-sections.mjs) samples the
exported fields at four pixels per millimetre. It draws muscle in red,
fat in ochre, the tendon with parallel stripes and bone in ivory.
The knee and ankle fields are still simplified. The cuts show overlaps
in a fixed drawing order. They do not resolve separate tarsal bones.

| Heel on the second figure | Bone above ground | Sole above ground | Gap |
| --- | ---: | ---: | ---: |
| Left, supporting | 9.97 mm | −0.02 mm | 9.99 mm |
| Right, lifted | 36.79 mm | 18.04 mm | 18.76 mm |

Values use the rounded exports. Subtract before rounding. The slight
negative height is within the 0.5 mm contact tolerance. The first
sections also showed that toe bones reached the floor and the blended
ball of the foot sank up to 1.5 mm below it. The new toes have smaller
bones and individual plantar pads. In the tests all 20 toe bases and
four balls have more than 4 mm between the bone and pad on the sampled
rays. Each big toe touches the ground within tolerance. Recheck these
points with a moving foot before using the depth to drive a contact.

Rebuild from lucidleangoose with Node 24 and the project dependencies.

```sh
node scripts/figure-studies.mjs
node scripts/heel-sections.mjs
node scripts/arm-lift.mjs > docs/studies/05-figures/arm-lift.json
node scripts/arm-lift.mjs --all > docs/studies/05-figures/lift-builds.json
node --test --test-isolation=none tests/greeting.test.js tests/figure-shape.test.js tests/arm-lift.test.js
node scripts/figure-chalk.mjs proportions docs/studies/05-figures/proportions.png 1000
for view in skeleton muscle fat
do
  node scripts/figure-chalk.mjs proportions "docs/studies/05-figures/proportions-$view.png" 1000 "$view"
done
for view in skeleton muscle fat surface
do
  node scripts/figure-chalk.mjs "$view" "docs/studies/05-figures/$view.png" 1080
done
for view in skeleton muscle surface
do
  node scripts/figure-chalk.mjs "$view" "docs/studies/05-figures/back-$view.png" 648 --back
done
# Requires FFmpeg with libx264 and ffprobe.
bash scripts/figure-lift.sh
node_modules/.bin/esbuild scripts/figure-room.mjs --bundle --minify --supported:template-literal=false --format=esm --outfile=docs/studies/05-figures/room.js
CHROMIUM=/usr/bin/chromium node scripts/figure-room-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/crumble-studio.mjs docs/studies/05-figures/shots.json --out /tmp/greeting
```

The [original clothed painting](greeting.png) and its [prompt](greeting.txt)
record the earlier direction. The image generator rejected the unclothed
drawing. The plates above use the field models and a new code renderer.
