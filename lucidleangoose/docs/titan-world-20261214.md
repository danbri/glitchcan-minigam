# Drift City on the engine: the `#titancity` world, first slice (2026-12-14)

Owner direction of 2026-12-14 (verbatim in [drift-convergence-20261214.md](drift-convergence-20261214.md), section 7):
Drift must not keep its own renderer, camera, story runner or walkers. "We cannot afford a complete graphics pipeline
for one sloppy demo game. If we can reproduce the best of Drift with our new tools, the world's our oyster."

This document lists what "the best of Drift" is, shows the first slice of it rebuilt as content on the shared engine,
gives the measurements, and gives the plan to retire `src/expedition` and the engine's second Drift generator.

- Route: `#titancity` (the id `titan` is already Kraken Mare). Live after the next rebuild of `app/` (not rebuilt by
  this work): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity
- Same places as `#expedition`: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=roof_1
  and https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=roof_1
- Options: `?place=<Drift place id or view id>` (`market_1`, `street_1`, `roof_1`, `conway_corner`, `aerial`, `edge`,
  and every id of `src/worlds/titan-places.json`), `?time=<ISO 8601 or day, dusk, night, snow>` (titan-utc),
  `?people=0`, `?crowd=<n>`, `?lite` (2 walkers a block in place of 5, fewer snowflakes); for measurement
  `?detail=<m>` (full-detail radius, default 450 m) and `?batch=0` (no merged draws). The haze is the compositor's
  layers node (`comp=L.nohaze~main@person`). Removed on 2026-12-15 (section 11.13.5): `?tubes=0`, `?signs=0`,
  `?far=0`, `?wild=0`, `?orbit=0`, `?haze=0`, `?snow=1`.
- Second slice (section 7): the whole city streamed by block on the globe frame of Titan, height haze and methane
  snow, street to orbit: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=aerial and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?time=snow

## 1. Inventory: the best of Drift, where it lives, how it maps to the engine

"Old code" is `drift-city/` (the reference, not edited) and its copy in `lucidleangoose/src/expedition/`
(`src/expedition/world.js` is byte-identical to `drift-city/src/world.js`). Status: **slice** = in `#titancity` now;
**part** = in the slice in a simpler form; **later** = not yet.

| Feature | Old code | Engine primitive | Status |
| --- | --- | --- | --- |
| The procedural city plan: 26 m lots, zones (financial core, neon strip, old town, Chinatown, works, spaceport, dorms, crystal gardens), heights, roofs, skywalks, giant blocks (megatower, Assembly Hall, Hive, pod fab) | `world.js` (`computeBase`, `computeCell`, `cellAt`, `zoneAt`, `farInfo`, `giantH`, `hallAt`, `hiveHas`, `fabHas`), `gen/design.js` | The same generator as a module, `src/engine/titan-gen.js` (`createDriftGen()`), checked lot by lot against `world.js` (`tests/titan-gen.test.js`); the plan to instanced meshes in `src/worlds/titan-city-plan.js` | slice |
| Facades: lit windows by floor, district tints | `scene.wgsl` (building SDFs, window shading) | Instanced boxes and drums with the Titan facade kind (`gpu-facade.js` `ldnTitan`, kind 4, a colour per instance) | part (window pattern, not Drift's per-type facades: no Conway's Life boards, no twisted glass) |
| Building forms that boxes cannot carry: crystal housing, organic towers, pagodas | `scene.wgsl` (crystal, organic, pagoda SDFs) | SDF baked once to a mesh (`sdf-mesh.js` `meshSDF`) and instanced: `src/worlds/titan-forms.js` | slice |
| The sealed traffic tubes: two lanes per street at 11 m, straight, undulating or twisting; junction drums, stations, columns; pods in them | `scene.wgsl` 755-990 (`tubeOff`, `tubesFx`, junctions), traffic in `main.js` | `tubeOff` ported exactly; glass cylinders in 13 m pieces (one instanced draw), drums and columns instanced, 384 pods moved each frame on `tubeOff` | slice |
| The night market and the tea stall | `scene.wgsl` `propSDF` case 1 (about line 1216), market plazas (`fl & 16`) | Tea stall SDF ported to JS, baked, instanced in rows of six; lantern strings as emissive instances | slice |
| The Org's signage: blade signs, shop bands, screens, emigration and sign-off posters, the U1-atom and hexagon emblems | `scene.wgsl` 4066-4130 (`posterLine`, `posterPick`, `posterLook`), word list in `tables.js` | One canvas atlas (16 neon words, 6 posters after `posterLook`), one merged quad mesh (797 quads), unlit material | part (static; Drift's posters change and flicker) |
| The planet's landscapes: Titan's regions (Kraken Mare, Ligeia Mare, Xanadu, Shangri-La, Selk and others), terrain, lakes, dunes | `world.js` (`terrainAt`, `terrSurfAt`, `biomeW`, `geoField`), `titan.js` (`FEATURES`) | Terrain pyramid with a procedural height source: `src/worlds/titan-terrain.js` (planar quadtree, 32 x 26 m leaves, screen-space error 4 px, governor pool `titan-terrain`), sampling Drift's `terrainAt` | part (26 km square round the city; no lake surface, no wild forest yet) |
| Haze and light at Titan's distance: amber day, dusk, Saturnshine night, methane snow | `main.js` looks (Amber day sun, fog), `post.wgsl`, height-exponential fog (`fogParts`) | Engine sky (`gpu-ocean.js` bake from the preset: top, middle, horizon, halo, Saturn as the planet disc), height haze in the mesh pass (`preset.haze`, `gpu-mesh.js`: Drift's `fogParts` constants), the snow look with flakes (`createSnow`), lights from titan-utc | slice (no bloom; the sky itself is not hazed; section 7) |
| Saturn in the sky, the Sun from Titan's real orbit | `titan.js`, `space.wgsl` | `titan-time.js` (`titanSkyAt`) for the Sun and Saturn; Saturn as the preset planet (angular radius 0.049 rad) | slice |
| The street-to-planet flight, the space view, the moons, destinations (Ontario Lacus, Selk, Shangri-La, Sotra) | `main.js` (NAV), `space.wgsl`, `geo_*.json`, `titan.js` | Globe frame of Titan (`geo-frame.js` with `BODIES.titan`), vertical floating origin, `globe-camera.js`, `go_to {lat, lon, alt_m}` up to 10,000 km on `globePath`, a planet sphere coloured from Drift's geography | part (section 7: no destinations' terrain, no rings or moons, no hazy limb) |
| Walkers with a home and a workplace | `world.js` (walker placement), `pick.js` (`personPlaces`), `scene.wgsl` walker figures | Fictional residents (`src/worlds/titan-people.js`): a home lot and a work lot each, a route on the pavements, a timetable; a baked SDF figure, instanced, moved each frame; home/work in a city graph (`cityGraph`) the tools read; 5 a block in every block drawn in detail; listed by `list_characters` and followed by registry cameras (section 7) | part (no gait; agent-control characters later) |
| Story hooks: 50 room-scale places, the Ink story, rooms (venues), talking heads, music in the venues, the ship's guided flight | `tales.js`, `rooms.wgsl` and `rooms/*.wgsl`, `heads.js`, `venue.js`, `guide.js`, `places.json` | Places: `titan-places.json` (54 addresses) as `?place=` and `go_to {place}`; story through the foafos story runner (`# WORLD:`), rooms as baked SDF interiors, heads as splats | part (places and pins only) |
| Conway's Life in the tower windows | `life.js` | A small storage texture read by the facade kind | later |
| Sound: positional, sound speed 198 m/s, venue music | `audio.js`, `venue.js` | Engine audio (not yet a system) | later |
| The city map, the assist panel, feel, Morse | `map.js`, `assist.js`, `feel.js`, `morse.js` | Shell panels and tools over the city graph | later |
| Tools: get_view, describe_view, find_places, go_to, features_at, set_time | `worldtools.js` | `webmcp-world.js` Titan branch, now also served by `world.titanCity.api` (one-line hook) | slice |

Knowledge graph: the engine's `knowledge-graph.js` refuses person, home and address fields (`FORBIDDEN_FIELD`, a guard
for real data). Drift's residents are fictional and have no names, but the guard is right to stay strict, so the
people of `#titancity` are kept in the world's own graph (`cityGraph(plan, people)`: buildings with `homes` and
`workers`, people with `home` and `work`), not in the shared graph. `features_at` reports them by id only
(`person:12`).

## 2. What the slice shows

One district of Drift City, 600 m round the night market on Orchid Walk (Drift place `market_1`, local -221, 48 m),
and the landscape round the whole city, on the engine's own passes:

- Coordinates: IAU_2015:60600 (Titan sphere, 2,575 km, owner-confirmed). Local metres x east, z south of the city
  centre (58 N, 42 E), shown at 0.1 world unit per metre (as `#moglob`). `toTitan` and `fromTitan` are Drift's
  gnomonic map (`geoN`); every instance and terrain patch drops by the sphere's curvature, `(x^2 + z^2) / 2R`.
- Time: titan-utc. Default instant 2026-12-17T00:00:00Z: the Sun 22.5 degrees up in the south, Saturn 23 degrees up
  in the south-west. `?time=` and `set_time` change it; a lighting name (day, dusk, night) also works. The Titan
  year stays as the owner wants it, confused and a point of muddled folklore: nothing here names a Titan year.
- Content: 1,670 lots; 2,198 building parts (walls, ledges, caps, gables, drums, domes, rings, masts, skywalks,
  23 crystal houses, 99 organic towers, pagodas); 3,872 tube pieces, 514 junctions and columns, 384 pods; 30 tea
  stalls in 5 markets; 797 signs; 243 park trees (`nature-forms.js` broadleaf, level 1); 106 to 160 people walking;
  14,493 skyline boxes out to 7 km (Drift's `farInfo`); the terrain pyramid (52 to 55 patches).
- The shared camera (player.js), the engine sky, fog, governor and tools. The world sets no `world.expedition`, so the
  engine's normal frame path draws it.
- Tools: `get_view` (eye in IAU_2015:60600 and local metres, district, nearest place, titan-utc clock),
  `describe_view` (district, buildings near the looked-at point with their homes and workplaces, people walking),
  `find_places`, `go_to {place | lat, lon, alt_m}` (glides with the shared camera; refuses points outside the 26 km
  square), `features_at` (district, lot, building, ground, liquid, residents and workers), `set_time`.

Captures (Chromium headless shell 1243, Dawn on SwiftShader, `?offscreen`, 960 x 600; the engine at Rendering 1,
`#expedition` at its Compact tier, the only tier that draws in software):

![market_1: titancity and expedition](img/titancity-vs-expedition-market_1-20261214.jpg)
![roof_1: titancity and expedition](img/titancity-vs-expedition-roof_1-20261214.jpg)
![street_1: titancity and expedition](img/titancity-vs-expedition-street_1-20261214.jpg)
![The district from the air](img/titancity-aerial-20261214.jpg)
![The city and its landscape from 2.5 km](img/titancity-edge-20261214.jpg)
![The market at night (titan-utc 2026-12-21T12:00Z)](img/titancity-market-night-20261214.jpg)

What the side-by-side shows: the same lots, roof edges and street lines at the same place (the frame and the
generator agree). Differences: `#expedition` has height haze, bloom, falling snow and violet park trees; its towers
have Drift's own facades (Life boards, arched old-town windows). `#titancity` has sharper geometry, a flat facade
pattern, brown park trees (the green bake tinted; a Titan tree palette is a later step) and larger, darker market
stalls (scale 1.6 against Drift's figure; not yet matched). The `#expedition` camera has its own field of view and
clock, so its sky differs.

## 3. Measurements

Software renderer: relative numbers only, never a speed claim for a device. Bench harness, scenario `titancity`
(added to `src/bench/scenarios.json`: the market, Ferry Street, the rooftop, the aerial view), run with `london` for
reference: [bench/2026-12-14-0cc18098-titancity.md](../bench/2026-12-14-0cc18098-titancity.md). The tree had other
agents' uncommitted work in it at the time of the build.

| Scenario | Draws (median) | Vertices drawn (median) | GPU scene pass (median) | CPU work p95 | Governor vertices |
| --- | --- | --- | --- | --- | --- |
| titancity | 40 | 2,832,177 | 3,752 ms | 91 ms | 74,481 (terrain) |
| london | 84 | 2,381,980 | 2,174 ms | 14 ms | - |

Triangles in the scene (all instances, before frustum culling), from the market capture: about 1.06 million.
The largest: park trees 205 k (243 x 842), skyline 174 k (14,493 boxes), organic towers 97 k, tube glass 93 k,
tea stalls 86 k, walkers 79 k, junctions and columns 99 k, pods 43 k, crystal houses 36 k, terrain 120 k. Before the
bake sizes were cut (walker 18 cells, tea stall 28, organic 28, crystal 36) the total was 1.44 million and the
harness counted 3.98 million vertices.

Build costs (Node and browser): the plan 150 to 240 ms; the terrain's first update 430 to 820 ms for 52 to 55
patches (63 to 67 k vertices, 120 to 127 k triangles, 4.2 MB in the governor); the forms bake once per page.

`#expedition` cannot run under the harness (its own frame path). In the same headless setting its Compact tier
showed 1 to 3 frames a second on its own counter, `#titancity` 0.2 to 0.4. These are not comparable as speeds:
Compact renders at a fraction of the size and upscales; the engine draws every instance at full size.

The obvious next cuts, in order of size: distance levels for the park trees and organic towers (the `nature-forms`
levels 1 to 3 exist), merging the skyline boxes per block (the chunked batching work, `mesh-batch.js`), culling tube
pieces by block, and baked impostors for the far skyline.

## 4. Tests

- `tests/titan-gen.test.js`: the generator module against `drift-city/src/world.js` evaluated in a VM: Titan features,
  `GEO.feats`, the sign table, `terrainAt` on a 49 x 49 grid, `cellAt`, `zoneAt` and `farInfo` on 10,481 lots,
  `heightAt`.
- `tests/titan-city.test.js`: the gnomonic map both ways and its scale (1 km east is 1 km on the sphere), the titan-utc
  Sun in local axes, the district plan, the terrain pyramid and curvature, residents (home, work, route, timetable,
  graph), the baked forms, and the world built in Node with a stand-in world and camera: every tool, `go_to` place and
  point, the refusal outside the slice, `set_time` by look and by `sun_iau`.
- Whole suite (`node --test --experimental-test-isolation=none tests/*.test.js`, Node 22), on top of the globe frame
  (2fd407e0) and cameras (27d6408a) commits: 677 tests, 669 pass, 8 skipped, 0 fail.

## 5. Retirement plan

No file is deleted without the owner's agreement. `drift-city/` stays as the reference.

What stays only in `src/expedition` after the second slice (section 7): Drift's facades (Life boards, per-type
windows); bloom and the night smog; the space view, Saturn's rings and the moons; the destinations (Ontario Lacus, Selk,
Shangri-La, Sotra and their terrain files); the wild forest, lakes and their liquid surface; walker gait and
crowds; the 50 story places' rooms, the Ink story's world tags, talking heads, venue music, the guided flight, the
city map, sound, assist and feel panels; the `titan_*` tool set (`installTitanTools` in `main.js`).

What stays only in the engine's second generator (`src/engine/drift-cells.js`, `drift-fields.js`, `gpu-drift.js`,
`src/worlds/drift.js`, the `#drift` world "Drift Harbour"): the harbour arm and its water, the editable lot heights
(stored in localStorage), the analytic SDF lots drawn by `gpu-drift.js`, and its traffic (`drift-traffic.js`).

Order to move them (each step a commit with a capture beside `#expedition` and a bench run). Updated after the
second slice (section 7):

1. Done (section 7): the whole city streamed by block under the governor, merged batches. Next in this step: fewer
   vertices for the Quest (tube pieces merged per street line, park trees at the `nature-forms` levels 2 and 3 by
   distance, far boxes beyond the haze dropped), and the batch rebuild spread over frames.
2. Done in part (section 7): height haze in the mesh pass and the snow look. Still to do: bloom from the engine's
   compositing, Drift's neon smog at night (the second term of `fogParts`), the haze on the sky itself, the four looks
   matched side by side with `#expedition`.
3. Facades: Drift's per-type window patterns as facade kinds, Life boards from `life.js` as a small texture. Life
   boards done (section 11, `src/engine/life-board.js`); the per-type window patterns were already facade kinds 4 to 6.
4. The harbour: move `#drift`'s harbour arm and editable heights onto the same plan (lots as data, edits in the
   world's graph), water from the engine water pass. Then `drift-cells.js`, `drift-fields.js`, `gpu-drift.js` and
   `worlds/drift.js` have no unique feature left (ask the owner before removing them).
5. Planet scale, done in part (section 7): the globe frame of Titan, the vertical floating origin, the globe camera,
   the street-to-orbit flight on `globePath` and a planet sphere. Still to do: the landscape on the geodetic pyramid
   of `terrain.js` with a Titan body (so the landscape covers the planet, not a 26 km square), lakes as a liquid
   surface, the destinations' terrain files as height sources, the space view (Saturn, rings, moons) as sky content,
   and a Titan rule for the sky's thick haze at altitude.
6. People: walkers as agent-control characters with a gait (the engine's gait work), crowds by district, their
   home/work graph kept fictional and local. Done in part: walkers are characters for the tools and registry
   cameras can follow them.
7. Story: the 50 places as place layers, the Ink story through the foafos story runner with `# WORLD:` tags, rooms as
   baked SDF interiors, talking heads as splats, venue music and sound as engine systems, the guided flight as a
   camera path. Guided flight done (section 11, `src/worlds/titan-guide.js`): the full route's four bar stops wait
   for the rooms.
8. Tools: give `#titancity` the `titan_*` tools (done, section 11: registered through `installTitanTools` for
   `#titancity` as for `#expedition`, with `start_tour` and `stop_tour`); then `#expedition` has no unique feature left, and the owner decides
   about `src/expedition` (proposal: keep `drift-city/` as the reference, remove the copy).

## 6. Not verified

- No real GPU: every capture and number is from SwiftShader. Frame rate, GPU time on a Quest 3 or a phone: unknown.
- Other agents' work: the measurements were made with their work in progress in the tree. After the globe frame
  (2fd407e0) and the cameras registry (27d6408a) were committed, the rooftop capture was made again and is the same;
  the bench was not run again. (Since section 7 `#titancity` uses the globe frame's body support and the cameras
  registry; see 7.4 for what that slice did not verify.)
- The WebGL fallback path (the GLSL copy of the facade in `titan-city.js`) was not rendered.
- WebMCP tools were called through `world.titanCity.api` and once through `lucidGoose.tools.call('get_view')` in a
  browser; the other tools through `webmcp-world.js` (for example `go_to` with `lon`, `lat` in the Titan branch,
  `set_time` with `time_system: 'titan-utc'`) were not called end to end in a browser.
- Walker figures and pods were checked as counts and positions, not looked at closely in captures.
- XR and the headset were not tried.

## 7. Second slice: the globe frame, the whole city by block, haze and snow, street to orbit (2026-12-14)

Steps 1, 2 and part of 5 of the retirement plan (section 5). Same route, `#titancity`. Live after the next rebuild of
`app/` (not rebuilt by this work):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=aerial

### 7.1 What changed

- **Globe frame, no private curvature drop.** `titan-terrain.js` `titanGlobe(scale)` is `globeFrame(enuFrame(42 E,
  58 N, 0, BODIES.titan))` (geo-frame.js, IAU_2015:60600 sphere, 2,575 km). Drift's local (x, z) is the gnomonic map
  of that frame's tangent plane, so `onSphere(x, z, h)` (the point on the ray from the body's centre through
  (x, 0, z), at h above the sphere) is the frame point exactly: it equals `globe.point(toTitan(x, z), h)` to under
  1 mm out to 540 km (`tests/titan-stream.test.js`). Every terrain vertex, block, walker, pod, pin and view is placed
  with it; a block or walker stands on the sphere's normal (`tiltAt`). `fromSphere` is the inverse.
  `world.globe` is that globe and `world.originOptions.vertical` is true: the floating origin moves in 3D and the mesh
  pass takes heights from the body uniform (`bodyUniform`, `heightOf`). `curvatureDrop` (the parabola) stays only as
  an estimate for tests.
- **Cameras.** The person's camera gets `globe-camera.js` each frame (up = the sphere's normal under the target,
  near and far planes from the altitude above 4 km, the tilt limit from altitudes). The city's tools take the call's
  camera from the registry (`webmcp-world.js` passes `{ camera }` to `world.titanCity.api.call`): an agent's look
  camera gets its own `get_view`, `describe_view`, `features_at` and `go_to` (a jump; the person's view does not
  move). `list_cameras`, `create_camera` and `camera` on tools now work in `#titancity`; `#expedition` keeps the one
  camera and the old note. Walkers are characters for the tools: `list_characters` gives the 12 nearest walking
  (id, home, workplace, position) and a camera with `follows: "person:<block>:<k>"` keeps one in view
  (`world.titanCity.locate`).
