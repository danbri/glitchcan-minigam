# Inside the soleus

20 December 2026 · [Study and offline HTML](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/soleus.html?frame=59&play=0&model=active) · [Film, 14 seconds](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/soleus.mp4) · [Measurements](soleus.json) · [The same frame on the walking figure](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=59&play=0&leg=left&tendon=independent&fibre=yield)

The deep calf changes shape under load. Can we use the simple tension
line in a crowd and switch to a volumetric version in a close shot without
the leg suddenly changing size or losing its pull?

**Keep the solid in the lab.** In the six walks tested here it keeps
total volume within 0.047% of rest. The two models disagree on when the
tendon goes slack. More cells also change the answer. The evidence is
enough to study those errors and insufficient to replace a walking motor
or fit the street surface to this solid.

## Try two moments on Figure V

* [Just before toe-off](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/soleus.html?frame=59&play=0&model=active), the foot carries 856 N. The soleus
  line predicts 320 N of tendon pull. The solid leaves 2.99 mm of slack
  and gives zero. [Double the number of cells](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/soleus.html?frame=59&play=0&model=fine) and
  the tendon remains slack. **Passive** keeps the moving heel and sets
  only the solid's active drive to zero.
* [As the foot takes weight again](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/soleus.html?frame=102&play=0&model=active), the line predicts
  1,234 N and the solid 688 N. The [finer version](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/soleus.html?frame=102&play=0&model=fine)
  gives 666 N. These numbers refer to one soleus. The two gastrocnemius
  heads in the [three-path study](achilles.md) are outside this solid.
* Drag along the length to rotate the mesh. The octagon shows the middle
  section. Its dashed border marks the rest shape. Drag the graph to
  change time. **See this step** reopens the corresponding whole body.
  **Save tetrahedra** writes the current rest and deformed geometry.

The two profiles have the same starting volume, length and mass density
but different tapers. Compare radii of circles with the same area as the
middle section. For frame 59 the solid goes from **17.15 to 17.93 mm**
and the line's spindle goes from **20.09 to 22.86 mm**. The resting
shape explains part of the 4.93 mm difference. Driven widening accounts
for another 1.99 mm. We need a matched rest profile before judging either
bulge by eye.

## What moves

[The replay](../../scripts/carriers/solid-run.mjs) saves the guided path
length to the moving heel and the controller activation at every physics
step, including the one-second warm-up. Both models use those same
boundaries. Sampling is at 648 Hz with 72 poses per second. The solid
runs offline. No torque is returned to the character.

[The solver](../../src/engine/characters/muscle-volume.js) straightens
the path. It anchors the proximal centre and solves the distal junction
against the existing tensile series spring. Each section has one axial
position and one radius. Eight sections have nine stations, 81 vertices,
192 tetrahedra and 17 free coordinates after fixing the origin. Cells
share faces. The animation renders the computed coordinates. The pale
cord outside the solid indicates the direction to the heel. Only the
junction and muscle are drawn to the length scale.

Each wedge consists of three tetrahedra. For axial stretch `s` and end
radius ratios `a` and `b`, the three signed volume ratios are
`s*a*a`, `s*a*b`, `s*b*b`. These enter the energy separately. Matrix
stretch, shear, a bonded hoop restraint, fibre stretch, axial damping,
lumped mass and the terminal tendon also contribute. Alternate fibre
bands tilt by ±0.30 radians. The ends are stiffer and less active.
**No sheath** removes only the hoop restraint. There is no independent
sliding layer, skin, collision with the shin or transverse bending.

The constants are experimental. With the nominal stress set by the
actor's peak force divided by mean section area, the volume penalty is
100 times that stress and the matrix coefficient is 0.45 times it.
Drive shortens the target fibre metric by up to 22% internally and 4%
at the ends. These settings do not come from tissue measurements.
A backward Euler step minimizes an incremental potential with a banded
Gauss–Newton solve and backtracking. Steps with nonpositive stretches
are inadmissible. The stop threshold is 0.0001 N of residual per free
coordinate. Tests independently reconstruct signed volumes from the
exported points and check the boundary faces.

