# Convergence plan: one engine for Moglob, Lucid Goose and Drift (2026-12-14)

Owner goal (danbri, 2026-12-14): "Convergence is the main target. I want a tight powerful efficient ai and vr ready
engine that we can rebuild a full moglob using. Just focus on the toolkit but use moglob data."

Owner addition, same day, near verbatim: "The Titan Drift game is interesting as it is nominally built around 'google
earth for a fictional civilization in the Saturn system'. ... It makes zero sense to maintain Moglob and Drift graphics
engines as entirely separate ventures. They each have strengths. Moglob's is realism and a kind of beauty. Drift's is an
artistic evocative feel and apparently making some use of SDFs at scale. For real places we will need a lot more
imagery data, factual data, models etc for Moglob but there are doubtless areas of the Earth where a Drift-like visual
approach and more SDFs (if fast!) could be wonderful. Forests, seas, jungles, mountains but also glimpses of natural
beauty in urban areas too."

So three engines are inputs to one toolkit:

| Input | Where | Renderer today |
| --- | --- | --- |
| Moglob | https://danbri.github.io/londat/docklands/ (source: https://github.com/danbri/londat/tree/main/docklands) | three.js `WebGPURenderer`, its own tile loader (`globe/places.js`), globe, imagery, governor |
| Lucid Goose | https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/ (source: `lucidleangoose/`) | its own WebGPU passes over a three.js scene graph: `gpu-mesh.js`, `gpu-lucid.js` (SDF fields), `gpu-splats.js`, `gpu-ocean.js`, `gpu-drift.js` |
| Drift City | https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html and the port `#expedition` in Lucid Goose (`lucidleangoose/src/expedition/`, [TITAN.md](../TITAN.md), [DRIFT-RENDERER.md](../DRIFT-RENDERER.md)) | one WGSL ubershader (`scene.wgsl`), terrain pyramid (`pyramid-plan.js`), raymarched SDF buildings, walkers (`pedQ` in WGSL, `walkerAt` on the CPU) |

The first code step (section 5) is in this commit: `#moglob`.

## 1. Survey: data and frames today

**Lucid Goose London world** (`src/worlds/london.js`, [LONDON.md](../LONDON.md)). Static JSON baked from the londat
Docklands export of 2026-10-03: `public/london/map.json` (1,576 building outlines, 1,950 road paths, parks, river and
dock edges, decimetre integers), `context.json` (6,013 simplified outer buildings, about 3.5 km), an aerial JPEG and
landmark pins. Geometry is generated at load into a few batched meshes with Lucid's facade shaders. Units: metres in
the layer, one world unit = 10 m (`SCALE = 0.1` on each layer root). Frame: x = E − 537550, z = −(N − 180300), y up;
a flat quay at 3.8 m and water at 0. `projectLondon()` is a 6-term polynomial in lon/lat from the same export.

**Moglob data.** Building cells: 3D Tiles 1.1 per level-8 cell of a geodetic quadtree (0.703125°, x from 180 W, y from
90 S), `data/cells/<z-x-y>/tileset.json` with ECEF tile transforms, REPLACE refinement, levels 10–13, `refine_within_m`,
glTF tiles with `KHR_mesh_quantization` and `EXT_mesh_gpu_instancing` (boxes as instances, outlines as meshes, no
normals, one material colour), heights above the ellipsoid. Roads: `data/roads/11-x-y.json` (format `cell-roads-1`:
class index, name index, then delta-coded lon/lat × 1e5). London is in **moglob-1.1** (38 cells, for example
`8-255-201` = 1,108 tiles, 60 MB); **moglob-1.2** holds 91 cells further north (Ireland, northern England, Scotland).
Terrain and imagery come from the globe (Copernicus DEM, base tiles), not from the cells. The Docklands core is a
separate model (`cwplans/docklands/data/area.js`); the cells leave out every building in the Docklands model box
(`build-cell-tiles.mjs --exclude docklands`).

**Where they overlap.** Moglob's "model frame" (`docklands/geo/regions/docklands.js`, `modelFrame`: x = a e − b n + tx,
−z = b e + a n + tn, y = u + ty at origin lon −0.019497988, lat 51.504902222, h 45.448) is the same frame as Lucid
Goose's London metres. Measured in `tests/moglob.test.js`: the two agree within 0.1 m at four points up to 5.7 km out.
Both use the same OSM source for the Docklands core. Lucid's `context.json` coverage ends exactly at the north and east
edges of the model box, so Moglob cells fill outside it with no double drawing.

