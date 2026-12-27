# Estuary Hall · a resident WebGPU cast

27 December 2026 · [Enter](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-1/) · [At animal height](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-1/?view=floor) · [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-1/?view=ana) · [Frozen opening frame](https://danbri.github.io/glitchcan-minigam/lucidleangoose/snapshots/estuary-hall-1/?paused)

![Three Anas, two Claudios, two foxes and three gulls in the hall](img/estuary/hall.png)

**Call** draws the dogs towards the front of the compass. **Gust** applies a different shoulder impulse to each Ana. **Pause** keeps the observer free. **Reset** restores the initial state. Drag to turn, pinch to zoom and slide with two fingers. Use landscape for the largest figures.

## What the ten actors share

* [The hall](../src/estuary/hall.js) compiles 1,130 Lucid boxes and ellipsoids. The surface cache uses exact boxes and tessellated ellipsoids. Seventeen solid boxes including the bench bases, walls, floor and tubs supply signed distance and surface normals. Foliage, trim and skyline are visual detail.
* The [cast](../src/engine/characters/resident-cast.js) is a storage array. Every actor has the same 64-byte record of location, motion, morphology and senses, plus 17 slots for joint matrices. The renderer batches instances of one surface per species. Position, normal, linear colour, material, UV and four joint influences have the same layout across all species. One pose feeds sun depth, reflections and the visible picture.
* The [simulation](../src/estuary/motion.js) reads a common snapshot before anyone reacts. Only muscle recruitment and control inputs change for the three humans. [The existing muscle solver](../src/engine/characters/muscle-body/solve-gpu.js) advances one room at 240 Hz of simulation time with separate strength, posture and contact state for each Ana. At most eight steps run per picture, so a slow GPU slows world time. Each solved rotation and origin goes directly to the drawing palette. One world metre corresponds to one solver metre.
* [Ana](../src/engine/ana/resident-mesh.js) uses the shared clothed mesh, resting face and reduced strand groom. Face, hands and hair follow their parent links. This snapshot runs standing and recovery reflexes. It omits independent finger, facial and tissue dynamics and learned bin, dance and orchard policies.
* [Wildlife](../scripts/estuary-wildlife.mjs) comes from the real Claudio, fox and gull fields. The build samples the SDFs into weighted surface caches. The GPU changes heading and speed from nearby actors, a call and distance to hall solids. Travel drives the gait. Wildlife uses body envelopes and simple leg, head, tail and wing motion. Exact paw traction, reciprocal animal-to-human forces, flight and muscle-driven animal gait remain open.
* JavaScript prepares assets and rest state once, handles the camera and inputs, and submits work. Only the test harness reads body data back. The runtime uses completion promises for queue pressure. No WebAssembly physics or CPU animation runs per tick. This is a standalone snapshot, outside the main app release.

## Reproduce

Run in `lucidleangoose/` with package dependencies, Chromium and the repo Lean toolchain.

```sh
node scripts/estuary-build.mjs
node scripts/estuary-check.mjs 600
node scripts/estuary-browser.mjs /tmp/hall-views
npm run verify:lean
node --test --test-isolation=none tests/{clothes-mesh,clothes-fit,muscle-body,field-sample,wharf-life,claudio-body,claudio-run,nav-drive,moving-support,agent-physics}.test.js
```

The [GPU check](../scripts/estuary-check.mjs) applies a gust and holds a call from tick 80. At ticks 4, 80 and 600 it transformed the 51 human rest joints with the rendering matrices and compared each coordinate against the corresponding solved link. Largest absolute error was 1.47 × 10⁻⁷ m after rounding up. All seven animals had moved at tick 80 and tick 600. No fall or contact buffer overflow was reported at those samples. These measurements check registration, not skin contact or realistic movement.

The [browser test](../scripts/estuary-browser.mjs) checked the hall, floor and Ana views at 1120 × 710, then a 390 × 844 touch viewport with Call, Gust, Pause and Reset. It counted zero calls to GPUBuffer.mapAsync. The first portrait view clipped the outer animals, so the vertical field of view now opens up on narrow screens. The first compute module also used a reserved WGSL identifier, corrected before publication. Both checks used Chromium and SwiftShader. No phone, headset or hardware timing claim follows.

The 79 targeted Node tests passed. [Lean](../lean/Resident.lean) checks joint index separation, workgroup coverage and the box distance input under the solver coordinate change, in exact arithmetic. Floating point and shader implementation remain runtime checks.

![Floor view showing the animal models and the three solved bodies](img/estuary/floor.png)

Next test reciprocal contact between a quadruped and a human standing on the same support. Keep the camera independent of the simulation. Record the impulse on both bodies and compare the visible contact with signed distances.
