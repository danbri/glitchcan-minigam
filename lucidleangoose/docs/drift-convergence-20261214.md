# Drift City in the engine: convergence, first part (2026-12-14)

Step 9 of [convergence-plan-20261214.md](convergence-plan-20261214.md): "Drift as a planet in the same engine". Owner
direction: Moglob is realism, Drift is evocative SDF at scale; region styles `real`, `evocative` and `blend`; "if
fast!". This document records the first, foundational part (one commit) and the ranked plan for the rest.

Live page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition (the `app/` build is made by a
separate release step; this commit changes the sources only).

## 1. Survey: what the port shares, and what it duplicates

The Drift City port is `src/expedition/` (about 18,300 lines; `scene.wgsl` alone is 6,560) plus the bridge
`src/expedition.js`. `scripts/expedition.mjs` (`assembleTitan`) concatenates the folder into one lazy module with no
imports, so engine features reach it only through the bridge object (`city`) that `src/expedition.js` fills.

| Area | Before this commit | After this commit |
| --- | --- | --- |
| Renderer | Own: a full-screen raymarch ubershader (`scene.wgsl`), its own passes (proxy, scene, post, space, rooms, compact tier), own pipelines and bind groups. Shares only the WebGPU device and the canvas. | Unchanged (by design: this is the evocative renderer). |
| Depth | Own: the proxy pass (cell and giant boxes into an `r32float` start-distance target) had a `depth24plus` buffer, clear 1, compare `less`. The scene pass writes distance into alpha and has no depth buffer. | The proxy pass uses the engine convention from `src/engine/depth.js`: `depth32float`, clear 0, compare `greater`, through `city.depth` and the WGSL override `PX_REVERSED_Z` (`z' = w − z`). `tests/depth.test.js` now scans `src/expedition*.js` too. |
| Floating origin | Own: `recentre()` in `src/expedition/main.js` moves the camera by the world period `LW = 768 × 26 = 19,968 m` when it goes past `0.75 LW`; `REG.ox/oz` compensate. | Kept. It is the engine rule (`src/engine/floating-origin.js`) with `cell = LW`. The engine cell of 512 m cannot apply: the ubershader hashes absolute positions, so only a shift by a whole period keeps the city in place. New test `tests/drift-origin.test.js` measures the bound (see §3). |
| Camera | Own: `CAMNOW` (position, forward, right, up; fixed 0.72 focal factor), orbit and walk modes, Titan globe camera in `titan.js`. | Unchanged. `get_view` now also reports the camera in the engine's form (`heading_deg`, `pitch_deg`, `eye` in lon/lat or `local`). |
| GPU timing | Own: a timestamp query set per pass, shown in the city's own overlay. | Also fed to the engine's `frameTiming` channel `page` (or `headset` in XR): `submit` = the passes that ran, `scene` = the scene pass, `after` = post passes. The performance report shows Drift beside the other worlds. |
| Draw counting | None. | `tagTopology(device)` and `countDraws(encoder)` from `src/engine/draw-count.js`; draws and triangles a frame in the report. |
| Memory | Not counted. | The device proxy in `mountScope` reports buffer and texture bytes to two governor pools: `drift-city` (kind `field`) and `drift-city-targets` (kind `texture`, the render attachments). Pools are disposed on teardown. |
| Coordinates | Own: `titanPoint`/`titanWhere` give `IAU_2015:60600` lat/lon (and the old west longitude), used by the `titan_*` tools and the game MCP. | Registered in `src/engine/crs.js` with a body registry. `get_view`, `go_to`, `features_at` speak Titan coordinates in `#expedition`. |
| Tools | Own: 7 `titan_*` tools registered by a hand-written loop on `navigator.modelContext`. | Registered through the engine's `registerTools` (`installTitanTools` in `src/engine/webmcp-world.js`): same names, same schemas, same abort and removal rules as the world tools. The generic world tools delegate to them. |
| Time | Own: lighting looks (`day`, `dusk`, `night`, `snow`) and the story's settler clock in `tales.js`. | `titan-utc` implemented (`src/engine/titan-time.js`): an ISO 8601 instant gives the real Sun and Saturn for the camera's place. `titan-settler` stays a story clock. |
| Story | Own Ink runner and tales (`tales.js`). | Unchanged. |
| Characters | Own: walkers in the shader, each with a home and a workplace chosen from nearby lots (`personPlaces` in `pick.js`). | Unchanged; see plan item 3. |