**Where they conflict.**
- Units: Lucid layers are metres under a 0.1 root scale; Moglob is metres. Keep metres in all data and one scale at the
  root (or 1:1 in the converged engine; section 3).
- Height: Lucid is flat (quay 3.8 m, water 0); Moglob tiles stand on DEM heights in an ENU tangent plane, so ground
  drops by the curvature (0.36 m at 2.1 km, 7.8 m at 10 km). Lucid has no terrain layer yet.
- Renderer: Moglob uses three.js `WebGPURenderer` with node materials; Lucid uses its own WGSL passes and reads a
  three.js scene graph for meshes only. Moglob's custom shaders do not run in Lucid.
- Drift uses x east, y up, z south in metres on a fictional planet with its own pyramid terrain and a fixed city
  generator; it has no geodesy.
- Agent APIs: Moglob has 30 page tools (`docklands/api.js`); Drift in Lucid exposes `titan_get_view`,
  `titan_describe_view`, `titan_find_places`, `titan_go_to`, `titan_set_time`, `titan_start_tour`, `titan_stop_tour`
  (`src/expedition/worldtools.js`) — the same names as Moglob's; Lucid's creature controls are a packet API
  (`src/engine/agent-control.js`, [AGENTS-CONTROL.md](../AGENTS-CONTROL.md)) plus `lucid_*` model tools (`src/webmcp.js`).

## 2. Strengths to keep

| From | Keep | Why |
| --- | --- | --- |
| Moglob | Data pipelines: cells (`build-cell-tiles.mjs`), roads, Overture/OSM, GHSL heights, DEM, imagery, the data register and credits | Real places need real data with licences shown |
| Moglob | Geodesy core (`geo/ellipsoid.js`, region adapters, model frames) | Exact WGS84/ECEF/ENU, tested; works worldwide |
| Moglob | Governor (`governor.js`): one memory budget per device class, LRU across pools, tiers only under pressure | iPhone tabs died for memory; the rules are measured |
| Moglob | Knowledge graph of places and buildings (features.json, landmarks, `@factoidal/core` for RDF) and `describe_view` text | Factual answers for people and agents, accessible text |
| Moglob | Realistic look: imagery, sky, sun by real time and place | "realism and a kind of beauty" |
| Drift | Procedural SDF at scale: grid traversal of lots, analytic bounds, box impostors far away, one ubershader | Many buildings and natural forms without stored meshes |
| Drift | Planet-to-street flight: terrain pyramid, omnidirectional flight, addressed places (78 addresses in the port) | Continuous scale change with no loading screens |
| Drift | Building knowledge graph and NPCs with a home and a workplace (`pick.js` `personPlaces`), walkers placed by hash (`pedQ` / `walkerAt`) | Lived-in places at no data cost; the CPU can answer "who is here" exactly |
| Lucid Goose | One scene graph for meshes, SDF fields, splats; portable Lucid documents (JSON, S-expression); creature rigs; agent packets; XR paths; Lean-checked plans | The toolkit that the other two become layers of |

## 3. Target architecture

One engine, one frame, one depth buffer.

