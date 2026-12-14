# Floating origin and reversed-Z depth (2026-12-14)

Step 2 of [convergence-plan-20261214.md](convergence-plan-20261214.md): the engine must render from street level to tens
or hundreds of km from the world origin with no depth fighting and no vertex jitter, in every WebGPU pass. New files:
`src/engine/depth.js`, `src/engine/floating-origin.js`, `tests/depth.test.js`, `tests/floating-origin.test.js`.

## 1. Survey: camera and depth before this change

All passes of the native renderer are encoded by `fieldStage` in `src/engine/field-gpu.js`. It builds one
`vp = camera.projectionMatrix * camera.matrixWorldInverse` (three.js `WebGPUCoordinateSystem`, clip z in [0, w], near
plane at depth 0) and one `eye`, and gives both to every layer in a `view` object. One `depth24plus` buffer, cleared to 1,
is shared by all passes of the frame (the `?gputime=split` mode stores and reloads it between the cuts). No pass samples
depth afterwards.

| Pass | File | How it gets depth | Precision far from the origin |
| --- | --- | --- | --- |
| three.js meshes (London, Moglob tiles, props, characters) | `gpu-mesh.js` | vertex `vp * (model * pos)`; `vp` and `model` uploaded as float32 separately | Poor: model translation and `vp` translation are float32 and cancel on the GPU |
| Lucid bounded fields (characters) | `field-gpu.js`, `field-shader.js` | raymarch in actor space; hit projected with `localVP = vp * actorMatrix` (formed in doubles); `frag_depth = clip.z/clip.w`; proxy boxes rasterised | Good: actor-relative |
| Lucid documents and SDF graphs | `gpu-lucid.js`, `wgsl.js` | full-screen triangle; ray from unprojecting NDC z = 0 (near) and 1 (far) with `inverse(vp * model)`; `frag_depth` | Good: model-relative |
| Splats and point clouds | `gpu-splats.js` | `mvp = vp * matrixWorld` per cloud in doubles; sort key = clip w | Good: object-relative |
| Sky and water | `gpu-ocean.js` | sky triangle at z = 1 (far), test `less-equal`, no write; water plane in world coordinates near the origin | Water is a near-origin feature |
| Drift harbour | `gpu-drift.js` | ray in eye-relative coordinates, `eyeVP` with the eye removed in doubles | Good |
| Caldera rocks and sky, fire | `worlds/gpu-caldera.js`, `worlds/gpu-fire.js` | world coordinates; caldera sky at z = 1 | Near-origin worlds |
| Rooks | `gpu-rooks.js` | world coordinates; streaks biased by clip z -0.00012 | Near-origin world |
| Planar reflection | `gpu-world.js` | its own camera and depth texture, cleared to 1 | as meshes |
| XR | `world-xr.js`, `rook-xr.js` | per-eye `projectionMatrix` from the XR view, converted to WebGPU clip z; then the same `fieldStage.render` per eye; session `depthFar` 1300 m | as the window |
| Drift port `#expedition` | `src/expedition/main.js` | its own pipeline and `depth24plus` | not changed (see section 5) |

SDF and mesh passes already share depth correctly: every SDF pass writes `clip.z / clip.w` of its hit through the same
`vp`, so the change below only has to keep one convention everywhere.

## 2. Design

### Reversed Z (`depth.js`)

- Format `depth32float`, clear value 0 (the far plane), near plane at depth 1, compare `greater` / `greater-equal`.
- `field-gpu.js` reverses a copy of the camera projection: `reverseDepth(P)` left-multiplies
  `R = [1 0 0 0; 0 1 0 0; 0 0 -1 1; 0 0 0 1]`, so clip z' = w - z. It needs no near or far value, so it works for the
  asymmetric XR projections as is. x, y and w do not change: screen positions, frustum planes (three.js
  `Frustum.setFromProjectionMatrix` gives the same six planes for z in [0, w] in both conventions), splat sort keys
  and the fire and rook shaders that read `vp` columns stay correct. The camera's own `projectionMatrix` stays
  standard for three.js picking and CPU culling.
- Every pipeline takes its compare from `depthCompare('less' | 'less-equal')`; every clear uses `DEPTH_CLEAR`.
  Constants in WGSL come from `NEAR_Z` and `FAR_Z`: sky triangles (`gpu-ocean.js`, `gpu-caldera.js`, the studio
  background) sit at `FAR_Z`; ray setups unproject `NEAR_Z` for the ray start (`gpu-lucid.js`, `wgsl.js`, the portable
  field pass); the rook streak bias changes sign.