A second, separate copy of Drift code already lives in the engine: `src/engine/drift-cells.js` (cell generator,
adapted from `drift-city/src/world.js`), `drift-fields.js` (a WGSL subset of the harbour geometry) and `gpu-drift.js`,
used by the `drift` world ("Drift Harbour", `src/worlds/drift.js`). It is a third generator next to
`drift-city/` and `src/expedition/`. The plan below merges them in steps, not at once.

## 2. What this commit does

1. **Reversed-Z float32 depth** for the proxy pass (`src/expedition/main.js`, `scene.wgsl` `projectPx`), taken from
   the bridge so one constant changes it.
2. **Offscreen surface** for `?offscreen` (`src/expedition.js`): when the player reads back frames, Drift renders to
   an `rgba8unorm` texture that is copied to a 2D canvas. Before, a headless browser lost the device ("Device was
   destroyed") and showed a white page, because Drift presents its own WebGPU canvas.
3. **Shared GPU timing, draw counting and governor pools** (table above).
4. **Named CRS for Titan** in `src/engine/crs.js`:
   - `IAU_2015:60600` (aliases `titan`, `iau_2015:60600`, `iau2015:60600`, `iau:60600`): Titan planetocentric
     lon/lat, longitude east-positive, on the sphere as registered (2,575,000 m).
   - `BODIES`: `earth` (WGS 84, a = 6,378,137 m, b = 6,356,752.314245 m, CRS `EPSG:4326`) and `titan` (sphere
     2,575,000 m; `measured_mean_radius_m` 2,574,730 from Cassini radar, Zebker et al. 2009; rotation constants;
     CRS `IAU_2015:60600`).
   - New functions: `bodyOfCrs`, `bodyFixed`, `fromBodyFixed`, `enuAt`, `azElAt`, `greatCircle`, `bearingTo`.
   - **Radius choice.** The task named 2,574.73 km. The registered CRS `IAU_2015:60600` ("Titan (2015) - Sphere /
     Ocentric", as PROJ lists it) has 2,575 km. Coordinates in a named CRS must use that CRS's own figure, so the
     sphere is 2,575 km and the measured 2,574.73 km is kept as `measured_mean_radius_m`. The difference (270 m) is
     below Drift's own placement scale. Change it only with the owner.
5. **WebMCP in `#expedition`** (`src/engine/webmcp-world.js`):
   - `get_view` gives `eye` {lon, lat, height_m} in `IAU_2015:60600` (or `local` {x, y, z, anchor} with
     `crs: "local"`), `camera` {heading_deg, pitch_deg}, `body: "titan"`, the time, and Drift's own view under
     `titan`.
   - `go_to` with `lon` + `lat`: within 9 km of the city it places the camera at once; elsewhere it travels (a hop or
     a trip) as the city's own destinations do. `easting`/`northing` and `point` are refused.
   - `features_at`: the region, the nearest named features (within 3,000 km), destinations, and city addresses within
     5 km.
   - Earth CRS names are refused in Drift City; `IAU_2015:60600` is refused in the Earth worlds.
   - `set_time` with `time_system: "titan-utc"` computes the sky and sets the city's sun and look; `iso8601` is
     refused there with a hint.
   - Any `titan_*` name sent to the world tool surface is passed to the city tool after a schema check. The 7
     `titan_*` tools keep their names on `navigator.modelContext`.
6. **`titan-utc`** (§4).

## 3. Measurements (this container: no hardware GPU; Chromium headless shell 1243, Dawn on SwiftShader)

Captures: `chrome-headless-shell` with `?offscreen`, 960 × 600, Conway Corner. "Before" is HEAD with only the
offscreen and reporting hooks of this commit added (plain HEAD cannot draw `#expedition` headless at all, see §2.2), so
the only difference is the depth convention and the counting. A deterministic mode fixed the clock (16.667 ms a frame),
`performance.now` and `Math.random`, and stopped at exactly N frames.

| Check | Result |
| --- | --- |
| Compact tier, 20 frames, before vs after | Mean pixel difference 0.000, maximum 0: identical. (The Compact tier has no proxy pass; this checks that the hooks change nothing.) Two runs of the same build without the fixed clock differ by a mean of about 9, which is why the fixed clock is needed. |
| Lite tier, 8 frames, before vs after; and the proxy pass built twice (standard and reversed Z) on the city's own bind group | **Not done.** In both builds the GPU process was killed by the container's memory limit (about 12.6 GB resident, Linux cgroup OOM) while SwiftShader compiled the lite pipelines; the canvas stayed blank ("A valid external Instance reference no longer exists"). This is a limit of software rendering here, not of the change. What is verified for the proxy pass: the shader with `PX_REVERSED_Z` compiles at every quality level (`MERIDIAN_WEBGPU=1`, `tests/expedition.test.js`, pass); `z' = w − zc` maps the near plane to 1 and the far plane to 0 and keeps x, y and w, so the clip volume and the written start distances are the same and only the depth order is reversed with the compare. |
| Lite tier reports (from the same runs, before the loss) | 9 draws and about 60,000 triangles a frame (the proxy boxes); `drift-city` 51 MB, `drift-city-targets` 0.5 MB at 960 × 600. |
| Floating origin (`tests/drift-origin.test.js`) | A 500 km flight stays within 14,976 m of the origin (0.75 LW). The float32 screen error at that distance is 0.028 px; without the wrap it would be 0.97 px at 500 km. |
| Draw calls, Compact, a frame | 7 draws, about 1,000 triangles (full-screen passes). CPU encode and submit 0.05 ms. |
| GPU time, Compact, software | Submission median 246 ms, scene pass 150 ms, after-scene passes 88 ms (SwiftShader; not a device figure). |
| Memory, Compact | `drift-city` 30 MB (buffers and data textures), `drift-city-targets` 0.3 MB at 960 × 600 (the Compact tier renders small and scales up). |

![Drift City, Compact tier, Conway Corner, after this commit: headless shell, Dawn SwiftShader, ?offscreen, 20 frames on a fixed clock. The before image is identical.](img/drift-compact-offscreen-20261214.jpg)

### `titan-utc` accuracy (against Astronomy Engine 2.1, `tests/titan-time.test.js`)

| Quantity | Result |
| --- | --- |
| Saturn's heliocentric direction, 1990–2050 | Largest error 0.156° (at 2006.75). |
| Saturn's season (sub-solar latitude on the ring plane) | 2009-08-11: −0.058° (reference 0.003°); 2017-05-24: 26.732° (26.732°); 2025-05-06: −0.026° (0.009°); 2002-10-01: −26.725° (−26.727°). |
| Titan's sub-solar latitude | Within 0.2° of Saturn's season. |
| Day lengths | Sidereal 15.945 d; solar 15.969 d; the sub-solar longitude moves +0.50° in one sidereal turn. |
| Drift City (58° N, 42° E) | Saturn at azimuth 226.7°, elevation 23.2°, at every instant (the city's own fixed Saturn agrees). At 2026-12-14T12:00Z the Sun is 4.1° high, local solar hour 7.5. |

## 4. Time on Titan

`src/engine/time-systems.js` and `src/engine/titan-time.js`.

- **`titan-utc` (implemented).** The value is an ISO 8601 instant (no offset means UTC). The model:
  - Saturn about the Sun: Keplerian elements and rates of Standish (JPL, valid 1800–2050), giving Saturn's
    heliocentric position in ICRF; one revolution is 10,755.9 d (29.45 y).
  - Titan's orientation: IAU 2015 (pole right ascension 39.4827°, declination 83.4279°; prime meridian
    W = 186.5855° + 22.5769768° d). Titan is locked to Saturn: one sidereal day is one orbit, 15.945 d.
  - Titan from Saturn: Saturn lies at the sub-Saturn point (longitude 0) at the mean orbital distance 1,221,870 km.
    The Sun from Titan is then −(Saturn heliocentric + Titan from Saturn).
  - TT − UTC (69 s) is ignored: 0.018° of Titan's rotation.
  - **Not modelled:** Titan's eccentricity libration (Saturn moves up to about 3.3° in Titan's sky), light time, and
    the orbit's inclination to Saturn's equator (0.35°). Titan's rotation phase W was not checked against an ephemeris
    (no network to JPL Horizons here). Use the result for lighting and for "where is the Sun", not for navigation.
- **`titan-settler` (story clock, unchanged).** The story speaks of 100 years. The owner has not answered which year
  that is (Earth years, Saturn years or Titan days), so it stays refused with that note. It is not guessed here.

## 5. Not verified

- No hardware GPU, no headset: all images and timings are software (SwiftShader). GPU times are not device figures.
- The lite and full tiers: no image comparison (see §3: the software GPU process runs out of memory here). The
  proxy pass with reversed Z is therefore checked by compilation and by the algebra only, not by pixels. Do it on a
  machine with a GPU: open https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?graphics=lite
  before and after the release that carries this commit.
- `tests/compact-city.test.js` (`MERIDIAN_WEBGPU=1`) fails here with a lost device, the same at HEAD before this
  commit, so it says nothing about this change. Its route now serves `/engine/*.js`, which the bridge imports.
- Titan's rotation phase (W) against an ephemeris, and the Huygens landing sky (the model gives the Sun 56° high at
  10.3° S 167.7° E, 2005-01-14T11:38Z; not compared with a source).
