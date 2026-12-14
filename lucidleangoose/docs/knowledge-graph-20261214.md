# Knowledge graph for #moglob and #london (2026-12-14)

Status: implemented and tested on 2026-12-14. This is step 10 of
`docs/convergence-plan-20261214.md`. The live page needs an `app/` rebuild before it has the graph
(the build is not part of this change): https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial
and https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london

## 1. What it does

- `describe_view` names the buildings, places, water and roads in view. It uses an occlusion test, so it also says
  how many named things are in the view but hidden behind buildings or the ground.
- `find_places` searches the graph (and still finds worlds, viewpoints, landmarks and characters).
- `features_at` is new. It has Moglob's name and shape (londat `cwplans/docklands/api.js`): it returns the features
  at a point, given in WGS 84, British National Grid or the local scene frame, or at the centre of the view.
- `go_to` with `place` falls back to a graph search, so `go_to {place: "Canada Water station"}` works.

## 2. The three sources (survey)

### 2.1 londat docklands (https://github.com/danbri/londat, `cwplans/docklands/`)

| file | holds | ids | licence |
|---|---|---|---|
| `data/area.js` | 41,803 buildings (`p` footprint, `b` base, `h` height, `s` height source index, `n` name, `wd` Wikidata, `fl` floors, holes, `mh`); 486 places (name, description, class, x, z, ground, Wikidata, Wikipedia, facts); 135 water areas (53 named); 11,947 lines (91 named roads, mostly tunnels and bridges); greens, flood defences, riverbed | array index; `wd` Q-ids | per source in the file: OSM ODbL 1.0, EA LiDAR OGL v3, Wikidata CC0, UKHO OGL, EA flood defences OGL, OSTN15 |
| `data/building-keys.json` | per area building: `ids` (a comma list of `w`/`r` OSM ids), and OSM facts `n` name, `h` addr:housename, `a` address, `pc` postcode, `b` building kind, `l` levels, `wd` Wikidata, `p` parent | OSM way and relation ids; graph IRI `https://kgx.foaf.tv/id/graphmodelbuildingkeysd69bccf8249df7e7` | "© OpenStreetMap contributors, ODbL 1.0" |
| `registry/buildings.json` and the postcode files | occupants, companies, homes, owners | building keys, postcodes | held under the cwplans personal-data exception. **Not read here.** |
| `data/under.js` | basements, with organisation names | | **not read here** |

The page API is `describe.js` (`makeIndex`, `featuresAt`, `findPlaces`), the tool shapes are in `api.js`, and the
building card is `layers/keys.js` (links to OSM, to kgx `kg/#e=id:osm<id>` and to Wikidata). `LICENSE-DATA` has no
blanket licence; the licence is per source.

### 2.2 Moglob cells (https://moglob.github.io/moglob-1.1/ and https://moglob.github.io/moglob-1.2/)

Each cell has a `features.json` (format `place-features-1`). Its `buildings_fields` are
`[osm_id, name, address, kind, lon, lat, height_m, height_source, levels, tile, ground_m, wikidata, name_alt, parent, roof]`.
The row index of a building is the `_FEATURE_ID_0` of the level-13 (or level-12) glb tiles. GLTFLoader keeps it
as the geometry attribute `_feature_id_0`, so a ray hit on a drawn tile gives the row. The road files
(`cell-roads-1`) hold named roads. Licence (README): OpenStreetMap, Overture Maps and Microsoft buildings under
ODbL 1.0; GHS-BUILT-H heights under CC BY 4.0; ground from Copernicus DEM GLO-90.

### 2.3 Drift City (`drift-city/`)

Drift City stores no building graph. Everything is procedural:

- `pick.js` `pickLandmarks` gives 8 named landmarks; `pickBuilding` gives "A tower on <street>, <zone>" with the id
  `building:cx,cz`; `personPlaces(w)` gives a home and a work place by a hash over cells (id `person:<slot>`).
  Names and jobs of people are not made.