The v44 Anatomy Lab's parallel tissue fixture suggested a passive control,
a work check and a check on every cell. This is a reduced, symmetric
model with an anchored origin. It cannot establish free-body momentum
conservation. It runs without Houdini. See the [Otis roadmap](muscle-walk.md#towards-houdini-21)
for the role of fascia and outer tissue in the intended workflow.

## What failed and what converged

[Six trials](soleus.json) cover Figures V and VII at 0.90, 1.15 and
1.40 m/s. No cell inverted. Across 1,467 displayed left-leg poses there
were 118 frames in which the foot averaged at least 80 N, the line
exceeded 20 N and the solid tendon was slack. A loaded foot alone does
not require soleus pull. We have no human measurements for these trials.

For Figure V at 1.40 m/s, compare the same 240 displayed poses. For
time refinement, linearly interpolate each pair of source samples and
leave the skeleton unchanged. Keep eight material bands under spatial
refinement. The midpoint differences here use polygon circumradius.

| Change | Peak junction difference | Peak midpoint difference | Mean absolute tension difference |
| --- | ---: | ---: | ---: |
| 648 to 1,296 steps/s | 0.185 mm | 0.0070 mm | 0.54 N |
| 1,296 to 2,592 steps/s | 0.089 mm | 0.0037 mm | 0.27 N |
| 8 to 16 sections | 0.926 mm | 0.227 mm | 20.81 N |
| 16 to 32 sections | 1.152 mm | 0.229 mm | 15.27 N |
| Remove the hoop restraint | 0.832 mm | 0.036 mm | 4.11 N |

Time refinement reduces error. Spatial refinement fails the same test
for maximum junction difference. The eight-section runs stay within 2%
of rest volume per cell. At 16 sections a cell reaches 0.97504 of rest
volume. Report that failure even though whole-muscle volume looks good.

In a separate release trial, ramp drive to 0.65, move the end through
4% of rest belly length and relax the drive while holding the shorter
path. The model shortens by 5.23%, widens at the middle by 3.65% and
delivers 5.18 J against the boundary. With the tendon slack, final length
is within 0.001 mm of rest. Removing axial damping increases peak node
speed from 0.134 to 0.351 m/s. Time integration still dissipates energy.

Next, hold the end profile and rest sections fixed in physical space.
Test independent radial motion inside each section and check whether
the per-cell volume penalty locks the coarse model. Repeat the same
terminal displacement and release before attempting a sliding outer
layer. Keep the free leg, ankle path and activation identical.

## Repeat or reuse

Run from `lucidleangoose` with project dependencies, Chromium and FFmpeg.

```sh
node --no-warnings --test --test-isolation=none tests/muscle-volume.test.js
node --no-warnings scripts/carriers/solid-measure.mjs > /tmp/soleus.json
cmp /tmp/soleus.json docs/people-body/soleus.json
node --no-warnings scripts/carriers/solid-pack.mjs
CHROMIUM=/usr/bin/chromium node scripts/carriers/solid-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/carriers/solid-film.mjs
CHROMIUM=/usr/bin/chromium node scripts/carriers/solid-smoke.mjs --remote
```

The HTML contains the four recorded trials and viewer. Save it separately
from the earlier stride ZIP. Only the links out need the network. The film
is 336 H.264 frames at 24 fps. It shows the same 240 poses at one third
speed with two pauses. The JSON format `lucid-goose/soleus/1` stores
metres, rest and deformed point arrays in matching order, zero-based
tetrahedra and exterior triangles. The x axis runs down the straightened
muscle. The material record identifies the line used as input. This
export contains one pose and omits the velocity history needed to restart.
All 72 focused tests passed. Chromium checks covered the active and fine
meshes, passive response, playback and export at 390 and 1120 px. The
street and VR build are unchanged. Quest 3 timings remain unmeasured.
