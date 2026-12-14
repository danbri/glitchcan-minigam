# The #moglob draw gap: measured and closed (2026-12-14)

Finding from [knowledge-graph-20261214.md](knowledge-graph-20261214.md) section 9: in `#moglob`, buildings inside the
Docklands model box but outside the London world's extract were drawn by no world (example: 30 St Mary Axe).

- Page: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial (live only after the
  committed `app/` is rebuilt; this change does not rebuild it).
- Before: [docs/img/moglob-gap-city-before-20261214.jpg](img/moglob-gap-city-before-20261214.jpg) (`?gap=0`)
- After: [docs/img/moglob-gap-city-after-20261214.jpg](img/moglob-gap-city-after-20261214.jpg)

## 1. Measurement

Inputs: londat `cwplans/docklands/data/area.js` (export of 2026-10-03, 41,803 building rows, `meta.extent` = the
model box x -5150..2350, z -2000..3600 model metres, which is `DOCKLANDS.box` in `src/engine/geo-frame.js`),
`public/london/map.json` and `context.json` (made from area.js by `public/london/extract.py`), and the Moglob cells
in moglob-1.1.

**Where the London world stops.** Not at the box. `extract.py` keeps a building only when its first point is within
**r = 3,500 m** of One Canada Square and it is 4 m tall or more; `map.json` holds the detailed ones (r ≤ 1,850 m),
`context.json` the outer ones, and the outer layer also drops small buildings (under 18 m², or under 1,300 m³ of
volume, or under 90 m² within 950 m). So there are two gaps, not one:

| area.js rows | count | drawn before this change by |
| --- | ---: | --- |
| map.json (detailed, r ≤ 1,850 m) | 1,576 | London world |
| context.json (outer, to 3.5 km) | 6,010 (6,013 parts) | London world |
| one building with parts in both | 1 | London world |
| **outside r = 3.5 km, inside the box** (the City, Southwark, Bermondsey, Greenwich, Bow) | **15,349** (565 under 4 m) | **nobody** |
| **inside r = 3.5 km, dropped as small or under 4 m** (terraced houses, sheds) | **18,870** | **nobody** |
| centroid less than 1 m inside the box edge | 3 (rows 7469, 10093, 29597) | the cells (by their rule) |

Total not drawn: **34,219 of 41,803** model buildings (82 %). The London world drew 7,587.

**The cells.** londat `build-cell-tiles.mjs --exclude docklands` leaves out every building whose centroid is 1 m or
more inside the box, at the `place-select-blocks` step (cell 8-255-201 `provenance/log.json`, `params.exclude`). The
buildings are absent from the cell data, not filtered at draw time: of the 26,999 named buildings in the 38
moglob-1.1 `features.json` files, none lies inside the box (and 36 lie within 200 m west of it). Option (c), a smaller
exclusion box, would need the cells rebuilt in the Moglob repositories from Overture inputs that are not committed.

## 2. The fix (option b, from the London world's own source)

- `public/london/extract.py area.js --gap-only` writes `public/london/gap.json` (2.4 MB, ODbL 1.0, the same licence
  and source as `context.json`): every area.js row with no part in map.json or context.json, when its centroid is
  1 m or more inside the box. A row is `[height m, min height m, area.js row, ring (decimetres)]`; footprints are
  simplified (0.3 m at 60 m and over, 1.4 m at 20 m and over, 2.8 m below). The file also lists `london` (the 7,587
  rows the London world draws), `edge` (the 3 rows left to the cells) and `count` (41,803), so the partition is
  checkable without londat.
- `src/worlds/moglob-gap.js` draws them as **one merged mesh**: two vertices a corner (roof edge and foot), no
  normals, `MeshStandardMaterial` in the cells' colour `#d6cbb6`. `gpu-mesh.js` lights a standard material from the
  face (derivatives of the position), so walls stay flat-shaded with shared vertices.