- `tales.js` `buildPlaces` gives 50 places and rooms (ids such as `hall_floor`, `conway_corner`, `corner_x_z`).
- The ids come from `pickEntity` (`person:`, `ship:`, `building:`, `place:`).
- There is no data licence: it is fiction and repository code.

It is **not loaded** into Lucid Goose. `#expedition` has its own `titan_*` tools.

## 3. What is loaded

Three JSON-LD files (the third since the gap fix, [moglob-gap-20261214.md](moglob-gap-20261214.md)), made by `scripts/build-kg.mjs` (inputs: a londat checkout and a Moglob checkout; options
`--londat`, `--moglob`, `--check-only`):

| file | features | size (gzip) | loaded by |
|---|---|---|---|
| `public/kg/london.jsonld` | 11,167: 7,565 buildings (1,989 named), 486 places, 42 water, 3,074 roads | 3,088,828 B (438 KB) | #london and #moglob |
| `public/kg/london-gap.jsonld` | 3,262 named buildings of `public/london/gap.json` (the model buildings neither the London world nor the cells drew) | 951,341 B | #moglob only |
| `public/kg/moglob-cells.jsonld` | 7,289 named buildings within 40 km, from 4 cells | 2,098,319 B (338 KB) | #moglob only |

- **Context:** `{"@vocab": "https://danbri.github.io/glitchcan-minigam/lucidleangoose/vocab/kg#"}` only. The
  reader (`src/engine/knowledge-graph.js`, `readGraph`) refuses any other context or format.
- **Ids:** a building is `https://www.openstreetmap.org/way/<id>` (or `/relation/`); a place is
  `http://www.wikidata.org/entity/Q…`; roads and water get minted IRIs under
  `https://danbri.github.io/glitchcan-minigam/lucidleangoose/kg/london#`. Buildings that share one OSM id are
  merged (the tallest part's height wins); building parts carry `part_of`.
- **Link to the drawn geometry:** `drawn` lists `london-map:<row>` (a row of `public/london/map.json` buildings),
  `london-context:<row>` (of `context.json`), `london-gap:<row>` (of `gap.json`, #moglob only; linked by area.js row, no
  geometry match) or `cell:<cell key>#<row>` (a `_FEATURE_ID_0` row). Each London
  footprint is linked to an area building by a point-in-polygon test with a height match within 15 %. All 7,589
  drawn London footprints are linked.
- **Names:** OSM `name`, then the parent's name, then the area name, then a Wikidata place of kind building inside
  the footprint.
- **Roads:** from the Moglob road files inside the London extract, simplified at 5 m, a WKT `MULTILINESTRING` with 5
  decimals.
- **Provenance:** the graph has `source` (with credit lines), `dropped`, `type_source`, `height_source_key` and
  `inputs` with sha256.
- **Lazy:** no file is fetched until the first tool call that needs it (measured: 0 requests before the first
  `describe_view`).
- **Same origin only:** `loadGraphs` uses the `sameOrigin` rule of `place-layers.js`. The base is
  `import.meta.env.BASE_URL` (`./` in the build). The Moglob tiles come from moglob.github.io (that is the
  existing behaviour of the cells), so the graph data was copied at build time to the same origin. No tool reads the
  visitor's location.
- **Credits:** each tool result has `knowledge.credits` (OSM ODbL, Wikidata CC0, EA LiDAR OGL v3, Overture with OSM
  and Microsoft ODbL). The page's credit line names OSM, Overture, Microsoft, GHS, the EA aerial and (since the gap
  fix) the EA LiDAR building heights of the Docklands model on #moglob.

## 4. Fields dropped (data ethics)

The glitchcan-minigam data ethics rule applies. The cwplans personal-data exception does not apply in this
repository. Dropped:

| source | field | note |
|---|---|---|
| building-keys.json | `a` (house number and street), `pc` (postcode), `h` (addr:housename) | 1,565 names were only a housename; they are lost |
| Moglob features.json | `address` (buildings and points) | |
| londat registry | `occupants`, `occupant_names`, `companies`, `homes`, `owners` | not read |
| londat `under.js` | basements (organisation names) | not read |

