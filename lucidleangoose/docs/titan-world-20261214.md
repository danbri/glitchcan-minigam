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
  and every id of `src/worlds/titan-places.json`), `?time=<ISO 8601>` (titan-utc), `?tubes=0`, `?people=0`,
  `?signs=0`, `?far=0`, `?lite` (60 walkers in place of 160).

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
| Haze and light at Titan's distance: amber day, dusk, Saturnshine night, methane snow | `main.js` looks (Amber day sun, fog), `post.wgsl`, height-exponential fog (`fogParts`) | Engine sky (`gpu-ocean.js` bake from the preset: top, middle, horizon, halo, Saturn as the planet disc), linear fog whose range grows with height above ground (`world.stream.update`), lights from titan-utc | part (no height-exponential haze pass, no snow) |
| Saturn in the sky, the Sun from Titan's real orbit | `titan.js`, `space.wgsl` | `titan-time.js` (`titanSkyAt`) for the Sun and Saturn; Saturn as the preset planet (angular radius 0.049 rad) | slice |
| The street-to-planet flight, the space view, the moons, destinations (Ontario Lacus, Selk, Shangri-La, Sotra) | `main.js` (NAV), `space.wgsl`, `geo_*.json`, `titan.js` | Globe frame and floating origin (other agent's `geo-frame.js` body support), terrain pyramid at planet scale, cameras registry for the flight | later |
| Walkers with a home and a workplace | `world.js` (walker placement), `pick.js` (`personPlaces`), `scene.wgsl` walker figures | Fictional residents (`src/worlds/titan-people.js`): a home lot and a work lot each, a route on the pavements, a timetable; a baked SDF figure, instanced, moved each frame; home/work in a city graph (`cityGraph`) the tools read | part (no gait; agent-control characters later) |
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

What stays only in `src/expedition` after this slice: the rest of the city at full detail (outside the 600 m
district only skyline boxes); Drift's facades (Life boards, per-type windows); height haze, bloom and snow; the
street-to-planet flight, the space view, Saturn's rings and the moons; the destinations (Ontario Lacus, Selk,
Shangri-La, Sotra and their terrain files); the wild forest, lakes and their liquid surface; walker gait and
crowds; the 50 story places' rooms, the Ink story's world tags, talking heads, venue music, the guided flight, the
city map, sound, assist and feel panels; the `titan_*` tool set (`installTitanTools` in `main.js`).

What stays only in the engine's second generator (`src/engine/drift-cells.js`, `drift-fields.js`, `gpu-drift.js`,
`src/worlds/drift.js`, the `#drift` world "Drift Harbour"): the harbour arm and its water, the editable lot heights
(stored in localStorage), the analytic SDF lots drawn by `gpu-drift.js`, and its traffic (`drift-traffic.js`).

Order to move them (each step a commit with a capture beside `#expedition` and a bench run):

1. The whole city at district detail, streamed by block through the governor (the plan is per lot already; make it
   per 8 x 8 block with release), and merged skyline batches (`mesh-batch.js` when it lands). Then `#titancity` can
   stand anywhere in the city.
2. Haze and snow: a height-exponential haze compositing pass (Drift's `fogParts` constants) and a snow particle
   layer; bloom from the engine's compositing. Match Drift's four looks.
3. Facades: Drift's per-type window patterns as facade kinds, Life boards from `life.js` as a small texture.
4. The harbour: move `#drift`'s harbour arm and editable heights onto the same plan (lots as data, edits in the
   world's graph), water from the engine water pass. Then `drift-cells.js`, `drift-fields.js`, `gpu-drift.js` and
   `worlds/drift.js` have no unique feature left (ask the owner before removing them).
5. Planet scale: the terrain pyramid on the globe frame with a Titan body (once `terrain.js` and `geo-frame.js` take a
   body), lakes as a liquid surface, the destinations' terrain files as height sources; then the street-to-planet
   flight with the cameras registry, and the space view (Saturn, rings, moons) as sky content.
6. People: walkers as agent-control characters with a gait (the engine's gait work), crowds by district, their
   home/work graph kept fictional and local.
7. Story: the 50 places as place layers, the Ink story through the foafos story runner with `# WORLD:` tags, rooms as
   baked SDF interiors, talking heads as splats, venue music and sound as engine systems, the guided flight as a
   camera path.
8. Tools: give `#titancity` the `titan_*` tools; then `#expedition` has no unique feature left, and the owner decides
   about `src/expedition` (proposal: keep `drift-city/` as the reference, remove the copy).

## 6. Not verified

- No real GPU: every capture and number is from SwiftShader. Frame rate, GPU time on a Quest 3 or a phone: unknown.
- Other agents' work: the measurements were made with their work in progress in the tree. After the globe frame
  (2fd407e0) and the cameras registry (27d6408a) were committed, the rooftop capture was made again and is the same;
  the bench was not run again. `#titancity` does not yet use the globe frame's body support or the cameras registry.
- The WebGL fallback path (the GLSL copy of the facade in `titan-city.js`) was not rendered.
- WebMCP tools were called through `world.titanCity.api` and once through `lucidGoose.tools.call('get_view')` in a
  browser; the other tools through `webmcp-world.js` (for example `go_to` with `lon`, `lat` in the Titan branch,
  `set_time` with `time_system: 'titan-utc'`) were not called end to end in a browser.
- Walker figures and pods were checked as counts and positions, not looked at closely in captures.
- XR and the headset were not tried.

## Files

New: `src/engine/titan-gen.js`, `src/worlds/titan-city.js`, `titan-city-plan.js`, `titan-terrain.js`,
`titan-forms.js`, `titan-people.js`, `titan-places.json` (a copy of `src/expedition/places.json`),
`public/views/titancity.webp`, `tests/titan-gen.test.js`, `tests/titan-city.test.js`, `docs/img/titancity-*`,
`bench/2026-12-14-0cc18098-titancity.*`. Small hooks: `src/worlds/index.js` (the preset), `src/main.js` (feature
tags), `src/engine/webmcp-world.js` (one line: the Titan branch also serves `world.titanCity.api`),
`src/bench/scenarios.json` (the `titancity` scenario).
