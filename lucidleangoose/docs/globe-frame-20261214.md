# One globe frame for any body: street level to orbit (2026-12-14)

Plan item 1 of [drift-convergence-20261214.md](drift-convergence-20261214.md) section 6, and the "not done" of
[floating-origin-20261214.md](floating-origin-20261214.md) section 5: the engine flies from street level to orbit and to
any point on a body (Earth, Titan) with one frame model. First use: `#moglob`, zoom out from Canary Wharf to the whole
Earth and back.

Live after the next rebuild of `app/` (this commit does not rebuild it):
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial (zoom out with the wheel or a
  pinch; the camera now goes out to 21,000 km)
- Agent tools: `go_to {"world": "moglob", "lon": -0.0195, "lat": 51.5049, "alt_m": 20000000, "pitch_deg": 89}` (the
  whole Earth), `go_to {"lon": 151.2, "lat": -33.86, "alt_m": 400000}` (Sydney from 400 km)

## 1. Survey: how Moglob's globe does it, and what this engine had

Moglob (danbri/londat `docklands/globe/globe.js`,
https://github.com/danbri/londat/blob/main/docklands/globe/globe.js) has **two modes** and a hand-over between them:

- "globe" mode: positions are WGS 84 / ECEF in doubles; each frame a new floating frame is made at the eye (origin = the
  eye in ECEF, axes east, up, south at the eye) and every mesh gets the matrix R (C - O) in doubles. Depth is
  logarithmic in each globe material (1 m to 40,000 km in one frame). Navigation is an orbit (target lon, lat, range,
  heading, tilt).
- "model" mode: the Docklands model stays flat in its own frame (BNG metres); above 3 km eye height the globe is drawn
  into a render target as the model's background.
- Hand-over: model to globe past 40 km, globe to model under 36 km over the model box, with a 500 ms cross-fade.

Lucid Goose before this change: one scene frame (the Docklands model frame, metres, 0.1 world unit a metre),
reversed-Z float32 depth, a floating origin that moved only horizontally, terrain patches only within 45 km of the
eye, a flat water quad at y = 0, a sky cube baked y-up, fog and planes fixed per viewpoint, OrbitControls with world y
as up, `go_to` limited to 40 km from Canary Wharf and 30 km eye height.

Choice here: **no second mode and no hand-over.** The Docklands frame is an affine map of ECEF (`localFrame`), so it
already holds the whole body in doubles: the antipode of Canary Wharf is at y = -12,738 km. What breaks far from the
frame origin is only what reaches float32, what reads world y as "up" or "height", and what is culled by fixed
distances. Each of these is fixed below. Reversed-Z float32 depth needs no logarithmic depth (measured in section 4).

## 2. Design

### `geo-frame.js`: any body

- `geodeticToEcef(lon, lat, h, body)` and `ecefToGeodetic(xyz, body)` take a body of `crs.js` `BODIES` (default Earth).
  An ellipsoid uses Bowring plus two refinements; a sphere (`a = b`: Titan) is exact. Earth keeps the defining WGS 84
  flattening (1/298.257223563), so its numbers did not change.
- `localFrame({ origin, model, body })` now also returns `localToEcef`, `toGeodetic`, `dirToLocal`, `dirToEcef` (full
  3 x 3 inverse: the model frame's x and z rows carry the National Grid scale 0.99983, so not the transpose).
  `enuFrame(lon, lat, h, body)` is a plain ENU street frame on any body.
- `globeFrame(frame, { scale })`: the body's centre in the frame, the Gaussian radius at the origin, `geodetic(p)`,
  `point(lon, lat, height)`, `altitude(p)` (ellipsoid height less the origin's own, so it equals y at the origin),
  `tangentAt(lon, lat)` and `tangent(p)` (east, north, up as frame directions), `horizon(p)`, `osculating(p)` (the
  sphere that touches the body under p) and `seaY(x, z)` (the curved sea, `seaSurfaceY`).

### Floating origin in 3D (`floating-origin.js`)

- `vertical: true` (option existed, now used): the origin moves in x, y and z, snapped to the 512-unit cell grid.
  With it the check is `cell < threshold x 2 / sqrt 3` (the eye is at most cell x sqrt 3 / 2 = 443 units from the origin
  after a recentre: no oscillation in 3D). `#moglob` sets `world.originOptions = { vertical: true }`.
- `bodyUniform(globe, eye, origin)`: 8 numbers for a mesh shader: s (the point at height 0 under the eye, relative to
  the origin), R (the osculating radius there), u (the unit up there). Height of an origin-relative position p, with
  d = p - s: `h = (d.d + 2 R d.u) / (|d + R u| + R)`, the same as |p - centre| - R without cancellation (no number of
  6.4e5 units reaches float32). With no globe the uniform is [0, -origin.y, 0, 0, 0, 1, 0, 0]: h = p.y + origin.y, the
  absolute y. `bodyHeight(u, p)` is the same formula in JS for tests.

### Shaders that read world y: audit

| Shader | Reads | Change |
| --- | --- | --- |
| `gpu-mesh.js` facades (`gpu-facade.js` `ldnTitan` and the window patterns) | `wp` for patterns and hashes | Given `wp + draw.origin` (absolute): patterns no longer move at a recentre (horizontal or vertical). |
| `gpu-mesh.js` `fjordColor` (Whale Sound rocks) | `wp.y` as height (snow line, sea fog), `wp` for rock noise | Height from `heightOf(wp)` (body uniform); noise from the absolute position. |
| `gpu-mesh.js` `mountainColor` (kind 21, baked terrain meshes) | `wp.y` in the height mist | `heightOf(wp)`. |
| `gpu-mesh.js` `skinColor` (humpback wet line) | `wp.y` | `heightOf(wp)`. |
| `gpu-mesh.js` mirror cut (`mask.z`) | `wp.y < surface - origin.y` | Now `wp.y + origin.y < surface` with the absolute surface on the CPU (same result; a planar mirror is a flat plane). |
| `gpu-mesh.js` fog (`1 / pos.w`), city haze (distance) | distance only | No change. Fog distances now scale with altitude (`globe-camera.js`). |
| `gpu-ocean.js` water | a quad at y = 0, +-`size/2` | On a globe world: a 125 x 125 grid on the sphere of the Gaussian radius tangent to y = 0 at the frame origin (`seaSurfaceY`), and still limited to the local area (+-6.5 km in `#moglob`). Far from London the sea is the terrain (the relief draws the sea at 0 on the ellipsoid plus geoid). |
| `gpu-ocean.js` sky | view direction, cube baked y-up | The direction is turned to the cube's frame at the eye (the smallest rotation from +y to the eye's up; half a turn at the frame's antipode), and the sky goes to black space from 20 km to 150 km of altitude. |

Left as they were (listed so a later change does not assume them):

- `gpu-mesh.js` hemisphere ambient: `mix(down, up, 0.5 + 0.5 n.y)` takes world y as up. On the far side of the globe
  the ground gets the "down" colour. Lighting by the sun (`dot(n, sun)`) is right everywhere: the sun is one direction.
- The sun itself: one direction in the frame (the preset or `set_time` at the view's place). `set_time` computes the
  sun's azimuth and elevation for the target's lon and lat but applies them in the frame's axes, which are that
  place's east, up and south only near London. At the antipode the preset sun is under the horizon: night.
- `field-shader.js` / `field-gpu.js` (Lucid fields: Crumble, Bramble, SDF trees): ray-marched in actor space with
  `vp * actor` formed in doubles; they do not read world y. Not changed (another agent's files).
- `gpu-world.js` planar reflection: mirrors about `y = preset.surface` (a flat plane). `#moglob` has no mirror pass.
- `worlds/gpu-caldera.js`, `worlds/gpu-fire.js`, `gpu-rooks.js`, `gpu-drift.js`, `gpu-lucid.js`: world coordinates
  with the absolute `vp`, in worlds that are not on a globe (Dragon caldera, Rookstorm, Drift harbour, Lucid
  documents). They keep working because those worlds keep `vertical: false`.
- The water surface's own wave patterns use `wp.xz` of the absolute frame (unchanged; it is near the frame origin).

### Terrain on the globe (`terrain.js`, `world-relief.js`)

- `createTerrain({ globe: true, fallback })`: the roots are the 32 tiles of level 2 (45 degrees); levels above the
  height data (the world-base pyramid starts at level 7) split by geometry: error = max(0.12 x spacing, chord sag
  spacing^2 / 8R), so a patch splits when its vertices are about 25 px apart (a guess, chosen from the captures: with
  2 % the 2,000 km view showed 156 km vertex colours). Within `radius` (45 km) of the eye every level above 7 splits,
  so at street level the drawn set is the old one (tested: the same 33 patch keys).
- Reach: above 4 km of altitude, patches are drawn out to the eye's horizon plus the horizon of a 9 km summit
  (25,900 km at 20,000 km altitude); the far side of the body is beyond it.
- Heights where no DEM tile is loaded: the world relief `public/terrain/world-relief-1024x512.bin` (Int16, 1 MB),
  4 x 4 box means of Moglob's ETOPO 2022 world texture (NOAA NCEI, public domain) as Moglob's globe draws it (land at
  its height, the sea at 0), made by `scripts/build-world-relief.py`. Credit line in `#moglob` extended.
- The London hole now has `band: 2000`: only points within 2 km of y = 0 fall into it (the far side of the body passes
  under the same x, z). Pole rows of a patch (all points at one place) take the ellipsoid normal.

### Camera (`globe-camera.js`)

Called each frame from `#moglob`'s stream update and by `go_to` before OrbitControls applies a pose:

- Up: `camera.up` = the ellipsoid normal under the orbit target; OrbitControls' rotation to +y is rebuilt when it
  changes, so orbiting Sydney is the right way up.
- Above `GLOBE_FROM` (4 km): far = (horizon of the eye + horizon of a 9 km summit) x 1.05, near = altitude / 500
  (reversed-Z float32 holds this ratio; section 4), fog distances x altitude / 4 km, and the tilt may go to straight
  down. Below 4 km the view's own planes, fog and limits come back unchanged.
- Tilt limit from altitudes (the eye may go down to the target's horizon plane), not from world y. The wide `#moglob`
  views are `free` for this reason; their `max` distance is now 2.1e6 units (21,000 km).

### Agent tools (`webmcp-world.js`)

- `go_to` in `moglob`: any `lon`, `lat` on Earth; `alt_m` up to 20,000 km (2e7 m), `range_m` up to 25,000 km. Heading
  and pitch are in the tangent frame under the target (true north, the ellipsoid's up). Other worlds refuse `alt_m`
  over 30 km and `range_m` over 50 km with a message that names Moglob.
- A long glide (targets more than 20 km apart, or ranges more than a factor 4 apart) follows `globePath`: the target on
  the great circle, the eye's direction kept in the tangent frame under the target, the range in log space with a hop
  to 1.2 times the distance at mid-flight. London to Sydney: the eye never goes under 3.9 km and is at 20,200 km at
  mid-flight. The path starts and ends exactly at the poses (a blend removes the 50 m difference between the great
  circle and the geodetic latitude).
- With the cameras registry (`cameras.js`), `go_to` moves the call's camera (`camOf()`). The person's camera gets the
  full globe camera (up, tilt limits, planes, fog); a look camera gets only the local up under its target (its planes
  stay its own; not checked in a browser).
- `get_view` in `moglob` adds `globe: { altitude_m, alt_max_m, body }` and reports heading and pitch in the tangent
  frame under the target.

## 3. Measurements (this container: no hardware GPU)

`node --test --experimental-test-isolation=none tests/globe-frame.test.js` (Node 22; float32 emulated with
`Math.fround` after each multiply and add):

| Check | Result |
| --- | --- |
| ECEF round trip, Earth and Titan, 8 latitudes x 7 longitudes x heights -400 m to 20,000 km | largest error 3.1e-7 m (Earth), 8.3e-9 m (Titan); `crs.js` `bodyFixed` gives the same points |
| Titan ENU frame at 10.3 S 167.7 E: 1 km north | z = -1,000 m, y = -0.194 m (d^2 / 2R), to 0.1 mm |
| 3D origin: straight up to 20,000 km, then down to the antipode's street | eye never more than 1,024 units from the origin; origin went to y = -1,273,800 units |
| Screen error, 1,000 x 625 px, 200 eye steps x 10 vertices: 400 km over Canary Wharf | 0.00002 px (absolute path: 0.0003 px) |
| The same, 400 km over the antipode | 0.00002 px (absolute: 0.001 px) |
| The same, street level (2 m) at the antipode, 12 m from the ground patch | **0.017 px** (absolute path: **177 px**) |
| Depth: a point 0.5 m behind another along the view ray, all three cases | ordered correctly in float32 reversed Z |
| Curved sea against the ellipsoid at the frame zero, within 6.5 km | 0.54 cm; drop at the 9.2 km corner 6.62 m; the float32 shader formula agrees to 1 cm |
| Shader height (body uniform) | exact under the eye (to 5e-4 of the height: the frame's grid scale); 20 km away within 30 m; float32 at the antipode's street: 30 m up reads 30.00 m to 2 cm |
| Terrain cover from 20,000 km (synthetic data near London, world relief elsewhere) | 20 patches of level 2, 24,420 vertices, reach 25,934 km |
| From 400 km | 128 patches, levels 4-6, 180,708 vertices |
| At street level near the extract | the same 33 patches as without the globe |

Full suite: `node --test --experimental-test-isolation=none tests/*.test.js`: 664 tests, 656 pass, 0 fail, 8 skipped
(the skipped need `MERIDIAN_WEBGPU=1`).

### Headless captures

`node scripts/globe-browser.mjs --dist <scratch build> --out <dir>`: vite build in a scratch folder (not `app/`),
Chromium 1243 headless shell (158.0.8127.88), WebGPU on Dawn's SwiftShader adapter, `?offscreen`, 960 x 600, requests
answered from the build and the local londat and Moglob clones, `#moglob?view=aerial`, then `go_to` at Canary Wharf
(heading 0) with each altitude, 30 s each. The app is in Lite at about 1 fps (software), so the images are low
resolution. No page errors in any step.

| Step | Image | Altitude | Pitch | Origin (units) | Near / far (units) | Terrain drawn | Seen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| aerial-2km | [globe-aerial-2km](img/globe-aerial-2km-20261214.jpg) | 2,004 m | 45 deg | 0 0 0 | 0.5 / 9,000 | 47 patches, levels to 12, reach 45 km | The Docklands as before. |
| 20km | [globe-20km](img/globe-20km-20261214.jpg) | 20,014 m | 60 | 0 2,048 1,024 | 4 / 88,719 | 81, to 10, 845 km | Thames estuary, fog 1.3-16 km. |
| 200km | [globe-200km](img/globe-200km-20261214.jpg) | 200 km | 70 | 0 19,968 7,168 | 40 / 204,863 | 82, to 6, 1,951 km | South-east England and the Channel; the cells near London are points. |
| 2000km | [globe-2000km](img/globe-2000km-20261214.jpg) | 2,007 km | 80 | 1,024 200,192 35,328 | 401 / 607,408 | 57, to 4, 5,783 km | Europe, curved horizon, black space. |
| 20000km | [globe-20000km](img/globe-20000km-20261214.jpg) | 20,002 km | 89 | 1,024 1,999,872 34,816 | 4,000 / 2,723,766 | 20, level 2, 25,937 km | The whole Earth as a globe, Europe and Africa. |
| back-400km | [globe-back-400km](img/globe-back-400km-20261214.jpg) | 404 km | 60 | 512 39,936 23,040 | 81 / 277,783 | 104, to 6, 2,645 km | Back down. |
| back-2km | [globe-back-2km](img/globe-back-2km-20261214.jpg) | 2,004 m | 45 | 0 0 0 | 0.5 / 9,000 | 45, to 12, 45 km | The view's planes, fog [260, 3,200] and origin come back as at the start. |
| sydney-400km | [globe-sydney-400km](img/globe-sydney-400km-20261214.jpg) | 404 km | 60 | 261,120 -1,245,696 -141,312 | 81 / 277,790 | 75, to 6, 2,645 km | Pose correct (pitch 60, up = Sydney's normal), but the image is dark: night by the frame's fixed sun. |
| antipode-20km | [globe-antipode-20km](img/globe-antipode-20km-20261214.jpg) | 20,035 m | 45 | 0 -1,274,880 -2,048 | 4 / 88,747 | 52, to 6, 845 km | Up = [0, -1, 0]; dark (night, as above). |

Origin recentres: 0 to 8 over the sequence (one per step that moved more than a cell). Page errors: none. The
images are at Lite (1 fps in software), so they are blurred. The step back to 2 km gives the same numbers as the first
step: the zoom out and back has no residue in planes, fog or origin.

![The whole Earth from 20,000 km](img/globe-20000km-20261214.jpg)

## 4. Why no logarithmic depth

Moglob's globe writes logarithmic depth in each material. Here every pass already shares one reversed-Z `depth32float`
buffer. With near = altitude / 500 and far at the horizon the ratio far / near stays under 1e4 above 4 km (at
20,000 km: near 40 km, far 27,200 km); at street level near 0.05 m and far 900 m to 90 km as before. The measured
depth order of points 0.5 m apart is right at 400 km and at the antipode's street (section 3). Reversed float depth
gives the same relative precision at every distance, which is what log depth buys, without a `frag_depth` write in
every material.

## 5. Not verified, and limits

- No hardware GPU and no headset: frame rate, and the look on a real GPU and in the Quest, are not checked. The XR path
  does not call the globe camera (`camera.userData.xr` is skipped for planes; the XR session's depth range is 40 km),
  so orbit in the headset is not supported yet.
- The globe draws what the terrain has: the world relief (39 km cells) and the DEM tiles near the testbeds. No imagery,
  no land cover, no coastlines, no atmosphere limb, no clouds, no labels: Moglob's globe has all of these. The colours
  are the terrain's height colours (dark).
- The sun is one direction in the frame (section 2): correct as a direction for the whole globe, but `set_time` aims it
  with the frame's axes, so the time of day is right only near London. The sky cube is turned to the eye's up but
  keeps its baked day sky, also where the sun is under the horizon.
- Hemisphere ambient uses world y (section 2).
- 2026-12-14, later: the sun, sky and hemisphere ambient now follow the instant and the up under the eye:
  [sun-sky-20261214.md](sun-sky-20261214.md).
- Moglob cells are streamed by horizontal distance from the eye (`moglob-cells.js`, not changed here): from orbit over
  London they still load the cells near London. Batching (`mesh-batch.js`) merges all terrain patches into one mesh
  anchored at one patch; from orbit that anchor can be on the far side of the body (float32 1 m at 12,700 km, which is
  far below a pixel from orbit; near the ground the drawn patches are all within the reach).
- Drift's `titanPoint` / `titanWhere` (`src/expedition/`) are not yet moved onto `geo-frame.js`; Titan has the frame
  functions and the tests, but no Titan world uses `globeFrame` yet (plan item 1 continues there).
- The Docklands frame carries the National Grid scale (0.99983 in x and z, 1 in y): far from London, frame metres
  sideways are 0.033 % short. Heights from `altitude()` are exact (geodetic); distances in frame units are not. A Titan
  or plain ENU frame has no such scale.
- The 0.12 x spacing split rule above the data levels and the 4 km `GLOBE_FROM` are guesses checked only by the
  captures.
- The capture build held only this commit's files on top of origin/master 0cc18098 (a separate worktree), not the
  other agents' uncommitted changes, and was made before the rebase onto the cameras registry (27d6408a). After the
  rebase only the Node tests ran (`tests/cameras.test.js`, `tests/webmcp-world.test.js`, `tests/globe-frame.test.js`:
  32 of 32 pass); the zoom-out was not captured again in the browser.

## Files

- New: `src/engine/globe-camera.js`, `src/engine/world-relief.js`, `public/terrain/world-relief-1024x512.bin`,
  `scripts/build-world-relief.py`, `scripts/globe-browser.mjs`, `tests/globe-frame.test.js`, this note, the images
  `docs/img/globe-*-20261214.jpg`.
- Changed: `src/engine/geo-frame.js`, `src/engine/floating-origin.js`, `src/engine/gpu-mesh.js`,
  `src/engine/gpu-ocean.js`, `src/engine/terrain.js` (frame and projection only: globe roots, reach, hole band, pole
  normals; not the batching), `src/engine/webmcp-world.js`, `src/worlds/moglob.js`, `docs/webmcp-20261214.md`.