- `createFieldRenderer` (public, `wgsl.js`) follows the engine (`reversedZ: true`, `depth32float`) and takes
  `reversedZ: false` for conventional Z.
- XR: the session depth range is `XR_DEPTH` (0.045 m to 40 km, was 1.3 km), so streamed cells stay visible in the
  headset. Reversed float depth makes the long range cost no near precision.

Log depth was not needed: every path (perspective, orthographic, XR) takes reversed Z.

### Floating origin (`floating-origin.js`)

- World positions stay in doubles: three.js keeps `matrixWorld` in plain JS arrays, and Moglob tile matrices are made in
  doubles from ECEF by `geo-frame.js`. The precision loss happens only where a large world coordinate goes to float32.
- `view.vp` and `view.eye` stay absolute. Every pass that multiplies `vp` by an object matrix on the CPU (fields, Lucid
  documents, splats, fire on the actor) already gets actor-relative float32 values, because the product is formed in
  doubles.
- The one pass that uploaded a world matrix and `vp` separately is `gpu-mesh.js`. It now uploads
  `relativeViewProjection(vp, origin) = vp * T(origin)`, `rebaseMatrix(matrixWorld, origin) = T(-origin) * M` and
  `eye - origin`, all formed in doubles. Culling and transparency sorting stay absolute.
- The origin belongs to the world (`originOf(world)`, options from `world.originOptions`), so both XR eyes, the window
  and the reflection pass share it. `field-gpu.js` calls `origin.update(eye)` each frame. Defaults: threshold 1024
  world units (10.24 km in the London and Moglob worlds, which draw 0.1 unit per metre; 1 km at 1:1), cell 512. When the
  eye is more than `threshold` from the origin horizontally, the origin moves to the eye snapped to the cell grid; the
  eye is then at most cell x sqrt 2 / 2 = 362 units from it, so it cannot oscillate. y is not moved by default
  (`vertical: false`): the worlds are local tangent frames, and shaders use world y for heights (water cut, mist, wet
  lines). `vertical: true` exists for a later planet frame; `gpu-mesh.js` already offsets its mirror clip height by
  `origin.y`.
- With the origin at 0 (every world that stays within 1024 units of its origin: all worlds except wide `#moglob`
  views), the uploads are bit-identical to before. Only the depth convention changed there.
- The camera frame is not changed: `camera.position`, `controls.target`, picking, `webmcp-world.js` `pose()` and
  `go_to` still use scene-frame positions relative to One Canada Square. Nothing outside the renderers sees the origin.
- Geo coordinates: the origin is a point of the world frame. For `#moglob` that frame is `localFrame(DOCKLANDS)` of
  `geo-frame.js`; tile matrices are ECEF to local in doubles there, then rebased here.

## 3. Measurements (this container)

`node --test --experimental-test-isolation=none tests/floating-origin.test.js tests/depth.test.js` (Node 22). The GPU
path is emulated with `Math.fround` after each multiply and add (no fused multiply-add).

Screen error of a vertex against doubles, street view (eye 1.7 m up, 12 m from the tile), 1,000 x 625 px, 1 unit = 1 m,
200 eye positions 13.7 mm apart times 10 vertices, largest error:

| Distance from world origin | Old path (float32 `vp` and model) | Floating origin |
| --- | --- | --- |
| 4 km | 0.023 px | 0.0015 px |
| 40 km | 0.28 px | 0.0013 px |
| 500 km | 3.8 px (visible jitter while walking) | 0.0017 px |

In the London and Moglob worlds (0.1 unit per metre) the old error at the same distance in metres is about ten times
smaller, so 500 km would have jittered about 0.4 px; the floating origin removes it in both scales.

Depth step (distance that one step of stored depth spans), near 0.05 m, far 40 km:

| Distance | Reversed Z, float32 | Old: standard Z, 24-bit |
| --- | --- | --- |
| 1 m | 7.5e-8 m | 1.2e-6 m |
| 100 m | 1.2e-5 m | 0.012 m |
| 1 km | 7.3e-5 m | 1.2 m |
| 10 km | 4.5e-4 m | 120 m |
| 39 km | 1.1e-4 m | 1,800 m |

