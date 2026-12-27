# Estuary Hall · planted feet and a loose apple

**[Hall 4b and the second attempt](estuary-intent.md)** adds a fruit check and deliberate steps. The results below refer to the frozen Hall 2 experiment.

27 December 2026 · [Try the reach](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-2/?view=apple) · [Watch the animals](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-2/?view=floor) · [Full hall](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-2/) · [Original for comparison](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-1/)

![The counter and the animal feet on the matte compass floor](img/estuary/stance.png)

## Try it

* The reach link starts the action. From the hall use **Pick**. Ana in navy tries to take the apple beside Ana in rust. **Apple** alone changes the camera. **Let go** opens the hand. A fallen apple can attract the dogs. **Reset** returns it to the counter.
* Repeat from **Reset**. Press **Pick**, then **Gust** as the arm extends, before the fingers close. Compare the outcome. On a slow device use the arm movement as a cue. Simulated seconds can take longer than wall time.
* **Call** sends a six-second signal from the gold rings. The dogs aim for separate stopping points. Nearby gulls and foxes turn away. The signal is visual and behavioural. No audio plays.
* Drag to orbit, pinch to zoom, slide with two fingers. **Pause** keeps the camera free. Add [paused](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-2/?view=apple&paused) for a stationary start. Pick, Gust and Call resume the simulation.

## What runs where

