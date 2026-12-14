# Quest 3 headset test: causes and optimisation options (2026-12-14)

## Observation (owner, 2026-12-14)

Tested the version 28 app on its earlier host (now at https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/) in a Meta Quest 3. The owner said that progress on the unification
of the graphics experiments is good, but also reported:
1. jank,
2. occasional juddering of the platform,
3. very low resolution,
4. 10–20 fps.

No performance report was collected (Settings → Copy performance report). That report tells which XR path ran
("WebGPU canvas" or "WebGPU buffer") and the eye size. Collect it in the next headset test.

## How the headset path works (version 28 source in this folder)

All scene work is in WebGPU. The Quest browser gives the frame to the compositor only through an `XRWebGLLayer`
(WebGL), so each frame crosses from WebGPU to WebGL:

- `src/engine/rook-present.js`: each eye renders into its own WebGPU canvas. Then `gl.texSubImage2D(..., canvas)`
  copies the canvas into a WebGL texture, and a triangle draws that texture into the layer (`upload`, `blit`).
- `src/engine/rook-readback.js` (fallback, `?xr=buffer`, or when the compositor refuses the canvas): the eyes are
  rendered to textures, copied to a buffer, mapped to the CPU (`mapAsync`) and uploaded with `texSubImage2D(bytes)`.
- `src/engine/world-xr.js`: requests 72 Hz, sets `fixedFoveation = 0.4`, and turns on deferred mode. In deferred
  mode, only one stereo pair can be in flight. While a new pair renders, the last pair is reprojected for head
  rotation only.

## Causes, matched to the symptoms

### 1. Low resolution: the eye size has three caps

- Canvas path: per-eye scale = `factor × min(0.75, 1100 / longest side of the viewport)`
  (`rook-present.js`, `begin`). So no eye is larger than about 1100 px on its longest side, and never larger than
  75% of the layer viewport. `factor` can go down to 0.8 under load (`setScale`), which gives about 880 px.
- Buffer path: the same formula with 704 in place of 1100 (`rook-readback.js`, `target`). That is about 700 px
  per eye.
- Deferred mode renders a frustum 8% wider at the same pixel count (`sceneView`), which removes about 7% of centre
  detail.
- Screen mode (the stationary 16:9 panel, used for general scenes) is a single image of 1024 × 576
  (`screenSize`), rendered at most every second headset callback.
- `XRWebGLLayer` is made with no `framebufferScaleFactor`, so the layer itself is at the browser default, which is
  below the Quest 3 panel resolution.

Quest 3 shows about 2064 × 2208 pixels per eye. A 704 to 1100 px eye image is roughly one third to one half of
that on each axis. This agrees with "very low resolution".

### 2. Platform judder: the scene camera moves the user, and reprojection corrects rotation only

- In stereo mode, `rig.followScene(camera, controls.target)` (`world-xr.js` `prepareScene`, `rook-xr.js`) puts the
  XR origin at the scene camera on each scene frame. If the scene camera moves (animated cameras, follow cameras,
  orbit with the right stick, presets), the world moves around the user who stands still. On a headset that causes
  discomfort even when the motion is smooth.
- That motion is applied only when a new stereo pair is done (10–20 per second). Between pairs, the compositor
  shows the old images with a correction for head rotation only (`blit` with `warp`). The shader states that it has
  no depth, so position changes are not corrected. Thus the scene position changes in steps of 50–100 ms. This
  agrees with "occasional juddering of the platform".
- Large head turns also show dark edges outside the 8% guard band (documented in `PERFORMANCE.md`).

### 3. Low frame rate and jank: two eyes of raymarching plus a copy between APIs

- Each eye raymarches the SDF fields per pixel. The XR path does this twice for each pair. The Quest 3 GPU
  (Adreno 740) is a mobile tiled GPU, so full-screen loops that can run many steps per pixel are its slowest load.
- The copy from a WebGPU canvas to a WebGL texture can make the browser wait for the GPU, or copy through extra
  buffers. The buffer fallback adds a round trip through the CPU each frame. Neither cost has been measured on the
  Quest.
- Shader compilation, scene loading and long GPU jobs can block the XR callbacks (documented in `PERFORMANCE.md`).
  This is the likely source of the irregular jank.
- No hardware measurements exist for this path. `PERFORMANCE.md` states that the XR tests use software WebGPU and
  "cannot establish comfort, physical latency or sustained Quest FPS".

## Optimisation options, in order of expected effect for each unit of work

1. Measure first. Collect the performance report on Quest 3 for 3–4 scenes. Add GPU timestamp queries
   (`timestamp-query`, if the Quest browser exposes it) around the raymarch pass, the copy and the blit. Without
   this, the items below are informed guesses.
2. Comfort fix, small: in stereo mode, keep the XR origin fixed while the scene camera animates. Move the user
   only on an explicit request (stick motion with snap turns or a fade, a teleport, the next stop). Do not follow a
   cinematic camera in stereo; show cinematic shots on the screen-mode panel. This removes most of the platform
   judder even at a low frame rate.
3. Positional reprojection: send depth with each eye (the WebGPU depth is available) and reproject per pixel with
   depth, or use a coarse grid mesh displaced by depth. Then head and rig translation between pairs is corrected.
   Medium work.
4. Fewer raymarch pixels where they are not visible:
   - render each SDF at a lower resolution and upsample with depth (half resolution is a quarter of the cost),
     with full-resolution edges only at silhouettes;
   - use larger hit tolerances further from the eye in XR (the Lite profile does part of this);
   - use the variable-rate idea by hand: render the periphery at lower resolution, because the lenses lose detail
     there and fixed foveation applies only to the compositor layer, not to the WebGPU work.
5. Bake SDFs to meshes for the headset. The project already contains a marching-cubes bake (`bake-plan.js`,
   `splat-bake*.js`, `Bake.lean`). Meshes rasterise much faster than raymarched fields on a mobile GPU, and
   rasterised meshes get stereo almost for free. Use this for static or rigidly posed SDF parts; keep raymarching
   for parts that deform.
6. One copy per pair: render both eyes side by side into one WebGPU canvas and upload once, in place of two
   canvases and two uploads.
7. A direct WebGPU XR layer (the WebXR/WebGPU binding) would remove the copy between APIs. Find out whether the
   current Quest browser supports it before planning on it. The comment at the top of `rook-present.js` gives the
   reason for `XRWebGLLayer`: it is the layer that is widely supported. This session did not check Quest support.
8. Resolution after items 2–6: raise the 1100 px cap and set `framebufferScaleFactor` only when measured frame
   time allows it. Raising the cap first will lower the frame rate further.

## Not done

- No code was changed. These findings come from reading the version 28 source. No Quest hardware was available to
  this session, and the software WebGPU in the VM cannot measure headset performance.
