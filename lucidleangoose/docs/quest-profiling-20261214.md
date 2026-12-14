# Quest profiling and the fixed XR origin (2026-12-14)

Follows `quest3-vr-findings-20261214.md` (items 1 and 2 of its option list) and
`owner-notes-moglob-headset-20261214.md`. Two changes. Both are safe to ship: the default rendering is unchanged.

1. Frame timing. GPU timestamps (where the adapter has `timestamp-query`) and CPU timings for the headset path, in
   **Settings → Copy performance report** and on the headset scene menu.
2. A comfort option, `?xrorigin=fixed`. In stereo, the world does not move around the user while the scene camera
   animates. The user moves only on explicit input, with a dark blink in place of continuous motion.

Nothing here was measured on a Quest. All numbers below that come from this VM are from software WebGPU
(SwiftShader) and are useless as speeds. They only show that the code runs.

## How the owner collects the numbers on the Quest 3

1. In the Quest Browser, open one of:
   - https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon (default: timestamps if available)
   - https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?gputime=split#dragon (also times the SDF
     field draws alone; see "Split passes")
   - https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?xrorigin=fixed#dragon (the comfort option)
   - https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?xrorigin=fixed&gputime=split#dragon (both)

   The query goes before the `#`. Other scenes: replace `#dragon` with `#patrol` (Squibb in Docklands),
   `#london`, `#donkey`, `#fox`, `#gull`.
2. Tap **VR** in the bottom bar (the glasses icon).
3. In the headset, press **Y** (left controller) to change between Screen and Stereo. The dragon opens in Screen.
   Stereo is the mode with the judder problem, so test Stereo for 20–30 seconds.
4. Press **X** (left controller) to open the scene menu. When there are numbers, a line under the buttons shows
   them, for example `GPU 18.4 / p95 26.0 ms · SDF 12.1 · upload 1.20`. The line is a snapshot from the moment the
   menu opened. Close and open the menu again to refresh it. Press X again to close.
5. Leave VR (Meta button, then exit, or take the headset off and back on if the browser ends the session).
6. In the page, tap **Settings** (the `1×` button with the sliders icon), then **Copy performance report**. Paste
   the text into a message. If the clipboard is refused, the report shows in a text box: select it and copy.

Do this for 3–4 scenes. One report covers the last headset session only (the headset numbers reset at each Enter
VR). Collect the report after each scene, or change scenes inside VR with the X menu and collect once.

## What the report contains

The new lines start after the headset status line. Example (from this VM, software GPU, so the values have no
meaning):

```
Frame timing · GPU timestamps on
Headset GPU submission · median 761.1 · p95 3970.5 · max 3970.5 ms (last 9) · over 11.1 ms: 9/9 · over 13.9 ms: 8/9
Headset GPU frame, all eyes · median 1153.5 · p95 3970.5 · max 3970.5 ms (last 7) · over 11.1 ms: 7/7 · over 13.9 ms: 7/7
Headset GPU scene pass · median 761.1 · p95 3963.5 · max 3963.5 ms (last 9)
Headset CPU encode and submit · median 0.70 · p95 500.5 · max 500.5 ms (last 9)
Headset CPU submit to GPU done · median 762.7 · p95 5265.0 · max 5265.0 ms (last 9) · over 11.1 ms: 9/9 · over 13.9 ms: 9/9
Headset CPU eye upload (texSubImage2D) · median 0.40 · p95 1.60 · max 1.60 ms (last 9)
Headset CPU pair upload · median 0.40 · p95 1.60 · max 1.60 ms (last 7)
Headset CPU buffer map wait · median 1156.7 · p95 5266.2 · max 5266.2 ms (last 7)
```

Each line gives the median, the 95th percentile (p95) and the maximum of the last 300 samples (fewer if fewer
exist). "Page" lines are the same measurements for the flat page view. "over 11.1 ms: a/b" counts samples above
one frame at 90 Hz; "over 13.9 ms" counts samples above one frame at 72 Hz; b is the count since the start.

