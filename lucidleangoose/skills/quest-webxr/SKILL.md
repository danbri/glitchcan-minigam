---
name: quest-webxr
description: Make Lucid Goose (lucidleangoose/) run well on a Quest in WebXR. Covers the XR presentation paths (the XRGPUBinding WebGPU layer, default where detected; the fallback that copies WebGPU eyes to an XRWebGLLayer), the SDF fields at half resolution with a depth-aware upsample on the Quest and phone tiers, the one-tap headset test (?bench=headset), URL options (?xrhz, ?xrfov, ?xr=buffer, ?gputime) and the Stereo motion setting, Meta's Quest numbers with sources, how to measure (X-menu line, performance report, gpu-timing, governor, bench and ?benchab=, OVR Metrics, Perfetto), what WebGPU allows for stereo today, and starter WGSL for Adreno. Also the frame budgets per tier (budgets.js), the frame census and the perf gate (npm run perf:census, perf:gate). Marks each item measured, from docs, or untested. Use it before changing world-xr.js, rook-present.js, xr-gpu-layer.js, quest-xr.js, field-upsample.js, field-gpu.js or headset shaders, or when a headset report comes in.
---

# Quest WebXR for Lucid Goose

Status marks used below:

- **[measured]**: seen in this repository, with the place where it was seen.
- **[docs]**: from a document. The source is given. Not checked on a headset by us.
- **[untested]**: written here, not run on a Quest. Some of it ran in software WebGPU
  in the container; that is said where true.

Related skills: `hz-iwsdk-webxr`, `hz-perfetto-debug`, `hz-immersive-designer` (vendored
Meta skills, `lucidleangoose/skills/third_party/meta-quest/`; read its `PROVENANCE.md`
first: the security review is there, and two commands in them must not be run without
the owner). `container-improver` §5 for WebGPU in software.

## 1. The engine's XR path

Entry: `src/engine/world-xr.js` (`enterWorldXR`). The scene is rendered by the native
WebGPU engine (`src/engine/field-gpu.js`, `fieldStage`). There are three ways to get the
eye images to the headset:

| path | how | URL | status |
|---|---|---|---|
| copy, canvas | eyes rendered by WebGPU to a canvas; `rook-present.js` copies them into an `XRWebGLLayer` with `texSubImage2D` | fallback: no binding, or the binding failed earlier in this tab | [measured] on a Quest 3 by the owner, docs/quest3-vr-findings-20261214.md |
| copy, buffer | same, but the copy goes through a GPU readback buffer | `?xr=buffer` | [measured] in the headless tour (`BUFFER=1 node scripts/xr-tour-browser.mjs`) |
| WebGPU layer | `XRGPUBinding` projection layer; one WGSL pass per eye writes into the layer's texture array; no WebGL, no `texSubImage2D`, no CPU copy | **default where detected** (`navigator.xr`, `XRGPUBinding` and an `xrCompatible` adapter; no URL option since 2026-12-15) | [untested] on a headset; the full path ran in Chromium software WebGPU with a stand-in binding (`XRGPU=1 node scripts/xr-tour-browser.mjs`, 2026-12-14 and 2026-12-15) |

Other parts:

- `rook-xr.js` `eye()` converts the GL projection (clip z -1..1) to the engine's
  reversed-Z WebGPU depth. A WebGPU session gives clip z 0..1, so `xr-gpu-layer.js`
  `engineView()` converts it back first (`quest-xr.js` `glProjection`). [measured] in
  software WebGPU only.
- Deferred stereo: eyes are rendered with an 8% guard band (`rook-present.js`
  `guardView`) and the last image is warped by head rotation every XR frame. The GPU
  layer keeps this model: engine-owned eye textures (front/back), then the warp pass into
  the layer. That is why the scene is not drawn straight into the layer sub-image: the
  field pass, the night lens and Drift City use 2D targets, and the warp needs the last
  image.
- Loop: `session.requestAnimationFrame`, not `window.requestAnimationFrame`. [measured]
  by reading world-xr.js, 2026-12-14. The Meta skill says the window loop freezes or
  runs at the wrong rate in XR [docs].
- Origin: the setting **Stereo motion: Fixed place** (Settings, VR section, `#xr-origin`, kept in
  `localStorage['lucidgoose.xrorigin']`; it was `?xrorigin=fixed` until 2026-12-15) keeps the XR origin fixed in
  stereo (docs/quest-profiling-20261214.md, "The fixed origin").
- SDF fields at half resolution on the `quest` and phone tiers (`src/engine/field-upsample.js`): section 7.
- Eye size: the longest side is at most `EYE_CAP` = 1100 px (quest-xr.js) and at most 75 % of the layer
  viewport, on the canvas and GPU paths (the buffer path: 704 x cap / 1100). The headset test also runs 1440.

### URL options (all in `src/engine/quest-xr.js`, unit tests in `tests/quest-xr.test.js`)