- **The whole city, streamed by block** (`titan-city-plan.js` `planBlock`, `farOfBlock`, `cityBlocks`;
  `titan-city-stream.js`). The city is 339 blocks of 8 x 8 lots (208 m, Drift's big block, so each landmark is in one
  block); 310 have far boxes (16,108 boxes, one per lot, Drift's `farInfo`, planned in 90 ms). Blocks within 450 m of
  the eye (from the block's edge, with the eye's height above 120 m counted; divided by the governor's SSE factor:
  225 m on the quest tier) are drawn at full detail: the buildings, tea stalls, lights, park trees, the tube pieces
  of their own street lines and junctions, signs, 5 walkers and 2 pods a tube line. A block leaves detail 90 m
  further out (hysteresis). Three detail blocks are made a frame (about 3 ms each in Node); a jump makes the 64
  nearest at once. Detail items report to the governor pool `titan-city` (bytes, and vertices = template vertices x
  instances); the pool refuses a block when there is no room (it then stays far), offers hidden ones as idle items,
  and frees those hidden for 600 updates. `planDistrict` (the first slice) is kept and is now built from the same
  per-lot code (`planLot`, `planGiant`); its numbers did not change (1,670 lots, 2,198 parts, 3,872 tubes).
- **Merged draws** (`mesh-batch.js`, grid Infinity, as `#moglob`): one batcher for the far boxes, one for the detail
  blocks, so a block coming into detail does not copy the whole skyline. Every block is an item; the batchers merge
  by shape and material, so the whole city is about 15 draws (14 detail meshes + 1 skyline) whatever the number of
  blocks, and the renderer culls the merged instances one by one (`cullInstances`). The terrain patches are merged
  the same way (1 draw in place of 52 to 55).
- **Height haze** (`gpu-mesh.js`, 15 lines, no new pass): a world sets `preset.haze = { density, falloff, clear }`
  (world units) and the mesh pass replaces its linear fog with Drift's `fogParts`: extinction
  `density x exp(-falloff x height)` integrated along the ray in closed form (heights from the body uniform, so it
  is right on the globe), clear for the first `clear`, compressed beyond 57 x clear, coloured towards the key light
  near the sun. Constants from Drift: falloff 0.012 per metre (83 m scale height), clear 35 m, density per look
  (`HAZE`: day 0.0019, dusk 0.003, night 0.0034, snow 0.0042 per metre). Worlds without `preset.haze` are as before
  (the uniform slots were unused: `origin.w`, `key.w`, `down.w`). A compositing pass would also haze the sky; the
  engine sky is already the haze colour at the horizon, so the in-pass version was chosen (no extra full-screen pass).
- **Methane snow** (`createSnow`): Drift's fourth look (`LOOKS.snow`, `set_time {time: "snow"}`, or `?snow=1`):
  2,400 flakes (900 with `?lite`) in a 70 x 36 x 70 m box round the eye, each flake fixed in the air with its own fall
  speed (0.6 to 1.1 m/s) and drift, one instanced draw written only while it is shown.
- **Street to orbit** (`go_to {lat, lon, alt_m}` up to 10,000 km, `ALT_MAX_M`): any point of Titan. In the 26 km
  landscape square the ground is Drift's; elsewhere `titanPlanet`, a 160 x 80 sphere 40 m under the IAU sphere with
  vertex colours from Drift's own large-scale geography (`geoField`, `biomeW`: seas, dune belts, uplands), drawn from
  1.5 km above the ground. Glides longer than 20 km follow `globePath` (webmcp-world.js: the great circle, the range
  in log space with a hop). `describe_view` from high up names the point under the view and its distance from the
  city. The titan-utc sky (Sun from Titan's orbit, Saturn as the planet disc) is unchanged; the sky pass turns to
  black space from 20 to 150 km as on Earth (another agent's file, not changed here).

![The whole city from the city edge view: far boxes, haze thinning with height](img/titancity-whole-city-20261214.jpg)
![The night market in the snow look](img/titancity-snow-20261214.jpg)
![Titan from 4,000 km over 40 N 60 E: the planet sphere, Drift's seas in the north](img/titancity-globe-orbit-20261214.jpg)

### 7.2 Measurements

Software renderer: relative numbers only, never a speed claim for a device. Bench harness (`scripts/bench.mjs`),
960 x 600 at Rendering 0.5, Chromium headless shell 1243 on SwiftShader; 3 to 27 frames a run, so medians move by
tens of per cent between runs of the same build. Files: `bench/2026-12-14-d6fe5b8f-before.*` (origin/master at
d6fe5b8f, clean tree), `-after.*` (this work, one batcher), `-extra.*` (this work, two batchers, `gputime=split`, with
`?haze=0`, `?snow=1`, `?batch=0` as one-off scenarios that are not in the catalogue).

| Scenario `titancity` (market, Ferry Street, rooftop, aerial) | Draws (median) | Vertices drawn (median) | GPU scene pass (median) | CPU work (median / p95) |
| --- | --- | --- | --- | --- |
| Before (first slice: one 600 m district + 14,493 skyline boxes, 52 to 55 terrain draws) | 40 | 2,833,269 | 4,866 ms | 9.0 / 104 ms |
| Before, `gputime=split` | 40 | 2,834,421 | 7,540 ms (before fields) | 45 / 58 ms |
| After, whole city by block, merged (one batcher) | 17 | 1,806,435 | 4,387 ms | 13 / 330 ms |
| After, `gputime=split` (one batcher) | 17 | 1,806,435 | 4,218 ms (before fields) | 20 / 226 ms |
| After, two batchers, `gputime=split` | 18 | 1,806,435 | 2,855 ms | 15 / 131 ms |
| Same, `?haze=0` | 18 | 1,806,435 | 2,889 ms | 7 / 197 ms |
| Same, `?snow=1` | 19 | 1,864,035 | 2,485 ms | 23 / 181 ms |
| Same, `?batch=0` (every block its own draws) | 246 | 1,342,119 | 4,071 ms | 58 / 76 ms |

New scenario `titancity-wide` (in the catalogue): the market, the harbour arm 4 km away, the city from 3 km, Titan
from 800 km. Draws median 4, p95 10 to 17, max 17; vertices median 663,603; GPU scene pass median 1,256 ms (526 ms
before fields with `gputime=split`).

Reading:

- Draws: 40 to 17 or 18 for the same path, now with the whole city in it, and 4 from 3 km up and from orbit. The
  Quest target (100 to 120) leaves room. Without merging the same city is 246 draws.
- Vertices drawn: 2.83 M to 1.81 M (per-instance culling of the merged batches; the first slice drew every skyline
  box). Still too many for a Quest (Meta's guide: about 400 k triangles a frame, `quest-webxr` skill): the largest
  are the tube pieces (about 285 a block, 26 vertices each), the far boxes and the park trees (426 vertices each).
- Height haze: no difference within the noise (2,855 ms with it, 2,889 ms without): the formula runs per fragment in
  the existing pass (two exponentials and two `heightOf` calls).
- Snow: +1 draw, +57,600 vertices; GPU time within the noise.
- CPU: the median is a little higher (the per-instance culling of about 30,000 merged instances when the camera
  moves); the p95 is the jumps of the scenario (`go_to` with `animate: false`): planning and building the blocks of
  the new place and rebuilding the merged detail batch (42 to 84 ms in the browser; 7 ms in Node for a walk of one
  block). Two batchers cut the p95 from 226 to 131 ms with `gputime=split`.
- Governor: pool `titan-city` about 0.8 to 0.9 M of the desktop tier's 1.5 M vertices at the market; on the quest
  tier (SSE factor 2) the detail radius halves and the pool refuses blocks over the 400 k cap
  (`tests/titan-stream.test.js`; not measured in a browser).

### 7.3 Tests

`tests/titan-stream.test.js` (new, 4 tests): `onSphere` against `globeFrame` and `tiltAt` against the body's normal;
a block plan against the district plan (same lots), each street piece and junction in one block only, 339 blocks;
the stream (detail near the eye, none from 2 km up, the quest tier's smaller radius and refusals); the world in Node
(the globe and vertical origin, the merged city in at most 24 meshes, at most 40 draws in the scene, detail following
the camera 3.7 km away). `tests/titan-city.test.js`: `go_to` to 0 N 0 E at 400 km (the eye's position and the globe
camera's far plane past the horizon), the refusal over 10,000 km, the snow look and the haze preset, a look camera
moved by `go_to` while the person's view stays. `tests/titan-gen.test.js` (the generator against
`drift-city/src/world.js`) is unchanged and passes. Whole suite (Node 22): 677 tests, 669 pass, 8 skipped, 0 fail
(origin/master before this work: 673, 665 pass).

### 7.4 Not verified

- No real GPU: all from SwiftShader; nothing about a Quest 3 or a phone. The app's adaptive quality switched to Lite
  during the orbit captures.
- The haze was checked by eye in captures (the far city fades with distance, less from higher up) and by its cost;
  its colours were not matched to `#expedition` look by look.
- The planet sphere's colours are a guess from Drift's geography fields (no lakes' liquid surface, no Selk,
  Shangri-La or Sotra terrain), and the step from the landscape square down to the sphere (40 m plus up to 500 m of
  chord sag at 100 km chords) was not looked at from low altitude near the square's edge.
- The glide along `globePath` was run in Node only; captures used instant jumps. The sky at orbit (black space above
  150 km) is the Earth rule of the sky pass, not Titan's thick haze.
- Look cameras, `list_characters` and follow cameras were tested in Node against the city's api; `list_cameras`,
  `create_camera` and a follow camera were not called end to end in a browser.
- Walkers in blocks that leave detail disappear at once (no fade); a block's 5 walkers keep to their block.
- The WebGL fallback (the GLSL facade) and XR were not tried. The batch rebuild after a jump is a visible hitch.

## 8. Levels of detail for the Quest, and a jump spread over frames (2026-12-15)

The next steps of section 5 that make `#titancity` cheaper. Same route; live after the next rebuild of `app/` (not
rebuilt by this work): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1

### 8.1 What changed

- **Two bands in a detailed block** (`titan-city-stream.js`). A detailed block is now three batch items: the core
  (buildings, lights, signs) and two bands of which one is shown: `near` within 120 m of the eye (block edge; divided
  by the governor's SSE factor, so 60 m on the quest tier; 30 m hysteresis) and `mid` out to the detail radius.
  The bands hold the shapes that change with distance:

  | Shape | Before (indices an instance) | Near | Mid |
  | --- | --- | --- | --- |
  | Tube pieces | 13 m, 12 sides (72) | 26 m, 12 sides; a straight line one piece a run | 52 m, 8 sides (48) |
  | Junction drums | 24 sides, capped (288) | 16 sides (192) | 10 sides (120) |
  | Columns | 24 sides, capped (288) | 10 sides, open (60) | 6 sides, open (36) |
  | Park trees | level 1 (2,526) | level 1 | level 2 (600) |
  | Tea stalls | 28 cells (8,628) | 28 cells | 14 cells (1,920) |
  | Organic towers | 28 cells (2,940) | 28 cells | 20 cells (1,368) |
  | Crystal houses | 36 cells (4,740) | 36 cells | 24 cells (1,962) |

  Tube spans come from the block's runs (`planBlock` `tubeRuns`, `tubeSpans`): each span is straight between two
  points on Drift's `tubeOff`, so a 26 m span sags under 9 cm from the curve and a 52 m span under 35 cm, against a
  tube radius of 1.7 m.
- **Far boxes**: no bottom face (30 indices for 36), and a block's far boxes are not drawn when the height haze
  hides even its tallest box from the eye (`farVisible`, the mesh pass's own formula; the haze must leave under
  0.25 % of the colour). By day this hides almost nothing (a 65 m box 5 km away keeps 0.45 % at street level); at
  dusk, at night and in snow it hides the far city from the street.
- **Batches in chunks with a time slice** (`mesh-batch.js` `budgetMs` and `batchChunk`, no change to its core):
  the detail batcher in chunks of 4 x 4 blocks, the far batcher in chunks of 8 x 8 blocks, 3 ms a frame. A block
  going into detail keeps its far boxes until the detail batcher draws its core (`stream.settle`), so a chunk that
  waits its turn leaves no hole.
- **Terrain patches over frames** (`titan-terrain.js`, `budgetMs` 4): missing patches are built nearest first, at
  least one an update; a patch not built yet is covered by its built children or its nearest built ancestor. The
  terrain's error limit is also multiplied by the governor's SSE factor.
- **Walkers and pods fade** (`createFader`): when a block gains or loses detail, its walkers and pods grow from or
  shrink to nothing at their feet over 1.5 s, in place of popping. (A shrink, not an alpha fade: the mesh pass has
  no per-instance opacity.)
- `scripts/titancity-browser.mjs`: captures of the standard views (each view its own page load, captured when the
  stream and batches are still), pixel differences of two capture folders, and side-by-side pictures with
  `#expedition`.

### 8.2 Measurements

Software renderer: relative numbers only. Bench (`scripts/bench.mjs --only titancity,titancity-wide --variants
plain`, 960 x 600 at Rendering 0.5), both builds run one after the other on this VM with nothing else running:
`bench/2026-12-15-f453a7da-base.*` (origin/master f453a7da) and `bench/2026-12-15-f453a7da-lod.*` (this work). Only 3
to 10 frames a run: frame times move by tens of per cent between runs; draws and vertices are the reliable columns.

| Scenario | Draws (median) before / after | Vertices drawn (median) before / after | Governor vertices before / after | CPU work p95 before / after |
| --- | --- | --- | --- | --- |
| titancity | 20 / 52 | 1,617,111 / 1,008,987 | 656,975 / 451,625 | 373 / 152 ms |
| titancity-wide | 4 / 18 | 663,603 / 796,179 | 497,703 / 433,271 | 665 / 447 ms |

All instances of the scene before frustum culling (Node, `titanCity` with a stand-in world, indices x instances):

| View | Desktop tier before / after | Quest tier before / after |
| --- | --- | --- |
| market_1 | 3,294,516 / 1,686,912 | 1,813,866 / 1,284,762 |
| street_1 | 3,473,394 / 1,719,654 | 1,804,614 / 1,096,884 |
| roof_1 | 3,473,394 / 1,757,316 | 1,804,614 / 1,227,516 |
| aerial | 2,923,626 / 1,341,960 | 960,048 / 863,400 |
| edge | 962,964 / 865,710 | 960,048 / 863,400 |

Pixel difference (`titancity-browser.mjs --diff`, mean of |RGB| per pixel in levels of 255, and the share of pixels
over 8 levels), this work against the base build at the standard views; two captures of the base build give the
noise (walkers, pods and snow move between captures):

| View | Base against base | This work against base |
| --- | --- | --- |
| market_1 | 0 / 0 % | 1.26 / 2.8 % (the pods in the tubes are at other places) |
| street_1 | 0.13 / 0.3 % | 0.20 / 0.42 % |
| roof_1 | 0.22 / 0.23 % | 1.57 / 7.35 % (pods; mid-band trees and tubes) |
| aerial | 0 / 0.01 % | 0.01 / 0.03 % |
| edge | - | 0.21 / 0.18 % |

Frame cost of streaming in Node (stream, batches and terrain, one update), after a jump: the edge view (from
street level to 260 m up) 242 ms before, 36 ms after (the terrain had built all its patches in one frame); a jump in
the city 10 to 25 ms; the aerial view 107 ms before, 72 ms after (single large terrain patches).

Reading:

- Vertices drawn in the `titancity` path: 1.62 M to 1.01 M (-38 %). Still over the Quest guide (about 400 k a
  frame); what is left is the terrain pyramid (about 360 k before culling, its distance rule, not its error, sets its
  size) and the far boxes (about 430 k before culling). Both are the next cuts (a coarser terrain rule on the quest
  tier; far boxes merged per block with a roof-line impostor beyond 2 km).
- Draws: 20 to 52 (chunks cost draws: about 22 kinds a detail chunk). Under the Quest guide's 100 to 120.
  `titancity-wide` rose from 4 to 18 for the same reason (far chunks), and its vertex median rose 20 %: not
  explained yet (the far boxes kept while a chunk waits, during the four jumps, are one cause to check).
- The jump hitch: the city batches now rebuild a chunk or two a frame (max 25 to 40 ms in Node for one chunk, from
  one rebuild of the whole city); the terrain no longer builds a whole new pyramid in one frame.

### 8.3 Not verified

- No real GPU; nothing about a Quest 3. Frame times on SwiftShader are too noisy for a speed claim.
- The fade was checked in Node (`createFader` test) and not looked at in a moving browser capture.
- The haze test of far blocks was checked against the formula by hand, not by a capture at night.

## 9. The look: Drift's night market as the target (2026-12-15)

The owner's words (2026-12-15, by the coordinator), verbatim:

- On #titancity: "This seems less moody arty detailed and evocative... just blocks like a procedural coty screensaver
  demo".
- "Original night market was a thing of beauty!
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1 Issues with it are -perf
  -art and content entangled with adhoc one off engine - no physics - all animations are identical loops of loops -no
  real characters".
- On the live build eefe4e24: "Drift - i don't see the alleged fading walkers. Does remind me of old dick tracy
  cartoons."
- A phone screenshot (iOS Chrome, Lite) from above: flat brown ground, a dark disc at every crossing, a dark chain of
  spheres, plain lilac boxes.

So the target is #expedition at market_1: Drift's art kept as data on the shared engine, and fast. Characters,
physics and varied animation are another agent's work; vehicles too (a yellow cab for Canary Wharf, a robotaxi for
#titancity, through a small hook in the titan files). This section does not start them.

### 9.1 What changed

- **Facades (Drift's look, in the shader).** The Drift City facade material has the name `Drift City facade`;
  `gpu-facade.js` `classifyFacade` gives it kind 5, `ldnDrift`: windows lit by the sun's height (day 0 to 1), three
  window kinds by lot (a 2.9 m grid, 1.6 m ribbons, tall narrow 2.2 m), a lit share of 0.22 by day to 0.42 at night,
  warm and cyan panes, Conway's Life boards on one tower in eight (1.2 m cells, a generation every 0.6 s, Drift's
  `lifeClassCol` colours), and roof plant on a 4 m grid with red lights at night. No geometry is added. The WebGL
  fallback keeps its plainer GLSL pattern.
- **Lens and grade (one pass).** `gpu-night.js` keeps one full-screen lens pass after dark; with
  `preset.grade = 'drift'` the same pass also applies Drift's `post.wgsl` grade: an S curve (0.28), saturation 1.2,
  the split toning (violet-teal shadows, peach highlights, lifted blacks `c*.93 + (.035,.03,.045)`) and the vignette.
  `?bloom=0` removes the pass, `?grade=0` keeps bloom without the grade. `field-gpu.js` passes `preset.grade` (one
  line).
- **Market.** Tea stalls at Drift's own size (1.15, was 1.6) with red and amber canopies brighter than the bake;
  lanterns 0.34 wide (was 0.22) and 3.2 times brighter; a warm lamp (#ffb25a) under each stall.
- **Flora.** Park trees get Drift's Titan flora tones (material 4: ochre, maroon, olive, varied by tree).
- **Night air.** The night fog colour is #2a2233 (Drift's night fog with its violet street smog mixed in).
- **From above (the owner's screenshot).** The dark disc at each crossing was the tube junction drum: the material
  had a metalness of 0.6 and reflected a dark environment. It is now painted (metalness 0.15) in Drift's
  bronze-green (material 64); stations are dark glass. The dark chain of spheres was an organic tower: the bake was
  six stacked bulbs in dark olive. It is now Drift's shape (`organic()` in scene.wgsl: one swaying column that narrows
  by a third to a rounded cap) in the mean of Drift's pale concrete and dark glass bands (the bake cells, 1.5 to 3 m,
  cannot hold the 4.2 m floor stripes).
- **Walkers.** The fade worked, but there were 5 residents per block (2 with `?lite`), many blocks have no homes or
  workplaces and so none, each walks about a third of the time, and residents only walk home to work on the
  pavements: one or two walkers in a street and none in the market. Now 96 per block (40 with `?lite`), and each
  night market has strollers (8 a market lot, 4 with `?lite`) that walk loops of the aisles between the stall rows
  and stop a few seconds at the ends (`marketStrollers`, the same timetable as a resident; not a character system).
  The crowd is taken from the nearest blocks first, strollers first, up to 320 (160). The walker bake is coarser
  (14 cells, 1,320 indices; it was 18 cells, 2,244), so the crowd costs up to about 140k vertices (70k with
  `?lite`), about a third of them drawn at one time.
- **Titan's sky from the body.** `crs.js` `BODIES` gives each body a `sky`: Earth goes from air to black space
  between 20 and 150 km with a thin blue limb (1.2 % of R); Titan keeps its hazy sky to 150 km, fades to space by
  600 km, and has a broad orange limb (8 % of R, about 200 km). `gpu-ocean.js` `globeData` reads it (data[81] the
  limb height, data[82] the limb colour), and the limb shader uses them. Earth is unchanged. The titan-utc Sun and
  Saturn are unchanged.

### 9.2 Side by side (#titancity left, #expedition right; software WebGPU, Compact tier for #expedition)

![aerial](img/titancity-vs-expedition-aerial-20261215.jpg)
![market_1](img/titancity-vs-expedition-market_1-20261215.jpg)
![market_1 at night](img/titancity-vs-expedition-market_1-night-20261215.jpg)
![roof_1](img/titancity-vs-expedition-roof_1-20261215.jpg)
![street_1](img/titancity-vs-expedition-street_1-20261215.jpg)

`set_time night` does not change #expedition (its two market_1 images are the same), so the right half of the night
pair is #expedition's own warm market light. Made with
`node scripts/titancity-browser.mjs --pair <titancity dir> <expedition dir> --out docs/img --tag 20261215`.

Phone size (390 x 844, `?quality=lite` and `#titancity?...&lite`): market_1 by day, market_1 at night, above the
market at 180 m, roof_1. Walkers out walking (`stats().walking`): market 46, at night 47, roof 36, above 52 (with
`?lite`).

![phone size, Lite](img/titancity-phone-lite-20261215.jpg)

From 400 km above Titan (`go_to {"lat":40,"lon":60,"alt_m":400000}`) the sky is still the orange haze, where the
Earth rule had black space above 150 km:

![400 km](img/titancity-orbit-400km-20261215.jpg)

### 9.3 What still differs from #expedition at market_1

- The air: #expedition fills the street with a thick amber haze that lifts the shadows and hides the far towers; in
  #titancity the haze is Drift's density formula but the street stays dark and clear. The colour of the near air is
  the largest gap.
- Depth of field: #expedition blurs the far city; #titancity has none (a second full-screen pass; not added, for the
  Quest).
- The lantern canopy: #expedition draws a dense, continuous band of coloured lanterns over the stalls; #titancity has
  separate points.
- Facades: #expedition's near facades are warm stone with lit arched windows; #titancity's are the far-box shapes
  with the kind 5 shader.
- Bloom: the lens pass is on after dark only; by day there is none, and in the software captures the glow is weak.

### 9.4 Cost

Not measured on a GPU. The `#stats` panel in the headless browser showed no GPU timestamp lines
(`?gputime=split`) on Dawn SwiftShader, so no pass times are given. What can be said from the code: the facade
kind 5 is per-pixel work in the existing mesh pass (no new pass, no new draw); the grade is a few more
instructions in the existing lens pass (no new pass); the walkers are one instanced draw (some 140k vertices at the
cap); the junction, organic and stall changes are colour and shape only (the organic bake is 2,616 indices near, it
was 2,940).

### 9.5 Not verified

- No real GPU, no phone and no Quest: the look was checked in software WebGPU captures only; the WebGL fallback was
  not captured.
- The Titan limb and the 150 to 600 km fade were checked by the test of `globeData` and one capture at 400 km
  looking level (orange haze, not black space). The limb band itself, seen from orbit, was not captured.
- At market_1 the strollers are 13 to 43 m ahead of the camera, and the near stall row hides most of them at eye
  height (1.7 m): the phone capture shows few. At night the walkers have a faint warm glow of their own
  (emissive #3a2a1c); it was not checked against the night capture.
- Pass costs with `?gputime=split` (above).
- The fade of the walkers was not seen moving.

### 9.6 The shared characters behind `?chars=v2` (2026-12-15)

**Superseded the same day:** the `?chars=v2` flag, Drift's one-off walkers and the market strollers are removed; the
shared characters are how Drift City's people work, in a district round the eye (`src/worlds/titan-crowd.js`,
docs/characters-20261215.md section 10). The swinging string lanterns went with the flag (the strings are the
block's own draw again). What follows is the record of the opt-in step.

The hook of docs/characters-20261215.md section 8, in `titan-city.js`: with `?chars=v2` Drift's walkers are off and
the shared characters (`src/engine/characters/`) walk the market. Places come from the 3 x 3 blocks round market_1
(`planBlock`): homes and workplaces (`placesOf`) with a door on the lot's south pavement, and each tea stall as a
stall place (a 4.1 x 2.5 m box, a front to the aisle, two lanterns at 2.9 m that swing in the XPBD pass). The people
stand in a local tangent frame at market_1 (a `Group` at `onSphere`, turned by `tiltAt`, inside the city root that
carries the scale), with `groundAt` from `heightAt`. The hour follows the look (night 21:00, dusk 19:00, day 13:00).
`world.characterSystem` serves `list_characters` and `steer_character`. `?charcount=<n>` sets the count (default 120,
60 with `?lite`). The bodies are the module's capsules: Drift's walker look is not kept with `?chars=v2`.

Measured in Node (`createCharacters` update and `bodies.update`, 300 frames at 1/72 s, the eye at the market):

| people | median | p95 | draws | triangles | lanterns |
|---:|---:|---:|---:|---:|---:|
| 60 | 0.22 ms | 10.5 ms | 4 | 14,282 | 36 |
| 120 | 0.28 ms | 11.6 ms | 4 | 22,094 | 36 |

The p95 is a spike of about 10 ms on a few frames (cause not found; for the characters work). Test:
`tests/titan-city.test.js` "?chars=v2 ..." (the system, 36 lanterns or more, heads 1.6 m over Titan's ground near the
market). Not verified: in the phone-size Lite capture at market_1 at night no character is in view (the near stall
row hides the market at eye height 1.7 m), so the swinging lanterns and bodies were not seen in a browser; the
960 x 600 capture had no frame after 2 minutes of software rendering.

## 10. Closing the gaps at market_1: street air, lantern strings, stone, glow, focus, the view (2026-12-15)

The list of section 9.3, in its order. The target stays #expedition at market_1
(https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1); the result is at
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1 once `app/` is rebuilt.

### 10.1 What #expedition does at market_1 (measured, not guessed)

A script wrapped `GPUQueue.writeBuffer` in the #expedition page and read its uniform block at market_1: the look is
Drift's "Amber day" (Sun 2.7, 1.75, 0.88; fog colour 0.5, 0.29, 0.11), and the fog density is 0.0020 a metre: the
normal value, not a thick fog. Drift's `fogParts` leaves the first 35 m clear, so the amber in the street of the
capture does not come from the first fog term. It comes from three things together: (1) the street smog, the second
term of `fogParts` (0.02 W (0.3 + neon) a metre, falloff 0.045, up to 0.7, after the same 35 m), which the engine
did not have; (2) the road, which reflects the amber sky (scene.wgsl: reflection 0.05 + 0.55 Fresnel; paving 0.23,
road 0.032); (3) the bloom, which in Drift's HDR image takes every sunlit wall and the bright sky (its threshold is
1.3, its Sun 2.7) and adds it back warm (0.36, 0.3, 0.24): a broad amber halation. The softness of the #expedition
capture is mostly its Compact tier and half-resolution TAA at 2 to 3 frames a second in software; Drift's own depth
of field is at most 3.2 pixels at 720 lines.

### 10.2 What changed

1. **Street air** (`gpu-mesh.js`, the existing height-haze branch of the mesh pass; no new pass).
   - Drift's street smog: `preset.haze.smog` = { density, colour }. Density 0.02 W (0.3 + neon) a metre at the
     ground (W 0.35 by day, 0.95 at dusk, 1.35 at night, 0.4 in snow; Drift's `win`), falloff 3.75 times the haze's
     (0.045 a metre), at most 0.7, after the clear 35 m; integrated along the ray in closed form as the first term.
     neon = 0.2 + 1.1 times the share of neon-strip and Chinatown lots in 9 x 9 lots three apart round the eye, once a
     second, as Drift's `EX.neon` (`titan-city.js` `updateSmog`). Colour: the mean of Drift's violet and teal, times
     0.4 + 0.6 neon, through Drift's tone map (ACES of 1.05 x, gamma 2.2) to display levels (`smogOf`): a lilac grey.
     Pixels near white (lit windows, lamps: over 1 in Drift's HDR, where they show through) keep up to 60 % more
     of themselves. `?smog=0` turns it off.
   - Drift's street sheen: the city floor (facing up, under 2 m) reflects the air's colour toward the reflected ray
     (sun-tinted as the haze) with 0.05 + 0.55 (1 - n.v)^4, as Drift's road.
   - The city floor (`titan-terrain.js`) is Drift's paving and road as their mean (0.18, 0.17, 0.16); it was 0.085,
     which left the street near black by day.
2. **Lantern strings** (`titan-city.js` `lanternStrings`): three strings the length of each market (22 m): over the
   fronts of the two stall rows (top 4.4 m, sag 0.55 m between poles in the gaps between the stalls) and over the
   middle of the aisle (top 5.3 m, sag 1.1 m, poles only at the ends). A lantern every 0.7 m (93 a market), 0.2 by
   0.26 m, Drift's neon colours, 3.2 times bright (the glow picks them up), hanging 0.25 m under the wire; the wires
   (a piece from lantern to lantern) and the poles are instances too. All of it goes into the block's existing
   instanced draws and the batches. With `?chars=v2` the lanterns of the markets in the 3 x 3 blocks round market_1
   are not drawn by the block: each hangs in the characters' XPBD pass from its point on the wire, as one of the
   nearest stall's lanterns (`system.js`: an optional fifth entry, the colour; `body.js` draws it), so the strings
   swing when a character walks into a stall, with the stall's own two lanterns. That is 306 XPBD lanterns (612
   particles); it was 36.
3. **Warm stone with arched windows** (`gpu-facade.js` kind 6, `ldnDriftStone`; material 'Drift City stone
   facade'): Drift's material 2 (the historic cells): one of three stones by lot, courses every 0.9 m, arched windows
   on a 3 m by 4.8 m grid from 1.2 m up (Drift's `archd`), a lit share 0.05 + 0.2 W in warm (1, 0.58, 0.28), the
   rest dark glass that takes the air's colour by day, darker at the foot of the wall; the pattern fades to its mean
   where a pixel covers a window. Used for the old buildings (Drift's type 2, as Drift) and for the towers under
   48 m on a night market's side (`titan-city-plan.js`: the part's `stone` flag; same shapes). No geometry.
4. **Glow** (`gpu-night.js`, the same lens pass): the threshold, gain, spread and tint come from `preset.lens`
   (a 48-byte uniform). #titancity (`LENS` in `titan-city.js`): by day from 0.45 display level (the sunlit surfaces
   Drift's HDR bloom takes), gain 1.5, twice the engine's spread, Drift's warm tint; at dusk from 0.35; at night from
   0.26 (lamps, windows, lanterns), gain 1.5. Other worlds keep the old values (the default is the old pass).
5. **Depth of field** (`gpu-night.js` `lensGradeFocus`, the same pass): Drift's (post.wgsl `comp`): the focus is the
   nearest of four taps round the middle of the view (3 to 900 m), circle of confusion |1/d - 1/f| f 0.75 - 0.12,
   at most 3.2 pixels at 720 lines, eight taps on a golden-angle spiral, a sharp foreground kept from bleeding. It
   reads the scene's depth (reversed Z, `depth.js`): `field-gpu.js` gives the depth texture TEXTURE_BINDING and
   stores it only when the focus is on. Off with `?dof=0`, `?lite`, in a headset, and on the quest, phone,
   phone-low and ios-phone tiers (`NO_FOCUS`).
6. **The view at market_1**: Drift's address puts the eye at 1.7 m behind the first stall row, which hides the
   aisle. The #titancity view now stands at the west end of the nearest market, 2.6 m up and 1.3 m to the side of
   the middle string's pole, and looks down the aisle: the strings overhead, the stalls each side, the strollers
   walking it. #expedition keeps its own view.
7. **The ~10 ms p95 of the character update** (section 9.6): not the code. In Node, 600 updates at 120 people took
   820 to 1,400 ms of wall time but only 196 to 243 ms of thread CPU time (`process.threadCpuUsage`), and only 5 of
   97 slow frames had a garbage collection in them. The machine had a load average of 35 to 43 on 4 cores (other
   agents' renders), and a plain 0.1 ms arithmetic loop showed the same spikes (p95 2.4 ms, 23 of 600 over 3 ms).
   The spikes are the process waiting for a core. CPU per update: about 0.35 ms before and 0.36 ms after the
   strings (306 lanterns), the same within the noise. A check on a quiet machine is still to do.

### 10.3 Cost

GPU timestamps work headless: Dawn SwiftShader has `timestamp-query`. The stats panel is drawn only when it is
open, so the scripts read the renderer's timing directly through a new getter, `window.lucidGoose.timing`
(`gpu-timing.js`: `channel('page')`, `lines()`), with `?gputime=split`, at market_1, 480 x 300, toggling each piece
at run time through `world.preset`. SOFTWARE RENDERER on a machine with a load average near 40: relative numbers
only, and here they say little.

| look | configuration | GPU submission (median, ms) | scene passes (ms) | submission minus scene passes (ms) |
|---|---|---:|---:|---:|
| day | all on | 14,808 | 14,750 | 59 |
| day | no smog, no sheen | 18,394 | 18,327 | 67 |
| day | no depth of field | 19,713 | 19,640 | 73 |
| day | no lens pass | 18,787 | 18,703 | 84 |
| day | all on again | 14,017 | 13,983 | 34 |
| night | all on | 17,994 | 17,929 | 65 |
| night | no smog, no sheen | 19,606 | 19,522 | 84 |
| night | no depth of field | 19,378 | 19,292 | 86 |
| night | no lens pass | 18,098 | 18,098 | 0 |
| night | all on again | 13,446 | 13,478 | -32 |

Two to three frames a configuration (medians of different frames, so the last column can be negative); two runs of
the same configuration differ by 5 to 25 %, and the last column is 0 to 84 ms with the lens pass and without it. So
this method does not resolve the lens pass or any of the new pieces: each is under about 0.5 % of a software frame,
below the noise here. From
the code: the smog and the sheen are about 20 arithmetic operations and two `exp` a fragment in the mesh pass, and
the sheen only on the city floor; the stone facade costs as kind 5; the depth of field adds 12 depth loads and 8
filtered taps a pixel in the lens pass (desktop tiers only); the glow changes only constants. The lantern strings
add instances, not draws in the batched path: at market_1, 41 draws and 313,000 triangles by day with everything on
(the lens pass is 2 of the draws). The bench (`bench/2026-12-15-13e80f1c-before.*` and `-after.*`, `--only titancity,titancity-wide --variants plain`,
30 s a scenario) got 1 to 5 frames a scenario on this loaded machine: titancity 54 draws both, 1,390,017 and
1,244,889 vertices, GPU submission median 17,157 and 10,086 ms; titancity-wide 20 draws both, 941,913 and 969,363
vertices (+3 %, the lantern strings), submission median 6,382 and 5,220 ms. The after run was faster, which is load,
not the change: the timings do not compare; the draw and vertex counts do. The bench used the build before the last
two small edits (the smog keep factor and the eye offset at market_1).
On a Quest the depth of field is off; the smog, sheen, strings and stone are on.

### 10.4 Side by side

#titancity before, #titancity after, #expedition (software WebGPU, 960 x 600; #expedition in its Compact tier).

![market_1](img/titancity-vs-expedition-market_1-20261215b.jpg)
![market_1 at night](img/titancity-vs-expedition-market_1-night-20261215b.jpg)
![roof_1](img/titancity-vs-expedition-roof_1-20261215b.jpg)
![aerial](img/titancity-vs-expedition-aerial-20261215b.jpg)

#expedition's aerial view starts on its title card, so that pair has no right half; `set_time night` does not change
#expedition, so its night half is its day. Phone size (390 x 844, `?quality=lite`, `#titancity?place=market_1&lite`),
before and after, by day and at night:

![phone size, Lite](img/titancity-vs-expedition-phone-lite-20261215b.jpg)

Mean colours at market_1 by day (960 x 600; the street at 78 to 87 % of the height, the middle band, the whole):
before (43, 35, 33), (100, 83, 73), (60, 52, 50); after (70, 50, 39), (112, 79, 58), (80, 61, 51); #expedition (112, 64, 16), (130, 102, 85),
(138, 91, 49). At night after: (12, 16, 30), (54, 53, 64), (34, 36, 47). Both #titancity captures still show
the "Waiting for a frame" notice: a software frame there takes 40 to 160 s.

### 10.5 What still differs from #expedition at market_1

- The amber is still weaker: the street is warmer but darker than #expedition's orange, and the near shadows are
  not lifted as much. The engine's image is in display levels, so the glow cannot know what was over 1.3 in HDR;
  the threshold is a guess tuned by eye. A true HDR target for #titancity (a float colour target and Drift's tone
  map in the lens pass) would close it; that is a change to the shared pass for every world.
- Drift's market itself: its stalls are 3.1 m apart under striped, see-through awnings in neon colours (the bright
  band in the #expedition capture is the awnings lit from under); #titancity's stalls are the baked tea stall, 7 m
  apart, with red and amber canopies. The lantern strings now give the band of colour; the awnings do not.
- Night: #expedition's night capture is its day (above), so the night look was compared with Drift's formula only.
  The smog hides more of the far windows at night than before (Drift's 0.7 cap, as in Drift).
- The softness of #expedition's capture (its render scale) is not copied; the depth of field is Drift's, small.

### 10.6 Not verified

- No real GPU, no phone, no Quest: pass costs in software only, under heavy load (above); the depth of field was
  seen only in software captures, and the Quest and phone tiers that turn it off were not run.
- The swinging string lanterns with `?chars=v2` were checked in Node (306 lanterns, the test of section 9.6 passes)
  but not seen swinging in a browser.
- The WebGL fallback was not captured (the stone facade there uses the plain facade GLSL; no smog, sheen, glow or
  focus there).
- The XR path: the lens pass is not used in a headset; the depth of field is off there by code, not by a test on a
  headset.

## 11. Retirement pass: the market's light, Life boards, the guided flight, the titan_* tools (2026-12-15)

Task: the blockers of `docs/compositor-20261215.md` section 14.6 (done there, section 15), then this doc's section
5 in its order, then retire `#expedition` if `#titancity` shows what it shows. **It does not yet** (11.6), so
`src/expedition/` stays and no redirect was made.

### 11.1 The market (details: compositor section 15)

- `market_1_stalls`: Drift's own address view of market_1 (1.7 m up across the street, 13 m from the first row,
  71.5 degree lens). https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls
  beside https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1
- The market stands on its lot's centre, as Drift's `marketSDF` (it was jittered 2.6 m off).
- The stall lamps light the stalls, goods, awnings and people (a grid of point lamps in the mesh pass, near band
  only); the awnings are translucent cloth lit from behind by the lamps and the sun.
- The SDF cars' and Parkie's lamps pass 1 (the material library adds a lamp after its roll-off).

### 11.2 Facades: Conway's Life boards (section 5, step 3)

`src/engine/life-board.js` is Drift's `life.js` (64 × 40 flat boards and 32 × 80 round ones, Drift's patterns and
colour classes, a step every 0.25 s) on the page; the cells go into a 64 × 120 r8 texture (`LIFE_TEX`) that
`titan-city.js` uploads when a step happened. `gpu-facade.js` `ldnDrift` reads it (`textureLoad`, guarded by the
texture's height so other facades are untouched) on one tower in eight (Drift's `kind > 0.875`), above 24 m, in
the top 40 floors (1.8 m a floor), a column per 1.5 m of facade, four faces 16 columns apart, each tower at its own
hashed offset; the cell's colour (Drift's `lifeClassCol`) lights the window panes with the window gain of the
emitter table. The hashed stand-in it replaces was deleted. **Not the same selection as Drift, and not seen in a capture:**
Drift puts a flat board on half of the towers 43 m or taller (15 % of the lower ones; `scene.wgsl` `lifeF`), from
the tower's own top (`h × 1.06`) down 40 rows, plus the round Life towers (`lifeT`, `lifeColR`). The merged batch
does not give the facade shader the tower's height, so the port puts the board at a hashed top of 96 to 126 m on
one lot in eight; most towers are lower, and the Conway Corner capture at night
(`img/look-conway_corner-vs-expedition-night-20261215.jpg`) shows no board where #expedition shows several. The
Life texture runs (355 live cells of 7,680 in a browser probe). Next: carry each tower's height and Drift's
selection into the batch (a vertex attribute), and the round towers' board. Cost: one `textureLoad` a pixel on those towers' top
floors; 7.7 KB uploaded at most four times a second; a step measured 0.58 ms in Node on the loaded VM (load 18; 400 steps), four steps a
second, so about 2.3 ms of page time a second. Not on WebGL2.

### 11.3 The guided flight (section 5, step 7, in part)

`src/worlds/titan-guide.js` carries Drift's guide (`src/expedition/guide.js`): the 20 lines and their times, the
short route (giant_0, hall_steps, hive, fab, pagoda_3, warmhouse_below, spaceport_apron) and the full route. A stop
glides the engine's camera to the place's view in 4 s (`glideTo`), a caption shows the line in a `role="status"`
region (`aria-live="polite"`), and the ship's computer's recording plays where the page may play sound
(`public/titan/audio/computer/NN.mp3`, the same files as Drift). The full route's four bar stops (cold_tap,
lantern_cellar, low_orbit_bar, warmhouse_club) are rooms; with no rooms in `#titancity` they are skipped.

### 11.4 The `titan_*` tools (section 5, step 8)

The city's api has Drift's eight tools now (get_view, describe_view, find_places, go_to, features_at, set_time,
start_tour, stop_tour; `src/expedition/worldtools.js` has the same eight), and `src/main.js` registers them through
`installTitanTools` for `#titancity` as for `#expedition`, so an agent sees the same `titan_*` names on either
route and on the WebGL2 fallback. One registry: the WebMCP world tools (`webmcp-world.js`) route `titan_*` to
`world.titanCity.api` when `#expedition` is absent.

### 11.5 Tests and measurements

New: `tests/life-board.test.js` (seeding and four generations a second; colour classes in the texels and a gun on
the round board; Drift's patterns), `tests/titan-market.test.js`
(market_1 on the lot's centre, 16.6 m from the address; the lamp grid matches the drawn lamps),
`tests/titan-guide.test.js` (every stop is a Drift place, every line has its recording's length; a tour flies stop
to stop, says each line once and gives control back). Bench:
`titancity-market-phone` and `titancity-market-quest` (night, the aisle, the address view), A/B `stalllight`
(compositor section 15.7).

### 11.6 What remains before `#expedition` can be retired (in order)

`#titancity` does not yet show what `#expedition` shows. Left, each a unique feature of `src/expedition/`:

1. **The market at the address view** (compositor 15.8): Drift's near row reads as a lit, striped, yellow band
   (its sky ambient on the awning undersides and its bloom); ours has the same pieces with darker undersides and
   small lamps. **11.7: the band came from Drift's compact tier; Drift's Lite draws the row dark over bright lamps,
   as ours. Drift's ambient, its lens and the clear tube glass are in.**
2. **Life boards where Drift has them** (11.2): the tower's height and Drift's selection in the batch; the round
   Life towers. **11.7: done for the stepped and round towers (and drums); the organic towers' screens remain.**
3. **Bloom and night smog matched side by side** (section 5, step 2 rest): Drift's bloom radius on the phone, the
   neon smog term, the haze on the sky. **11.7: the bloom needs no change; the night colour and the share of lit
   windows still differ.**
4. **The space view**: Saturn, its rings and the moons as sky content; a Titan rule for the haze at altitude.
   **11.7: Saturn with edge-on rings and Drift's two moons in the WebGPU sky; not in the WebGL2 sky; the haze at
   altitude remains.**
5. **Destinations and landscape**: Ontario Lacus, Selk, Shangri-La, Sotra and their terrain files as height
   sources on the geodetic pyramid; the wild forest; lakes as a liquid surface.
6. **Rooms**: the story places' interiors (then the guided flight's bar stops play).
7. **Story places**: the 50 places as place layers, the Ink story's world tags through the foafos runner
   (`# WORLD:`), talking heads.
8. **Sound**: venue music and the city's sound as engine systems (the guide's voice is done).
9. **Panels**: the city map, the assist and feel panels.
10. **Captures**: day and night side by side at phone size at the same places (market_1, conway_corner, giant_0,
   spaceport_apron, a destination, orbit), examined, then the router redirect (`#expedition?place=X` →
   `#titancity?place=X`) and the deletion of `src/expedition/`, with this doc naming the last commit that has it.
   `drift-city/` stays (the owner decides about it). The `#drift` harbour (section 5, step 4) is a separate world
   and not part of this retirement.

### 11.7 Fifth pass: a fair reference, Drift's ambient, Life where Drift has it, the space view (2026-12-15)

**The reference was wrong until now.** `#expedition` in a headless Chromium runs Drift's *Compact* tier
(`compact.wgsl`; `src/expedition.js` `enterCity` picks it for a software adapter), so every `#expedition` picture in
sections 9 to 11 shows the compact fallback, not `scene.wgsl`. `&graphics=lite` asks for the real shader, but in
Chromium on SwiftShader it gave no frame in 15 minutes. The pictures below take Drift's own Lite tier (what an iPhone
gets) from `drift-city/tests/dawn-run.mjs` on Node Dawn and Mesa lavapipe, 390 × 844, with the night actually applied
(Drift's time of day does not advance during a place visit, so the night is set before the hop; the drift-city skill,
"Seeing a shader change", has the recipe). In the real Lite picture the market's near row **by night is dark awning
cloth over bright lamps and a neon counter strip**, as `#titancity` draws it; the "lit striped yellow band" of 11.6
item 1 came from the compact tier.

Side by side (left `#titancity` at this pass, right Drift's Lite, both 390 × 844):

- Market, night: `img/look-market_1_stalls-vs-drift-lite-night-20261215c.jpg`
- Market, day: `img/look-market_1_stalls-vs-drift-lite-day-20261215c.jpg`
- Conway Corner, night: `img/look-conway_corner-vs-drift-lite-night-20261215c.jpg`
- Conway Corner, day: `img/look-conway_corner-vs-drift-lite-day-20261215c.jpg`
- The space view (Saturn by day and night, Rhea): `img/titancity-space-view-20261215.jpg`

Deep links: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=conway_corner ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=street_1 (the set_time tool or the
clock panel gives the night).

What changed:

1. **Drift's ambient** (`titan-city.js` `DRIFT_TOD`, `driftAmbient`): the hemisphere light is now Drift's `lightSurf`
   ambient: up = skyTop × 1.1 + the cool day fill + the two moons' light (`moonL`, folded in by their height);
   down = fog × 0.16 + skyHor × 0.08 + the cool fill + the ground's bounce sunCol × 0.03. By day a face looking down
   (the awning cloth) gets (0.232, 0.145, 0.071) of its albedo where the old preset gave (0.055, 0.024, 0.014). At
   night the key is moon A (Rhea), as in Drift. The `sky`, `ground` and `amb` fields of the looks were deleted.
2. **Drift's lens at Drift's addresses** (`driftLens`: 71.5 degrees, no portrait zoom, `portraitLift: 0` in
   `player.js`): the engine's view offset lifted the horizon about 100 px on a phone. market_1_stalls, conway_corner,
   street_1, roof_1 and any Drift place given with `?place=` use it; the aisle view of market_1 keeps the engine's.
3. **Tube glass as Drift's** (`tubesFx`: near-clear, Fresnel only): the pale sheet (#c9e4f0 at 0.2, double-sided,
   hazed) was the pale day band across the view. Now black at opacity 0 with a Fresnel coat (`userData.coat` 0.08).
   The coat in `gpu-mesh.js` is now alpha-correct (`coatOver` composited over the straight-alpha colour), which
   also changes vehicle glass a little at grazing angles.
4. **Life boards on Drift's towers** (`titan-city-plan.js` `lifeCode`, `lifeOf`; `gpu-facade.js` `ldnDrift`): each
   tower part carries a code in its instance colour's fourth component (2 + top + column/64; negative for a round
   board; 1 none). The plan uses Drift's own seed and hash (`cseed`, `hsh(cseed,5,781)`): a flat board on stepped
   towers (v < 0.4) in 50 % of those 43.2 m or taller and 15 % of the lower ones, from 1.06 h down 40 rows of 1.8 m;
   a round board on the round towers (0.4 <= v < 0.72) in 85 % / 25 %, 80 rows of Drift's cell height; not in the
   dorms. `mesh-batch.js` keeps four colour components when a part has them. The round towers are drums now
   (`round`: a 20-sided cylinder, no bottom cap), not boxes. The one-tower-in-eight hash and its hashed top were
   deleted. Counted on 9 × 9 blocks: flat boards on 126 of 280 tall stepped towers and 15 of 79 low ones; round
   boards on 9 of 9 tall round towers and 28 of 123 low ones (`tests/titan-city.test.js`).
5. **A batching fault that swapped facades** (`mesh-batch.js` `materialKey`): two shader materials with the same
   plain properties had the same key, so Drift's modern facade and its stone facade (they differ only by name, and
   the mesh pass picks its look by name) merged per chunk, and the first one's look won. Conway Corner showed tall
   stone towers with arched windows and no Life; Drift shows stepped towers with Life there. The key now has a
   shader material's name and shader lengths. With the fix the same towers carry Life boards in both pictures.
6. **The space view** (`gpu-ocean.js` sky bake; `titan-city.js` `applySky`): Titan orbits in Saturn's ring plane, so
   the rings are drawn edge-on (a thin line through the disc, its shadow band on the disc, the near half over it),
   with the ring normal at Titan's north pole as seen from 58 N (`TITAN_POLE`), and the planet lit by the sun as the
   city is. Drift's two moons (fiction: Rhea teal, Hyperion pink, `DRIFT_MOONS`) glow in the baked sky. Saturn's
   place in the sky comes from `titanSkyAt` (titan-time.js), as before. Not in the WebGL2 sky (`nature.js`).

Bloom (11.6 item 3, in part): no change. The engine's glow radius on a phone (`gpu-finish.js` `glowAt`, spread 2
for Drift) is about 13 render pixels, 1.0 % of the height; Drift's quarter-resolution 9-tap blur is about 12.8 of its
render pixels at a 0.66 render scale, 1.15 %. The wider bloom in the old `#expedition` pictures came from Drift's
governor dropping to 0.36 in software.

Cost: the ambient, the lens and the moons are constants (no cost; the sky is baked once a look). Life boards and
the glass: interleaved A/B, `bench/` (below, 11.8).

Still different at the same places (examined in the pictures above):

- **Night colour**: Drift's night is teal-grey (fog 0.045, 0.06, 0.07); ours is lavender at the market (the neon
  smog) and blue-grey at Conway Corner.
- **Lit windows at night**: far more of ours are lit (the facade lights 42 % of the windows at night); Drift's
  towers at Conway Corner show few.
- **Organic towers' Life screens** (Drift typ 8, `organicLife`: 90 % of those 50.4 m or taller, 30 % of the others,
  a dark screen with a pale grid round the top): the organic tower here is a baked SDF with vertex colours and no
  facade pass; Drift's Conway Corner shows gliders on it.