| Line | What it measures | How to read it |
| --- | --- | --- |
| `Frame timing · GPU timestamps on` | The device has `timestamp-query`. `not available ... CPU numbers only` means it has not; then all `GPU` lines are absent. | If the Quest says "not available", the GPU lines cannot be had in that browser; use the CPU lines. |
| `GPU submission` | GPU time from the start to the end of one scene submission (one eye in stereo, the panel image in Screen). It includes the preparation compute passes, the water reflection pass, the scene pass and the night lens. | This is the number for the compositor question. A single submission well above 11–14 ms can delay the Meta compositor, which shares the GPU. Look at p95, max and the "over 13.9 ms" count. |
| `GPU frame, all eyes` | From the start of the first eye's submission to the end of the last eye's submission for one headset frame. In Screen mode it is the one panel image. | The real cost of one stereo pair. 13.9 ms is the budget for 72 Hz; 11.1 ms for 90 Hz. |
| `GPU scene pass` | The main render pass only: sky, meshes, splats, water, SDF fields and effects. | Submission minus scene pass is the preparation and post work. |
| `GPU pass before fields` / `GPU SDF fields pass` / `GPU after fields` | Only with `?gputime=split`. The scene pass cut in three: everything opaque before the fields; the raymarched SDF fields (Squibb, Bramble, the fox, the gulls, Lucid fields); then water, transparent meshes, splats and effects. | Tells whether the raymarch is the cost. |
| `CPU encode and submit` | Main-thread time for one `stage.render` call: scene graph update, command encoding and `queue.submit`. | High values mean the CPU, not the GPU, is late. |
| `CPU submit to GPU done` | Wall time from `queue.submit` to `onSubmittedWorkDone`. Present with or without timestamps. | Includes waiting behind other GPU work. With no timestamps, this is the best GPU estimate. |
| `CPU eye upload (texSubImage2D)` | Main-thread time of the one call that copies an eye image from WebGPU into the WebGL texture (canvas path) or uploads the mapped bytes (buffer path). | The cost of the copy between the APIs as the page sees it. The browser can also stall inside this call while it waits for the GPU. |
| `CPU pair upload` | The sum of the eye uploads for one presented frame. | Directly costs headset frame time on the main thread. |
| `CPU buffer map wait` | Buffer path only (`?xr=buffer`, or when the canvas path fails): from submit until both eye buffers are mapped. | GPU time plus the GPU-to-CPU transfer. |
| `GPU timing skipped N frames` | All six query slots were waiting for results. | Rare. Those frames are not in the GPU lines. |

The existing headset status line (`Stereo · WebGPU canvas · 880×968 · ...`) still gives the path (canvas or buffer),
the eye size, the scene rate and the XR callback rate. With `?xrorigin=fixed` it also says `origin fixed` in Stereo.

## How the timing works (code)

- `src/engine/gpu-timing.js` (new): rolling windows, the timestamp query slots, the report lines and the short menu
  line.
- `src/engine/field-gpu.js`: the device requests `timestamp-query` only if the adapter has it (`?gputime=off` does
  not request it). Each `render()` gets a query slot when one is free. An empty compute pass at the start and one at
  the end of the command encoder mark the submission span; the scene pass carries `timestampWrites`. The results
  are resolved into a buffer and read with `mapAsync` after the GPU is done. Nothing waits for them.
- `src/engine/rook-present.js` and `rook-readback.js`: `performance.now()` around `texSubImage2D`, and around the
  buffer map.
- `src/engine/world-xr.js`: groups the eye submissions of one headset frame; puts the short line on the X menu.
- `src/engine/xr-menu.js`: the menu panel grows by one line when there are numbers.
- `src/main.js`: adds the lines to **Copy performance report**.

Cost when `timestamp-query` is missing: no query sets and no buffers are created; `begin()` returns `null` and no
pass gets `timestampWrites`. What remains are the CPU timings: a few `performance.now()` calls and array writes per
frame. With timestamps: two empty compute passes, one `resolveQuerySet`, one 64-byte copy and one `mapAsync` per
scene submission.

### Split passes (`?gputime=split`)

WebGPU has no timestamps inside a render pass. To time the SDF fields alone, the split mode ends the scene pass
before the field draws and again after them. The colour and depth attachments are stored and loaded across the
cuts, so the image is the same. Checked here: six worlds (dragon, donkey, london, patrol, splats, arctic), full and
Lite, 256 × 160: 0 bytes differ between one pass and three passes. On a tiled GPU like the Quest's Adreno 740, the
two extra stores and loads of colour and depth cost memory traffic. So the split numbers are slightly higher than
the unsplit frame. Compare the split total with an unsplit run. The split mode is not on by default.

## The fixed origin (`?xrorigin=fixed`)

Before (default, unchanged): in Stereo, each new scene frame calls `rig.followScene(camera, controls.target)`. The XR
origin goes to the scene camera's position and heading. Animated cameras, follow cameras and the right-stick orbit
move the world around a user who stands still, in steps of one stereo pair (50–100 ms at 10–20 fps).