- The radius choice (§2.4): decided. Owner, 2026-12-14: "2,575 km". The sphere stays at the registered figure.
- The `titan_*` delegation runs in the browser build only through `installTitanTools`; the unit tests use stubs.

## 6. Ranked plan for the rest of step 9

| # | Step | Size | Why this order |
| --- | --- | --- | --- |
| 1 | **One globe frame for any body.** Generalise `geo-frame.js` to the `BODIES` registry (ellipsoid or sphere), so the engine's ENU frames, tile matrices and floating origin work on Titan as on Earth. Add the vertical floating origin (orbit and descent: Drift's `space.wgsl` already flies from orbit to the street). Move Drift's `titanPoint`/`titanWhere` to it. | M | Every other step needs the same frame. |
| 2 | **Shared depth with the engine passes.** Let Drift's scene pass write a reversed-Z depth (from its ray distance) so engine mesh layers, splats and characters draw into the same frame with correct occlusion. Today the proxy depth is private and the scene has none. | M | Needed to put Moglob-style characters or meshes in Drift, and Drift SDF regions in Moglob. |
| 3 | **NPC home/work model next to Moglob characters.** Drift gives each walker a home and a workplace from nearby lots (`personPlaces`). Express it as data in the knowledge graph (step 10: person, home, workplace as RDF via `@factoidal/core`) and give Moglob characters the same fields, so one `features_at`/pick reports both. | M | Uses 1; small, and makes the tools speak one model. |
| 4 | **Drift SDF terrain as an `evocative` region style on Earth.** Take the procedural terrain, forests, seas and mountains from `scene.wgsl` as region fields (beside the `drift-fields.js` subset) and draw them inside a region polygon on Earth (forests from WorldCover, seas, mountains from the DEM), with `real`/`evocative`/`blend` per region. Gate on the speed condition: a measured frame-time budget per region (step 6 harness) and the governor. | L | Needs 1, 2 and the step-6 harness; this is the owner's "if fast!". |
| 5 | **Governor response.** Today the pools only report. Let a quality step lower Drift's internal resolution and march steps, and let a pressure step release its data textures. | S–M | Needs only this commit. |
| 6 | **Merge the three Drift generators.** `drift-city/`, `src/expedition/` and the engine's `drift-cells.js`/`drift-fields.js` copy. Make the engine copy the source (WGSL modules plus a JS cell generator) and generate the others from it, with a pixel test like the one in §3. | L | Do after 4, when the shared parts are known. |
| 7 | **Space renderer precision.** `space.wgsl` uses float32 positions at planetary distance; move it to the relative-to-eye scheme of 1. | S | After 1. |
| 8 | **`titan-settler`.** When the owner answers which year the story's 100 years are, implement the mapping to `titan-utc`. | S | Owner's answer. |