- **Signs**: the pink heart board over the market, the round drums' lit bands, the red mast lights.
- **At the market by day**: Drift's Lite has no people between the eye and the first row at its address; ours has a
  group 5 m away and the lantern strings of the aisle in view, and the depth of field blurs the stalls.

### 11.8 Measurements of this pass

Interleaved A/B (A off, B on), software WebGPU in headless Chromium, 960 × 600 at 0.5: relative numbers only.
Files: `bench/2026-12-15-drift5-*.{json,md}`.

| Scenario · switch | Samples A/B | Scene pass median A → B (ms) | B/A scene | B/A frame |
| --- | --- | --- | --- | --- |
| titancity-towers-quest · lifeboards (48 frames, blocks of 4) | 63/63 | 2664.6 → 2665.8 | 1.00 | 1.00 |
| titancity-towers-phone · lifeboards (16 frames) | 25/23 | 4642.6 → 4560.2 | 0.98 | 0.97 |
| titancity-towers-quest · tubeglass | 25/23 | 2879.8 → 2555.5 | 0.89 | 0.84 |
| titancity-towers-phone · tubeglass | 25/23 | 3686.9 → 2488.4 | 0.68 | 0.68 |
| titancity-market-quest · stalllight (the lamp grid) | 25/23 | 2416.5 → 2398.1 | 0.99 | 1.00 |