The reader also has an allowlist of fields (`KEEP`) and refuses keys that match
`/sponsor|memorial|dedicat|funder|in.?memory|obituar|owner|resident|occupant|address|addr|postcode|housename|compan|homes|person|people/i`.
A test checks the committed files against the same pattern. Moglob's `featuresAt` returns the address and the
registry occupants; this `features_at` does not.

## 5. The tools (WORLD_API_VERSION 0.3.0, 12 tools)

### describe_view

The text adds "Buildings in view: One Canada Square (235 m tall) ahead, 1125 m; …", "Places in view: …", "Roads in
view: …" and "N named things are in the view but hidden behind buildings or the ground (for example …)". The result
has `knowledge`: `{loaded, buildings, places, roads, hidden, counts, range_m, occlusion, credits, ms}`, and a
`not_reported` text.

- Range: max(1500, min(12000, 25 × the eye height above the ground)) m.
- Anchors: a building's roof and middle; a place at ground + 10 m; water at its level + 1 m; up to 8 samples of a
  road.
- Candidates in the frustum are ranked by prominence (size / max(distance, 50)). At most 1,500 occlusion tests are
  made per call; the rest are counted as "not tested".
- Buildings are listed tallest first, places and roads nearest first. Each name is given once.

### find_places

The graph search ranks exact, prefix, word and contains matches, then by type (Place, Building, Water, Road). Each
name is given once. The old results (worlds, viewpoints, landmarks, characters) stay.

### features_at (new, read-only)

Input: `lon`/`lat` (WGS 84), `easting`/`northing` (EPSG:27700), `point` (local scene frame), or nothing for the
point at the centre of the view (a march along the view ray over the height grid), plus `crs`. It refuses a world
that is not geo-referenced, a point beyond the world's reach (10 km from Canary Wharf in `london`, 40 km in `moglob`), and half a pair. It returns `crs`, `point`, `point_from`,
`range_m`, `ground_m`, `building` (name, kind, OSM, Wikidata, height, `top_m`, `drawn_as`, or a note for an unnamed
drawn building), `water`, `park`, `road` (the nearest within 30 m), `nearest` (5 within 3 km), `text` and
`knowledge.credits`.

Differences from Moglob's `features_at`: no address and no registry; a `crs` argument; the point can be in BNG or
the local frame.

## 6. Occlusion

There is no GPU pick buffer. `src/engine/kg-occlusion.js` makes a CPU height grid round the eye (half size
min(range, 6000) m). It is filled from the London footprint prisms, the up-facing triangles of the drawn cell tiles
and the compact InstancedMesh boxes. Each test marches from the thing to the eye in half-cell steps and skips the
cells it starts in (as londat `occlude.js`). The grid is kept while the eye stays within 250 m and the same cells
are drawn. Measured (headless, SwiftShader, final run): the grid at St Paul's took 1,090 ms to build (138,588
prisms, 109,648 triangles, 130,999 boxes, 253 cell tiles; 2.25 million cells of 8 m); a Docklands call had 1,355
candidates, 565 visible, 410 hidden, 380 not tested (1,500 tests); a City call had 1,014 candidates, 783 visible, 231
hidden, all tested.

Limits: trees, piers and proposal models do not block; nothing beyond the grid blocks; a march that rises above the
highest top stops early, which can miss high terrain far away.

## 7. Factoidal (@factoidal/core 0.33.0)

The build checks the files with Factoidal (`src/engine/kg-rdf.js`, Node only): the counts by type from a SPARQL
`COUNT(DISTINCT)` must equal the page reader's counts. Tests also compare a SPARQL `CONTAINS` search and a "tallest"
query with the page index. Factoidal is not used in the page.

Limits found:

- The engine is 32.6 MB of WebAssembly, too large for the page. The page reads the JSON-LD as plain JSON.
- A parse of a JSON-LD document over about 1.2 MB (8,000 features) fails with "Maximum call stack size exceeded" at
  Node's default stack (it works with `--stack-size=20000`). A query over a `fromQuads` merge of about 110k quads
  fails the same way. Workaround: parse in chunks of 2,000 features, query each chunk, merge the results.
- Nested arrays become an unordered set of doubles, so geometry is a WKT string literal.
- Numbers become `xsd:double` ("2.75E1").
- Nodes with no `@id` become blank nodes, so the builder mints IRIs.
- The same `@id` in two features merges them in RDF, so the builder merges by OSM id first.

Times: london 109,029 quads in 6 chunks, parse 3.8 s, query 0.42 s; cells 90,271 quads, parse 2.6 s.

## 8. Tests and the headless check

- `node --test --experimental-test-isolation=none tests/*.test.js` (Node 22). New: `tests/knowledge-graph.test.js`
  (8 tests: the reader, the committed files, Factoidal parity, the grid, describe_view, features_at in three CRSs
  and at the centre, find_places and go_to, the refusal in a world with no geo frame). `tests/webmcp-world.test.js`
  has the new tool.
- `node scripts/kg-browser.mjs [--out dir]`: a vite build into a temporary folder (not `app/`), the Chromium 1243
  headless shell with Dawn SwiftShader and `?offscreen`. `page.route` serves the page and the londat and Moglob
  checkouts, so there is no server and no port.

Headless results (2026-12-14):

- No page errors and no missing files in either world. Origins: the page, danbri.github.io (the terrain DEM from
  londat, as before) and moglob.github.io (the cell tiles, as before). The kg files came only from the page origin.
- #moglob, Docklands: the kg files were requested only at the first tool call (0 before). First `describe_view`
  3,379 ms (with the load and the grid; 1,972 ms in an earlier run), second 549 ms; `features_at` 20 to 580 ms. It named One Canada Square (235 m tall) at 1,125 m and the
  Westferry roads. `features_at` at One Canada Square gave `w432777466`, Q503477, 235 m, drawn `london-map:1457`.
- #moglob, St Paul's (outside the Docklands box): `features_at` at the centre gave "St Paul's Cathedral
  (cathedral), 35 m tall, osm w369161987, drawn cell:8-255-201#2050". This verifies the `_FEATURE_ID_0` link.
- #moglob, St Paul's: `describe_view` 1,509 ms; "St Paul's Cathedral (35 m tall) ahead, 577 m; …".
- #london: only `london.jsonld` was loaded, from the page origin only, with no errors. `describe_view` 1,067 ms;
  `go_to` "Canada Water station" worked and the view there took 170 ms.

## 9. Findings

- **The draw gap (fixed, [moglob-gap-20261214.md](moglob-gap-20261214.md)).** In #moglob, buildings between the
  3.5 km London extract and the edge of the Docklands box (x −5150..2350, z −2000..3600) were drawn by neither world:
  the cells leave the box out and the London world stops at 3.5 km. Measured: 15,349 model buildings beyond 3.5 km,
  and 18,870 more inside 3.5 km that the London world drops as small or under 4 m: 34,219 of 41,803. They are now one
  mesh from `public/london/gap.json` on `groundAt`. `features_at` at 30 St Mary Axe now gives "30 St Mary Axe, 180 m
  tall" (`london-gap:33219`); before, no building, with the place 30 St Mary Axe (Wikidata) at 6 m in `nearest`.
- Building parts: One Canada Square is several OSM parts (194 m and 235 m) under `way/5986754`.
- The Moglob tiles are cross-site (moglob.github.io); that was so before this change.

## 10. Not done or not verified

- The live page: it needs an `app/` rebuild, which was not part of this change. `danbri.github.io` is not reachable
  from the container, so the live site was not checked.
- No real WebMCP browser agent called the tools; only the test host and the headless page.
- Drift City is not loaded.
- Occlusion has the limits in section 6. No GPU pick buffer.
- Rendering in the headless check is SwiftShader (0.4 FPS in the City); the times are not those of a real GPU.