| option | effect | default |
|---|---|---|
| `?xrhz=72|80|90|120` | asks `updateTargetFrameRate(n)` only if `supportedFrameRates` lists n | 90 if listed |
| `?xrhz=native` or `off` | no request; the browser default stays (72 Hz on Quest Browser [docs]) | |
| `?xrfov=0..1` | `fixedFoveation` on the WebGL layer (copy paths) | 0.4 on a headset |
| `?xrfov=off` | foveation 0 | |
| `?xr=buffer` | buffer copy path | canvas copy |
| `?gputime`, `?gputime=split` | GPU timestamps in the report (docs/quest-profiling-20261214.md) | off |

The X-menu status line shows what was granted, for example
`90 Hz of 72/90 · foveation 0.4 · path copy`. The frame-rate request is retried once
after the first presented frame. A failure on the GPU path is kept in
`sessionStorage['lucidgoose.xrgpu.failed']`, so the next session in that tab uses the copy path (a new tab
tries the GPU path again).

**Trade-off [docs + reasoning, untested]:** 90 Hz gives 11.1 ms per frame against
13.9 ms at 72 Hz (hz-perfetto-debug, frame budget table). Our deferred model renders
scene images more slowly than the display rate and reprojects, so a higher display rate
costs warp passes, not scene renders; but if the headset report shows the scene FPS
falling at 90 Hz, try `?xrhz=72`.

## 2. The Quest numbers

Source: Meta's `hz-iwsdk-webxr` skill, meta-quest/agentic-tools commit
603468438a2f3ee9bcd7295373ce2e59c01525ec (vendored here). All [docs].

| item | number | where in the vendored skill |
|---|---|---|
| draw calls, Quest 3 | under 100-120 (Quest 2: 50-80) | SKILL.md, "Draw call budget"; performance-tips.md says "fewer than 100" |
| triangles | under 750K per eye | performance-tips.md checklist |
| texture size | at most 2048x2048, 1024 preferred; KTX2/Basis | performance-tips.md, "Limit resolution" |
| texture memory | under 256 MB total | SKILL.md, "Texture memory limits" |
| frame rate | Quest Browser defaults to 72 Hz; request 90 with `updateTargetFrameRate(90)` after session start | SKILL.md, "72 Hz default" |
| frame budget | 13.9 ms at 72 Hz, 11.1 ms at 90 Hz | performance-tips.md; hz-perfetto-debug SKILL.md |
| foveation | IWSDK 1.2.0 defaults to 1.0; the browser maps values to levels | performance-tips.md, "Fixed Foveated Rendering" |
| multiview | both eyes in one pass where supported (WebGL `OCULUS_multiview`) | performance-tips.md, "Multiview Rendering" |

The engine uses 120 draws, 750K triangles per eye, 256 MB, 2048 as warning limits
(`QUEST` in quest-xr.js). Multiview does not apply to our WebGPU engine: the eyes are
separate passes. The governor's `quest` tier (320 MB) is a guess
(docs/governor-20261214.md); 256 MB from Meta is the better number for textures alone.

**Drawn-triangle budget [measured in software, 2026-12-14]:** the governor's `quest` tier
also has `triangles: 600_000`, a budget of drawn triangles per eye in the main pass
(governor.js `drawController`; 600K leaves a margin under Meta's 750K for p95). Each
rendered eye reports its main-pass triangles; when the 90th percentile is over the
budget, the layers' screen-space error rises (cells and terrain go coarser at distance
first; the gap layer's smaller buildings stay only within `GAP_NEAR / factor` of the
eye). No layer is dropped whole. `?tris=<n>` or `?tris=off` overrides; the page's
performance report shows a "drawn triangles per eye" line with the factor. The quest
tier also has no planar water mirror: the water samples the sky cube, as XR's economy
mode always did. Numbers: docs/draw-calls-20261214.md, section 9.

## 3. How to measure

1. **On the headset, the X menu.** The status line: path, size, Hz granted, foveation,
   scene FPS, XR callbacks per second, reprojections. [measured] in the tours.
2. **The performance report** (`src/engine/gpu-timing.js`, how the owner gets it:
   docs/quest-profiling-20261214.md). New lines, 2026-12-14:
   - `Headset draw calls per eye · median · p95 · max`
   - `Headset triangles per eye · ...` (direct draws only; indirect draws are counted
     but their triangles are not known on the CPU)
   - `Headset over the Quest guide (p95; Meta IWSDK skill, performance-tips.md): draws
     154 > 120 · triangles/eye 900k > 750k` when over.
   The counts come from `src/engine/draw-count.js`, which wraps the render pass encoders
   of one command encoder and reads pipeline topology from `createRenderPipeline`.
   Counted per submission; in stereo one submission is one eye. [measured] in software:
   dragon world, p95 28 draws and 142k triangles per eye (XRGPU tour, 224 px eyes).
   On a Quest: [untested].
3. **GPU time:** `?gputime` (timestamp queries, if the adapter has `timestamp-query`;
   on Quest Browser that is [untested]).