- Life boards cost nothing measurable on the Quest tier (1.00 with 63 samples a side). A first 16-frame run gave
  1.55: with blocks of 6 frames and three steps of different cost (night, market, street), A and B fell on
  different steps. Give a multi-step scenario 40 frames or more and small blocks.
- The clear tube glass is no dearer than the pale sheet (the 0.68 and 0.84 carry the same step confound; read
  them as "not dearer").
- **Tier decision, the lamp grid**: it stays on every tier, the Quest tier included. The earlier "about 10 % of the
  scene pass" (compositor section 15.7) did not repeat: 0.99 on `titancity-market-quest` (night, aisle, address
  view). Check it on a headset with `?bench=headset` before changing the tier rule.

### 11.9 Sixth pass: Drift's night, windows, focus, signs, organic Life, the WebGL2 space view, haze aloft (2026-12-15)

Reference as in 11.7: Drift's Lite tier on Node Dawn and lavapipe, 390 × 844 (right half of each picture). Left:
`#titancity` at this pass, headless Chromium on software WebGPU (the phone tier; the governor lowers the render
scale on a loaded machine, so fine detail is softer than on a device).

Side by side:

- Market, night: `img/look-market_1_stalls-vs-drift-lite-night-20261215d.jpg`
- Market, day: `img/look-market_1_stalls-vs-drift-lite-day-20261215d.jpg`
- Conway Corner, night: `img/look-conway_corner-vs-drift-lite-night-20261215d.jpg`
- The space view: `img/titancity-space-view-webgl2-20261215.jpg` (left to right: Saturn by day in the WebGL2 sky,
  Rhea at night in the WebGL2 sky, `go_to` 1,500 km over Drift City on WebGPU with the haze aloft)

Deep links: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=conway_corner ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls&renderer=webgl2 .

What changed (all values copied from `drift-city/src/scene.wgsl`, `post.wgsl` and `main.js`):

1. **Night colour** (11.6 item 3): the fog of each look is Drift's `DRIFT_TOD` fog (night 0.045, 0.06, 0.07); the
   hex fog strings of the looks were deleted. The neon smog takes Drift's `fogParts` rule: its colour is a mix of
   violet (0.22, 0.07, 0.25) and teal (0.06, 0.2, 0.26) by `vnoise(p/140, 34)`, its strength × (0.7 + 0.6 ·
   `vnoise(p/350, 33)`), both averaged along the view 35 to 200 m ahead (`titan-city.js` `smogAt`, `smogOf`). The
   market at night is now teal-grey with violet patches, not lavender.
2. **Lit windows** (11.6 item 3): Drift's rule in `gpu-facade.js` `ldnDrift`: a window is lit if its hash is below
   0.03 + 0.13 · W (W 0.35 day, 0.95 dusk, 1.35 night: 21 % at night, not 42 %); the hash changes every 40 s per
   window; 14 % of towers run Drift's sine wave of lit windows; warm (1, 0.66, 0.38) or, for 22 %, cool (0.7, 0.84,
   1); brightness 0.2 + 0.6 · hash. The unlit glass reflects the fog and the key light (Drift's 0.05 + 0.85 ·
   Fresnel, cool or warm tint by tower).
3. **Daytime focus at the market** (11.6 item 3): two faults. The compositor read `#titancity` depth (0.1 units a
   metre) as metres (`world.unitsPerMetre` now set; `main.js` reads it). The blur was a quarter-resolution copy of
   2 to 4 render pixels, which grows when the render scale drops. Now Drift's blur (`gpu-finish.js`): 8 taps in a
   disc of `coc × 3.2 / 720` of the picture height, nearer taps weighted 0.15, mixed by `smoothstep(0, 0.6, coc)`.
   The quarter pass runs only for glow. The stalls at the market address are sharp by day.
4. **Signs** (11.6 item 2): the pink heart board on Drift's tower 28 (`titan-city-plan.js` `heartCode`; Drift's heart
   equation on 1.5 m × 3.6 m cells from 0.6 h, pink (1, 0.25, 0.45) · 1.6 W); a red mast light (1, 0.08, 0.04) on
   towers over 80 m at h + 14; the stations' lit bands: warm glazing (1, 0.82, 0.55) and the cyan lettering band
   (0.3, 0.9, 1) as emitter rings on the drums (the existing ring draw, no new draw call). The heart shows over the
   market where Drift's does.
5. **Organic towers' Life screens** (11.6 item 2): a new facade kind 7, `ldnDriftOrganic` (`gpu-facade.js`), on the
   baked organic tower mesh: Drift's material 15 (ribs every 4.2 m, sectors lit at 0.05 + 0.2 W, glass reflection
   on the ribbons) and, where Drift's `organicLife` holds (90 % of towers 50.4 m or taller, 30 % of the others), the
   Life screen round the top: 32 columns, 80 rows of 2π(3.8 + 1.4 v)/32, emission 2 + 0.6 W, from the shared Life
   texture. Baked mesh: the organic shape stays a baked SDF stand-in (section 5); the facade is the SDF material
   rule evaluated on it.
6. **The space view in the WebGL2 sky** (11.6 item 4): `nature.js` sky shader has the same Saturn with edge-on rings
   and Drift's two moons as the WebGPU sky bake (`gpu-ocean.js`). `skyCube` renders it into a cube map once per
   look; `gl-stage.js` uses it as the background of a world that has no background of its own.
7. **Haze at altitude** (11.6 item 4): Drift's space-view rule as two exponential layers in the mesh pass haze
   (`gpu-mesh.js`, `draw.high`; `titan-city.js` `HAZE_HIGH`): 0.5 optical depth over a 55 km scale height (the
   main haze) and 0.07 per km with a 2 km scale height (the low haze), integrated in closed form along each view
   ray. The detached layer at 500 km is not drawn.

Also: `scripts/look-browser.mjs` waits for animation frames on WebGL2 (it waited for GPU timing, which WebGL2 does
not have, so every WebGL2 scene timed out); new scenes `titancity-saturn-day-webgl2`, `titancity-moons-night-webgl2`,
`titancity-orbit`.

Status of 11.6 after this pass:

| Item | Status |
| --- | --- |
| 1 Market at the address | Done (11.7) |
| 2 Life boards, signs | Done: organic screens, heart, masts, station bands. The station lettering is a lit band, not letters |
| 3 Bloom, night colour, windows, focus | Done |
| 4 Space view, haze aloft | Done for WebGPU and WebGL2 (sky). Haze aloft is WebGPU only; no detached layer |
| 5 Destinations, terrain, forest, lakes | Not started |
| 6 Rooms, bar stops | Not started |
| 7 Story places, `# WORLD:` | Not started: `fink-world.js` needs a Moglob world (`player.world.moglob.placed`) |
| 8 Venue music, city sound | Not started |
| 9 City map, panels | Not started |
| 10 Captures, redirect, deletion of `src/expedition/` | Not done: items 5 to 9 are features only `#expedition` has. `src/expedition/` stays |

Still different (examined in the pictures above):

- Conway Corner by day: Drift's towers are amber in the low sun; ours are darker.
- The mast lights are steady. Drift's blink (`scene.wgsl` case 10: 0.4 + 5 × a beat of 0.6 Hz; two masts in five
  key the city's Morse). A blink needs a per-instance time term in the emitter pass.
- The organic bake has one lean (v = 0.5) and no twist; Drift's organic towers vary.
- The WebGL2 path has no Life boards, no organic facade and no haze aloft (it has no facade pass).

- Conway Corner at night: Drift's sky is teal-grey with the moon; ours is near black above the towers. The red
  mast lights are small at this view and read less than Drift's.
- From orbit the haze aloft hides the ground in an even orange; Drift's space view (a globe with its haze limb) is
  not drawn. Not compared side by side.
- The heart is less saturated than Drift's at night (bloom and tone mapping differ).

### 11.10 Measurements of this pass

Interleaved A/B (A off, B on), software WebGPU in headless Chromium, 960 × 600 at 0.5, on a machine with a load
average of 11 to 18: relative numbers only. Files: `bench/2026-12-15-drift6-*.{json,md}`.

| Scenario · switch | Samples A/B | Measure A → B (ms, median) | B/A |
| --- | --- | --- | --- |
| titancity-market-phone · focus (Drift's 8-tap disc) | 42/42 frames | after-scene passes 1550.9 → 1607.7 | 1.04 |
| titancity-market-phone · focus | 42/42 frames | frame 10123.6 → 9972.4 | 0.98 |
| titancity-towers-quest · hazealoft (two layers in the mesh pass haze) | 42/42 frames | scene pass 2702.0 → 2780.3 | 1.03 |
| titancity-towers-quest · hazealoft | 42/42 frames | frame 2768.1 → 2883.6 | 1.04 |
- The focus blur costs about 4 % of the passes after the scene on the phone tier and nothing measurable on the
  frame. The old quarter-resolution copy no longer runs when glow is off.
- The haze aloft costs about 3 % of the scene pass on the Quest tier (the p95 of both sides is 3 to 4 times the
  median: the machine was loaded; repeat on a headset with `?bench=headset` before a tier decision). It stays on
  every tier for now.
- Not measured separately: the window rule, the heart, the organic facade (one facade branch each; the Life boards
  of 11.8 cost nothing measurable), the station bands (no new draw: the test `titan-stream` still counts the
  draws), the WebGL2 sky (a cube map rendered once per look).


### 11.11 Drift's content on the shared engine: items 5 to 10 of 11.6 (2026-12-15)

Task: rebuild the best of Drift City as content on the shared engine, items 5 to 10 of 11.6 in order, then retire
`#expedition` if `#titancity` shows what it shows. One commit an item.

#### 11.11.1 Destinations, terrain, the wild forest, the lakes (item 5)

**What it does.** `src/worlds/titan-sites.js` has Drift's twelve surface destinations (`src/expedition/titan.js`
DESTS: Kraken, Ligeia and Punga Mare, the northern lakes, Ontario Lacus, Xanadu, Shangri-La, Belet, the Huygens
site, Selk, Menrva, Sotra Patera) with Drift's notes, at Drift's positions (`pointNear` from the named feature, or
Drift's latitude and longitude; Drift lists longitude west, the table has east). Drift's rule for a landscape
(`setAnchor`): the same planet function sampled from a new anchor, and the city only at home. So a destination is a
second Drift generator anchored there (`anchorGen`: GEO moved, `REG.city = 0`, caches cleared) drawn by a second
terrain pyramid (`createTitanTerrain`, 26 km, the same SSE rule) in the destination's own tangent frame on the
globe. `titan-city.js` builds the nearest destination's landscape when the eye is under 200 km up, outside the
city's square and within 300 km of it, and frees it past 400 km or back in the city.

The lakes and seas: where Drift's `terrainAt` gives a liquid level over the ground, the terrain patch has a second
mesh for the wet triangles with Drift's liquid colour (`scene.wgsl terrainSurf`: shallow dark amber to near black
over 14 m; teal in the desert, swamp green) and roughness 0.06. A baked mesh, every distance: the liquid is a
surface of the terrain pyramid, not an SDF.