- **Heights on the terrain.** Each building stands on `groundAt` (the terrain's, `docs/terrain-20261214.md`): roof
  = ground at the footprint centre + height; foot = the lowest ground at the centre and the four bounding-box
  corners - 0.4 m (or ground + min height for a raised part, such as the upper drums of 30 St Mary Axe). Inside the
  London world's hole (x -3000..2350, z -2000..2700) `groundAt` is 3.8 m, as for the London buildings. Before the
  mesh is built, the height tile under each point of a 1 km grid over the box (outside the hole) is loaded
  (`terrain.ensure`), so `groundAt` answers from the deepest data and does not change as the terrain streams. The
  mesh is not re-grounded later (a re-ground costs about 220 ms).
- `src/worlds/moglob.js` loads it after the cells, asynchronously, and reports its vertices and bytes to the memory
  governor (pool `gap`, kind `geometry`).
- `?gap=all | major | 0`. Default `all`; `major` (buildings 12 m and over or 300 m² and over: 8,696 buildings, 90,650
  vertices) when the vertex cap is under 1,000,000 (Quest, phones, iPad, low-memory computers). With `major` the
  small houses are again drawn by no world; that is a stated tier choice, like the cells' coarse levels.

**Why (b), not (a) or (c).** (c) is not possible here (section 1). (a), drawing the London world's context out to the
box edge, would change `#london` too and keep its small-building filter, so the 18,870 small buildings would stay
missing. (b) uses the same source as the London world, covers both gaps, keys each building by its area.js row (so
"exactly once" is a set identity, not a geometric guess), and is one draw.

## 3. Cost

| | buildings | vertices | triangles | GPU bytes | draws |
| --- | ---: | ---: | ---: | ---: | --- |
| `all` (default) | 34,219 | 293,936 | 372,466 | 8.0 MB | 1 (plus 1 in the water mirror pass when it runs) |
| `major` | 8,696 | 90,650 | 118,583 | 2.5 MB | 1 (+1) |

Build in Node: 0.39 s (`all`), 0.13 s (`major`); ground 0.22 s, of the 0.39 s. Fetch: 2.4 MB JSON. The mesh is not
batched with the cells (another change batches the cell tiles and terrain, `docs/draw-calls-20261214.md`); it is one
mesh already.

**Measured side effect.** The gap vertices count against the governor's vertex cap (1,500,000 on desktop). In the
headless capture at the same view the cells held 970,777 vertices with the gap and 1,396,630 without it (235 tiles
drawn against 295). So on desktop the cells now refine less far out. Whether to exempt fixed meshes from the cap is
open.

## 4. Knowledge graph

`public/kg/london-gap.jsonld` (951 KB, 3,262 named buildings of gap.json, `drawn: london-gap:<row>`), made by
`scripts/build-kg.mjs`, loaded in `#moglob` only (`KG_FILES.moglob`). `world.londonMap.gap` gives `kg-world.js` the
drawn gap footprints with their own ground, so `features_at` and occlusion see them; `webmcp-world.js` takes the
quay height only for `london-map:` and `london-context:` rows. `london.jsonld` and `moglob-cells.jsonld` are
byte-identical after the rebuild.

Headless result at 30 St Mary Axe (-0.080338, 51.514487): before, `building: null` ("no drawn building here now");
after, `30 St Mary Axe, 180 m tall`, `drawn_as: london-gap:33219`, `top_m` 206.7 (ground 26.7 + 180).

## 5. Credit

The `#moglob` credit line now names the Docklands model's building heights: "building heights Environment Agency
LiDAR Composite DTM and First Return DSM, © Environment Agency (OGL v3.0)". Before, the LiDAR credit was only in the
tool results. 39,415 of the 41,803 model heights are LiDAR (`meta.buildingStats`).

## 6. Tests and capture

`tests/moglob-gap.test.js` (11 tests, `node --test --experimental-test-isolation=none`, Node 22):

- every area.js row is in exactly one of `london`, the gap rows and `edge`; none in two, none in none;
- no named cell building lies inside the box;
- sample points are drawn by exactly one world: 30 St Mary Axe (gap, tallest part 180 m), One Canada Square (map),
  the O2 (context), the Shard (gap), the White Tower (gap), St Paul's Cathedral outside the box (cells);
- the London world's context stops within 3.56 km; the gap has more than 14,000 rows beyond 3.5 km and more than
  15,000 within;
- mesh geometry (two vertices a corner, roof at ground + height, foot at the lowest ground, min height, re-ground);
- `?gap=` modes and the 1 km ensure grid; the credit text; `features_at` on gap footprints, also when they arrive
  after the first call; the gap graph file (`@vocab` only, no address fields, rows linked once);
- with londat present: gap.json matches area.js (count, build date, extent, heights).

Capture: `node scripts/gap-browser.mjs --out <dir>` (vite build to a scratch folder, Chromium headless shell
158.0.8127.88, WebGPU on Dawn SwiftShader, `?offscreen`, requests answered from the build and the local londat and
Moglob clones; no server). Route `#moglob?view=aerial&trees=0` with and without `&gap=0`, `go_to` over the Tower of
London (range 2,600 m, heading 315°, pitch 32°), 90 s wait, about 0.8 FPS. The adaptive mode switched to Lite (the
toast in both images).

## 7. Not verified

- A real GPU and the live page (no `app/` rebuild; the live site is not reachable from the container).
- Ground agreement on the drawn terrain: the gap uses `groundAt` from the deepest tiles; the drawn terrain may be a
  coarser level when the eye is far (terrain doc: within 0.4 m at 10 km). In the City the GLO-90 ground is about 12 m
  above the model's LiDAR ground (26.7 m against 14.9 m at 30 St Mary Axe); the gap follows the terrain, as the cells
  do, not the LiDAR ground.
- The 3 edge rows: the cells' rule uses Overture centroids, so whether the cells hold those 3 is not checked.
- Seams with the London world inside 3.5 km: small gap houses stand beside the London context buildings, which use
  other colours (baked, unlit).
- Quest frame time with the extra 294k vertices (or 91k with `major`).
