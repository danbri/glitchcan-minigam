# Wind on the Heath

21 December 2026 · [Storm with AVBD](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/wind.html?solver=avbd&speed=24) · [Storm with VBD](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/wind.html?solver=vbd&speed=24)

In a WebGPU browser, tap **Reverse**. Watch **Tips** cross zero as the 16 markers swing back. **Tips** shows mean displacement along the original wind direction. **Air** shows mean air speed at the anchors, so it stays positive in reverse. Drag sideways to turn the view.

Compare [AVBD at tick 360](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/wind.html?solver=avbd&speed=24&tick=360) with [VBD at tick 360](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/wind.html?solver=vbd&speed=24&tick=360). Both start from rest with Storm selected and pause after three simulated seconds. Chromium with SwiftShader gave [24.8 cm for AVBD](wind-storm.jpg) and [30.2 cm for VBD at phone width](wind-phone.jpg). The links replay a constant setting. They cannot reproduce a sequence of button presses.

## Wind and material

The CPU samples a [seeded Perlin field](../../src/engine/characters/vbd-wind.js) at each anchor. Calm, Breeze and Storm request 0, 4 and 24 m/s. Speed changes with a 0.28 s time constant. The field moves with the air and keeps its phase on reversal. These speeds and exposure factors are synthetic examples without calibration to local weather.

Each padded marker measures 56 × 12 × 4.4 cm. Four fixed vertices support a solid with 32 vertices and 42 tetrahedra. WebGPU solves the motion at 120 Hz with five sweeps per tick. The [renderer](../../scripts/heath-wind-draw.mjs) draws the outside faces directly from the solver positions. This study excludes cloth mechanics, forces on walkers and contact between markers.

## Measurements

The [14-second test](wind.jsonl) starts in calm air. It changes the command without resetting the markers. Each entry gives the mean tip displacement at the end of that stage.

| Command | Duration | VBD, cm | AVBD, cm |
| --- | ---: | ---: | ---: |
| Calm | 1 s | 0.07 | −0.02 |
| Breeze | 2 s | 0.98 | 0.67 |
| Storm | 4 s | 30.79 | 25.21 |
| Reverse storm | 4 s | −29.44 | −23.13 |
| Calm | 3 s | −0.18 | −0.08 |

One second after reversal the means were already −8.60 and −10.98 cm. Across all 1,680 ticks per solver, the signed ratio of current to rest volume, J, ranged from 0.793 to 1.179 for VBD and 0.921 to 1.061 for AVBD. No tetrahedron inverted. Maximum pin error was 1.35 nm or less.

The first predictor ignored drag. On a free tetrahedron this caused a 29.11 µm AVBD position error in one step. The [kernel](../../src/engine/characters/vbd-kernel.js) now includes drag in the adaptive initial estimate. It fixes the relative speed factor for one tick and solves the velocity difference implicitly. Against the exact translation for four wind inputs, both solvers gave a maximum coordinate error below 4.4 nm. An early storm trial stretched a 56 cm marker enough for its tip to move 82 cm. After changes to the predictor, mesh, material and effective area, peak displacement was 39.2 cm across both runs.

## Solver API and batch cost

Use [`createVBD(device, mesh, {island:true, copies:16})`](../../src/engine/characters/vertex-block-descent.js) for VBD. Add `avbd:{contacts:true}` for the augmented solver. Copies share topology and material. Each has separate positions, history and constraint state. A batch requires at most 1,024 vertices per copy, no hinge and sufficient device buffer space.

Set `mesh.dragArea` to one effective area in m² per vertex, including the drag coefficient. Pass one command per copy to `driveAll` with `wind` in m/s, `density` in kg/m³ (default 1.225) and `dragScale` (default 1). For several different ticks in one submission, [pack each tick](../../scripts/heath-wind.mjs) with `packDrives` and call `encodeDrives` before each `encode`.

The [separate batch test](vbd-batch.jsonl) used 16 muscle spindles for 16 steps. Every position matched the separate solves and the reset replay exactly. Median warm submission times over three runs fell from 622.2 to 179.0 ms for VBD (3.48×) and from 850.5 to 282.5 ms for AVBD (3.01×). These SwiftShader timings exclude setup, input writes, encoding, readback and drawing. They cannot predict hardware frame rates.

## Reproduce

Run from `lucidleangoose`. Set `CHROMIUM` to your Chromium executable.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node scripts/heath-batch-check.mjs
node scripts/heath-wind-check.mjs
node scripts/heath-wind-smoke.mjs
node --test --test-isolation=none tests/heath-*.test.js tests/lion-gait.test.js tests/people-stance.test.js tests/tissue-response.test.js
(cd lean && lake build VBD)
npm run verify:lean
```

All 87 tests and both Lean checks passed. [Lean](../../lean/VBD.lean) proves index bounds and separation for the copies and an energy identity for one implicit drag step with constant wind. The proofs cover exact arithmetic. Floating-point error and stability of the full simulation still require tests.