The wild forest: `src/worlds/titan-wild.js` ports Drift's `treeParams` wild branch (the 6.5 m tree slot, the same
hashes 53 to 62, the species by biome: broadleaf, jellyfish trees, palms at oases, glow stalks in the dunes, dead
trees in the badlands, shrubs) and plans 208 m tiles round the eye, two a frame. Each kind is a nature-forms bake
(level 2 inside 140 m, level 3 past it) in instanced meshes, the tint from Drift's flora colours. **Baked meshes at
every distance, not SDF:** a field fleet per kind (as the city's people) is the next step and is not done. The
forest grows in the city's own square too (outside the city's lots; Drift's wild cells) and in a destination's
square. Its size follows the governor's vertex budget (`wildBudget`: 9,000 trees to 420 m on a computer, 2,400 to
217 m on the phone and Quest tiers).

**Where.** Deep links (a destination's view is 250 m over it, looking along the land):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=kraken ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=ontario ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=sotra ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=xanadu ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=shangrila , and the forest in the
city's square at https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=glade . `list_places`
and the multiverse map list them (`src/multiverse.js`: a site `titan-<id>` and a place `titancity@<id>` each; a site
on the far side of the body has a lighter marker and "far side" on its card). `titan_find_places` without a query
lists the destinations (Drift's `worldtools.js` scope), `titan_go_to` glides 9 s to one, `titan_get_view` names the
destination.

**Captures** (390 x 844, headless Chromium, SwiftShader WebGPU, the phone tier):
`img/titancity-destinations-20261215.jpg` (Kraken Mare, Ontario Lacus, Sotra Patera, the glade) and
`img/titancity-glade-forest-20261215.jpg` (the glade before and after, the treehouse before and after). Kraken's
sea is a dark reflective plane to the horizon; Ontario and Sotra show the ice mountains and the forest on the
lower slopes.

**Costs.** A destination's terrain: 52 patches, 63,000 vertices, 120,000 triangles, built in 0.37 to 0.65 s
spread over frames by the terrain's budget. The forest: plan 2 to 7 ms a tile, about 100 ms over 30 tiles spread
two a frame. Bench `titancity-wild` (Xanadu, then Kraken, then the glade), interleaved A/B `?benchab=wild`, 48
frames a side in blocks of 4, at 390 x 844, phone tier, software WebGPU (relative only;
`bench/2026-12-15-ecded04f-wild.md`): with 9,000 trees the scene pass was 3.10 times slower (median); with the
tier's 2,400, 1.38 times (median), p95 4.0 times (the frames at the glade, 825,000 vertices drawn).

**Not done or not right.**
- At the glade and the treehouse the nearest crowns (4 to 5 m from the eye; Drift's own tree slots) draw as black
  shapes against the sky: lit from behind and with none of Drift's frond glow after dark (`scene.wgsl` material 4
  `s.emi`, the glow stalks and tips). Drift's Compact tier in `#expedition` draws no trees there at all.
- A shading seam on the terrain at x = 0 at Ontario and Sotra (a patch edge; also seen in the city's terrain).
- The forest is baked meshes, not SDF (above). Kraken's waves and Drift's liquid sparkle are not ported.
- Not seen on a real GPU or a Quest.

#### 11.11.2 Rooms and the four bar stops (item 6)

**What it does.** Drift's four rooms (`src/expedition/rooms/*.wgsl`: the Cold Tap, the Low Orbit, the Lantern
Cellar, the Warmhouse club) are Lucid field scenes, made by `scripts/fields/titan-rooms.mjs` from Drift's maps
(`rmColdTap`, `rmLowOrbit`, `rmCellar`, `rmClub`: the same sizes and positions), Drift's albedos (`rooms.wgsl`
`rmSurface`, the mean of each pattern) and Drift's emitters (lamp bulbs, candle flames, lanterns, the porthole, the
departures board, the jukebox, the neon glass). SDF, drawn by the field renderer (WebGPU and the WebGL2 stage).
Drift draws a room in place of the city when you arrive; the engine cannot take the city out of a frame, so
`src/worlds/titan-rooms.js` puts each room 40 m under the ground at its place (the Lantern Cellar is "forty steps
down"), closed on every side, turned to the place's heading (Drift's room axes: x forward, z right). From inside
the walls hide the city. The field's cave light (env 6, `field-actors.js caveState`) lights a room with Drift's
first two lamps (`rmLight0` light 0 as the beacon in its colour, light 1 as the flame). A room's scene loads when
the eye is within 250 m of it (a dynamic import, 30 to 60 KB of JSON) and is freed past 500 m. The globe camera's
tilt limit counts from the room's floor there (`below`), or the eye could not look level 40 m under the ground.

The four room places are views now (`#titancity?place=cold_tap` and the others), `titan_find_places` lists them
(kind `room`), and the guide's full tour flies to them: the four bar stops are no longer skipped (`createGuide`
`rooms: true`).

**Where.** https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=cold_tap ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=low_orbit_bar ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=lantern_cellar ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=warmhouse_club .

**Captures** (390 x 844, SwiftShader WebGPU, phone tier): `img/titancity-rooms-vs-expedition-20261215.jpg`, top
row `#titancity`, bottom row `#expedition` (Drift's Compact tier) at the same four places. The rooms read: the Cold
Tap's oxblood walls, the bar with its brass rail and stools, the airlock's ring and porthole; the Low Orbit's long
steel mess, the window on the pads, the ribs; the Cellar's vault, lanterns and the stand; the club's dome, gilt ribs,
tables in white cloths with red lamps. Drift's rooms are darker and smokier, with its musicians, beams, the
glitterball's spots and lasers; those are not ported. The first captures were black: the camera's tilt limit put
the eye over the room (fixed with `below`).

**Costs.** Scenes of 73, 74, 74 and 144 field shapes. Bench `titancity-rooms` (the Cold Tap, then the club),
interleaved A/B `?benchab=rooms` (measured with 7.5 s holds; the scenario now holds 10 s for the 20 s minimum) (A: the rooms hidden, so the frame shows the city from under the ground; B: the
room), 48 frames a side in blocks of 4, 390 x 844, phone tier, software WebGPU, relative only
(`bench/2026-12-15-e2f03735-rooms.md`): frame time B/A 1.40 (median 2048 to 2863 ms), GPU submission 1.43, but the scene pass 0.91 and the fields pass 0.85 (the room hides the terrain and the far city behind its walls); 3 more draws; CPU work 0.97. The software renderer's frame time is noisy here (B p95 5182 ms against A 2664 ms); on this machine a room costs about the same as the street above it. Not measured on a real GPU.

**Not done or not right.** Drift's people in the rooms (the band, the drinkers), the fan's blades and shadows, the
smoke and beams, the textures (planks, brick, rivets, the painted sky) and the bottles one by one. The arrival is a
glide from the street through the ground (Drift cuts). Not seen on a real GPU or a Quest.

Later the same day the cave light changed for Squibb's chamber (`caveState`: an opening and the sun in place of a
ground line; the beacon's colour is the lava's orange in a cave). The rooms give an opening with no radius at the
street and a sun under the horizon, so no daylight reaches them. The cost: every room's main lamp is now orange; the
Low Orbit, cooler in Drift, is too warm. The capture above is after that change.

#### 11.11.3 Story places and `# WORLD:` on Titan (item 7)

**What it does.** The FINK world adapter (`src/fink-world.js`, rules in `src/engine/story-world.js`) worked only
with `#moglob`'s placed scenes. Now it takes a world's own story events (`world.storyEvents`, else
`world.moglob.placed`), its own view tool (`titan_get_view` in `#titancity`) and its own time tool
(`titan_set_time`: Drift's looks day, dusk, dawn, night, snow). For Titan:

- Story places: Drift's 54 addresses (`titan-places.json`, the four rooms among them; arrival within 40 m of the
  looked-at point) and the twelve destinations (within 3 km), body `titan`, each with the link
  `#titancity?place=<id>`. Distances on Titan's radius (2,575 km), not Earth's. `# WORLD: goose place=market_1`
  opens the city at the market; `# goose.place: cold_tap` flies there; `# goose.body: titan` opens `#titancity`.
- Events: `# goose.event: tour.short` or `tour.full` starts the guide; a tour heard to its end sends `tour.done`,
  the story variable `took_tour` (registry `inklet/finkapp/apps/goose.jsonld`, read and write).
- Drift's own tags, as a Drift story writes them: `# place: <id>`, `# fly: <destination>`, `# time: day|dusk|dawn|night|snow`.
  The adapter reads tag values that the story runner gives (inkjs `currentTags`); it does not read ink source.
  Drift's other tags (`prop:`, `voice:`, hotspots) are listed as skipped.
- `titan_get_view` now gives `target` (the looked-at lon, lat) and `camera.range`, as `#moglob`'s `get_view` does.

**Checks.** `tests/story-world.test.js`: the Titan places and tags, arrival on Titan's radius, and a run of Drift's
own story with the real inkjs runtime (`public/titan/ink/ink.js`, `public/titan/story/lamplighter.json`, 40 beats):
its tags become Titan places and looks. In a browser (built app, software WebGPU, 390 x 844),
`#titancity?place=market_1`: `titan_get_view` gives the target and a range of 22 m, `placeAt` gives `market_1`;
`storyEvents.request('tour', 'short')` starts the tour; no page errors.