[Snapshot source](https://github.com/danbri/glitchcan-minigam/tree/8ea8686ccf3055c1c98af41d018b17a8ba1d66bb/lucidleangoose/src/estuary) · [WebGPU muscle solver](../src/engine/characters/muscle-body/solve-gpu.js) · [Cast layout](../src/engine/characters/resident-cast.js)

The [hall](../src/estuary/hall.js) compiles 1,135 Lucid boxes and ellipsoids. The surface cache uses exact boxes and tessellated ellipsoids. Twenty solid boxes supply signed distance and surface normals, including the counter, benches, tubs and floor. Foliage, trim and skyline are visual detail. The floor now has a rough finish and shadows at the feet. Removing the mirror pass cuts the full geometry passes from three to two. No GPU timing claim follows.

One GPU buffer contains ten 64-byte actor records. Each actor has 17 joint matrices. The apple uses the next palette's first matrix, read straight from the solver's loose object position and quaternion. All surfaces share a vertex layout and one pose per frame for shadows and colour. JavaScript prepares assets, times input envelopes, operates the camera and submits commands. WebGPU handles [sensing, control, muscle recruitment, physics, pose and skinning](../src/estuary/motion.js). The live loop never reads the simulation back. The physics step is 1/240 s, capped at eight per picture. This standalone snapshot leaves the main app release unchanged.

### The apple

The counter is a solid, the fruit a free 165 g sphere of radius 36 mm. Its stem and leaf are visual. A timed, counter-specific pattern recruits opposing shoulder, elbow, finger and thumb muscles. The solver decides contact, grip, lift and loss. The reach never writes a wrist position or attaches the apple to a hand. The second Ana monitors the first wrist and the fruit, then recruits her near arm as the fruit moves away. This models a reaction at her counter. It does not implement ownership, negotiation or a hand-to-hand exchange.

[The shared hand fitter](../docs/studies/hands/hand-skin.js) fits the straight dressed mesh to the bent rest capsules once at load. [The binding](../src/engine/ana/resident-mesh.js) keeps separate right index, middle group and thumb links. An earlier version collapsed the fingers into the palm, so the visible hand could stay open while the simulated one closed. The three contact digits approximate five fingers. The faces and hair keep a resting pose. The scene omits tissue simulation and learned bin or orchard policies.

### Footing and gusts

Originally a swinging leg followed a translating root. No pad remembered where it had landed. The [wildlife bake](../scripts/estuary-wildlife.mjs) now splits the real Claudio, fox and gull field surfaces across upper limb, lower limb and foot. [Measured landmarks](../src/estuary/limbs.js) preserve the fox's staggered stance and the projection of the gull's web.

[Traction](../src/estuary/traction.js) stores world position and yaw on touchdown. The body can move above that pad. Displacement and turning trigger the next diagonal swing. An analytic two-link solve reaches each ankle. Propulsive velocity change is bounded by μgΔt with μ of 0.70, 0.62 and 0.47 for dogs, foxes and gulls. These are tuning choices. Wind and penetration corrections are separate. The flat floor and body envelopes are simplifications. The wildlife has no muscle dynamics, reciprocal animal–human contact forces, flight or moving supports in this snapshot.

The old Call attracted every species to one point and expired quickly. The old Gust applied an upwards component where a sideways one was intended. Gust now applies a horizontal chest impulse over 24 solver ticks, pushes animals against traction, lifts gull wings and bends decorative foliage in both render passes. Floor streaks indicate direction.

## Reproduce

From `lucidleangoose/` with the repo dependencies, Chromium and the repo Lean toolchain, run the following. Keep published snapshots immutable. Use a clean checkout of the [build commit](https://github.com/danbri/glitchcan-minigam/commit/8ea8686ccf3055c1c98af41d018b17a8ba1d66bb) to regenerate the original bundle.

```sh
node scripts/estuary-check.mjs 1440
node scripts/estuary-check.mjs 960 --interrupt
node scripts/estuary-browser.mjs /tmp/hall-views
node scripts/estuary-browser.mjs /tmp/hall-hand --quick --grip
npm run verify:lean
node --test --test-isolation=none tests/{clothes-mesh,clothes-fit,muscle-body,field-sample,wharf-life,claudio-body,claudio-run,nav-drive,moving-support,agent-physics,estuary-hall}.test.js
```

[The harness](../scripts/estuary-check.mjs) samples WebGPU in Chromium with SwiftShader. The same call and reach start together. Only the gust timing differs through four seconds. Measurements are for these starts, not a success rate.

| Measurement | Gust at 4.0 s, release at 4.4 s, end at 6 s | Gust at 1.2 s, end at 4 s |
|---|---:|---:|
| Largest sampled lift before 4 s | 154.1 mm | <0.001 mm |
| Final apple centre above floor | 35.95 mm | 35.95 mm |
| Upper chest excursion over 0.5 s from push | 54.7 mm | 55.6 mm |
| Maximum human shoe point drift from 0.5 s to push | 0.90 mm | 0.78 mm |
| Consecutive planted pad comparisons | 4,910 | 3,181 |
| Maximum change at either sampled point on a planted pad | 0 mm | 0 mm |
| Maximum sampled leg extension above rest length | 1.03% | 6.31% |

The dogs began 1.60 and 2.20 m from their targets and reached 0.14 and 0.29 m by four seconds in the first run. The check compared all 51 human rest joints and the apple centre with solved coordinates. The largest sampled discrepancy was below 0.00000018 m. No sampled fall or contact buffer overflow occurred. These figures check registration. They do not bound every skin contact. [The cache test](../tests/estuary-hall.test.js) checks that every vertex in the bottom 3 mm of each wildlife asset is fully weighted to one foot.

The [browser test](../scripts/estuary-browser.mjs) covered Hall, Floor, Ana and Apple at 1120 × 710, then Call, Gust, Pause and Reset at 390 × 844 with touch and zero GPU buffer maps. 81 targeted tests passed. [Resident](../lean/Resident.lean) and [Traction](../lean/Traction.lean) check palette indexing, pose arithmetic, stance invariance and steering limits in exact arithmetic. Lake built and all ten generated plans matched. Floating point, solver convergence and the timing of a step remain empirical. No physical phone or headset was tested.

## Failures and next work

* An 11 cm diameter apple rolled away in the reference trial. The smaller fruit fits this hand. Vary counter location and fruit diameter and close the approach loop around sensed fingertip gaps before calling this a general picking skill.
* The gust can make a hand miss. It also reveals leg stretch in the animal approximation. Limit the next body advance against the planted chain's reachable set before trying slopes or steps. Keep both ends of a pad under test during turns.
* Extend the physical contacts to noses, paws and moving supports. The dogs currently steer towards a dropped fruit. They cannot pick it up.
