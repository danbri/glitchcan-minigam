# Performance and verification

The FPS meter counts submitted frames over wall time. Paused and static views can sleep at zero. The adaptive target is a preference. Hardware performance for the WebGPU character renderer has yet to be measured. The earlier measurements below cover different renderers.

## Quest rendering in version 26

The browser tab and WebXR use separate budgets. In an animated Quest browser tab, Adaptive caps the source at the pixel count of 1280 × 720, and on sufficiently large windows keeps at least the pixel count of 640 × 360. The aspect ratio follows the window. Squibb and Rivals start with cheaper effects at up to 800 × 450. Other scenes start at up to 960 × 540. A single long shader compilation is discounted. Steady 24–36 Hz playback can recover resolution. Each scene gets a fresh budget. Explicit Lite and fixed resolution choices still work. Use Adaptive for the protected minimum.

On Quest, only one scene frame or stereo pair can be outstanding. After a long GPU submission the app yields up to another 12 ms before starting more scene work. It asks for 72 Hz if the headset offers that rate and is running faster. A stationary screen renders one 1024 × 576 image at most every second headset callback. The headset projects it separately for each eye on every available pose, including those received while WebGPU is busy. Static Lucid fields can reuse a completed image until the camera moves.

Stereo uses the headset lenses and physical head displacement. During a missed render, the app corrects for head rotation using the last completed eye images. It cannot reconstruct newly exposed geometry or translate the viewpoint until the next pair. An 8% wider source frustum covers small turns and costs some centre detail. Large head movements can expose dark edges. Sustained low rates can reduce the stereo target by 20% per axis. Scene loading, shader compilation and long GPU jobs can still block callbacks.

The headset scene list shows scene submissions per second and the cadence of tracked XR callbacks before opening it. Neither measures the system compositor's physical display rate. After exit, **Settings → Copy performance report** includes the last headset path, dimensions, frame counts and errors.

**Frame timing (December 2026).** Where the adapter has `timestamp-query`, the report also gives GPU time per scene submission, per headset frame (all eyes) and for the scene pass, with median, p95, maximum and counts over 11.1 ms (90 Hz) and 13.9 ms (72 Hz). Without the feature it gives CPU numbers only: encode and submit, submit to GPU done, and the `texSubImage2D` eye upload. `?gputime=split` also times the SDF field draws in their own pass (same image, slightly more tile traffic). The X menu in the headset shows a short line of the same numbers. The setting **Stereo motion: Fixed place** (VR section of Settings; was `?xrorigin=fixed` until 2026-12-15) keeps the stereo origin still while the scene camera animates and moves it only on a right-stick flick, B, recentre or a scene change, behind a short dark blink. Details, menu steps and limits: [docs/quest-profiling-20261214.md](docs/quest-profiling-20261214.md). None of it has been run on a Quest yet. Since 2026-12-15 the SDF fields march at half resolution on the Quest and phone tiers, the WebGPU XR layer is used wherever the browser has `XRGPUBinding`, and `?bench=headset` is a one-tap headset test: [docs/quest-perf-20261215.md](docs/quest-perf-20261215.md).

After a build, run `ALL_WORLDS=1 EXTRAS=1 npm run test:xr-tour` to exercise scene changes and forced GPU stalls. Run `BUFFER=1 npm run test:xr-tour` for the asynchronous buffer fallback, and `XRORIGIN=fixed` for the fixed origin. The tour prints the frame-timing report at the end. `node scripts/xr-reprojection-browser.mjs` isolates pose corrections. These tests use software WebGPU and simulated controllers. They cannot establish comfort, physical latency or sustained Quest FPS.

## Adaptive and Lite rendering in version 12

Tap **Lite** beside the frame counter to lock the lower-cost profile. Tap again to return to the previous setting. A tinted outline means Adaptive has temporarily engaged Lite. The setting is kept in the URL.

A wall-clock check every 350 ms offers **Try Lite** or **Keep Lite** after two consecutive slow samples (about one second each) below the lower of 18 FPS and 76% of the requested rate. It also prompts after 2.6 seconds waiting for a frame, even if the GPU queue is full. The check skips paused or static playback, hidden tabs and open panels or dialogs. Dismiss to silence it for this page visit. It cannot run if the browser main thread is blocked. The startup link `?quality=lite#crumble` applies the lower-cost setting before the first frame.

**Adaptive** follows measured submission intervals. A sample window takes at least 850 ms and five intervals. With the default 60 Hz preference, a window below 12 FPS or two successive windows below 20 FPS switch to Lite. At a constant 6 FPS this takes six intervals. The player can recover when the device sustains higher rates. It keeps the current level across changes of world. Pausing in Adaptive restores full detail. A manual scale bypasses automatic quality changes.

**Lite** starts with a smaller 3D render target and keeps lower-cost effects enabled. Choose **Settings → Rendering → Lite** or share `?quality=lite#patrol`, `?quality=lite#dragon` or `?quality=lite#titan`. The query goes before the hash. Select Adaptive to remove the query. The editor preview also responds to slow playback.

- Animated SDFs still use the authored fields. The GPU renderer skips regions outside the camera frustum, uses a larger hit tolerance and cheaper surface normals, and discards depth after the last draw. Single ellipsoids and rounded tapers have analytical normals in Lite.
- Titan, Docklands and Whale Sound sample the sky instead of rendering a second camera for water reflections. Water still moves. Street and landscape batches can omit individual instances outside the visible frame. The sky cube edge is capped at 384 pixels.
- Cinder Rift uses 14,979 terrain triangles instead of 69,091. It draws fewer sparks and uses at most 28 volumetric noise samples per flame pixel instead of 112.
- On a 390 × 844 CSS-pixel viewport at device pixel ratio 3, a sustained severe slowdown can take the 3D image to 163 × 352 pixels. The earlier Adaptive minimum was 222 × 481 on the same display. This reduces pixel count by about 46%. UI text and buttons remain at display resolution. Pixel count alone does not predict frame rate.