**Not done.** Talking heads (Drift's portrait cards in the story): not cheap, the story runner shows the text.
Drift's story props, hotspots and voice tags in the goose world. A full round trip through the foafos shell
(`?story=` with `# WORLD: goose place=market_1`) was not run.

#### 11.11.4 Venue music and city sound (item 8)

**What it does.** Drift's sound code runs in `#titancity` unchanged: `src/expedition/audio.js` (the wind, the pad
through the day, suit-radio voices, radios, the tubes overhead, markets, bells, the Hive, the spaceport, liquid
shores) and `venue.js` (each room's live band, crowd and applause). `scripts/drift-sound.mjs` wraps the two plain
scripts in one function and serves them as the module `virtual:drift-sound` (a Vite plugin in `vite.config.js`):
no copy of Drift's code. `src/worlds/titan-sound.js` gives them what Drift's `main.js` gave: the sounding places
round the ear (`driftAudioWorld`, a port of `main.js audioWorld` from Drift's cells), the listener, the room the eye
is in (`rooms.kindAt`), the look and the clock. In a room the city is heard from the street above, through the walls.
The page's one sound switch (`src/scene-sound.js`, channel `titanSound`, the hidden button `#titan-sound`) turns it
on; the module loads then (no download, no AudioContext before that).

**Where.** https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=warmhouse_club , then the
sound switch: the club's band. https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1
for the market.

**Checks.** `tests/titan-sound.test.js` (the module assembles and runs in Node; the places round the market;
no timers before the switch). In a browser (built app, software WebGPU): `titanSound.set(true)` turns it on, no page
errors, 3 s of steps. Nothing was heard: headless Chromium has no audio out.

**Cost.** Nothing while off. On: `driftAudioWorld` twice a second, 0.12 to 0.22 ms a call in Node (54 addresses),
plus Drift's own Web Audio graph (as in `#expedition`).

**Not done.** Drift's walkers' feet, flocks, the story's props and the rush hour (their sounds come from the
pavements' level instead). The guide's recordings play through the guide (11.9), not through this graph. When
`src/expedition/` is retired, `audio.js` and `venue.js` must move first (for example to `src/worlds/drift-sound/`)
because this module reads them.

#### 11.11.5 The city map, the assist and the feel panels (item 9)

Drift's three panels against the shared engine's UI:

- **The city map** (Drift's 2D map with its places list): the shared multiverse map and `list_places` now list
  Drift's 54 addresses as places `titancity@<id>` at the site Drift City (kind `room` for the four rooms, else
  `view`; Drift's blurb as the note; lon, lat on Titan from `story-world.js`), each with its link
  `#titancity?place=<id>`. With the destinations (11.11.1) that is 67 places on Titan.
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#multiverse : the Titan disc. On a phone the
  addresses fold into one cluster with the nearby views (the map's cluster rule; the count shows 68). The
  `titan_find_places` tool and the "i" panel's Time and place sheet already find addresses by name. A 2D street map
  of the city's grid is not ported; the shared map does not draw streets.
- **The camera assist** (`src/expedition/assist.js`: a light framing of landmarks in free flight): not ported. The
  shared camera has no such assist; adding one is a camera feature for every world, not Drift content.
- **The feel panel** (`feel.js`: haptic ticks and tones while a thumb slides over the story's choices): not ported.
  It belongs to the story runner's choice list (foafos), not to the world; in `#titancity` the story plays in the
  runner (11.11.3).

Checks: `tests/multiverse.test.js` (54 addresses, the four rooms, the link, the point near 58 N 42 E). In a browser
(built app, 390 x 844): `list_places` gives 161 places, 67 on Titan; no page errors.

#### 11.11.6 Retirement of `#expedition` (item 10): not done, what remains

`#titancity` does not yet show everything `#expedition` shows, so there is no redirect and `src/expedition/` stays.
`src/expedition/audio.js` and `venue.js` are now also used by `#titancity` (11.11.4): move them before any deletion.

**Captures** (390 x 844, headless Chromium, software WebGPU; top row `#titancity` phone tier, bottom row
`#expedition` Compact tier; left to right market_1, conway_corner, giant_0, spaceport_apron, kraken, orbit):
`img/titancity-vs-expedition-parity-day-20261215.jpg`, `img/titancity-vs-expedition-parity-night-20261215.jpg`.
Limits of these pictures: `#expedition`'s `set_time night` did not change its look at the city views (only Kraken
is at night), so the night row is not a fair pair; use Drift Lite on Node Dawn for night (11.7, 11.9). The
Compact tier is soft and low; Drift's own framing at giant_0 and spaceport_apron is closer than ours.

**What remains, exactly** (each seen in `#expedition` or in Drift's code, not in `#titancity`):

1. `#titancity?place=orbit` is not a place: the capture shows the market. The orbit view is reached only by
   `#titancity?lon=42&lat=58&alt=5000000` (multiverse map). A redirect needs `place=orbit` (and Drift's other
   place keys) to resolve.
2. The views at giant_0 and spaceport_apron do not frame what Drift frames (Drift: close on the tower's base and the
   apron's red band; ours: the tower from below, the pad from farther back).
3. Rooms (11.11.2): Drift's people and band in the rooms, smoke, light beams, the glitterball's spots, the fan's
   shadows, textures; the Low Orbit's cool lamp (the cave light's beacon is now always orange).
4. The wild forest: Drift's frond glow (near crowns are black, 11.11.1); a terrain seam at x = 0.
5. Story: talking heads (portrait cards); Drift's `prop:`, `voice:` and hotspot tags in the goose world; a full run
   through the foafos shell with `# WORLD: goose place=market_1`.
6. Sound: walkers' feet, flocks, story props and the rush hour.
7. Panels: Drift's 2D street map, the camera assist, the feel panel (11.11.5: where each belongs).
8. Look items still open in 11.9: Conway Corner's night sky (Drift: teal-grey with a moon; ours near black over the
   towers), the mast lights' blink (needs a per-instance time term in the emitter pass, `emissive.js`, which another
   task is changing), the heart's saturation at night, Conway Corner's amber towers by day.
9. Captures examined on a real GPU and a Quest: none yet.

Status of 11.6 after 11.11:

| Item | Status |
| --- | --- |
| 5 Destinations, terrain, forest, lakes | Done (11.11.1); frond glow and the x = 0 seam remain |
| 6 Rooms, bar stops | Done (11.11.2); people, smoke, beams, textures remain |
| 7 Story places, `# WORLD:` | Done (11.11.3) for places, events, Drift's place/fly/time tags; talking heads, props, voices remain |
| 8 Venue music, city sound | Done (11.11.4), Drift's own code; feet, flocks, props remain |
| 9 City map, panels | Addresses on the shared map and `list_places` (11.11.5); street map, assist, feel not ported |
| 10 Redirect, deletion | Not done: the list above |

### 11.12 The rest of 11.11.6, item by item (2026-12-15)

Task: the list in 11.11.6 in order, one commit an item, then the retirement of `#expedition` if parity holds.
Reference: Drift's Lite tier on Node Dawn and lavapipe, 390 x 844 (drift-city skill, "A reference picture"). Ours:
headless Chromium, SwiftShader WebGPU, the phone tier, 390 x 844.

#### 11.12.1 The orbit view, and the framing at giant_0 and spaceport_apron (item 1)

**place=orbit.** `#titancity?place=orbit` is a view now (`titan-city.js` `orbitView`): Drift's `hop` and `orbitCam`
for its space destination 1 (`src/expedition/titan.js`): 1,500 km up, over the point where the sun is 40 degrees
up (at most 50 degrees from the city towards the sun), heading across the sun's direction, looking down by
acos(R / r) + 0.55 rad, so the limb is near the top of the picture. `go_to place=orbit` computes it again for the
current sun and glides 9 s; `find_places` lists it. Drift's other space keys (saturn, rings, clouds and the moons)
are not views: the engine's eye goes to 10,000 km, not 1.2 million km.

**giant_0.** The framing differed because the content differed, not the camera (the camera code was already
Drift's: same position, yaw, pitch and lens). Two faults in the port:

- Drift's cell type 4 is a **ruin** (`scene.wgsl` `ruin()`: a roofless shell of 0.9 m walls, a ragged top, slots
  every 5 m; material 8, stone (0.42, 0.4, 0.35) under dark moss), not a park. The port drew one big tree per type 4
  cell. giant_0 looks at the ruin 11 m away; that is the yellow and green column in Drift's picture. Now
  `titan-forms.js driftRuin` (Drift's SDF) is baked once (24 cells, 631 vertices; colour by Drift's material 8 rule
  with the generator's `vnoise`) and drawn per cell, scaled to the cell (half widths 0.7 w, height h).
- Drift's trees are its tree slots (`treeParams`, the branch for cells that are not wild: the cell's edge slots, all
  slots of an open lot, a hash under 1.1 times the forest density, not on the Assembly Hall's avenue), drawn only in
  cells with a tree top (`cellSDF`: `cell.treeTop > 0`). `titan-city-plan.js cityTrees` ports that; up to about 600
  trees a forested block, so they are the nature-forms broadleaf at level 3 (26 vertices; Drift's crown is an
  ellipsoid and two spheres).
- The megatower is Drift's (`scene.wgsl giantSDF`, `cluster`, `prepCluster`): a twisted hexagonal crystal and six
  leaning satellites from Drift's hashes for the spire's block, a flattened foot, one ring of 42 m radius at 0.62 of
  the height, tilted 0.25 + 0.2 s2 (`titan-forms.js driftGiant`, baked once at 96 cells, about 0.25 s; the facade
  rule of the towers on it). Drift turns the ring's tilt slowly; here it stands still. The ring is a band 2 m high,
  not Drift's torus: it shares one draw with the round towers' rings and the stations' bands (an open band in place
  of the capped drum), which keeps the test view at the Quest's 100 draws.

**spaceport_apron.** The view is framed as Drift's (the dark tower in the middle, the pads in front). Still
different: Drift's tower is near black with a violet top, ours brown; Drift's apron is the yellow pad, ours paler;
three walkers stand in front of our eye.

**Capture:** `img/titancity-vs-drift-lite-giant-apron-orbit-20261215.jpg` (left to right: giant_0 ours, Drift Lite;
spaceport_apron ours, Drift Lite; orbit ours). Our ruin is paler than Drift's sunlit stone. The orbit view is an
even orange: the haze aloft (11.9) hides the ground, and the limb is under the toolbar at this size; Drift's space
view (a globe with its haze limb) is not drawn (11.9, still open).

Deep links: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=orbit ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=giant_0 ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=spaceport_apron (after the owner
rebuilds `app/`).

**Cost.** The phone tier's block pool: with the first bakes (ruin 8,609 vertices, trees at level 2) the stream
refused 10 of the market's blocks; with the bakes above it refuses none at the market and 7 at giant_0 (the
forested core: about 600 trees a block). The draws of the test view: 100 (the limit). Not measured as an
interleaved A/B: the ruin and the trees are content Drift has, not a switch.

#### 11.12.2 The rooms: people, the band, beams, the lamps' colours (item 2)

**Lamp colours.** The cave light (env 6, `field-actors.js caveState`, `materials.js` the cave and beacon shading)
lit every room with two fixed colours: the beacon a warm red and the flame the lava's orange. That made the Low
Orbit orange where Drift's is blue-grey: its second lamp is blue, (0.35, 0.55, 1) x 4.5 (`rooms.wgsl rmLight0`
kind 2). Now a cave light may give each light its own colour; `caveState` packs them into the free control slot 33
(4 bits a channel: beacon x 4096 + flame; 0 keeps the lava's colours, so the caves of other worlds are unchanged),
and `titan-rooms.js` gives Drift's lamp 0 and lamp 1 colours per room (`TITAN_ROOMS` `lamp`, `fire`).

**Beams.** Drift's beams in the haze (`rooms.wgsl rmBeam0`, `rmBeam`, the integral in `roomRender`): apex, axis,
cone, colour and distance falloff are copied (`titan-rooms.js ROOM_BEAMS`), with the stage beams at the first bar's
amber. Drift integrates along each view ray (ten samples, colour / (1 + 0.35 d^2) inside the cone, times the room's
haze, times 3, or 5 in the cellar). Here each beam is eight additive planes through its axis, bright on the axis and
dark at the rim, each carrying an eighth of the full chord's light: a mesh, so it is the same on WebGPU and WebGL2. A
first try with the cone's surface drew hard white edges (more light than Drift at the rim, none inside). Not drawn:
the swing of the stage beams and their colour while the band plays, the club's two follow-spots' motion, the Cold
Tap's fan beam cut by the blades, the smoke's swirls (`rmSmoke`: here the smoke is the even haze), the dry ice and
the club's lasers.

**People.** `src/worlds/titan-props.js` draws Drift's props and the bands. A person is the shared character module's
person (`src/engine/characters/person-field.js`, `personProgram` at Drift's pose from `gait.js poseInto`: standing,
or seated on a seat box for poses 2, 4, 5; a hat for poses 1, 5, 6), tessellated as the crowd's far bake and
coloured by slot from Drift's hue (the coat) with the module's HSL rules. They are baked, not the live SDF: Drift's
props stand still. The band is `#expedition`'s (`src/expedition/venue.js ROOM_BAND`: three players on the stand of
the Lantern Cellar and of the Warmhouse club), drawn while the room is loaded; Drift City's own page has no band
figures. The things are box stand-ins of Drift's `propSDF` kinds (ladder, radio, lamp, ferry, crates, nest, item),
except the stall (Drift's tea stall, `titan-forms.js`); the lamp head, a radio's dial and a clue glow.
Placement is Drift's `taleAddProp` (bearing from the place's heading, distance, facing 0 toward the camera; in a room
kept inside the walls by `roomClamp`; on the floor at the place's y - 1.7). All props are two meshes (solid, lit).

**Capture:** `img/titancity-vs-drift-lite-rooms-20261215.jpg` (each pair: ours left (day), Drift Lite on Dawn right (night);
Cold Tap, Low Orbit, Lantern Cellar, Warmhouse club). The Low Orbit is now blue-grey as Drift's. Our rooms are still
brighter and flatter than Drift's (no reflections, no smoke, Drift's floor textures), so the beams show less.

Deep links (after the owner rebuilds `app/`):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=low_orbit_bar ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=lantern_cellar ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=warmhouse_club ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=cold_tap

**Cost.** The band: one bake a pose (about 60 ms once), 3 people, about 1,400 vertices with the seat; beams: 8 planes
of 33 vertices a beam, at most 3 beams a room, one draw. Not measured as an interleaved A/B: content, not a switch.

#### 11.12.4 The `drift` world on #titancity (item 4, in part)

Owner, playing Per Aspera in the foafos shell (TOC, Drift City, Per Aspera): it "looked like the original game
especially the characters, robots". Cause: the story says `# WORLD: drift`, and the `drift` row
(`inklet/finkapp/apps/drift.jsonld`) opened `drift-city/dist/city.html`, the old engine.

Now Lucid Goose speaks the same protocol when its address has `drift=1` (and the shell's `world=1`):

- `src/engine/drift-world.js` (no DOM; `tests/drift-world.test.js`): Drift's `taleTags`, `worldBeat` and `worldVar`
  as state and commands. `# scene:` (clears the clues and `live`), `# prop:`, `# place:` (a new place clears the last
  place's props), `# time:` (dawn is dusk), `# weather:` (snow, clear, else the look's own), `# hotspot:` (offered
  only while its VAR is not true; in a room the glint points where the clamped thing lies), `# live`, `# voice:`,
  `# speech:`, `# fly:`, `# restart`; a replay (after a restore) rebuilds places and props, not voices. `here` is
  Drift's nearest place within 60 m (half the height difference counts), or the room you are in; the clue dwell is
  Drift's (within 0.12 rad for 0.8 s; the glint under 0.6 rad).
- `src/fink-drift.js` (the DOM half, from `fink-world.js` when `drift=1`): the finkgame SDK in, the city's tools out
  (`titan_go_to` for places and destinations, `titan_set_time`), the props through `world.driftProps`
  (`titan-props.js`), the weather through `world.driftWeather`; here, hour and snowing back every 0.5 s, only on a
  change; a found clue is written (`setVariable`), told ("You notice ..."), and the scene re-entered (story:steer);
  a `# live` scene is re-entered when you move to another place; `# voice:` lines go to the shell's activity stream
  with the speaker; `# speech:` lines play through the shell (SDK `speak`, one queue, relative to Drift's
  `titan/story/`), with the cast member's name and place (Drift's `HEAD_CAST`); pause holds the frames and the city's
  sound, the master volume sets its level (`titan-sound.js setLevel`, `hold`); the city's sound starts without a
  tap (the row's autoplay). The snapshot is `{ v: 1, saves: {} }`: in world mode the runner keeps the story's saves.
- `inklet/finkapp/test/e2e-titancity-drift.mjs`: Per Aspera and The Lamplighter (unchanged) in the foafos shell,
  headless. `--route` serves the registry with the drift row's url set to Lucid Goose, for the run before the switch.

**Result (2026-12-15):** `node inklet/finkapp/test/e2e-titancity-drift.mjs` passes, 22 checks: in Per Aspera
`# place: street_1` brings the view there and `here` comes back; hour and snowing come back; the street's props and
the voucher clue are drawn; looking at the voucher (the dwell) sets `voucher` and the story re-enters `street`
("Go to the emigration gate" appears); the Low Orbit (its room loads), the Cold Tap (Mags's recorded lines go to the
shell with her name: 4 posts, 3 lines), the Warmhouse club (the band); `want_time` night and `want_weather` snow
reach the city and come back as hour and snowing; in The Lamplighter the market stall, the ticket found by looking,
the river. No adapter errors, no page errors. So the row is switched: `inklet/finkapp/apps/drift.jsonld` url
`../../lucidleangoose/app/index.html?drift=1` (and `foafos-apps-data.js` regenerated). The live site follows when
the owner rebuilds `lucidleangoose/app/`; until then the committed `app/` has no drift mode, and a Drift story's
world opens the goose world at its first story place.

Story files unchanged. Not done (missing parts of the protocol and of Drift's world mode):

- `# APP: drift tale=<story>` (Drift's own ink client, `inklet/apps/storyrunner/app-tag.fink.js`): Lucid Goose has
  no ink client; a story opens the city as its WORLD instead.
- The talking heads' faces (Drift's `heads.js`: a LAM splat head on the comms feed, live frames to the shell): the
  name and line go to the activity stream, with no face.
- `# morse:` (the masts keying the story's message): skipped. Drift's chime on a found clue: not played.
- The city's menu as the shell's actions, the readout to the shell's status (host.js `hostMenuPublish`,
  `hostStatus`), the host's sticks (`onSticks`): not sent; #titancity keeps its own controls.
- `inklet/finkapp/test/e2e-drift.mjs` tests the old city's own checks in the shell: with the row switched it
  opens Lucid Goose and no longer applies; `e2e-titancity-drift.mjs` replaces it for the world protocol.


### 11.13 Drift's last parts on the shared engine, and the retirement of `#expedition` (2026-12-15)

Task: the items left in 11.11.6 and 11.12.4, one commit an item, then the flags, the panels and the retirement.
Reference pictures: our side headless Chromium, SwiftShader WebGPU, the phone tier, 390 x 844
(`?offscreen`, as `scripts/look-browser.mjs`); Drift's side Drift Lite on Node Dawn and lavapipe where named.

#### 11.13.1 Frond glow on the wild crowns; the terrain seam at x = 0 (11.11.6 item 4)

**Frond glow.** Drift's crowns (`scene.wgsl` material 4) have two parts that the port did not have:

- `s.trans = 1`: light through a back-lit crown. Each wild kind now has its own material (`titan-wild.js`; each kind
  has its own form, so the draws do not change) with `userData.translucent = 1`, the mesh pass's existing thin-cloth
  term (`gpu-mesh.js`: wrapped light and the key seen through, Drift's `lightSurf` rule).
- `s.emi`: sparse bioluminescent tips, the glow stalks' bulbs whole: `hue3(glowHue) (0.7 tip + 0.6 bulb + 0.01)
  (0.02 + 1.2 W^2)` times 0.3 for broadleaf and 0.6 for the jellyfish trees, `glowHue` 0.47 / 0.55 / 0.12 / 0.9 by
  kind plus 0.1 of a per-tree hash, the tip flickering at 0.9 rad/s. New `frondGlow` in the mesh pass
  (`userData.frond` = Drift's kind; the Draw uniform has a new `frond` vec4). One Drift emission unit is the window
  emitter's radiance over 0.9 W (as the Drift facades, `gpu-facade.js`). Different from Drift: the tip pattern is
  `leafNoise` on the bake's own metres (Drift: `vnoise(p.xz 2.6, 131)` on world metres), scaled to the same spot
  size, and the tree's hash comes from a 6.5 m cell of its position (Drift: `treeBk`).

The near crowns at the glade are no longer black: by day they show the key through them, at night they carry teal
points (sparse, as Drift's). WebGPU only: the WebGL2 stage draws the forest with three.js's standard material, with
neither term.

**Seam.** `titan-terrain.js` took one-sided differences on a patch's edges for the normal and the slope colour, so
two patches that meet had different normals on the shared edge. The root's two halves meet at x = 0, where the
eye sees it most (Ontario, Sotra, the city). Now every vertex takes centred differences, with the height one step
outside the patch from the same surface (`patchHeight`). Neighbours of one level now agree exactly; neighbours of
two levels still differ by their sample spacing (as any vertex does).

**Capture:** `img/titancity-frond-seam-20261215.jpg` (left to right: the glade at night before and after, the glade
by day before and after, Ontario Lacus by day before and after). Deep links (after the owner rebuilds `app/`):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=glade&time=night ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=ontario .

**Cost.** One more vec4 in the mesh pass's uniform (128 floats in place of 124); the glow is a branch for the forest's
materials only. Not measured as an interleaved A/B: Drift content, not a switch.


#### 11.13.2 The night sky, the mast lights' blink, Morse (11.11.6 item 8)

**The sky.** The fault was a unit, not a colour. The engine's sky shader (`gpu-ocean.js skyColor`, and `nature.js`
for WebGL2) takes its three colours to the power 2.2: they are display levels. The Titan looks gave it Drift's
linear numbers (night top 0.012, 0.022, 0.035), so the night sky came out about ten times too dark: near black over
Conway Corner, where Drift's is teal-grey. Now `titan-city.js hazedSky(look)` makes the three colours from Drift's
own sky (`driftSkyAt`, a port of `scene.wgsl skyCol`: skyHor to skyTop by sqrt(y), the detached haze band over the
horizon, the fog's glow at y = 0.2) at the horizon, at 12 degrees and overhead, seen through Drift's height haze
(`fogParts`: a ray at elevation e crosses HAZE / (0.012 sin e) of optical depth and takes the fog colour by
1 - exp(-that)), then to display levels. Night: top (0.16, 0.20, 0.24), horizon (0.24, 0.28, 0.30), Drift's
teal-grey. Day: the sky is Drift's pale amber, where it was a darker orange. All four looks follow the same rule;
the hand-picked `top`, `middle`, `horizon` of `LOOKS` are no longer used for the sky.

**Mast lights.** The red lights (the beacon emitter, `titan-city.js beaconLight`) blink as Drift's material 10:
0.4 + 5 b Drift units, b = smoothstep(0.75, 0.8, fract(0.6 t + phase)), each light its own phase from a hash of its
position; for two lights in five, b is the city's Morse key. In the mesh pass an emitter material with
`userData.blink` (`gpu-mesh.js` kind 27) does this per pixel; the instance's centre comes through the vertex stage.
One Drift unit is the emitter's radiance over Drift's a + b W (`emissive.js`), as for the facades. Different from
Drift: every red beacon blinks (Drift: the modern towers' masts; here also the lattice towers and the megatower's
spire, which share the one draw). WebGPU only; the WebGL2 stage shows them steady.

**Morse.** New `src/engine/morse.js` (pure): Drift's `morse.js` (the three messages, 0.14 s a unit, the gaps), with
`set(text)` for a story's `# morse:`. `titan-city.js` keys it each frame (`world.driftMorse`).

**Not changed:** the heart's saturation. The finish is already Drift's chain (`looks.js` titan looks: ACES at
1.05, the S curve, saturation 1.2) and the heart's emission is Drift's (pink x 1.6 W). What differs is the share of
the cell that glows (ours: a pane of 0.8 x 0.7 of the cell with the rest at a quarter; Drift: its whole glazing) and
the smog in front; not changed in this pass.

**Capture:** `img/titancity-drift-sky-20261215.jpg` (the market at night before, the market at night after, the
market by day after; 390 x 844, SwiftShader WebGPU). At Conway Corner the view shows almost no sky (our towers fill
the top of the picture), so the market is the better test. Deep links (after the owner rebuilds `app/`):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1_stalls&time=night ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=conway_corner&time=night .

**Cost.** None measurable: the sky colours are three uniforms; the blink is a few instructions for the beacon draw.


#### 11.13.3 Sound: the walkers' feet, the flocks, a story's props (11.11.6 item 6)

**Feet.** Drift's `audioFeet` (main.js): four times a second the 16 walkers nearest the ear within 30 m, then every
frame a step sounds when a walker's gait passes one (two a cycle; a cape glider one in two cycles), at most four a
frame, gain 0.35 + 0.25 hash. Drift's sounds by kind: an exoskeleton's clank, an android's servo at the knee,
boots, the glider's cape (`titan-sound.js footfalls`; the kinds from the shared people, `outfits.js` through
`personLook`, `DRIFT_WALKER`). The walkers come from the shared crowd: `titan-crowd.js` has a new read-only
`walkers(x, z, r, n)` (Drift's local metres, gait phase). Not in a room and not over 120 m. The step list also
feeds Drift's suit-radio phrases (`FEET.list`), as in Drift.

**Flocks.** `#titancity` had no fliers, so there was nothing to hear. New `src/worlds/titan-fliers.js`: Drift's four
flocks of 96 mantas (`stepFlock`, the same boids and numbers: the wandering goal 170 m round the eye, 45 m of
shyness, 22 m over the ground, 5 to 13 m/s), drawn as one instanced mesh of Drift's wing plate (span 2 s, chord
and sweep of `mantaSDF`, lift 0.42 x^2) with the wingbeat as the instance's y scale (sin of Drift's phase), pale and
darker along the spine, light through the wings. **Baked, far:** the fliers keep 20 to 80 m up and shy from the eye;
the travelling wave along the chord and the glowing rim are not drawn. The sound takes the flocks' centres and the
nearest flier (Drift's `P.flocks`, `flierDist`): the shimmer and the calls. `world.driftFliers` (`startle(x, z)`, Drift's
flurry, is there for a tap; not wired to a gesture).

**Props.** A Drift story's props out of doors (`world.driftProps`) go to the sound as in Drift's `audioWorld`:
people talking (`P.persons`, `story`), lit heat lamps, and the radios of the stall, the pagoda and the ferry. Props in
a room are not heard from the street.

**Checks.** `tests/titan-sound.test.js` (footfalls: first sight silent, four a frame, the glider later; flocks and
props in `driftAudioWorld`), `tests/morse.test.js`. In a browser (built app, SwiftShader WebGPU, 390 x 844): the
sound switch on, 96 fliers drawn, no page errors. Nothing was heard: headless Chromium has no audio out.

**Capture:** `img/titancity-fliers-20261215.jpg` (the glade by day, the camera turned to the nearest flock).
Deep link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=glade

**Cost.** One draw (96 instances of 65 vertices); the boids about 96 x 24 neighbour checks a frame (Drift's).
Not measured as an interleaved A/B: Drift content, not a switch.


#### 11.13.4 The `drift` world: chime, Morse, the menu and readout in the shell (11.12.4, the parts not done)

**Chime.** A clue found in the world plays Drift's chime (`audio.js audioChime`: four notes from 660 Hz on the cue
bus; `titan-sound.js chime()`, from `fink-drift.js found()`). It sounds only when the city's sound is on.

**Morse.** `# morse: <text>` is carried out (it was skipped): `drift-world.js` gives the command `morse`, and
`fink-drift.js` sets the city's Morse (`world.driftMorse.set`, `src/engine/morse.js`, section 11.13.2). The masts key
the story's message, and the radio layer of the city's sound keys it with them (Drift's `MORSE.override`, `env.MORSE`
of `virtual:drift-sound`). An empty `# morse:` brings back the city's own messages. Per Aspera uses it
(`drift-city/story/peraspera.fink.js`, `# morse: TENPO PINI`).

**Menu and readout.** As Drift's `host.js` (`hostMenuPublish`, `hostMenuRun`, `hostStatus`), the world sends the
shell its menu as actions (finkgame SDK `setActions`; `onAction` runs them): Time of day (day, dusk, night, snow,
the current one checked), Go to (the places that are not rooms), Bars and halls (the rooms), Sound (checked when on).
Once a second, only on a change. The readout goes to the shell's status (`setStatus`): the place you are at, the
time of day, and the point looked at on Titan (IAU_2015:60600 latitude and longitude, from `titan_get_view`).

**Not done, with the reasons:**

- The talking heads' faces. Drift's `heads.js` draws a LAM splat head and sends live frames to the comms feed. There
  are no still faces to send, and the finkgame SDK has no verb with which a world opens another app (the shell's
  `talkinghead` app, `inklet/finkapp/apps/talkinghead.jsonld`). The name and the line go to the activity stream, as
  before.
- `# APP: drift tale=<story>`. Drift's own ink client played the story inside its page. Lucid Goose has no ink
  client, and must not get one: the runner is the only story engine. A guest cannot open the runner (`story.link`
  and `story.launch` are capabilities of the runner and the shell). The fix is a shell rule: the `drift` row maps
  `tale=<id>` to the story runner on `drift-city/story/<id>.fink.js` with the world beside it (`# WORLD: drift`). With
  `then=wait` the calling story waits for an end that the world cannot send; this needs a design. The fixture
  `inklet/finkapp/test/e2e-app-tag.mjs` (`# APP: drift then=beside tale=peraspera`) expects the world `drift` only.
- The host's sticks (`onSticks`): not sent. #titancity keeps its own touch controls.

**Checks.** `tests/drift-world.test.js` (6/6: `# morse:` is carried out, nothing skipped). `node
inklet/finkapp/test/e2e-titancity-drift.mjs` has a new check: the menu goes to the shell and the status has the
time and the Titan position. Result: 23 of 23 pass (built app, SwiftShader WebGPU); the voucher found in Per Aspera
counted 1 chime with the sound on. Headless Chromium has no audio out, so nothing was heard.

**A stall in the e2e, older than this work.** In 6 of 8 full runs (5 of 7 on this work's builds, 1 of 1 on the build before it) the city's first glide of a story never moved: `here`
stayed `market_1` (the start), and the checks after it failed in turn (The Lamplighter in 4 runs, Per Aspera in 2).
Diagnostics in the failed state: the `# place:` command ran (`done` counts it, the props of the same beat are drawn),
the eye reports `moving: true` at the start position for 10 minutes, the frame is visible and its
`requestAnimationFrame` runs (18,048 callbacks), no page errors. So the glide is set and never advances: the world's
update does not run, though the page's animation frames do. Cause not found. It is not from this work: the build of
`3a913144` (before 11.13) fails The Lamplighter the same way with the same e2e. The Lamplighter alone (`--only
lamplighter`) passed. Changes to the e2e: `--only`, Moglob's tiles from `MOGLOB_DIR` (the run had tried
moglob.github.io through the proxy and was refused), a story's first place waits up to 10 minutes (glides are
frame-bound: a frame advances at most 0.2 s, `engine/player.js`), and the failed state prints `paused`, `eye`,
`done`, `queue`, `visible`, `raf`. Full passes: 23 of 23 checks once on the 11.13.4 build, 24 of 24 once on the 11.13.6 build.

#### 11.13.5 The Titan URL keys, by the rule of the convergence plan section 3c

Rule (docs/convergence-plan-20261214.md section 3c): URL keys only for the deep link, parameters, device or tier,
and measurement; no one-off look flags, no legacy switches. The keys of #titancity and of the Drift worlds:

| Key | Class | Done |
| --- | --- | --- |
| `place`, `time`, `view` | deep link | kept |
| `people`, `crowd` | parameter | kept |
| `lite` | device | kept |
| `detail`, `batch` | measurement (draw-call and streaming comparisons, docs/draw-calls-20261214.md) | kept, listed as bench |
| `world`, `place` (page query, `fink-world.js`), `drift` | deep link of a FINK world frame | kept |
| `haze` | look flag | removed; the compositor's layers node has `haze` (short form `L.nohaze`) |
| `snow` | look flag, a copy of `time=snow` | removed |
| `tubes`, `signs`, `far`, `orbit` | layer cuts; no script, test or bench scenario set them | removed; the layers are always drawn |
| `wild` | layer cut | removed; the bench A/B switch `benchab=wild` measures the forest |
| `graphics` | Drift's own page (`#expedition`) | goes with the retirement (section 11.13.7) |

The last commit that read the removed keys: `c740c910`. `src/engine/url-keys.js` (`URL_KEYS`, `REMOVED_KEYS`) and
the table of docs/controls-20261215.md section 6 are updated; `tests/url-keys.test.js` fails if one of them is read
again. The haze follows the layers node at once (`world.titanHaze`, checked once a second in the smog step).

**Check** (built app, SwiftShader WebGPU, 390 x 844, `place=aerial`): without and with `comp=L.nohaze~main@person`,
`preset.haze` present and absent, no page errors; the distance is clear in the second.
Deep link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=aerial&comp=L.nohaze~main@person

#### 11.13.6 The street map, the camera assist, the feel panel (11.11.6 item 7)

What the shared UI lacked, and what was done:

- **Street map.** The shared compositor has a map: the `minimap` output, a top-down view north up with the heading
  marker, in a panel (`comp=minimap`). It works in #titancity (capture below): the streets, the blocks and the
  market from above. So Drift's 2D map (`map.js`) is not ported; its place is that panel. In the drift world the
  shell's menu has **City map** (checked when shown): it opens and closes the minimap (`fink-drift.js`, the
  compositor's `set`), as Drift's Menu > City map did. Drift's map in words (the district, each landmark's distance
  and direction, for a screen reader) is not ported; the readout in the shell's status gives the place and the
  position.
  Deep link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&comp=minimap