4. **Governor:** docs/governor-20261214.md, tiers and budgets.
5. **Bench harness:** `scripts/bench.mjs`, `bench/`, `?bench=` (docs/bench-20261214.md).
   **Where the draws come from:** `node scripts/draw-breakdown.mjs --only <scenarios>`
   attributes each draw to a world object or pass, main pass and planar reflection apart
   (docs/draw-calls-20261214.md). [measured] in software, 2026-12-14: the flat page draws
   the mesh scene twice (the water mirror); XR renders in economy mode, which has no
   mirror, so the per-eye count is the main pass. `#moglob` main pass p95 after the
   batching of cells, terrain and far trees: 51-55 draws, about 460-545K triangles.
   `#moglob?batch=0` turns the batching off.
   **Chunked batching [measured in software, 2026-12-14]:** `mesh-batch.js` merges per
   spatial chunk (cells: 32 km squares of independent tile subtrees, `CHUNK` in
   moglob-cells.js; terrain: level-8 tiles, `CHUNK_LEVEL` in terrain.js), each chunk
   culled by its bounds and its items by index ranges (`geometry.userData.ranges`, at
   most 2 draws a mesh); a chunk is updated whole, oldest first, under a 2 ms budget, so
   a streamed tile no longer rebuilds a whole layer in one frame; only new vertex and
   instance ranges are uploaded (`userData.partial`). The gap layer is culled per 500 m
   square. Main pass p95 61-74 draws per eye with the gap layer in; flat-page vertices
   -7 to -18 %; the flat page's planar mirror draws the chunks too (median 94-115 draws
   both passes). Before section 9 of that doc the quest tier's aerial bench view was over
   the 750K-triangle guide (about 1.3 M triangles per eye p95 in software); the drawn
   budget above now holds the main pass near 600K (section 9 has the settled views).
   On the flat page the planar mirror is cut to the water in view (`mirror-portal.js`:
   the reflected frustum narrowed to the screen box of the visible water, and each mesh
   and gap square tested against a 32 x 32 mask of it; no pass at all when no water is
   in view). `?mirror=full` (no cut) and `?mirror=off` (sky cube) are for A/B checks.
   A change of a coarse terrain patch now updates only the chunks under it
   (`batchCovers`), not every changed chunk (`node scripts/terrain-batch-bench.mjs`).
   Images before and after: no difference above run-to-run noise. Why the
   proved tile rule still holds with chunks of different frames, the test on the Lean
   tile vectors, and the size choice: docs/draw-calls-20261214.md, section 8. Batch cost
   in Node: `node scripts/batch-bench.mjs [chunk m] [budget ms]`. On a Quest: [untested]
   whether a chunk update (a few ms in Node) drops a frame while flying.
6. **Remote tools [docs]:** `chrome://inspect` from a desktop Chrome over USB; OVR
   Metrics Tool (GPU and CPU level, FPS, foveation level on the headset); Perfetto
   traces (the `hz-perfetto-debug` skill). Do not run `metavr` or `npx` commands from
   the Meta skills without the owner (PROVENANCE.md).

7. **Bench frame minimum and A/B [measured in software, 2026-12-15]:** a scenario holds
   until it has `?benchframes=` frames (`scripts/bench.mjs --frames`, default 30), capped
   by `?benchcap=` seconds; fewer frames show `TOO FEW FRAMES` and no times. A fixed
   hold gave 0-3 frames at load average 15-30 and every cost of the morning was noise.
   Load average here reached 28 on 4 cores from other sessions: one baseline of six
   scenarios, both variants, took about 70 minutes. `?benchab=<switch>` interleaves A
   and B of a bench-only runtime switch (`src/engine/ab-toggles.js`) in one page.
   **Owner rule, 2026-12-15:** no old/new runtime switches in the app ("crumble=old
   switch ... more and more hardcoded cruft"). Compare two builds (two commits, run at
   the same time so they share the load), or a switch only the bench sets; when the new
   path works, delete the old one. docs/bench-20261214.md, section 7.
8. **SDF field overdraw [measured in software, 2026-12-15]:** count before guessing.
   `node scripts/sdf-overdraw-browser.mjs` turns on per-region counters
   (`stage.fieldOptions.profile`, never in the UI): fragments invoked, rays that enter
   the box behind the scene depth, misses, hits, steps. Findings: a field that writes
   `frag_depth` gets no early depth test (WGSL has no conservative depth), so a
   character behind a building marched every fragment and lost them all at the depth
   test (Crumble at 80 m: 20,248 fragments, 116,525 steps, 0 kept). The region fields
   now test the scene depth in the shader (a copy of the depth after the mesh pass):
   fields pass 369 -> 64 ms there, pictures identical (0 differing pixels, both field
   modes). Visible characters gain nothing: their cost is misses inside overlapping
   region boxes (Crumble near: 61 % of 79,265 fragments miss), and oriented boxes for
   ellipsoid compounds cut the mean projected box area by under 1 % (not shipped). The
   depth copy ends the scene pass before the fields: on a tiled GPU (Quest, phones)
   that is one more store and load of colour and depth, [untested] on a device.
   Front-to-back sorting does nothing while the depth test is late.
   docs/sdf-overdraw-20261215.md.
9. **Near plane near the ground:** a view's near of 0.5 units (5 m) with the eye 2.4 m
   over a quay cut the pavement away on a phone and showed the water under the quay as a
   band of sky (the cab rank deep link). `globe-camera.js groundNear` keeps near under a
   quarter of the eye's clearance; `node scripts/near-ground-browser.mjs` checks that
   pose in full and Lite. A band of the wrong surface with a straight edge across the
   screen is the near plane: check `camera.near` against the eye's height first.