**Frame and precision.** All world data is placed through `geo-frame.js` (ported from londat `geo/ellipsoid.js`):
WGS84 → ECEF in doubles → a local frame (ENU, or a region's grid-rotated model frame such as Docklands) → float32 on the
GPU. The local origin floats: when the eye is more than about 4 km from it, the origin moves to the eye's ground point,
and every layer root gets a new matrix computed in doubles. Tile matrices are kept in ECEF doubles and re-multiplied;
nothing is rebuilt. Real places use the Earth; Drift places use a fictional ellipsoid with the same code.

**Layers sharing one camera and one depth convention.** Every pass writes the same depth (today `depth24plus`,
standard Z; target reversed-Z `depth32float` so 0.02 m near and 30 km far both work):
1. Sky and panorama (Lucid sky now; Moglob sun and real time next).
2. Terrain: a height pyramid (Drift's `pyramid-plan.js`) fed by DEM tiles (Copernicus GLO-30/90) where real, by
   procedure where fictional.
3. Mesh tiles: Moglob cells and the Docklands model through `gpu-mesh.js` (this commit).
4. Procedural SDF regions: Drift's ubershader families (buildings, and new forest, rock, water forms), raymarched with
   bounds, writing projected depth.
5. SDF characters and props: Lucid fields (Crumble, fox, gull) composited by depth.
6. Gaussian splats: sorted, depth-tested against 1–5.
7. Water and weather.

**Per-region style choice.** Each region (a polygon or a quadtree cell set) states a style:
- `real`: real data and realistic rendering where data is rich (city cores with 3D buildings, imagery, LiDAR).
- `evocative`: Drift-like procedural SDF rendering for forests, seas, jungles, mountains and pockets of nature in
  cities, fed by real open data so that it stays factual about WHERE things are while evocative about HOW they look:
  land cover (ESA WorldCover 10 m, CORINE), DEM, OSM `natural=*`, `landuse=forest`, `leisure=park`, waterways, tree
  rows. A wood in Epping Forest is placed where WorldCover says trees are; its trees are SDF forms, not survey data.
- `blend`: real buildings with evocative parks, river banks and street trees (the Docklands case).
The style is data (a field in the region record), shown in `describe_view` ("trees drawn as illustrative forms at
mapped woodland"), and switchable by the user and by an agent tool.

**Speed condition ("if fast!").** An SDF region ships only if it holds the frame budget on the target device:
Quest 3 at 72 Hz (13.9 ms per frame, both eyes) and 90 Hz (11.1 ms) as the stretch; desktop 60 Hz. Measured with
GPU timestamp queries per pass (`src/engine/gpu-timing.js`, the performance report) on a real Quest 3 at a fixed
eye size, over a scripted flight, reporting the 95th percentile frame time and dropped frames. A region that misses
the budget falls back to mesh impostors (Drift's far boxes) or a lower march step count, stated in the report.
Software captures in this container (SwiftShader, lavapipe) prove correctness only, never speed. Owner, 2026-12-14:
headset testing is not a priority now ("We'll know when we are getting close"). The 72–90 Hz budget stays the target
for design decisions; no step waits for a headset test.

**Streaming and memory.** One governor (Moglob's rules): device class → budget in MB; pools register bytes (mesh tiles,
SDF data windows, splats, textures); LRU eviction across pools, nothing drawn in the last frames is freed; quality
tiers (coarser SSE, smaller eye size) only under pressure. Selection by screen-space error per layer with a fetch
limit. This commit has the tile part: SSE, fetch limit, resident-vertex budget, LRU.

**One agent and tool surface.** One registry of tools with one schema and one grant model, exposed by WebMCP and by
the in-page API: the Moglob 30 (`get_view`, `describe_view`, `find_places`, `features_at`, `go_to`, `fly_to`, sweeps,
autopilot, `set_time`, layers, `list_characters`, `steer_character`, `share_link`, ...), Drift's `titan_*` set (already
the same names; they become the same tools with a `planet` argument), Lucid's creature packets (`sense`, `receive`
with cues, movement and speech) as the implementation of `list_characters` / `steer_character`, and `lucid_*` model
tools. Motion rules from the moglob-guide skill (warned, gentle, stoppable) apply to every camera tool, and are
stricter in XR.

**VR.** Quest 3 findings ([quest3-vr-findings-20261214.md](quest3-vr-findings-20261214.md)): eye images of 700–1100 px,
10–20 fps, judder from moving the XR origin with the scene camera, and a WebGPU → WebGL copy per frame. Requirements for
the converged engine: 72 Hz minimum with both eyes; the XR origin never moved by scene cameras (a fixed origin with
teleport or comfort-vignetted locomotion); mesh layers drawn natively in the XR projection; SDF layers at a reduced,
reprojectable resolution with depth so positional reprojection is possible; the governor's budget for Quest.

**Lean.** Lean proofs fit where a bound must hold for all inputs: (a) the SSE selection never draws a tile and its
replacement together and never leaves a hole (REPLACE invariant); (b) the governor's budget is an upper bound given
pool reports; (c) SDF march step bounds (Lipschitz constants of the Drift families and Lucid fields) so a ray cannot
skip a surface, and a worst-case step count per pixel that turns into a frame-time bound; (d) frame-transform round
trips within stated error. Generated plans (as `lean/` already does for render plans) carry the bounds into JS tables
that the tests check.

## 3a. Inspirations

- **Sony Dreams (Media Molecule).** Users sculpt with SDF edits combined as CSG; the engine converts the edit list into
  points (splat-like) for display, and does not raymarch every pixel each frame. Lesson for this engine: keep SDF as
  the authoring and editing form (Lucid documents, Drift families), and bake to a cheaper display form (points, splats,
  meshes, distance bricks) when a field stops changing, re-baking only the edited region.
- **FastSDF.** Named by the owner (2026-12-14) as an inspiration. Details to be added by owner; this repository does
  not describe it yet.
- **Lean-supported optimisation.** Proved bounds let the renderer skip work safely: tighter Lipschitz and inflation
  bounds (longer march steps with no missed surfaces), culling proofs (a bound volume really contains its field), and
  bake decisions with certificates (a baked form differs from the field by at most a stated error, so the field need
  not be evaluated). Section 3, "Lean", lists the first candidates.

## 3b. Owner direction: performance, beauty, ease of use (2026-12-14)

The owner sent five target pictures (a fox on grass by the towers, Crumble on a plaza, a dragon on a tree-lined street, the proposed Riverside South tower at sunset over the river with a riverboat and a park, a dragon breathing fire on a roof above Canary Wharf) and wrote, verbatim:

> You'd stamp PROPOSED on this? Leave that til later app design and get focussed on perf and beauty and ux please!

Consequences:
- No status stamps (PROPOSED, indicative, and so on) in the view. Status stays as data: layer data, the Sources panel and tool output. Status UI waits for later app design.
- Work order: performance (Quest frame budget), then how the scene looks (light, sky, water, trees, materials, characters), then ease of use. Credits go behind one small "i".
- Target look: [owner-target-look-20261214.jpg](img/owner-target-look-20261214.jpg). Use it as a reference for light, materials, vegetation, water and character quality, not as something to copy pixel by pixel.

## 3c. No legacy switches (owner, 2026-12-15)

Owner, verbatim: "crumble=old switch ... more and more hardcoded cruft". Rules:

- A new version replaces the old one outright. No `?x=old`, `?x=v1`, `?x=v2` or other old/new runtime switches;
  delete the code paths that the new version replaces. Git history keeps the old code: a doc names the last commit
  that had it, and a comparison is a build of that commit.
- No one-off URL flag for each look or pass. Looks and passes are chosen in the compositor graph (a preset or a node
  setting in the deep link). URL keys are kept for place and time (the deep link), for parameters such as a crowd
  count, and for device or tier settings.
- Measurement options are set by the bench script, not shown in the app.
- The flags that exist on 2026-12-15 (for example `?chars=v2`, `?vehicles=mesh`, `?bloom=0`, `?grade=0`, `?dof=0`,
  `?smog=0`, `?shadows=0`, `?clouds=0`, `?mirror=`, `?cablive=`, `?rank=`) are to be removed or moved into the graph
  or the bench. The agents working on 2026-12-15 do this for the code they touch; a clean-up pass follows for the rest.
- Drift retirement, fourth pass (2026-12-15, `docs/compositor-20261215.md` section 15, `docs/titan-world-20261214.md`
  section 11): the new market lamp light is a bench switch only (`?benchab=stalllight`, the `ab-toggles.js`
  registry), not a URL key; the replaced hashed Life stand-in in `gpu-facade.js` and the lamp term inside the
  material library's roll-off were deleted, not switched. `#expedition` (`src/expedition/`) is **not** retired yet:
  its unique features are listed in `docs/titan-world-20261214.md` section 11.6. When it is retired, the router
  redirects its hashes and places to `#titancity`, the code is deleted, and that doc names the last commit with it.

## 4. Ranked steps

| # | Step | Size | Depends on |
| --- | --- | --- | --- |
| 1 | `#moglob`: geo frame, Moglob cell streamer, roads, Crumble on a Moglob road loop (this commit) | S, done | — |
| 2 | Floating origin and reversed-Z depth in Lucid's passes; tile matrices re-based in doubles | M | 1 |
| 3 | Terrain layer: DEM tiles into a height pyramid (reuse Drift `pyramid-plan.js`), buildings and roads on the ground, characters on terrain | L | 2 |
| 4 | Governor port: one budget across mesh tiles, splats, SDF windows, textures; device classes; Quest class (first part done: [governor-20261214.md](governor-20261214.md); splats, SDF windows, textures not yet wired) | M | 1 |
| 5 | Tool registry: one schema for Moglob tools, `titan_*` and creature packets; `describe_view` for `#moglob` from features.json | M | 1 |
| 6 | Measurement harness: scripted flight, GPU timestamps per layer, p95 frame time on desktop; the same script on Quest 3 later (not blocking) | S–M | other agent's GPU timing work |
| 7 | Evocative region style, first case: SDF trees for OSM parks and WorldCover tree cover around Docklands, behind the speed condition | L | 3, 6 |
| 8 | Imagery: base tiles on terrain, aerial on roofs where licences allow | M | 3 |
| 9 | Drift as a planet in the same engine: its generator as an `evocative` region on a fictional ellipsoid, the same tools (first part done: reversed-Z, shared timing/governor, `IAU_2015:60600`, `titan-utc`; [drift-convergence-20261214.md](drift-convergence-20261214.md)) | XL | 2, 3, 5 |
| 10 | Knowledge graph: features and landmarks as RDF via `@factoidal/core`, Drift's buildings and NPC homes and workplaces in the same model | M | 5 |
| 11 | Native XR mesh path (no WebGPU → WebGL copy for mesh layers), fixed XR origin | L | 6 |
| 12 | Lean: REPLACE invariant and governor bound; SDF step bounds for the tree family | M | 1, 4, 7 |

Sizes: S under a day, M two to four days, L one to two weeks, XL more than two weeks, for one agent with tests.

## 5. The first step as built (`#moglob`)

Files: `src/engine/geo-frame.js`, `src/worlds/moglob-cells.js`, `src/worlds/moglob-roads.js`, `src/worlds/moglob.js`,
`public/moglob/cells.json` (129 published cells and their repository, from londat `cwplans/docklands/data/cells/index.json`),
`tests/moglob.test.js`; small changes in `src/worlds/patrol-route.js` (`LoopRoute`, `loopRoute`), `src/worlds/crumble.js`
(route option) and `src/worlds/index.js` (the world entry; no flock).

- Route: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob (street, Crumble) and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial (camera free). Live only after the
  committed `app/` is rebuilt.
- `?tiles=<url>`: the root that holds `moglob-1.1/` and `moglob-1.2/` (default `https://moglob.github.io/`); a URL that
  ends in one repository (`/moglob-1.2/`) is read as its parent, because London is in moglob-1.1. `?sse=<px>`
  (default 24, 48 on Quest or `?lite`), `?budget=<vertices>` (default 1,500,000, 400,000 on Quest or `?lite`).
- The London world builds the Docklands model inside the box; the streamer reads `tileset.json` of each cell within
  40 km of the eye, selects tiles by screen-space error with REPLACE refinement, keeps at most 4 requests in flight,
  and evicts least recently used tiles above the vertex budget. Tiles are parsed by three.js `GLTFLoader` and drawn by
  Lucid's `gpu-mesh.js` (flat normals from derivatives, because the tiles carry none).
- Roads: the level-11 files within 900 m of Canary Wharf, from the repository of their level-8 cell; drawn as thin
  amber/white ribbons within 1.2 km; a planar face walk finds the nearest closed block loop of 250–1,600 m (near One
  Canada Square: 1,265 m, South Colonnade and North Colonnade). Crumble walks it at 3.98 m (the London road surface).
- Credits are on screen as one line while the world is open.

Limits of step 1 (stated, not hidden): no terrain, so outer buildings stand on DEM heights over a flat ground at 3.5 m
and may float or sink by metres; no floating origin; no governor beyond a vertex budget; the cells' colour is one
material colour; Crumble walks inside the Docklands model, where the buildings are the London world's (same OSM
source), not Moglob cells; no `describe_view` for this world yet.

### Test evidence (2026-12-14, this container)

- `npm test` (Node 22 needs `--experimental-test-isolation=none` in place of `--test-isolation=none`): 496 pass,
  0 fail, 8 skipped, including `tests/moglob.test.js` (frame agreement with the London metres within 0.1 m, quadtree
  keys, road decoding and block loop, SSE selection with REPLACE, the vertex budget, failed tiles, and a loop on the
  real road files when `/home/user/moglob` exists).
- `vite build` into a scratch folder; served with `python3 -m http.server` and a link `tiles -> /home/user/moglob`;
  opened `#moglob?tiles=/tiles/` in headless Chromium 1243 with WebGPU on Mesa lavapipe (Vulkan;
  `VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json`, `--use-vulkan=native`). With the SwiftShader flags the page showed
  "A valid external Instance reference no longer exists." for `#crumble` too, so that path was not used. About 1–2 fps
  (software), and the app switched itself to Lite.
- Street view ([image](img/moglob-street-20261214.jpg)): Crumble and Bramble on South Colonnade between the London
  world's towers, the Moglob road loop 1,265 m; after 30 s, 6 tilesets, 100 tiles loaded, 85 drawn, 145,588 vertices,
  no failed tile. The amber Moglob road ribbons were not visible in this view.
- Aerial view ([image](img/moglob-aerial-20261214.jpg)): the Docklands model with its aerial photo in the centre and
  Moglob cell buildings around it to the fog; after 60 s, 512 tiles loaded, 406 drawn, 1,248,662 vertices, no failed
  tile, no eviction yet.
- Not seen: remote loading from https://moglob.github.io/ (the network here refuses that host); a frame rate on real
  hardware; the headset.