- **Camera assist** (`assist.js`: in free flight, the view turns up to 0.15 rad toward a landmark ahead, on a third of
  the frame). Not ported. The shared camera has no assist, and one would act in every world: a view that turns by
  itself is a motion question for all of them (the motion rules in the `moglob-guide` skill, WCAG 2.3.3), not Drift
  content. It needs its own design and the owner's decision.
- **Feel panel** (`feel.js`: haptic ticks and tones as a thumb slides over the story's choices). Not ported. It
  belongs to the story runner's choice list (`inklet/apps/storyrunner/`), the only story engine; that is foafos
  code, not a world's.

**Check.** `node inklet/finkapp/test/e2e-titancity-drift.mjs` has a check that the menu's City map opens the minimap
and closes it again. Capture: `img/titancity-minimap-20261215.jpg` (390 x 844, SwiftShader WebGPU, market_1).

#### 11.13.7 Retirement of `#expedition`: parity fails; what remains (stopped here)

Later the same day, section 11.14 did items 1, 2, 3 and 7 and found the e2e stall's cause; items 6 and 8 remain.

Step done: Drift's sound code is out of `src/expedition/`. `audio.js` and `venue.js` are now
`src/worlds/drift-sound/`, with the players on the stands as one ES module, `room-band.js` (`ROOM_BAND`):
`titan-props.js` imports it (its copy is gone), and both assemblers (`scripts/drift-sound.mjs` for #titancity,
`scripts/expedition.mjs` for Drift's own page) put the same list into the sound's scope. `#expedition` still builds
and runs from them.

Not done, by the rule of the task ("if parity still fails, list what remains and stop"): no redirect, no deletion,
`inklet/finkapp/test/e2e-drift.mjs` not replaced. `#expedition` shows these things that `#titancity` does not:

1. **The Saturn system.** Drift's space destinations other than orbit: the Saturn system from above the ring plane,
   inside the B ring, Saturn's cloud tops, and the moons Mimas, Enceladus, Tethys, Dione, Rhea, Hyperion, Iapetus
   (`titan.js` `DESTS`, space 2 to 5), and the Grand tour through Titan's destinations and these (`?tour`, the
   landing page's "Tour the Saturn system"). The engine's eye stops at 10,000 km (11.12.1); Saturn is 1.22 million km
   out. Needs: a second body in the globe frame or a space scene, and the tour's stops.
2. **The talking heads' faces** (`heads.js`, a LAM splat head on the comms feed). No still faces exist, and no SDK verb
   lets a world open the shell's `talkinghead` app (11.13.4).
3. **`# APP: drift tale=<story>`**: Drift's page played a story in its own ink client. That must go to the runner by a
   shell rule (11.13.4); until then a story that uses it gets the world beside, not the story in the page.
4. **The camera assist** (`assist.js`): a shared camera feature that needs a design and the owner's decision (11.13.6).
5. **The feel panel** (`feel.js`): belongs to the story runner's choice list (11.13.6).
6. **The host's sticks** (`onSticks`, XR and gamepad steering of Drift's drone through the shell) and Drift's XR
   paths (`world-xr.js` has `#expedition` branches: steer, next stop, enterVR): not checked against #titancity.
7. **The rush hour** in the sound (Drift's tube traffic by hour): not ported (11.11.4).
8. **A real GPU and a Quest**: no capture of either world on one.

When these are done or the owner drops them, the remaining steps are: the router sends `#expedition?<keys>` to
`#titancity?<keys>` (Drift's place ids are #titancity's; `graphics` drops); delete `src/expedition/`,
`src/expedition.js`, `scripts/expedition.mjs`, `scripts/expedition-browser.mjs` (`npm run test:expedition`),
`tests/expedition.test.js`, `tests/pyramid-gpu.test.js`, the `#expedition` branches of `main.js`, `player.js`,
`world-xr.js`, `xr-ui.js`, `webmcp-world.js`, `navigation.js`, `gl-stage.js`, `multiverse.js`, `sources.js`,
`worlds/index.js`, and the `graphics` key; keep `pyramid.js` only if `tests/render-plan.test.js` still needs it;
replace `inklet/finkapp/test/e2e-drift.mjs` with `e2e-titancity-drift.mjs`; and name the last commit with
`src/expedition/` here.

#### 11.13.8 Costs: interleaved A/B on the bench

Two new bench switches (`src/engine/ab-toggles.js`, set in `titan-city.js`; no URL key): `frond` (A: the wild
crowns without the frond glow) and `fliers` (A: no fliers, no flocking). `node scripts/bench.mjs --ab <switch>
--frames 40`, SwiftShader WebGPU, 480 x 300 (Rendering 0.5): relative numbers only.

| Switch | Scenario | Frames A / B | GPU scene pass, median B/A | Draws | Result file |
| --- | --- | --- | --- | --- | --- |
| `frond` | titancity-wild (Xanadu, Kraken, the glade) | 44 / 41 | 1.10 (1597 to 1754 ms) | 31 / 31 | `bench/2026-12-15-22c024ba-frond.md` |
| `fliers` | titancity-wild | 44 / 42 | 0.96 (noise) | 31 / 31 | `bench/2026-12-15-1c8721b6-fliers.md` |
| `fliers` | titancity-phone (street, roof, aerial) | 32 / 28 | no times: too few frames in the cap | 59 / 59 | `bench/2026-12-15-36c178f5-fliers-city.md` |

Read: the frond glow costs about a tenth of the scene pass where the wild crowns fill the view (software; the term
runs in the standard material's fragment stage only for the crowns). The fliers' cost was not measured: at the
destinations no fliers are drawn (they live over the city's landscape), and the city scenario did not reach 40 frames
a side on SwiftShader; the draw count did not change at the scenario's stops (the flocks were out of view). Measure
it again on a real GPU, or with a scenario that looks at a flock. The night sky, the blink and Morse, the footfalls,
the chime, the menu and the haze switch add no draw and were not measured.

### 11.14 The parity items of 11.13.7, worked (2026-12-15)

The order of the work: the e2e stall, the Saturn system, the rush, the faces, the tales; then parity again.

#### 11.14.1 The e2e glide stall: a lost device, and no stage after it

**Symptom.** `inklet/finkapp/test/e2e-titancity-drift.mjs`: a story's first glide (`# place: street_1`) never moved;
the eye said "moving" at the start for 10 minutes (6 of 8 runs in the last report; also on build 3a913144).

**Cause (measured).** New fields in the failed state (`stage`, `recovering`, `renderer`, the `[Lucid Goose]`
notices): `stage: false`, `recovering: false`, renderer `none`, "WebGPU device lost twice within a minute
(destroyed); WebGL2 did not start: WebGL2 is not available (no context)". Under load (three headless Chromiums on
SwiftShader), the GPU process drops its WebGPU instance ("A valid external Instance reference no longer exists"),
the restarted device is destroyed again, and the browser then refuses WebGL2 as well. `player.stageLost` left
`stage = null`, and `frame()` returned before `updateWorld`: the glide (`world.stream.update`) never ran again.
Passing runs had the same device losses; they passed when the WebGL2 fallback started.

**Fix (engine, `src/engine/player.js`).** `stepUndrawn`: with no stage, each frame still steps the world (so a
story's glide or place arrives, and the story is not held by the renderer). `retryStage`: after a failed recovery a
stage is tried again (WebGPU first, then WebGL2) after 5, 10, 20, 40 s and then each 60 s; the notices say so
("a stage started again after 1 attempt"). Test: `tests/player-stage-loss.test.js` (2/2).

**Count.** 10 full runs (both stories), three at a time on one machine, the load that made the device losses, on
the final build: **9 of 10 passed; no run stalled.** Every run had 3 to 5 device losses; in 6 runs a stage started
again only by `retryStage`. The one failure was a console error from a face frame ("Blocked autofocusing on a
<button> element in a cross-origin subframe": the feed's play button after a failed muted play); the feed no longer
shows that button when muted. A run before it (the same fix, without faces) gave 9 of 10, its one failure a 404 not
named. Before the fix, the same load gave 6 passes in 8 (two stalls), then 1 in 3. The e2e now also names the addresses that answer 404.

#### 11.14.2 The Saturn system and the Grand tour as places

`src/worlds/titan-space.js` (new) ports Drift's space frame (Titan-fixed kilometres, +Y the ring normal, +X toward
Saturn at 1,221,870 km), its seven moons (`titan.js` MOONS), the ring's optical depth and colour (`space.wgsl`
`ringTau`, `ringCol`), Saturn's bands, the ring's shadow on Saturn and Saturn's on the rings, and the views of
`startTrip`/`moonViewPos`/`ringPoint`/`cloudView`. `createSaturnSystem` draws them as plain three.js meshes (baked
Lambert, no new pass). Near the eye, a polar grid of the ring snaps to a 1 km grid with the ice boulders as its child
(float32 would lose them at 1e6 km).

In `titan-city.js` the places `saturn`, `rings`, `clouds`, `mimas`, `enceladus`, `tethys`, `dione`, `rhea`, `hyperion`,
`iapetus` are #titancity places (`place=` deep links, `find_places`/`list_places` kind `space`, `titan_go_to`, the
multiverse map's new site "Saturn system"). Past 2e7 scene units the world goes into space mode: the city and the
globe hide, the sky is black, the controls' `maxDistance` (which held the eye inside Saturn) is lifted and restored
on the way back, near/far follow the distance. A glide between space and the city goes through orbit. The Grand tour
(Drift's `?tour`): `start_tour` `grand`, and `event=tour.grand` on opening (URL key `event`, section 6 of
docs/controls-20261215.md). Tests: `tests/titan-space.test.js` (4/4), `tests/multiverse.test.js`.

Captures (390 x 844, SwiftShader WebGPU, `&lite`): `img/titancity-saturn-20261215.jpg`,
`img/titancity-rings-20261215.jpg`, `img/titancity-clouds-20261215.jpg`, `img/titancity-enceladus-20261215.jpg`,
`img/titancity-iapetus-20261215.jpg`. Known limits: no stars in the space sky; the rings alias to dotted arcs from far
off; in the ring view the near patch is close to opaque.

#### 11.14.3 The rush (11.13.7 item 7)

Drift has no rush hour. Its crowd (`scene.wgsl` `pedDensity`) and its tube traffic (`laneQ`) have one density at every
hour. Its "rush" is one of the ten events of the director (`main.js` `directorStep`): at street level in the city,
one event every 20 to 75 s, the rush with weight 1.6; it lasts 20 s, four vendors call ahead (`audioRush`) and the
crowd's murmur rises by half and falls back. That is now in the #titancity sound: `rushStep` in
`src/worlds/titan-sound.js`, `audioRush` exported by `scripts/drift-sound.mjs` (tests in `tests/titan-sound.test.js`).
The shared crowd already follows the hour (the minds' duties, `engine/characters/mind.js`, set by the look). Traffic
density was not changed: Drift has none to copy, and the traffic engine (`src/engine/traffic/`) belongs to another
agent's work now.

#### 11.14.4 The talking heads: a world opens a companion app

**The verb.** finkgame SDK `openApp(app, args, id)` (message `open-app`; answer `open-app-result` to `onOpenApp`). The
shell (`FoafOS.guestOpenApp`, `foafos-shell.js`) checks, in order: the asker's node holds the new capability
`app:companion` (in the default and `apps` roots, the story runner's row to confer it, and the asker's row); the app is
one the asker's row names in the new manifest member `companions` and the root offers; attenuation (the companion
holds nothing its asker does not); the arguments (only keys the companion's row declares, `launchArgs`). Refusals are
published as `app.companion.refused` with a reason (`no-node`, `no-companion-power`, `not-a-companion`,
`attenuation`). The shell chooses the place: a frame in the asker's live area of the Activity window (owner,
September 2026: faces belong in the Activity window, not over the world). One companion per asker; it closes when it
completes, when the next opens, or with the asker's node (`app.companion.closed`).

**Drift.** `drift.jsonld` names `talkinghead` in `companions`. On each cast line (`# speech:`), `src/fink-drift.js`
asks for `talkinghead line=<clip> voice=shell`. The new `voice=shell` (in `talkinghead.jsonld` args) plays the clip
muted in the face, only to move the mouth: the shell's speech service plays the sound, as before (a sandboxed frame
on iOS may not start sound, and two copies of the line would echo). The faces are the LAM roster's synthetic faces
(the lam-face-pipeline skill, section 1); the credit "synthetic face · LAM, Apache-2.0" is in the frame, and its
text now scales with the frame. The story runner was not changed for this.

Check: `e2e-titancity-drift.mjs` (Mags's face opens as the drift node's companion with line=mags-*, voice=shell, and
every face closes when its line ends). Capture (390 x 844): `img/titancity-face-20261215.jpg`. Seen in headless runs:
while a face frame starts its own GPU device, the city's WebGL2 fallback context was lost once and came back.

#### 11.14.5 `# APP: drift tale=<id>`

The drift row lists its tales (manifest member `tales`: `peraspera`, `lamplighter`, each with its story file). The
shell's `story.launch` answers a tale with that story's address instead of a launch. The runner's change, outside the
content capture: in `launchAndWait`, an answer with `story` is followed as a dream (`_pendingRel = 'godeeper'`, then
`followLink`): 9 lines, no other runner code changed, nothing in the capture or sandbox code. The tale's own
`# WORLD: drift` opens the city beside it; its END surfaces to the line after the tag. An id that is not in the row is
refused (`unknown-tale`). `then=beside` is unchanged (the world only). Test: `e2e-app-tag.mjs` (11/11, fixture
`inklet/apps/storyrunner/app-tag.fink.js` knots `tale` and `notale`).

#### 11.14.6 Parity again: not at parity, so no retirement

Later the same day, section 11.15 did item 6 (the host's sticks, the XR branches) and replaced `e2e-drift.mjs`.

Of 11.13.7: 1 (Saturn system), 2 (faces), 3 (tales) and 7 (rush) are done above; 4 (camera assist) and 5 (feel panel)
are the owner's decisions. Still not done, so `#expedition` is NOT retired (no redirect, `src/expedition/` kept,
`e2e-drift.mjs` kept, the `graphics` key kept):

- 6: the host's sticks (`onSticks`: on-screen or gamepad sticks from the foafos input service steer Drift's drone;
  #titancity's `fink-drift.js` does not take them, and `navigation.js` has only stepwise keys) and the `#expedition`
  branches of `world-xr.js` (steer, next stop, enterVR) not checked against #titancity.
- 8: no capture of either world on a real GPU or a Quest.
- `e2e-drift.mjs` still tests Drift's own page (`drift-city/dist/city.html`) and `story.launch drift tale=peraspera`
  as a game launch; with 11.14.5 that request now opens the tale as a story. It must be rewritten or replaced by
  `e2e-titancity-drift.mjs` at retirement.

### 11.15 Parity item 6 and the e2e done; the retirement prepared, not done (2026-12-15)

Parity status after this section (the items of 11.13.7):

| Item | Status |
| --- | --- |
| 1 Saturn system, 2 faces, 3 tales, 7 rush | done (11.14) |
| 4 camera assist | owner decision: yes, in every world. Replaced by the shared flight system (docs/flight-20261215.md), which another agent builds; not ported here |
| 5 feel panel | open owner decision |
| 6 host sticks and the XR branches | done (11.15.1, 11.15.2) |
| 8 a real GPU and a Quest | not done: no capture of either world on real hardware |
| `e2e-drift.mjs` | replaced by `e2e-titancity-shell.mjs` (11.15.3) |

While item 5 is open, `#expedition` stays: no redirect, `src/expedition/` kept. 11.15.4 is the retirement, ready to
do in one commit set.

#### 11.15.1 The host's sticks, in the shared navigation (11.14.6 item 6, first half)

`#expedition` took the foafos host's two sticks (`onSticks`: the shell's on-screen sticks and a gamepad's) to steer
Drift's drone; `#titancity` did not, and `navigation.js` had only stepwise keys. Now every world has continuous
movement from the host's sticks, a gamepad the page reads itself (outside foafos) and held keys:
`src/engine/nav-drive.js` and `navigation.js` (`setSticks`); `fink-drift.js` and `fink-world.js` register
`sdk.onSticks`. Layout, speeds and the comfort rules (acceleration limits, reduced motion, no motion in XR from
this path): docs/navigation-20261215.md section 2, "Sticks, gamepads and held keys".

Layout: left stick forward, back and sideways over the ground; right stick turn, and in or out. Drift's page had
left: climb and slide, right: go (its cruise speed) and turn. The shared camera has no cruise speed; the headset's
right stick already turned and went in, so the flat layout follows the headset's.

Checks: `tests/nav-drive.test.js` (9: layout, dead zone, rate limits, reduced motion, ground axes, the globe move,
a fake foafos host through the real finkgame SDK); `scripts/navigation-browser.mjs` (58 of 58 on `#titancity`,
`#london`, `#fox` and desktop `#london`); `inklet/finkapp/test/e2e-titancity-shell.mjs` (the shell's on-screen
sticks and a gamepad on the shell move `#titancity`).

#### 11.15.2 XR: the `#expedition` branches against `#titancity` (11.14.6 item 6, second half)

| `#expedition` branch (`world-xr.js`, `xr-ui.js`) | What it did | `#titancity` now |
| --- | --- | --- |
| `steer(inputSources)` in `orbit()` | both controllers' sticks steered the drone | right stick: turn and in/out (shared, as before; its axis is now the scene camera's up, the body's normal); left stick: forward, back and sideways over the ground, for every world (`navigation.xrMove`, rate-limited, reduced motion respected; fixed origin: one step a flick behind the blink) |
| `steer([])` in `detach()` | released the drone's sticks | not needed: the left stick's drive is read each frame and stops when it is 0 |
| `enterVR()` in `attach()` | left Drift's opening gate or intro and started its tour | not ported: `#titancity` has no gate or intro; starting a tour on entry would move the person without asking (comfort) |
| screen mode forced; no Y (Stereo/Screen) in the toast; `mode` refused | Drift's page drew one view only | not needed: `#titancity` draws through the shared stage, in stereo and on the virtual screen; Y switches as in every world |
| A: `Next stop` (`xr-ui.js action`) | the next stop of Drift's Grand tour (`TOUR`) | A: `Next stop`, `world.titanCity.nextStop()` over `GRAND_TOUR` (titan-space.js, the same 16 stops, `home` is `market_1`); a cut in stereo (no glide), a 9 s glide on the virtual screen; with the fixed origin, the blink |
| B: `next(true)` | the last stop | B: the last stop of the Grand tour (a cut in stereo), then the view recentres |
| `frame()`, `waiting()` | Drift's own renderer in the XR loop | not needed: the shared stage |
| (none) | | the XR rig's horizon is the scene camera's up (`rook-xr.js` `followScene`): in `#titancity` and `#moglob` the headset's floor lies on the ground under the view; it was +Y, a tilt that grows with the distance from the frame's origin (6.7 degrees 300 km out, any angle in the Saturn system). Flat worlds unchanged. `tests/rook-xr.test.js` |

Check headless (stand-in headset, `TITANCITY=1 node scripts/xr-tour-browser.mjs`, with and without
`XRORIGIN=fixed`), 2026-12-15, Chromium 1243, SwiftShader WebGPU, built app:

| Run | Result | A (next stop) | B (back) | left stick | the rig's up |
| --- | --- | --- | --- | --- | --- |
| `XRGPU=1` (the Quest's default path, stand-in binding) | passed | target moved 81,003 m | back to the first stop's target (0 m) | 11,442 m in 24 frames | 0.177, 0.947, 0.269 (the body's normal, not +Y) |
| `XRGPU=1 XRORIGIN=fixed` | passed | 81,003 m, a blink | 0 m | 66,765 m in steps behind the blink | 0.137, 0.951, 0.279 |
| `BUFFER=1` (the copy path) | passed | 81,003 m | 0 m | 11,442 m | 0.177, 0.947, 0.269 |

The left stick's distance is large because the speed is a share of the distance to the centre point (0.55 of it a
second; `nav-drive.js groundSpeed`), and the tour's stops are seen from tens of kilometres: on the headset, check
that this feels right, or give XR a lower share.

The run with neither `XRGPU` nor `BUFFER` fails before `#titancity`, at the first world (`#dragon`): SwiftShader
loses the WebGPU device on entering ("A valid external Instance reference no longer exists") and the session ends.
The same happens without `TITANCITY=1`, so it is not from this work; it is a fault of the software adapter on that
path and is not checked further here. The script needed three changes to run at all (commit with this section):
`--use-webgpu-adapter=swiftshader` (Chromium 1243 gives no adapter without it); `idle()` waits for a stage that is
being replaced (`player.stageLost` sets it to null); and the menu distances are read from the menu, because the
world list changed (`#arctic`, `#sparring` retired, new worlds) and the fixed `select('rookstorm', 4)` went to
another world.

Not checkable without a headset: how the left stick's continuous move feels in stereo (vection; the "Fixed place"
setting gives steps instead), the turn about the globe's normal on a real horizon, A's cut and the blink on a Quest,
frame rate and comfort at 72 or 90 Hz, real Touch controllers' axes (the stand-in sets `axes[2]`, `axes[3]`).

#### 11.15.3 The e2e: `e2e-drift.mjs` replaced by `e2e-titancity-shell.mjs`

`inklet/finkapp/test/e2e-drift.mjs` opened Drift's own page (`drift-city/dist/city.html`): the `drift` row's url is
Lucid Goose since 11.12.4, so its step 2 waited for a frame that never opens. Its checks, on `#titancity`, are
`inklet/finkapp/test/e2e-titancity-shell.mjs` (one 390 x 844 touch page): the row's argument filter;
`story.launch drift tale=` answers with the tale's story; the world beside Per Aspera as a node under the story
holding audio, vars, story:steer, app:companion; the Task Manager row; pause and resume; the master volume; the
snapshot contract; split, full and pip; a refused re-entry; variables both ways; the menu as the shell's actions
(Time of day › night runs, a forged id does not); the readout as the shell's status; the on-screen sticks and a
gamepad moving the view; closing and reopening the world; the kept world restored. Not carried over: Drift's own
story player in the city (`taleOpen`, its saves, its snapshot of saves): `#titancity` has no ink client (the runner
is the only story engine); the pick, pause rings, map overlay labels, a person's home, the radial menu (Drift-page
UI; `#titancity` has the shared long-press card and the minimap, checked in `navigation-browser.mjs` and
`e2e-titancity-drift.mjs`); the talking head's WebGPU pose pass (the `talkinghead` app, `drift-city/feed/`, is not
retired: `e2e-titancity-drift.mjs` opens it as a companion). `e2e-drift.mjs` itself is deleted in the retirement
commit set (11.15.4), not before.

