# Inside a stride

[Try the study](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html) · [See the side at toe-off](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=Rest&angle=90&frame=57&play=0) · [Compare the same frame with passive tissue](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=Rest&angle=90&frame=57&play=0&drive=0) · [Download the film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.mp4) · [Offline lab](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.zip) · [Measurements](muscle-walk.json)

20 December 2026, after the [Sunday handback](../handback-20261220.md).
Lucid Goose is a system of graphics. The point of this experiment is to
share the same anatomical signal between a real-time distance field and a
close study with a skin mesh.

## Look at the leg that takes the weight

1. Follow one calf through contact. Amber shows the active part of the
   muscle drive. The pale cord below it continues to the heel. Each line
   in the plot follows a calf. Each short bar on the floor shows the
   vertical force under a foot, in units of body weight, capped at 1.65.
2. Pause and switch between Active, Half and Passive. The underlying
   walker still uses its Hill muscles in all three views. Only the tissue
   model changes. A lengthening muscle can be active. A shortening muscle
   can be passive. Check the two signals independently.
3. Choose another figure or pace. Drag horizontally to turn. Use Save graph
   to keep the visible sequence of tension lines in metres, activation,
   fibre length and rate, estimated tendon pull and loads. The moving
   frame has +x to the actor's left, +y up and +z forward. The state file
   uses [`lucid-goose/walking-tissue/2`](achilles.md#export-and-repeat).
   It is an observation of an actor.
   It does not have the inputs to restart the complete dynamics.
4. In [Jubilee Park](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle&chars=150), look at the
   nearest person in a coat or everyday clothes in WebGPU. The same two
   calf models now modulate independent SDFs. Clothing passes on 58% of
   the radial change. Shortening the long axis by the square of the radial
   ratio keeps the volume of the individual ellipsoid constant. Clothing
   and the rest of the shin overlap. The union has no volume constraint.
   Distant people and the WebGL2 street fallback use the previous bake.

For a local copy, unzip the archive and open the HTML in a WebGL2 browser.
It contains all 12 figures. Only links out to the film, app and notes need
a connection. The MP4 is a separate 475-frame H.264 recording at 24 fps.
It shows Rest, II and Salute at half time. The earlier sprint archive of
17 films is unchanged.

## From Anatomy Lab v44 to a walking actor

The supplied v44 lab has a useful distinction in trials 47–50. It puts
active pull, elastic resistance and damping on a common tissue path.
It also has a mass-bearing tetrahedral cell, a volume projection, named
attachments and length-rate sensors. Its later expression trials use a
mounted head. A head on a fixture does not test free balance.

This implementation uses the [existing joint solve](../../src/engine/characters/anatomy.js)
for excitation, activation and path excursion. [The new reduction](../../src/engine/characters/muscle-belly.js)
reads those values after the Hill force evaluation at each physics substep.
A contractile belly and an elastic tendon share one moving junction along
each path. A tendon can go slack. The junction has effective mass and a
dashpot. An implicit velocity solve handles the active force's two speed
limits and the slack transition. The shoulder and eleven inertial sites
still respond to load and acceleration. The new reactions stay local to
the tissue. Applying them to the skeleton as well would count the
joint drive twice.

The four groups per leg are calf, tibialis, knee extensors and hamstrings.
The surface uses eight aggregate paths. The dissection also resolves
[three calf paths per leg](achilles.md) from ankle and knee angles.
The lines in the drawing are schematic curved paths. Their endpoints
follow joints. The aggregate solver takes excursion from the joint moment arm,
so a straight-line distance between two drawing landmarks will not give
the model length. The material constants are estimates. Each model
spindle keeps its integrated volume as length and the distribution of
cross-sectional area change. A smooth mask transmits the change to the
baked SDF surface. Volume conservation applies to the model spindle
alone. We have no measured subject-specific tissue or force data.

## Measured checks

* [36 paired trials](muscle-walk.json) cover 12 adult profiles at 0.90, 1.15
  and 1.40 m/s. The active and passive takes gave identical joints and
  ground forces in all 8,524 displayed frames. The largest difference in
  model calf radius per trial was 2.66–3.48 mm. Neither calf reached the
  length guard. The 72 Hz walk has nine physics steps per pose.
* The original baked sole could hover or intersect the ground. The largest
  absolute error across 9,401 foot samples with at least 80 N was 23.251 mm.
  The study now samples the actual blended sole. It deforms the pad below
  the ankle and clips penetration at the floor. All 9,401 minima fell
  within 1 mm. This is a vertical skin correction in the study. It does
  not solve horizontal sliding or change the street contact solver.
* The 52 fixed crossing replays matched the handback, including the
  known braking and sliding failures. The near field keeps the same
  primitive count. The WebGPU Aisle smoke found 8 active surfaces among
  150 people. The packed WebGL2 run had zero. These were Chromium tests
  with software rendering. Quest 3 frame time is still unmeasured.
* An early draw uploaded the skin into the tube buffer. It produced large
  triangles over the plate. Rebind the array buffer explicitly when
  installing a figure, as selecting a VAO does not restore ARRAY_BUFFER.
  Recheck a second figure after drawing the dissection.

## Towards Houdini 21

SideFX describes a [coupled Otis simulation](https://www.sidefx.com/docs/houdini21.0/muscles/overview.html).
Muscles, fascia and tissue use volumetric elements. The solved surface
then drives the render skin. [Tension lines](https://www.sidefx.com/docs/houdini21.0/nodes/sop/muscletensionlinesactivate.html)
can provide drive from an animation. [Muscle Flex](https://www.sidefx.com/docs/houdini21.0/nodes/sop/muscleflex.html)
separates tension from material response along the fibre direction.
[Otis material controls](https://www.sidefx.com/docs/houdini21.0/nodes/sop/musclepropertiesotis.html)
include tendon masks, fibre strength, volume stiffness and damping.

The next reference should be one calf across one stride, with these
same time samples and both passive and active trials.

1. [The two gastrocnemius heads and soleus now have distinct paths](achilles.md).
   Switching between separate and shared springs changes the distribution
   of pull, but both models still go slack under load. [Yield](calf-load.md)
   isolates the resistance to shortening and restores most of the lost
   pull. The walking motor remains unchanged.
2. Use those attachments for a small tetrahedral reference with staggered
   fibre directions and a stiffer tendon region. Check signed cell volumes,
   damping and convergence at two step sizes. Compare radial sections and
   junction motion with the reduced model. Record error in mm at matching
   gait events. The current demo runs without Houdini and has no Otis solve.
3. Add sliding fascia, fat and a skin envelope. Check calf against shin
   at flexion, skin lag at release and intersections through the knee. Fit
   the cheap SDF and vertex responses to that reference at two speeds,
   then test a third speed and a second build before adding more groups.
4. Test repeated 72 and 90 Hz device frames in both eyes. Keep the
   inexpensive representation for the crowd. Only change the joint
   controller in a separate experiment that replaces the old torque
   and repeats the full walking and braking tests.

## Repeat

Run from `lucidleangoose` with the project dependencies, FFmpeg, Python 3
and CHROMIUM set to the browser executable.

```sh
node_modules/.bin/esbuild scripts/carriers/inside.mjs --bundle --supported:template-literal=false --format=esm --minify --outfile=docs/studies/05-figures/stride.js
node --no-warnings scripts/carriers/inside-measure.mjs > docs/people-body/muscle-walk.json
node --test --test-isolation=none tests/muscle-belly.test.js tests/walker-surface.test.js tests/triceps-surae.test.js
node scripts/phase-replay.mjs --check
node scripts/carriers/inside-smoke.mjs
node scripts/carriers/inside-film.mjs
node scripts/carriers/calf-film.mjs
python3 scripts/carriers/inside-pack.py
unzip -o docs/studies/05-figures/stride.zip -d /tmp/offline-stride
node scripts/carriers/inside-smoke.mjs /tmp/offline-stride/Lucid-Goose-Inside-a-stride.html
```

The offline check loads the extracted page as the only document in an
offline browser context. Direct navigation to file URLs is disabled on
the test system.