Mesh and SDF depth agreement: a point on an actor at 0, 40 and 500 km, projected through the SDF path (`vp * actor` in
doubles) and the mesh path (floating origin) both land within 0.1 mm (as distance) of the double-precision depth, and a
surface 1 mm behind is ordered correctly. A source scan in `tests/depth.test.js` fails if any file in `src/engine` or
`src/worlds` has a literal `depthCompare`, `depthClearValue: 1`, `depth24plus` or a sky triangle at z = 1.

Full suite: `node --test --experimental-test-isolation=none tests/*.test.js`: 538 pass, 0 fail, 8 skipped (the skipped
GPU tests need `MERIDIAN_WEBGPU=1`; `tests/wgsl.test.js`, `tests/splat-webgpu.test.js` and
`scripts/lucid-gpu-browser.mjs` were moved to the new convention but not run here).

### Headless render check

Chromium 1243 headless shell, WebGPU on Dawn's SwiftShader adapter (`--enable-unsafe-webgpu --use-vulkan=swiftshader
--use-angle=swiftshader --enable-unsafe-swiftshader`), page opened with `?offscreen` (the app copies GPU pixels to a 2D
canvas). Lavapipe was not reachable from Chromium here: `chrome://gpu` lists it as "Blocklisted - CPU adapters not fully
tested", and `requestAdapter` returned SwiftShader with every flag tried. Without `?offscreen` the page shows "A valid
external Instance reference no longer exists." (the presentation path), as the earlier agent reported.

Before (commit 1eb99f9c) and after (this change only, applied to the same commit), 960 x 600, about 1-2 fps:
`#crumble`, `#london`, `#dragon`, `#moglob?tiles=/tiles/` (street) and `#moglob?tiles=/tiles/&view=aerial`. All five
show the same image (differences are the animation time and the adaptive quality message). No page or validation
errors. Origin stayed at 0 in all five. The first after-capture of `#dragon` lost the caldera rocks and lava floor: the
caldera sky triangle was at a literal z = 1, which is the near plane in reversed Z. It now uses `FAR_Z`, the re-capture
matches, and the source scan checks for this case.

Far from the origin: `#moglob?tiles=/tiles/&view=aerial` with the camera moved to about 30 km east of One Canada Square
(world x 2960 to 3000): see the result in section 4.

## 4. Far capture

Camera at world (2960, 40, 60), target (3000, 2, 0): about 30 km east of One Canada Square, 400 m above the ground
plane, after 60 s of streaming. After the change the origin recentred once, to (3072, 0, 0); before, it stayed at 0.
Both images show the same few Moglob cell buildings at the same screen positions, in fog, with no page or validation
error. The view shows little: there is no terrain yet (step 3), the fog of the aerial view hides most cells at this
range, and few tiles had loaded in software. So this capture shows that a recentre draws the meshes at the right
place; it does not show the jitter fix, which is a sub-pixel effect at this scale (0.1 unit per metre) and is measured
in section 3, not in an image.

## 5. Not verified, and limits

- No hardware GPU and no headset: speed, and the image on a real GPU and in the Quest, are not checked. The XR path was
  changed only in its depth range and through the shared `fieldStage`.
- Shaders that use the world position for patterns (facade hashes `floor(wp.xz)`, fjord and mountain rock noise in
  `gpu-mesh.js`) take the origin-relative position. At a recentre (more than 1024 units from the origin) such patterns
  shift once. Moglob cell tiles use plain colours and are not affected; the London facades are within 350 units of the
  origin. A fix, if needed: give those functions `wp + origin` (float32 is enough for patterns).
- Passes that take world coordinates with the absolute `vp` (water plane, caldera, rooks, fire in the caldera, the
  standalone field programs with no actor) keep their old precision. They are near-origin content of their worlds.
- `src/expedition/` (the Drift port, `#expedition`) has its own pipeline and keeps standard Z with `depth24plus`. It
  shares no depth buffer with the engine passes. Step 9 of the plan (Drift as a planet in the same engine) must move it.
- The origin is horizontal only. A whole planet (ECEF-scale frames) needs `vertical: true` and shaders that do not read
  absolute world y; not done.
- `createFieldRenderer` (`wgsl.js`) now defaults to reversed Z; a caller outside this repository that relied on
  conventional Z must pass `reversedZ: false`.