The test found one fault: the shell hid its pad over `#titancity` after the conformance grace period
(`fink-minigames.js` `_probeConformance`), because the world declared `sticks` but not `controls`; Drift's
`host.js` answered both. `fink-drift.js` and `fink-world.js` now answer `onControls` (commit eb53087b).

Counts (headless Chromium 1243, SwiftShader WebGPU, built app, one run at a time, 2026-12-15):
`e2e-titancity-shell.mjs` **5 of 5** passed (23 checks each). `e2e-titancity-drift.mjs` after the muted-feed change:
**4 of 5** (25 checks each); the fifth failed only on Chromium's console notice "Blocked autofocusing on a <button>
element in a cross-origin subframe" from the Lamplighter city, a browser notice and not a page fault; the test now
ignores it, as `e2e-titancity-shell.mjs` does. Before the change it was 9 of 10.

#### 11.15.4 The retirement: prepared, not done

Owner decisions: the camera assist is **replaced by the shared flight system** (docs/flight-20261215.md; another
agent builds it; not ported here). The feel panel (`feel.js`) is still open. So `src/expedition/` and the
`#expedition` redirect are not pushed. When the owner decides the feel panel (drop it, or move it to the story
runner's choice list), the retirement is one commit set, in this order:

1. **The redirect.** In `src/engine/placed-scenes.js` `retiredRoute` (the one place old routes are mapped; main.js
   `navigate` calls it), a branch for `expedition`, with a test in `tests/placed.test.js`:

   ```js
   if (route === 'expedition') {
     const out = []
     for (const item of search.split('&').filter(Boolean)) {
       const [k, v = ''] = item.split('=')
       const key = decodeURIComponent(k)
       if (key === 'graphics') continue                          // Drift's tier: the shared tiers replace it
       if (key === 'place') { if (v !== 'home') out.push(item); continue }  // home: #titancity opens there
       if (key === 'tour') { out.push('event=tour.' + (['short', 'full'].includes(v) ? v : 'grand')); continue }
       out.push(item)                                            // every other key, as it was
     }
     return '#titancity' + (out.length ? '?' + out.join('&') : '')
   }
   ```

   The map, `#expedition?<keys>` to `#titancity?<keys>`:

   | `#expedition` | `#titancity` |
   | --- | --- |
   | `place=<one of Drift's 54 places>` (`places.json`) | `place=<the same id>` (all 54 are #titancity places, `titan-places.json`) |
   | `place=kraken`, `ligeia`, `punga`, `lakes`, `ontario`, `xanadu`, `shangrila`, `belet`, `huygens`, `selk`, `menrva`, `sotra` | the same (`titan-sites.js` `TITAN_DESTINATIONS`) |
   | `place=saturn`, `rings`, `clouds`, `mimas`, `enceladus`, `tethys`, `dione`, `rhea`, `hyperion`, `iapetus` | the same (`titan-space.js`) |
   | `place=orbit` | `place=orbit` (the viewpoint "Titan orbit") |
   | `place=home` | no `place` (the city's opening view) |
   | `tour`, `tour=grand` | `event=tour.grand` |
   | `tour=short`, `tour=full` | `event=tour.short`, `event=tour.full` |
   | `graphics=full,lite,compact` | dropped (a device key of Drift's page) |
   | any other key (`time`, `view`, `event`, `people`, `lite`, ...) | kept, as written |

   Checked by script (`node` over `src/expedition/places.json`, `titan.js` `DESTS`, `titan-places.json`,
   `TITAN_DESTINATIONS`, `SPACE_PLACES`): every Drift place and destination id is a #titancity id but `home`
   and `orbit` (orbit is a viewpoint of titan-city.js, not in those lists).

2. **Remove the world.** `src/worlds/index.js`: the `expedition` row and the `prepareCity` import. Then the
   `#expedition` branches, each a `world.expedition` test:
   `src/main.js` (the `enterCity` import; lines with `player.world?.expedition` in pause, resume, the titan tools,
   the device check, `enterCity`, the loading screen, the keys guard; `linkWorld('Explore Drift City',
   'expedition')` becomes `'titancity'`), `src/engine/player.js` (`onStageReplaced`, the `expedition.frame`
   path), `src/engine/world-xr.js` (the eight branches of the table in 11.15.2), `src/xr-ui.js` (the screen
   rule and the `Next stop` row), `src/engine/webmcp-world.js` (`titan()` and `expedition()`: only
   `titanCity.api`), `src/navigation.js` (`!w.expedition` in `active()` and `xrMove`), `src/engine/gl-stage.js`
   (the background colour), `src/engine/url-keys.js` (the `graphics` key: to `REMOVED_KEYS` with "the
   `#expedition` page's tier; `#titancity` uses the shared tiers"), `src/multiverse.js` and
   `src/engine/sources.js` (Drift's addresses and credits that name `#expedition`; keep the credits, point
   them at `#titancity`).

3. **Delete these files** (the list as of commit eb53087b):
   - `src/expedition/` (37 entries: `assist.js`, `common.wgsl`, `compact.wgsl`, `design/`, `feel.js`, `gen/`,
     `geo_home.json`, `geo_ontario.json`, `geo_selk.json`, `geo_shangrila.json`, `geo_sotra.json`, `goose.css`,
     `goose.js`, `guide.js`, `head.html`, `heads.js`, `host.js`, `life.js`, `main.js`, `map.js`, `morse.js`,
     `phys.wgsl`, `pick.js`, `places.json`, `post.wgsl`, `pyramid-plan.js`, `pyramid.js`, `rooms/`,
     `rooms-off.wgsl`, `rooms.wgsl`, `scene.wgsl`, `space.wgsl`, `tables.js`, `tales.js`, `titan.js`, `world.js`,
     `worldtools.js`)
   - `src/expedition.js`, `scripts/expedition.mjs` (and its `titanPlugin` in `vite.config.js`),
     `scripts/expedition-browser.mjs` (`npm run test:expedition` in `package.json`)
   - `tests/expedition.test.js`, `tests/compact-city.test.js` (Drift's compact renderer),
     `tests/drift-origin.test.js` (reads `src/expedition/world.js`), `tests/pyramid-gpu.test.js`
   - `inklet/finkapp/test/e2e-drift.mjs` (replaced by `e2e-titancity-shell.mjs`, 11.15.3)

4. **Keep, with a change** (they read files that go):
   - `tests/render-plan.test.js` imports `src/expedition/pyramid.js`: move `pyramid.js` (and `pyramid-plan.js` if it
     needs it) to `src/engine/` if the test is still wanted, else delete the test with the pyramid.
   - `tests/titan-continuity.test.js` reads `src/expedition/places.json`: read `src/worlds/titan-places.json` (a copy).
   - `scripts/titan-media.mjs` `castScript()` builds `public/titan/feed/cast.js` from `src/expedition/heads.js`:
     commit the generated `cast.js` as the source (or move `heads.js` to `drift-city/feed/`) before deleting.
   - `scripts/offline.mjs` (`titan/expedition.js` in the offline bundle), `scripts/shell-browser.mjs`
     (`route === 'expedition'`), `scripts/look-browser.mjs` (`sc.expedition` scenes),
     `scripts/xr-tour-browser.mjs` (`TITAN=1` and the `ALL_WORLDS` lists: use `titancity`; `TITANCITY=1` is the
     check), `package.json` `test:titan-xr` (to `TITANCITY=1`), `src/bench/scenarios.json` (scenarios with
     `#expedition`), `tests/webmcp-world.test.js` (the two stub tests with `world.expedition`),
     `tests/depth.test.js` (`src/expedition.js` in its file list), `tests/url-keys.test.js` (the `expedition` folder
     skip), `tests/titan-city.test.js` (the assertion that `world.expedition` is unset can stay).
   - Comments that cite `src/expedition/...` as the origin of a port (`titan-city.js`, `titan-rooms.js`,
     `titan-space.js`, `drift-sound/`, `fink-drift.js` and others): name the last commit that had the folder.

5. **Then** `npm run build`, `node --test --experimental-test-isolation=none tests/*.test.js`,
   `e2e-titancity-shell.mjs`, `e2e-titancity-drift.mjs`, `e2e-app-tag.mjs`, `TITANCITY=1 node
   scripts/xr-tour-browser.mjs`, the mandatory FINK test (TOC, Episodes, Hampstead, choice labels, no console
   errors); and write here the last commit with `src/expedition/`.


## Files

Items 2 and 4 in part (11.12.2, 11.12.4): new `src/worlds/titan-props.js`, `src/engine/drift-world.js`,
`src/fink-drift.js`, `tests/titan-props.test.js`, `tests/drift-world.test.js`,
`../inklet/finkapp/test/e2e-titancity-drift.mjs`, `docs/img/titancity-vs-drift-lite-rooms-20261215.jpg`; changed
`src/worlds/titan-rooms.js` (beams, lamp colours), `src/engine/field-actors.js` and `src/engine/materials.js` (a cave
light's own colours), `src/worlds/titan-city.js` (props, the Drift story's eye, weather and props),
`src/worlds/titan-sound.js` (level, hold), `src/fink-world.js`, `src/engine/url-keys.js` and
`docs/controls-20261215.md` (the `drift` key), `../inklet/finkapp/apps/drift.jsonld` and `foafos-apps-data.js`.

Item 1 (11.12.1): changed `src/worlds/titan-city.js` (`orbitView`, `giantGeometry`, `ruinGeometry`, the shared band,
city trees at level 3), `titan-city-plan.js` (`cityTrees`, the ruin, the megatower), `titan-forms.js` (`driftGiant`,
`driftRuin`), `tests/titan-city.test.js`; new `docs/img/titancity-vs-drift-lite-giant-apron-orbit-20261215.jpg`.

Parity (11.11.6): `docs/img/titancity-vs-expedition-parity-{day,night}-20261215.jpg`.

Maps (11.11.5): changed `src/multiverse.js` (Drift's addresses), `tests/multiverse.test.js`.

Sound (11.11.4): new `scripts/drift-sound.mjs`, `src/worlds/titan-sound.js`, `tests/titan-sound.test.js`; changed
`titan-city.js`, `index.html` (`#titan-sound`), `src/scene-sound.js`, `vite.config.js`, `tests/scene-sound.test.js`.

Story places on Titan (11.11.3): changed `src/fink-world.js`, `src/engine/story-world.js`, `titan-city.js`
(`world.storyEvents`, `target` and `camera.range` in `get_view`), `inklet/finkapp/apps/goose.jsonld` (`took_tour`),
`tests/story-world.test.js`.

Rooms (11.11.2): new `scripts/fields/titan-rooms.mjs`, `public/places/titan-room-{coldtap,loworbit,cellar,club}.json`/`.sexpr`,
`src/worlds/titan-rooms.js`, `tests/titan-rooms.test.js`, `docs/img/titancity-rooms-vs-expedition-20261215.jpg`,
`bench/2026-12-15-e2f03735-rooms.*`; changed `titan-city.js`, `titan-guide.js` (rooms on the full tour), `src/bench/scenarios.json`
(`titancity-rooms`).

Destinations (11.11.1): new `src/worlds/titan-sites.js`, `titan-wild.js`, `tests/titan-sites.test.js`,
`docs/img/titancity-destinations-20261215.jpg`, `titancity-glade-forest-20261215.jpg`, `bench/2026-12-15-ecded04f-wild.*`;
changed `titan-city.js`, `titan-terrain.js` (`liquid`, `liquidColour`), `src/engine/titan-gen.js` (exports),
`src/multiverse.js`, `multiverse-map.js`/`.css`, `tests/multiverse.test.js`, `scripts/titancity-browser.mjs`
(`--viewport`), `src/bench/scenarios.json` (`titancity-wild`).

Sixth pass (section 11.9): changed `src/engine/gpu-facade.js` (`ldnDrift` windows and heart, `ldnDriftOrganic`, kind
7), `src/engine/gpu-mesh.js` (kind 7, `draw.high` haze aloft), `src/engine/gpu-finish.js` (Drift's focus disc),
`src/engine/nature.js` (`skyUniforms`, `skyCube`), `src/engine/gl-stage.js` (the sky cube), `src/main.js`
(`unitsPerMetre`), `src/worlds/titan-city.js` (`smogAt`, `HAZE_HIGH`, station bands, organic facade),
`src/worlds/titan-city-plan.js` (`heartCode`, masts, organic Life), `scripts/look-browser.mjs`.

Fifth pass (section 11.7): changed `src/worlds/titan-city.js` (`DRIFT_TOD`, `DRIFT_MOONS`, `driftAmbient`,
`driftLens`, `TITAN_POLE`, the tube glass, drums, the instance colour's Life code, A/B `lifeboards` and `tubeglass`),
`titan-city-plan.js` (`lifeCode`, `lifeOf`, Drift's Life selection, round towers), `src/engine/gpu-facade.js`
(`ldnDrift` boards by code), `gpu-mesh.js` (the code and the tower's centre to the facade; the coat over straight
alpha), `gpu-ocean.js` (edge-on rings, `moonGlow`), `mesh-batch.js` (four colour components; shader materials keyed
by name), `player.js` (`portraitLift`), `src/bench/scenarios.json` (`titancity-towers-phone`, `-quest`),
`scripts/look-browser.mjs` (the `aim` option, the space-view scenes), `tests/titan-city.test.js`,
`tests/mesh-batch.test.js`; new `docs/img/look-*-vs-drift-lite-*-20261215c.jpg`,
`docs/img/titancity-space-view-20261215.jpg`, `bench/2026-12-15-drift5-*`.

Closing the gaps (section 10): changed `src/engine/gpu-mesh.js` (street smog and sheen, a `smog` vec4 at the
end of the draw uniform), `gpu-facade.js` (kind 6, `ldnDriftStone`), `gpu-night.js` (`preset.lens`, `lensGradeFocus`),
`field-gpu.js` (depth for the lens pass), `src/engine/characters/system.js` and `body.js` (a lantern's colour),
`src/main.js` (`window.lucidGoose.timing`), `titan-city.js`, `titan-city-plan.js` (`stone`), `titan-terrain.js` (city
floor), `tests/titan-city.test.js`, `docs/img/titancity-vs-expedition-*-20261215b.jpg`, `bench/2026-12-15-*`.


The look (section 9): changed `src/engine/gpu-facade.js` (kind 5, `ldnDrift`), `gpu-night.js` (`lensGrade`),
`field-gpu.js` (one line), `crs.js` (`sky` per body), `gpu-ocean.js` (the limb from the body), `titan-city.js`,
`titan-forms.js` (the organic tower), `tests/titan-stream.test.js`, `tests/titan-city.test.js` (`?chars=v2`); new `docs/img/titancity-vs-expedition-*-20261215.jpg`.

Levels of detail (section 8): new `scripts/titancity-browser.mjs`, `bench/2026-12-15-f453a7da-{base,lod}.*`;
changed `titan-city.js`, `titan-city-plan.js` (`tubeRuns`, `tubeSpans`), `titan-city-stream.js` (bands, haze test,
chunks, `settle`), `titan-terrain.js` (build budget), `tests/titan-stream.test.js`.


Second slice (section 7): new `src/worlds/titan-city-stream.js`, `tests/titan-stream.test.js`,
`docs/img/titancity-{whole-city,snow,globe-orbit}-20261214.jpg`, `bench/2026-12-14-d6fe5b8f-{before,after,extra}.*`;
changed `titan-city.js`, `titan-city-plan.js`, `titan-terrain.js`, `titan-people.js` (a seed and id option),
`src/engine/gpu-mesh.js` (height haze), `src/engine/webmcp-world.js` (cameras and walkers in `#titancity`),
`src/bench/scenarios.json` (`titancity-wide`), `tests/titan-city.test.js`.

First slice. New: `src/engine/titan-gen.js`, `src/worlds/titan-city.js`, `titan-city-plan.js`, `titan-terrain.js`,
`titan-forms.js`, `titan-people.js`, `titan-places.json` (a copy of `src/expedition/places.json`),
`public/views/titancity.webp`, `tests/titan-gen.test.js`, `tests/titan-city.test.js`, `docs/img/titancity-*`,
`bench/2026-12-14-0cc18098-titancity.*`. Small hooks: `src/worlds/index.js` (the preset), `src/main.js` (feature
tags), `src/engine/webmcp-world.js` (one line: the Titan branch also serves `world.titanCity.api`),
`src/bench/scenarios.json` (the `titancity` scenario).