Use **Copy performance report** in Settings after a few seconds of steady playback. The report lists the built-in scene ID, selected rendering mode, active profile, target, render and viewport dimensions and a short sample of submission FPS. The CPU time covers simulation, camera updates and encoding through queue submission. GPU waits count animation callbacks skipped while the submission queue was full. These are indicators of backpressure, not GPU timings. No reports are sent by the app.

After building, run `LITE=1 node scripts/worlds-browser.mjs` to check the twelve routes on a simulated phone viewport. Include `LITE_SHOTS=/tmp/goose` to save frames. The tests use software WebGPU with local assets and controlled frame advancement. The displayed FPS in those captures includes waits between test steps. Use a physical phone for timing.

## Historical results

The version 2 production build was tested with Playwright in headless Chromium on a four-vCPU Cloud machine using the SwiftShader software WebGL2 renderer. The viewport was 1000 × 640 at device scale 1. Each world ran for five seconds to warm up, followed by five seconds of continuous playback with the camera stationary. The numbers count completed browser animation callbacks per second during that measurement window. Dynamic scale is the end-of-window value on each axis.

| World | Observed FPS | Dynamic scale |
| --- | ---: | ---: |
| Kraken Mare | 14.7 | 72% |
| Docklands | 14.7 | 72% |
| Whale Sound | 7.6 | 58% |
| Pip | 8.1 | 40% |

This run used the revised Docklands materials and skinned humpback. The benchmark served the production files through local Playwright request interception. With the view held still, the main camera and mirror camera both reuse static colour and depth. Adaptive playback can skip spray in the reflection. The visible mist and droplets remain active. Pausing in adaptive mode restores full-scale detail for inspection.

These are short runs on a software renderer, with the default adaptive target of 60 Hz. They exclude initial shader compilation and world loading. Continuous orbit, large displays, heavy overdraw and uncached views can be slower. A sustained 6 Hz floor and 90+ Hz on physical GPUs remain unverified. The settings menu offers targets from 6 to 120 Hz. The target does not impose a frame cap or change the display refresh rate.

In the version 3 four-world smoke test on SwiftShader, Kraken Mare reached 9.6 FPS, Docklands 9.3, Whale Sound 3.9 and Pip 3.4. These figures cover the original worlds. The separate [72-example Lucid report](LUCID-RESULTS.csv) tests rendering and animation, without timing playback.

## Historical Squibb mesh measurements (version 4)

In version 4, the adaptive renderer swaps in lower-detail geometry for the caldera, head, wings and body when the resolution scale goes below 62.5%. It reuses the existing skeletons, lights, pose and physics. In adaptive mode, pausing returns to full detail. Unchanged paused views skip rendering.

At 1000 × 640 on the four-vCPU SwiftShader machine, the dragon benchmark warmed up for 6.5 seconds and counted animation callbacks over two consecutive 5.5-second windows with a fixed camera. A cast starts at the beginning of the second measurement. Both runs below settled at 38% resolution scale, or 380 × 243 pixels. The cast window includes tracking, impact, breath and recovery as far as simulation time advances. There is no guaranteed frame rate.

| Geometry | Idle FPS | Cast FPS | Triangles at rest |
| --- | ---: | ---: | ---: |
| Full | 3.6 | 2.9 | 243,599 |
| Adaptive | 6.1 | 5.7 | 64,185 |

To reproduce the adaptive run, use `node scripts/dragon-perf.mjs` after a production build. Set `HARDWARE=1` to let Chromium choose the renderer. Physical GPU performance remains unmeasured. The 120 Hz fixed simulation step is independent of display rate. Tests compare identical poses after 2.5 simulated seconds when stepping at 6, 30, 60, 90 and 120 Hz.

## Reproduce

Run `npm ci` and `npm run build` using Node 24. Start the static server with `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. In another shell run

```sh
URL=http://127.0.0.1:4173 SECONDS_PER_PHASE=5 npm run test:browser
```

The script expects `/usr/bin/chromium`. Set `CHROMIUM` to an alternate executable. Set `CAPTURES` to an existing directory to save screenshots. Set `HARDWARE=1` to omit the forced SwiftShader arguments, then check which GPU the browser actually selected. For high-refresh work, measure the interactive viewer on the intended GPU and display while moving through a representative scene.

## Correctness checks

- `npm test` runs the CPU suite, including fixed-step cadence comparisons, constraints, graph validation, Lucid imports, field distances, ray picking, splat sorting, decoders, whale skinning, breach timing, water displacement and multi-layer scene composition.
- `MERIDIAN_WEBGPU=1 npm test` also tests WebGPU compute and offscreen drawing. The version 4 run passed all 144 tests including subtests. Maximum CPU versus GPU distance difference was 7.36 × 10⁻⁷ or less across 771 points. Direct WebGPU canvas presentation lost the headless software device in a separate trial. The viewer uses WebGL2.
- [Lucid tests](LUCID.md) include `npm run test:lucid` for 72 originals and `npm run test:gallery` for desktop, mobile, parameter editing, export and reimport.
- `npm run test:browser` exercises the viewer, the four worlds, playback, orbit, reset, visibility, local files, SDF export and reimport, and a 390 × 844 mobile viewport. See [browser.mjs](scripts/browser.mjs).
- `npm run test:dragon` checks editor wiring, undo, redo, response editing, a live cast in the preview, JSON and S-expression downloads, reimport of the encounter, mobile launch and scene exit. Set `OFFLINE` to the absolute path to the standalone viewer to check the embedded version.