With `?xrorigin=fixed`, in Stereo only:

- The scene frame does not call `followScene`. The XR origin stays where it was set. The scene camera can still
  animate; the user does not see it move. Animals, the dragon and effects still move in the world.
- The origin is set again only on:
  - **Right stick, one flick**: left or right turns the view by 30° around the target; up or down zooms by a factor
    of e^0.25 (about 1.28). One step per flick; the stick must return near the centre (below 0.3) before the next
    step. A flick needs a deflection above 0.6. The default continuous orbit is not used.
  - **B** (right controller): home view, as before.
  - **Right stick press**: recentre, as before.
  - **Scene change** (X menu) and **Y** (mode change), as before.
- At each of these, the eyes go dark until a stereo pair from the new place is ready, at least 150 ms. This is a
  blink, not a gradual fade. The pair that was rendering for the old place is not shown.
- Screen mode, the Rookstorm duel and Drift City (always Screen) are not changed.

Known limits of the fixed origin:

- If a scene's camera follows a subject that leaves (for example the dragon in flight), the subject can go out of
  view. A right-stick flick or B brings the view back to the scene camera.
- A flick moves the origin to the scene camera at that moment. If the scene camera moved a long way since the last
  snap, the blink hides a large jump.
- Head-rotation reprojection between pairs is unchanged. The fixed origin removes the motion of the world that the
  scene camera caused. It does not remove judder that comes from head translation between pairs (that needs depth
  reprojection, option 3 in the findings).

## Tests in this VM (2026-12-14)

- `npm test` (CPU suite): 497 tests, 489 pass, 0 fail, 8 skipped. Node 22 was used here, with
  `node --test --experimental-test-isolation=none tests/*.test.js`, because Node 22 does not know the
  `--test-isolation` flag in `package.json` (Node 24 is the documented version). New: `tests/gpu-timing.test.js`
  (rolling statistics, no GPU objects when the feature is missing, URL options).
- `npm run build`: passes.
- Split pass check: pixel-identical, as above (a one-off Playwright script, not committed).
- XR tour (`scripts/xr-tour-browser.mjs`). Here Chromium is at `/opt/pw-browsers/chromium`, not `/usr/bin/chromium`,
  and needs `--use-webgpu-adapter=swiftshader` (passed by a wrapper script in `CHROMIUM`). The tour now accepts
  `XRORIGIN=fixed` (checks the blink after a right-stick flick and the stereo image after it) and prints the
  performance report at the end. Results: see "Tour results" below.

## Tour results

Chromium 1243 headless with SwiftShader WebGPU. "Before" is the build of commit b36d030 (no change), "after" is this
change.

| Tour | Before | After |
| --- | --- | --- |
| default (canvas path), short tour | fails at the first view: "A valid external Instance reference no longer exists." | same failure, same message |
| `BUFFER=1`, short tour | pass | pass |
| `BUFFER=1 XRORIGIN=fixed`, short tour | (flag did not exist) | pass, including the blink after a right-stick flick and the stereo image after it |
| `BUFFER=1 ALL_WORLDS=1` | not run | pass |
| `BUFFER=1 ALL_WORLDS=1 XRORIGIN=fixed` | (flag did not exist) | pass |
| `BUFFER=1 ALL_WORLDS=1 EXTRAS=1` (the documented full tour) | fails: "expedition has a blank eye" (Drift City) | same failure at the same place |

So the change adds no tour failure here. The two failures exist before the change and are not investigated
here. The canvas path, which the Quest normally uses, could not be tested end to end in this VM.

## Not verified

- Nothing was run on a Quest 3. Whether the Quest Browser exposes `timestamp-query` is not known. If it does not,
  only the CPU lines appear.
- Chrome rounds timestamps (to 100 µs by default), so short passes can read 0.00 ms.
- GPU timestamps measure time on the GPU's clock between the two points. On a GPU shared with the system
  compositor, that time can include time the GPU spent on other work. So a long span means "this submission took a
  long time to finish", not necessarily "our shader is that slow".
- Drift City (`#expedition`, `#titan` in VR) renders with its own engine and is not in these numbers.
- The comfort effect of the fixed origin has not been felt in a headset. Whether 30° steps and a 150 ms blink are
  comfortable is for the owner to judge.
- The default XR canvas path (`WebGPU canvas`) fails in this VM's Chromium before and after the change, with the
  same error, so only the buffer path was tested end to end here.