## Files

- `src/engine/crs.js`, `src/engine/titan-time.js`, `src/engine/time-systems.js`, `src/engine/webmcp-world.js`
- `src/expedition.js`, `src/expedition/main.js`, `src/expedition/scene.wgsl`, `src/expedition/worldtools.js`,
  `src/main.js`
- Tests: `tests/crs.test.js`, `tests/titan-time.test.js`, `tests/time-systems.test.js`, `tests/webmcp-world.test.js`,
  `tests/depth.test.js`, `tests/drift-origin.test.js`, `tests/compact-city.test.js` (serves the engine modules now)

## 7. Owner direction, 2026-12-14: Drift is rebuilt on the engine (verbatim)

> 2,575 km
>
> Titan year - leave it confused and a point of muddled folklore.
>
> In general "Drift keeps its own raymarch renderer, camera, story and walkers" you are disobeying the clear direction
> I have set towards convergence with moglob, lucid, splats, compositing, scripting and automation via Lucid Goose
> initiative. We cannot afford a complete graphics pipeline for one sloppy demo game. If we can reproduce the best of
> Drift with our new tools, the world's our oyster. Confirm please.
>
> Re cameras, note that we should demystify them and associate with agents in the world. Possibly several active at
> once.

Consequences for this plan:
- The aim is not to bring Drift's pipeline onto engine conventions. It is to reproduce the best of Drift (the look,
  the procedural city and planet, the street-to-planet flight, the walkers and their home/work lives, the story
  hooks) as content on the shared engine: Lucid SDF fields, meshes, splats, compositing, the governor, the tool
  surface, the time systems and the named CRS. No separate renderer, camera, story runner or walker system.