Headless checks in this container:

    npx vite build --outDir /tmp/.../dist     # never rebuild or commit app/ for this
    BUFFER=1 node scripts/xr-tour-browser.mjs
    XRGPU=1 CHROMIUM=<wrapper with --use-webgpu-adapter=swiftshader> node scripts/xr-tour-browser.mjs
    node --test --experimental-test-isolation=none tests/quest-xr.test.js tests/draw-count.test.js tests/xr-gpu-layer.test.js

## 4. WebGPU in WebXR: status and plan

- Quest Browser 156.0 (13 November 2026) lists WebGPU in WebXR (`XRGPUBinding`) in its
  release notes, as quoted by the owner. [docs, not seen by us]
- The specification is the WebXR/WebGPU Binding Editor's Draft,
  https://immersive-web.github.io/WebXR-WebGPU-Binding/ (source:
  https://github.com/immersive-web/WebXR-WebGPU-Binding, read at commit 395bb22,
  2026-08-12). It is **unstable**. What our code uses from it:
  - `requestSession(..., { optionalFeatures: ['webgpu'] })`; a WebGPU session cannot
    use `XRWebGLLayer` and must use `updateRenderState({ layers })`.
  - Adapter requested with `xrCompatible: true` (field-gpu.js does this whenever `navigator.xr` and
    `XRGPUBinding` exist, quest-xr.js `wantsXRAdapter`); otherwise `new XRGPUBinding` throws.
  - `binding.createProjectionLayer({ colorFormat, scaleFactor })` gives a texture array,
    one layer per view; `binding.getViewSubImage(layer, view)` gives `colorTexture`,
    `viewport` and `getViewDescriptor()`.
  - `getPreferredColorFormat()`; colour formats rgba8unorm, bgra8unorm, rgba16float.
  - Projection matrices with clip z 0..1.
  Parts that may change: the feature name, `scaleFactor` and
  `nativeProjectionScaleFactor`, the format list, motion vectors and space warp,
  `enabledFeatures`, and foveation. The draft sets `fixedFoveation` to 0 at creation;
  an open pull request adds render-target foveation to XRGPUBinding. world-xr.js sets
  `fixedFoveation` on the GPU layer as on the WebGL layer when the attribute exists; the
  browser may ignore it. The status line shows the value read back.
- Since 2026-12-15 the GPU path is the default wherever the binding is detected; `?xrgpu`
  is deleted (owner rule: no legacy switches). Any failure falls back to the copy path when the
  session allows it (a session that granted `webgpu` cannot fall back to a WebGL layer; then the
  session ends with an error and the failure is remembered). Code:
  `src/engine/xr-gpu-layer.js` (`openPresentation`, `createGPUPresentation`),
  `quest-xr.js` (`chooseXRPath`, `sessionUsesWebGPU`), tests in
  `tests/xr-gpu-layer.test.js`.

## 5. Starter WGSL for Adreno

All **[untested]** on a Quest. The four blocks compile together with no messages in
Chromium software WebGPU (SwiftShader), checked 2026-12-14; they are not used in any engine
pipeline yet. They follow the engine's WGSL style (field-shader.js).
Reasons are from Adreno and Meta guidance [docs]: tiled GPUs pay for `discard` and
alpha test (early depth is lost for the draw), for extra passes (each pass is a tile
load and store), and for long dependent texture chains. Note: the field raymarcher
itself uses `discard` on a miss (field-shader.js, `traceInterval` callers); measure
before you change it.

Cheap exponential fog (one `exp2`, no texture):

```wgsl
// density: about 1/visibility in metres. colour: linear RGB.
fn fogged(colour: vec3f, fog: vec3f, dist: f32, density: f32) -> vec3f {
  let f = exp2(-density * dist * 1.4427);   // = exp(-density*dist)
  return mix(fog, colour, clamp(f, 0., 1.));
}
```

Distance fade without discard (use with a blended pipeline, or fade to fog on an
opaque pipeline so no blending is needed):

```wgsl
// 1 near, 0 at far; start and end in metres.
fn distanceFade(dist: f32, start: f32, end: f32) -> f32 {
  return 1. - smoothstep(start, end, dist);
}
// Opaque variant: fade into the fog colour, keeps early depth.
// out.colour = vec4f(mix(fogColour, lit, distanceFade(d, 80., 120.)), 1.);
```

Single-pass lighting (one sun, sky ambient, cheap specular, all in the main pass):

```wgsl
fn lit(albedo: vec3f, n: vec3f, v: vec3f, sun: vec3f, sunColour: vec3f,
       sky: vec3f, ground: vec3f) -> vec3f {
  let ndl = max(dot(n, sun), 0.);
  let hemi = mix(ground, sky, n.y * .5 + .5);          // ambient, no probe
  let h = normalize(sun + v);
  let spec = pow(max(dot(n, h), 0.), 32.) * ndl * .25;  // Blinn-Phong
  return albedo * (hemi + sunColour * ndl) + sunColour * spec;
}
```

Dithered LOD fade. This needs a per-pixel cut. On the copy paths and in opaque passes
the best choice is no cut at all: cross-fade the two LODs into the fog colour, or swap
at a distance where the change is under a pixel. If a cut is necessary, a dither
`discard` is the only option in an opaque pass; keep it to the short fade window and
to small objects. Alpha-to-coverage needs MSAA, which the engine does not use.

```wgsl
// Interleaved gradient noise (Jimenez 2014), stable per pixel.
fn ign(p: vec2f) -> f32 {
  return fract(52.9829189 * fract(dot(p, vec2f(.06711056, .00583715))));
}
// fade: 1 = fully this LOD, 0 = gone. Call only while 0 < fade < 1.
fn lodVisible(fragCoord: vec2f, fade: f32) -> bool {
  return fade > ign(fragCoord.xy);
}
// In the fragment: if (!lodVisible(in.position.xy, fade)) { discard; }
// Use the complementary test (1-fade) on the other LOD so the two fill the pixel.
```

## 7. Half-resolution fields, the headset test, stereo in WebGPU (2026-12-15)

Full write-up and numbers: docs/quest-perf-20261215.md.

**Half-resolution SDF fields [measured in software, 2026-12-15].** On the `quest`, `phone`, `phone-low` and
`ios-phone` tiers (`field-upsample.js` `fieldScale`) the region fields march into a half-size target and one
full-screen pass upsamples them: four samples, bilinear weights, no field under 0.5 hit weight, only hits within 5 %
of the nearest hit's distance mixed; the full-resolution mesh depth (the attachment) cuts the field at nearer meshes.
The half-size scene depth is the FARTHEST mesh of each 2 x 2 block (reversed Z: `min`), so no visible field surface
is cut away (Lean `March.half_keeps_visible`). The pixel footprint (state slot 33) is the half target's. Software
A/B, `?tier=quest`, 640 x 400, same frozen pose: fields pass 0.21-0.30 of full, submission 0.27-0.39; field-pixel
error MAE 5.7-6.3 levels, PSNR 23.9-24.8 dB (frame 29.4-32.1 dB), the error at silhouettes and thin spikes.
Lessons:
- Measure the picture and the time in ONE page with the player frozen: `scripts/half-field-browser.mjs` flips the
  bench switch `halffield` between frozen frames (`lucidGoose.bench.setToggle`). Two builds at different times
  differ by 30-40 % from load alone.
- A full-resolution re-march of the edge pixels (gate depth = near plane off the edges, so other rays stop before
  their box) gave a better picture (PSNR 27.7 dB) but cost back almost all the gain (submission 0.94 of full). An
  empty gate still cost 2.8 of 7 s: the cost is the full-resolution fragments of the overlapping region proxies,
  not the march. A shader that writes `frag_depth` gets no early depth or stencil rejection. Removed.
- When you test a shader that leaves a binding unused, `layout: 'auto'` drops the binding and the bind group fails
  validation: the frame is not submitted and the canvas keeps the LAST picture. A "the character vanished" result
  can be a stale frame. Keep every binding statically used, and check for uncaptured errors.
- With timestamps on, the half-resolution frame times its three passes apart for free (`timing.apart`).

**The one-tap headset test [ran on the stand-in session only].**
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?bench=headset#dragon (live after the owner's rebuild
of app/). Tap **Start headset test**, put the headset on, keep still; about 80 s plus loading; it leaves VR by itself;
tap **Copy report** and paste it. Tour (`src/bench/headset.js` `TOUR`): `dragon`, `patrol`, `london`, each at eye cap
1100 and 1440 px, 3 s settle and 10 s measured. One line a step: scene, cap, eye size, granted Hz, XR callbacks,
dropped callbacks, callback interval p50/p95/max, scene FPS, reprojections, GPU eye pair / submission / pass before
fields / fields / after (median/p95), CPU encode and upload, draws and triangles per eye. Column meanings:
docs/quest-perf-20261215.md, section 6. Hooks: `player.xrProbe` (frame, end), `xr.visitId`, `xr.setEyeCap`
(world-xr.js), `setCap` on both presentations. Check here: `HEADSET=1 XRGPU=1 node scripts/xr-tour-browser.mjs`
(with `SITE_ROOT` and a `CHROMIUM` wrapper that adds `--use-webgpu-adapter=swiftshader`).
How to read a report: if `fields` is a large share of `submit`, the fields are the cost; if `before_fields` is,
the meshes; if `dropped` is high while `eye_pair` is under the frame period, the CPU or the compositor is late,
not our GPU work; compare the 1440 rows with the 1100 rows before raising `EYE_CAP`.

**Stereo in WebGPU, what the specs allow [docs, 2026-12-15].** No multiview in WebGPU; the binding draft gives one
texture-array layer per view, each its own render pass target. Instanced stereo into a double-wide target with the
optional `clip-distances` feature, or both eyes in one submission, would both need per-eye copies of every per-view
uniform buffer: per-view uniforms are written with `queue.writeBuffer`, which lands before the submission, so one
command buffer for both eyes would draw both with the second eye's uniforms. Not done.

**Owner rules met here:** no old/new switches (`?xrgpu`, `?xrorigin` deleted; the comfort option is a stored
setting); the A/B switch `halffield` is bench-only.

## 8. VR in every view, and comfort in stereo (2026-12-15) [untested on a headset]

Record and route table: docs/xr-everywhere-20261215.md. Owner: "Make sure all views have webxr vr switch to try."

- **One control.** The toolbar's `#world-xr` (`src/xr-ui.js`); its states in `src/engine/xr-control.js` `vrButton`
  (tests `tests/xr-control.test.js`). Hidden only with no `navigator.xr` (the "i" panel says why); shown and
  disabled, with the reason as title, when `isSessionSupported('immersive-vr')` is false. Pages that cover the
  toolbar (the multiverse map, the Lucid gallery, the node studio) carry a copy (`addVRButton`, `[data-vr]`), kept in
  step by `refresh()`; a tap closes the page (`overlay.leave()` in main.js) and shows the scene behind it.
- **VR with no scene** (the `#multiverse` link opened directly): `enterWorldXR` requests the session inside the tap,
  then `ui.openWorld()` loads `#dragon`, with the headset's scene list open. The path comes from `wantsXRAdapter()`
  when there is no stage yet. Never put an `await` before `requestSession` in that path: the tap's activation ends.
- **Comfort in stereo** (`world-xr.js`, numbers `COMFORT` in xr-control.js): right stick = snap turns and zoom steps
  with a blink in both origin settings; left stick = smooth move with a vignette (both presentation paths:
  `setVignette`) in "Follow", steps in "Fixed place"; scene camera motion (flights, tour stops, follow cameras) is
  never shown as motion in stereo: `comfortFade` fades to the camera's new place when it has settled 250 ms, or every
  2 s while it keeps moving (re-centred with its scale, `align`). `xr.blink()` (the shared flight system's cut) does
  the fade at once. Auto-rotation pauses in stereo. The stationary screen is unchanged.
- **Route check:** `SITE_ROOT=<dist> [STEREO=1] node scripts/xr-everywhere-browser.mjs` (emulated WebXR, every route,
  enter, a few XR frames, sticks, exit; then no-WebXR and no-immersive-vr pages). It defaults to the WebGPU layer
  path: in the container's Chromium 1243 the copy path's WebGL context and WebGPU device are lost together at the
  first XR frame (so `xr-tour-browser.mjs` fails too); `COPY=1` runs it anyway. Load averages of 20-40 here made
  one route take 1-4 minutes.

## 9. Budgets, the frame census and the gate (2026-12-16)

- **One budgets file:** `src/engine/budgets.js` (quest per eye, phone, desktop). The governor's quest memory total
  and drawn-triangle budget come from it, `gpu-world.js` reads `planarMirror`, and the bench checks it. Change a
  budget there, never in a second place. Known excesses go in `KNOWN_OVER` with a ceiling and a reason: the gate
  lets them stay but not grow.
- **The census:** `npm run perf:census` (`scripts/bench.mjs --census`, helper `scripts/bench-census.mjs`) counts
  every pass, draw, triangle, full-screen draw, upload, readback and live GPU byte through an init script that wraps
  the WebGPU prototypes, plus the field march counters from `lucidGoose.bench.census()`, plus CDP CPU and heap
  sampling mapped through source maps to systems. **Counts are exact and the same on a Quest; times are software
  and relative only.** `npm run perf:gate` runs the gate scenarios at the quest tier and exits 1 on a regression.
  Record: docs/performance-audit-20261215.md; raw results docs/perf-census-20261216/.
- **Street census** (2026-12-16, docs/street-budget-20261216.md). Wait for the stream to settle and check
  all six cell indexes. The baseline drew 783K triangles. The governor now scales the street layers.
  In the integrated run the median was 568K. One frame reached 761K with 191K in the sun shadow map.
  The gate uses medians. Inspect `gpu.peak_triangle_pass_list` for passes in the most expensive frame by
  triangle count. `gpu.pass_list` and `gpu.uploads_kb` describe the frame at the median draw count.
  Never add separate maxima. The median upload was 944 KiB and the allocation profile sampled 6.8 MiB
  per frame, 60% in anatomy. For headset timing, test on the device.
- **Street instances** (2026-12-16, docs/docklands-uploads-20261216.md). Test the exact frustum of each eye.
  Reuse packed data only for an unchanged source at the same offset. A turn can keep the count and replace every
  instance. Check each changed tile against the batch log and invalidate the whole cache after log rollover.
  A finite `mesh.userData.maxDistance()` also culls small batches. Its result can change with the eye still.
- **A second camera is a second scene.** The phone tiers drew the planar water mirror: +44 draws and +574K
  triangles, 1.18M a frame in a street view. Now `planarMirror` is false on the quest and phone tiers. Before adding
  any pass that draws the meshes again (mirror, shadow cascade, probe), count it with the census.
- **Shadow maps are fixed-size:** count them in texels (`shadow_mtexels`, 1 M at quest), not as passes over the
  view; at the census's small view a 1024 x 1024 map looked like 7 view passes.
- **Full-screen field meshes:** `gpu-lucid.js` draws each visible Lucid field mesh as a full-screen triangle at full
  resolution (box test, then discard). The census counts them (`screen_draws`, `screen_px`, budget 6 view areas).
  No census view had one; a view with Titan shuttles in sight would.
- **The field profile covers the region batches only** (`stage.fieldProfile()`); fields drawn by gpu-lucid.js are
  not in it. Field counters read 0 until a profile frame is read back: the runner waits for a new reading.
- **The governor's drawn-triangle scale is read only by terrain.js and moglob-cells.js.** Titan's stream uses
  `sseScale` only; Titan does not answer the triangle budget (599K today).
- **Allocations in hot loops show up as GC.** The anatomy's per-substep arrays were 2 MB of 2.4 MB a frame in
  `#loris`; scratch objects removed them with bit-identical trajectories (hash 600 steps before and after).
- **Per-frame allocation in the mesh pass (2026-12-16, docs/performance-audit-20261215.md section 10).** Measure
  per function with a CDP sampling heap profile at a 2 KB interval over 12 settled frames, twice (the first run reads
  high); a 16 KB interval over 4 frames only ranks files. What it found and the fixes, each with the same pixels:
  - A loop over tens of thousands of instances that writes a three.js `Sphere` or `Vector3` per item allocated
    2-3 MB a frame (gpu-mesh.js `instances`): test with numbers read from the planes (fa7c2ab `inView`, the same
    arithmetic as `Frustum.intersectsSphere`, so the same answers). Likely cause: the fields hold
    boxed doubles, a new heap number per write; not proven (the in-page micro-test cannot tell an interpreter's own
    boxing from the field's). Treat any per-item write to a three.js object in a hot loop as an allocation.
  - Closures made inside a per-object callback (`enqueue` inside `traverseVisible`), a queue object per draw, a
    `subarray` per draw, an array per call in a helper (`rebaseMatrix`'s `[x, y, z]`), a string key per draw
    (`pipeline`): hoist the functions, pool the entries, copy numbers. Each is small; together they were the rest.
  - The same for a per-instance distance test: `Sphere.applyMatrix4` + `distanceTo` per instance cost 100-160 KB a
    frame in cw-street; inline the matrix product and the square root (the same answers).
  - Tile decoding that makes an object per box (`decodeCompact`'s `{E, N, ground, ...}`) cost 48 MB for 250 tiles
    (243,645 boxes) while streaming; writing straight into the instance matrices cost 0.24 MB, bit-identical.
  - A world helper read each frame that builds arrays (`waterAreas` for the underwater test): give the per-frame
    reader its own test without arrays; keep the array form for the rare caller.
- **Culled instance sets with a margin: tried, not landed.** Packing a street batch in a frustum widened by 25 % and
  keeping the set while it holds the exact frustum cut the street batch uploads to 2-5 frames in 12, for +2-3 %
  triangles. It was dropped for the ordered-index rows and dense reuse that landed at the same time (02a7436b,
  a9ae87c0): one fix per problem. Record: docs/performance-audit-20261215.md section 10.
- **Tiny characters need not be simulated.** Crumble's anatomy and soft layers are not stepped below 8 view pixels
  (crumble.js `STILL_BELOW`; he still moves along his route). The size is in view pixels, so a headset's tall eye
  keeps him animated at distances where the census's 300-pixel view does not.
- **This VM:** load averages of 30-80 from other sessions' browsers make one census scenario take 5-25 minutes and
  page loads pass 30 s (the census waits 300 s). Commit each result table when it lands.

## 6. What is not verified (2026-12-14)

- Nothing in this skill ran on a Quest after the owner's 14 December report. Not
  verified: the real `XRGPUBinding`, which frame rates Quest Browser grants, the visible effect
  and cost of foveation 0.4, timestamp queries on Quest Browser, comfort at 90 Hz.
- The draw and triangle counts were measured only in software WebGPU.
- The WGSL snippets compile, but no engine pipeline uses them; their cost on Adreno is not measured.

Live pages (after app/ is rebuilt by the owner's build, not by this work):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon (the path is chosen by detection),
72 Hz: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?xrhz=72#dragon, and the one-tap headset test:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?bench=headset#dragon (section 7).

## Peak geometry check · 16 December 2026

For a sunlit Moglob street use the [eight-frame census](../../docs/street-budget-20261216.md#count-the-peak-casters)
with `--refresh-shadow`. Read `gpu.peak_triangle_pass_list` and `gpu.peak_shadow_casters` together.
The median-draw frame can have no sun pass. A sector count from the scene cannot replace submitted ranges.
Check the peak as well as the median and keep a run with the ordinary refresh schedule. The upload labels
can aggregate several buffers. Check queue calls as well as bytes on a moving camera.

Use `--trace-instances 'compact boxes'` to compare actual buffers on successive frames. Check
`gpu.instance_frames` for source counts, matrix versions and byte ranges, including empty writes.
The [Docklands run](../../docs/docklands-uploads-20261216.md#reuse-slots-in-the-full-street) has an
example. Reordering can help opaque, interchangeable instances, at the cost of more queue calls.
Keep blend order, distinct material groups and a test for tile removal and replacement. Use
`MOGLOB_DIR` and `LONDAT_DIR` for real road and terrain tests. Check for skips in the result.

When a moving camera changes the visible prefix, check equal-depth surfaces before changing
draw order. For large static sets with distinct tints, `mesh.userData.staticInstances` keeps the
source rows and streams ordered indices. Price the full table on first use and the vertex fetch
on device. Run `node scripts/check-instance-rows.mjs` for both colour and shadow depth.
For SDFs, add `--trace-fields` to a census and use `node scripts/bench.mjs --table FILE.json`
to see each buffer's first, changed and identical rows. The comparison is between CPU writes.
A GPU solver can change the stored value. See the [street trace](../../docs/docklands-uploads-20261216.md#ordered-fittings-and-sparse-poses).

## Crowd instances culled per view · 16 December 2026

- The far and dot people (`src/engine/characters/body.js`) had `frustumCulled = false` and no instance cull, so
  every far person was drawn, also behind the eye (804 triangles each; about 236K of 741K in the cw-street main
  pass). They now set `userData.cullInstances = 'always'`, and `src/engine/gpu-mesh.js` culls the instances to each
  view (main, mirror, each XR eye). The shadow pass keeps its light-box cull.
- cw-street, quest tier, all passes (main pass): 571,366 (526,682) at drawn scale 2.14 before; 501,497 (456,083) at
  scale 1.1 after. The governor spends the room on finer terrain and cells. moglob-aerial: no change (512K, few people).
- `src/worlds/titan-city-stream.js` divides its detail and near radii by `sseScale × drawScale`. titan-market-day
  runs at scale 1 today, so this has no effect yet.
- The census's per-layer triangle column is an upper bound. Hiding one layer and comparing live frames does not
  measure that layer: live frames differ by up to 200K. Compare paused frames.
- The gate fails on master 7ba4c43 without this change: moglob-aerial uploads 1,111 KB over the 1,100 KB
  `KNOWN_OVER` ceiling (street batch buffers, 2 MB and 480 KB writes). Records: `docs/perf-census-20261216/`
  (`2026-12-16-7ba4c436-gate.md`, `2026-12-16-b45c4324-aerial-gate.md`, `2026-12-16-48ad14d8-gate.md`).

### Find short runs of large texture writes

Use `--samples --frames 24` with the aerial gate. Inspect
`gpu.upload_frames[].texture_bytes` as well as the buffer labels. A four-frame
sample can miss a flying actor's shadow. Check the dimensions and the number of
channels against the actual masks. For a black contact shadow use
`coverageShadow(bytes, width, height)` in `src/engine/coverage.js`. The red
channel holds opacity. The coverage marker distinguishes it from ordinary
red data. Three uses immutable storage in WebGL2, where the old unsized
`AlphaFormat` fails. Verify both renderers with
`MERIDIAN_WEBGPU=1 CHROMIUM=/usr/bin/chromium node --test tests/batch-render.test.js`
and `CHROMIUM=/usr/bin/chromium node scripts/check-alpha-format.mjs`.
See [the paired shadow test](../../docs/docklands-uploads-20261216.md#one-channel-for-the-two-contact-shadows).

### Streamed building geometry

Use `--samples --frames 24 --trace-geometry 'Moglob cells'` with the aerial
gate. A label can cover several vertex and index buffers. Compare the bytes
at each binding with the batch's used rows and the buffer's capacity.
`geometry_trace.largest` includes the settle period after setup and can
include frames during polling. `gpu.geometry_frames` covers the measured
frames. Count each write once. A null previous binding means first seen.
Use [the five changes of buffer](../../docs/mesh-growth-20261216.md#five-observed-changes-of-buffer)
to check any attempt to keep the old prefix. Keep both passes, holes,
compaction and re-entry after an expired change log in the recording test.

Compare `geometry_trace.largest_copies` with CPU writes separately. At a
growth event the old buffer ID must match the copy source, and copied
bytes plus vertex uploads must cover the used span. A copy uses GPU
bandwidth and a command submission. Do not claim a frame time saving from
fewer CPU uploads. WebGL2 manages separate attribute arrays. Check their
pixels on append and hole reuse, including two edits between draws.
See [the readback test](../../docs/mesh-growth-20261216.md#reuse-the-unchanged-rows).

### Count the walkers behind the allocation profile

Use `--trace-anatomy` in a street census with profiling on. Inspect
`anatomy_frames` in `gpu`, `cpu` and `alloc` separately. The three sets of
frames are consecutive samples at different times. The field count and
world physics list do not count the people running the anatomy solver.
`assigned` counts walkers with a solver. `active` counts those whose step
counter advanced since the previous presented frame. `steps` sums their
ticks. `unseen` counts new, returning or reset solvers with no comparable
previous counter. A zero here is important for comparing steady walks.
`crumble_steps` tracks the patrol separately. Null denotes no comparison.
The probe does not include every animal or roof actor. Leave it off for
normal gates. Its extra scan of the people list has a small CPU cost.
