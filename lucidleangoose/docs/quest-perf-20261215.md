# Quest 3 performance: half-resolution SDF fields, the native WebGPU XR layer, frame pacing, the headset test (2026-12-15)

Follows [quest3-vr-findings-20261214.md](quest3-vr-findings-20261214.md) (the owner's report: "jank, occasional
platform-juddering weirdness, comically low resolution and poor 10-20fps framerates"),
[quest-profiling-20261214.md](quest-profiling-20261214.md) and [sdf-overdraw-20261215.md](sdf-overdraw-20261215.md).
Owner's order: performance first, then beauty, then ease of use. Target: 72-90 Hz on a Quest 3.

**Nothing in this document ran on a Quest.** Every time below is from SwiftShader WebGPU in headless Chromium on a
shared 4-core VM (load average 8-20 during the runs). The times are relative only: they compare two variants run in
the same page at the same time. They say nothing about the speed on an Adreno 740.

## 1. What changed

| Change | Files | Status |
| --- | --- | --- |
| SDF fields at half resolution with a depth-aware upsample, on the `quest` and phone tiers | `src/engine/field-upsample.js` (new), `src/engine/field-gpu.js` | measured in software (section 2) |
| The WebGPU XR layer (`XRGPUBinding`) is the default wherever the browser has it; the copy path is the fallback, by feature detection; `?xrgpu` deleted | `src/engine/quest-xr.js`, `src/engine/field-gpu.js`, `src/engine/world-xr.js` | ran with a stand-in binding in software; untested on a headset |
| The fixed origin is a setting (Settings, VR: **Stereo motion: Fixed place**), not `?xrorigin=fixed` | `index.html`, `src/xr-ui.js`, `src/engine/world-xr.js` | ran in the XR tour |
| One-tap headset test: `?bench=headset` | `src/bench/headset.js` (new), `src/bench/api.js`, hooks in `world-xr.js`, `setCap` on both presentations | ran end to end on the stand-in session |
| Lean: the half-resolution march stop is conservative | `lean/March.lean` (`half_keeps_visible`) | `lake build` and `npm run verify:lean` pass |
| Bench: switch `halffield` (bench-only), scenario `dragon-quest`, `lucidGoose.bench.setToggle` for scripts | `src/engine/field-gpu.js`, `src/bench/scenarios.json`, `src/bench/api.js`, `scripts/half-field-browser.mjs` (new) | used for section 2 |

Links to the files: https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/field-upsample.js,
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/bench/headset.js,
https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/lean/March.lean.

## 2. SDF fields at half resolution

### 2.1 How it works

The region fields (characters, animals, Squibb, Crumble: the `regionBatch` draws of `field-gpu.js`) are raymarched
per pixel; on the Quest that is the most expensive kind of work for a tiled mobile GPU. On the `quest`, `phone`,
`phone-low` and `ios-phone` tiers (`fieldScale` in `field-upsample.js`) a frame with region fields now does:

1. the scene pass draws the meshes at full resolution and ends (it already ended there for the field depth test of
   2026-12-15, so no new cut);
2. `down`: a half-size depth target gets the **farthest** mesh depth of each 2 x 2 block (reversed Z: `min`);
3. a copy of it is the fields' scene depth (`sceneStop` in `field-shader.js` reads it by half-size pixel);
4. the field pass marches a quarter of the pixels, into a half-size colour target and that depth; the pixel footprint
   (`baseFieldState`, slot 33) is that of the half-size target, so the hit tolerance doubles with the pixel;
5. the scene pass goes on; `up` draws one full-screen triangle: four half-size samples a pixel, bilinear weights; no
   field where the hit weight is under 0.5; else the weighted colour and depth of the hits within 5 % of the
   nearest hit's distance (no mixing across a depth step). The hardware depth test against the full-resolution mesh
   depth cuts the field at every nearer mesh at full resolution, so poles, railings and kerbs in front of a
   character keep full-resolution edges.

No screen-space noise and no frame history: both eyes are upsampled by the same rule, frame by frame, so nothing
shimmers differently between the eyes. With timestamps the three passes are timed apart at no extra cost (the
report's lines "GPU pass before fields", "GPU SDF fields pass", "GPU after fields").

Why the farthest depth: a half-size ray must reach a field surface that is in front of the mesh at ANY of its four
pixels. Its stop is where the ray meets the block's depth; with the farthest depth that stop is at or beyond each
pixel's own stop. Lean: `March.half_keeps_visible` (section 5).

### 2.2 Pixel error and time, half against full (software, relative)

`node scripts/half-field-browser.mjs --dist <scratch build> --frames 8 --scenes dragon,donkey --modes portable,standard`
(Chromium 158.0.8127.88 headless shell, SwiftShader WebGPU, `?tier=quest`, 640 x 400, the player frozen so A and B
are the same pose; A and B interleave in blocks of 3 frames, the first after each flip dropped; n = 8 each).
JSON: [bench/2026-12-15-86b5aacd-halffield-pixels.json](../bench/2026-12-15-86b5aacd-halffield-pixels.json).
Error is in 8-bit levels. "Field pixels" are those that change when the character is hidden; "off" counts pixels
whose summed R+G+B error is over 24 levels.

| Scene, field mode | Field pixels | MAE, field | Off > 24, field | PSNR, field | PSNR, frame | Fields pass B/A | Submission B/A |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Squibb (`#dragon`), portable | 71,215 | 6.26 | 19.7 % | 24.8 dB | 29.4 dB | 0.29 | 0.36 |
| Bramble (`#donkey`), portable | 32,640 | 5.71 | 15.3 % | 23.9 dB | 32.1 dB | 0.21 | 0.27 |
| Squibb, standard | 71,202 | 6.29 | 19.8 % | 24.7 dB | 29.4 dB | 0.30 | 0.37 |
| Bramble, standard | 32,644 | 5.70 | 15.2 % | 23.9 dB | 32.1 dB | 0.28 | 0.39 |

Medians, ms (software): Squibb portable fields 7,442 -> 2,124, submission 8,181 -> 2,933; Bramble portable fields
973 -> 203, submission 1,090 -> 294; Squibb standard fields 8,352 -> 2,505, submission 9,517 -> 3,540; Bramble
standard fields 2,460 -> 687, submission 2,688 -> 1,034.

Read: the field march costs 0.21-0.30 of full resolution (a quarter of the pixels, plus the pass overheads); the
down pass, copy and upsample are inside the submission and leave it at 0.27-0.39. The error is at silhouettes, thin
spikes, teeth and highlights (a picture check: the body reads the same; edges are softer and stepped at 2 x 2
pixels). On the Quest the fields render into each eye at the eye size, so the same factor applies per eye.

### 2.3 Interleaved A/B in the bench harness

`node scripts/bench.mjs --dist <scratch build> --only dragon-quest --ab halffield --frames 16` (the orbit of the
dragon with the quest tier; A full, B half, blocks of 6 frames). Result
([bench/2026-12-15-86b5aacd-halffield-ab.md](../bench/2026-12-15-86b5aacd-halffield-ab.md), 960 x 600 page,
Rendering 0.5, render 480 x 300, 17-25 samples an arm):

| Metric | A full, median (n) | B half, median (n) | B/A |
| --- | --- | --- | --- |
| frame interval | 6,221 ms (20) | 2,495 ms (17) | 0.40 |
| GPU submission | 6,155 ms (25) | 2,464 ms (22) | 0.40 |
| GPU pass before fields | 500 ms (25) | 514 ms (22) | 1.03 |
| draws per frame | 6 | 8 | the down pass and the upsample |

The fields-pass row of that table is not a comparison: the A arm has no fields timestamp of its own (its fields are
in the resumed scene pass); its 5 values are B results that arrived after a flip. Use the submission.

### 2.4 Tried and removed: a full-resolution re-march of edge pixels

To restore full-resolution silhouettes, a version classified each full pixel (some samples hit, some not, or a
depth step) and marched those pixels again at full resolution in the main pass, using a full-size "gate" depth as
the fields' scene depth (the near plane elsewhere, so every other ray stops before its box with no march). Picture:
better (Squibb portable: field MAE 4.42, off 14.6 %, PSNR 27.7 dB against 6.26, 19.7 %, 24.8 dB). Time: the
submission went back to 0.94 of full resolution. With an empty gate (no pixel marched) the extra draw still cost
about 2,800 ms of a 7,000 ms frame: the cost is the full-resolution fragments of the region proxies (many
overlapping boxes per pixel; docs/sdf-overdraw-20261215.md: 61 % of Crumble's fragments miss), not the march. A
fragment that writes `frag_depth` gets no early depth or stencil rejection, so only a different proxy (smaller
screen boxes) or a stencil feature (`depth32float-stencil8` is optional in WebGPU) could make it cheap. Removed;
performance first.

### 2.5 Not verified

- On an Adreno tiled GPU the field pass is now its own pass at a quarter of the pixels, and the down pass, the copy
  and the resumed scene pass are each a tile load and store. The trade (a quarter of the march against two more
  small passes) is not measured on a device. The headset test reports the pass times (section 6).
- The `gpu-lucid.js` fields (Lucid scenes drawn by `layers.drawFields`) march at half resolution only in frames
  that also have region fields; their own resolution is unchanged otherwise.
- The phone tiers get half resolution by the same rule; no phone was used.

## 3. The XR presentation path

- **Default:** `chooseXRPath` (quest-xr.js) picks the `XRGPUBinding` layer when `navigator.xr`, `XRGPUBinding` and an
  `xrCompatible` adapter exist and the GPU path did not fail earlier in this tab; else the copy path (canvas, or the
  buffer path when the compositor refuses the canvas). `field-gpu.js` asks for `xrCompatible: true` whenever the
  browser has the binding. `?xrgpu` is deleted (owner rule, convergence-plan section 3c). A failure on the GPU path is
  kept in `sessionStorage` and the next session in the tab uses the copy path.
- Quest Browser 156 lists WebGPU in WebXR (owner's quote of the release notes; not seen by us).
- **One stereo render, what WebGPU allows today.** WebGPU has no multiview (no `OVR_multiview` equivalent; a
  multiview proposal exists in the GPU for the Web group, not in the spec). The WebXR/WebGPU binding draft (Editor's
  Draft, read at 395bb22) gives a projection layer as a texture array, one layer per view; each view is a separate
  render pass target. So a single draw cannot write both eyes. What would be possible: (a) instanced stereo into one
  double-wide target, with `clip_distances` (an optional WebGPU feature) to cut each instance to its half; (b) both
  eyes in one command buffer and one submission. Neither is done. Both need per-eye copies of every per-view uniform
  buffer in every layer (meshes, fields, water, splats, sky): the engine writes per-view uniforms with
  `queue.writeBuffer`, which takes effect before the submission, so the second eye's writes would overwrite the first
  eye's. That is a change across all layers; it is the next large step after the headset numbers come in.
- **Foveation:** `world-xr.js` sets `fixedFoveation` (default 0.4, `?xrfov=`) on the layer of either path when the
  attribute exists. The binding draft sets it to 0 at creation; whether Quest Browser applies a change on a WebGPU
  layer is not known. The X-menu status line and the report show the value read back.

## 4. Frame pacing

- The XR loop runs on `session.requestAnimationFrame` (unchanged; checked).
- 90 Hz is requested after session start where `supportedFrameRates` lists it, retried once after the first presented
  frame (unchanged; `?xrhz=72|native` stays as a device setting).
- Shorter GPU work per submission: the half-resolution fields cut the longest part of each eye's submission (section
  2). Each eye is already its own submission, and after a submission over 30 ms the stage leaves a short gap before
  the next headset work (`reserveUntil`). Splitting one eye across XR frames was not done: the two eyes would show
  animation one frame apart.
- Eye size: `EYE_CAP` (quest-xr.js, 1100 px longest side, at most 75 % of the viewport) is unchanged by default. The
  headset test measures 1440 as well, so that the owner's report says whether a sharper eye fits the budget
  ("comically low resolution") before the default changes.

## 5. Lean

`lean/March.lean`, section "Half resolution: the block stop is conservative": `Falling` (reversed-Z depth falls
along a ray), `lowest` (the `down` shader's `min` fold), `lowest_le`, `stop_order`, `block_stop_beyond` and
`half_keeps_visible`: a field surface in front of any pixel's mesh lies inside the half-resolution march interval.
The step rule is unchanged (`s = 0.96`, `march_keeps_sign`); the doubled hit tolerance is not used by the sign
argument. Not modelled: the half pixel's ray is the block centre's ray. Lean 4.36.0: `lake build` (26 jobs) and
`npm run verify:lean` pass (2026-12-15; the toolchain was taken from a local copy because release.lean-lang.org is
not reachable from this VM).

## 6. The one-tap headset test

Link (live after the owner's rebuild of app/):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?bench=headset#dragon

1. Open the link in the Quest Browser. A panel says "Headset test".
2. Tap **Start headset test**, put the headset on, look ahead and keep still. The page enters stereo VR by itself.
3. It visits Squibb (`dragon`), Squibb in Docklands (`patrol`) and the London Docklands model (`london`), each at
   the default eye size (1100 px) and at 1440 px: 3 s to settle, then 10 s measured, about 80 s plus loading.
4. It leaves VR by itself. Tap **Copy report** and paste the text into a message.

The report (one header block, one line per step):

    Lucid Goose headset test v1 · <time>
    <user agent>
    Adapter ... · tier quest · scene target ... · SDF portable, half resolution · GPU timestamps on|not available
    XR · 90 Hz of 72/90 · foveation 0.4 · path gpu (XRGPUBinding detected)
    step scene cap eye_px Hz frames dropped xr_ms(p50/p95,max) scene_fps reproj | GPU_ms p50/p95: eye_pair submit before_fields fields after | CPU_ms: encode upload | draws tris/eye

| Column | Meaning |
| --- | --- |
| `cap`, `eye_px` | the eye-size cap asked and the eye size rendered |
| `Hz` | `session.frameRate` (granted rate) |
| `frames`, `dropped` | XR callbacks in the 10 s; callbacks the page missed (an interval of k frame periods counts k - 1) |
| `xr_ms` | XR callback interval median / p95, max |
| `scene_fps`, `reproj` | new stereo pairs a second; frames shown by reprojection |
| `eye_pair` | GPU time from the first eye's start to the second eye's end (timestamps) |
| `submit` | GPU time of one eye's submission |
| `before_fields`, `fields`, `after` | the three passes of an eye with half-resolution fields |
| `encode`, `upload` | CPU encode and submit; the copy path's eye upload (empty on the GPU path) |
| `draws`, `tris/eye` | median draw calls and triangles per eye |

On the stand-in session in this VM (`HEADSET=1 XRGPU=1 node scripts/xr-tour-browser.mjs`, software, 168 px eyes) the
test ran all six steps and reported `path gpu (XRGPUBinding detected)`. The values there are of no use as speeds.

## 7. Checks run here

- `node --test --experimental-test-isolation=none tests/*.test.js`: 905 tests, 897 pass, 0 fail, 8 skipped (new:
  `tests/field-upsample.test.js`, `tests/headset-test.test.js`; `tests/quest-xr.test.js` changed for detection).
- `scripts/half-field-browser.mjs`: section 2.2.
- XR tours (`scripts/xr-tour-browser.mjs`, stand-in session, SwiftShader): `XRGPU=1 XRORIGIN=fixed` (GPU layer by
  detection, comfort setting fixed) and `BUFFER=1` (copy path, buffer readback) both pass: one session, in-headset
  scene selection, mode switch, recovery under GPU stalls and exit. `HEADSET=1 XRGPU=1` reports all 6 steps with
  `path gpu`. The tour had a stale menu distance after #arctic and #sparring were retired (rookstorm is now 4 after
  donkey); fixed in the same commit as the headset test.
- Lean: section 5.

## 8. Not verified

- Everything on a Quest: the real `XRGPUBinding`, its foveation, the cost of the extra passes on Adreno, the granted
  frame rate, comfort, whether 1440 px eyes fit the budget. The headset test is made to answer these in one run.
- The software times are of SwiftShader on a loaded VM; only the B/A ratios of interleaved runs mean anything here.