- The step 9 work above (reversed-Z in the proxy pass, the Titan CRS, `titan-utc`, the shared timing and governor
  pools) stays useful: the CRS and time work are engine features; the depth and timing work keeps `#expedition`
  measurable while it is replaced.
- `src/expedition` and the engine's second Drift generator (`drift-cells.js`, `drift-fields.js`, `gpu-drift.js`) are
  to be retired once the engine version covers what they show. The root `drift-city/` is kept as the reference (no
  file is deleted without the owner's agreement), and is not developed further.
- Cameras become objects in the world: each camera has an owner (a person, an agent, a character, a story), a pose,
  a lens and a purpose, can be seen and named, and several can be active at once (the person's view, an agent's
  view for `describe_view`, a character's view, picture-in-picture, the XR eyes). Design:
  [cameras-20261214.md](cameras-20261214.md).

## 8. First slice on the engine: `#titancity` (2026-12-14)

Following section 7, one district of Drift City and the landscape round the city are rebuilt as content on the
shared engine, in the world `#titancity` (the id `titan` is Kraken Mare): Drift's generator as a module checked lot
by lot against `world.js`, lots as instanced meshes with the Titan facade kind, SDF forms (tea stall, crystal,
organic, pagoda, walker) baked and instanced, the sealed tubes with moving pods, the Org's signage from one atlas, a
terrain pyramid on Drift's `terrainAt`, people with a home and a workplace, IAU_2015:60600 and titan-utc, the shared
camera and the world tools. No renderer, camera, story runner or walker system of its own.

Inventory of "the best of Drift" with old-code locations and engine mappings, captures beside `#expedition` at the
same places, measurements, tests and the retirement plan for `src/expedition` and the second generator:
[titan-world-20261214.md](titan-world-20261214.md). Live after the next `app/` rebuild:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity
