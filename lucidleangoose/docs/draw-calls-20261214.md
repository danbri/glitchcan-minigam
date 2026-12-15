# Draw calls in #moglob (2026-12-14)

Goal: `#moglob` under 100 draw calls per eye and inside the triangle guide (750K per eye) on the quest tier, with no
visible loss at street level, and fewer draws on desktop too. The Quest numbers come from Meta's IWSDK skill (draw
calls under 100-120 on Quest 3, "fewer than 100" in its performance-tips.md; triangles under 750K per eye): see the
`quest-webxr` skill, section 2 ([skills/quest-webxr/SKILL.md](../skills/quest-webxr/SKILL.md)).

Baseline: [bench/2026-12-14-7fd58dd3.md](../bench/2026-12-14-7fd58dd3.md): `#moglob` drew 149-217 draws a frame
(median) and 2.4-3.2 million vertices on the flat page.

**Second pass (section 8):** the batches are now per spatial chunk with their own bounds, updated a chunk at a time
under a 2 ms budget, with partial uploads and index ranges culled per tile; the gap layer (ad66995c) is culled per
500 m square. Where sections 2-7 differ, section 8 is current.

**Software renderer.** Every number here comes from headless Chromium with SwiftShader WebGPU in this container.
The draw and vertex COUNTS are what the engine submits, and they are the same on any device for the same scene state.
The TIMES are not speeds of any device (docs/bench-20261214.md, sections 3 and 5).

## 1. Where the draws came from

Tool: `node scripts/draw-breakdown.mjs [--only <scenarios>] [--dist <build>] [--out <file.json>]`. It runs the bench
scenarios as `scripts/bench.mjs` does and attributes each draw of the measured frames to a source:

- a mesh of the scene, by its world object (`world.objects` id: `terrain`, `moglobCells`, `moglobTrees`,
  `wharfDetail`, `buildings`, `traffic`, `bramble`, `crumble`, `land`, `moglobRoads`) and the first readable name
  under it. A one-line hook in `src/engine/gpu-mesh.js` (`view.world?.drawLog?.(mesh, mirrored)`) tells the tool
  which mesh the next draw belongs to; it is unset in normal use;
- any other pass, by its pipeline label: `sky`, `water`, `Lucid raymarch` (SDF fields), `Ordered Gaussian clouds`;
- the planar water reflection apart (`[reflection]`): `gpu-world.js` draws the whole mesh scene a second time into
  the mirror texture when the page is not in economy mode.

**Finding 1: the reflection doubled every mesh draw on the flat page.** With the camera moving, the mirror pass ran
on every rendered frame in the bench. In XR the engine renders in economy mode (`world-xr.js`: `stage.render(world,
eye, true, surface)`), which skips the planar reflection. So the per-eye count in stereo is the MAIN pass, about half
of the flat-page number.

Before (working tree at d2e497b2, `breakdown-before-1.json` of this work; mean draws per frame in the main pass, and
the mean vertices those draws asked for):

| Source | moglob-street draws | vertices | moglob-aerial-quest draws | vertices |
| --- | --- | --- | --- | --- |
| Trees (`moglobTrees`): far chunks, one mesh per 200 m chunk | 14.1 | 29,344 | 2.3 | 4,248 |
| Trees: instanced forms and levels | 7.9 | 19,490 | 2.0 | 1,831 |
| Terrain patches (`terrain`), one mesh per patch | 11.9 | 82,966 | 15.9 | 112,611 |
| Cell tiles (`moglobCells`): glTF meshes, compact boxes, instanced boxes, one each per tile | 4.4 | 17,515 | 21.1 | 79,239 |
| London street fittings (`wharfDetail`, 10 instanced families) | 10.1 | 431,238 | 10.0 | 431,238 |
| London buildings (`buildings`: buildings, Outer Docklands, planes, tree contact) | 7.0 | 491,661 | 7.0 | 491,661 |
| Traffic | 6.0 | 3,798 | 6.1 | 3,752 |
| Other passes (sky, water, SDF fields, splats) | 5.9 | 4,846 | 5.4 | 4,766 |
| Bramble (characters) | 5.0 | 30 | 5.0 | 30 |
| Crumble | 1.3 | 259 | 1.5 | 361 |
| Land (London ground) | 1.0 | 53,736 | 1.0 | 53,736 |
| Moglob roads | 1.0 | 15,054 | 1.0 | 15,054 |
| **Main pass total** | **75.7** | about 1.15 M | **78.3** | about 1.21 M |
| Reflection pass | 64.3 | | 73.0 | |

Cell outlines are not drawn by the mesh renderer (it draws meshes and sprites only), so they cost no draws.

## 2. What was merged

### Cell tiles and terrain patches: `src/engine/mesh-batch.js`

`createMeshBatcher({ source, name, grid, onBytes })`. The layer keeps choosing what is drawn, as before, by setting
`visible` on the direct children of its root (a cell tile holder; a terrain patch). The batcher hides the layer root
from the renderer and draws the visible items merged:

- per material (`materialKey`: type, colours, vertex colours, roughness, metalness, blending, depth, alpha test, map)
  one merged mesh of all visible plain meshes: positions and normals transformed in doubles into the batch's space,
  stored as float32 relative to a fixed anchor (a 4 km grid point near the first item); colours and UVs kept;
- per instanced template (`geometrySignature`: the content of small geometries, so the compact unit box of every
  tile is one template) and material one InstancedMesh with all instances;
- anything else (skinned, several materials, attributes the renderer draws such as `wall` or `panel`): a copy of
  its own. In Moglob nothing falls here (glTF feature ids are not drawn, so they do not stop a merge).

**The replacement rule is unchanged.** `update()` runs after the layers' own updates in the same frame
(`world.stream.update` in `src/worlds/moglob.js`), and a group is rebuilt in the update in which its visible members
change. So the merged meshes hold exactly the tiles and patches the layer chose. The choice itself (the proved rule
of `src/engine/tile-plan.js`, `lean/Tiles.lean`, used by `moglob-cells.js`; the terrain's own `canSplit`) is not
touched: no file of the rule changed. A parent and its children are never drawn together and there are no holes
whenever the layer's drawn set has these properties. Tested (section 4).

**Grouping.** One group for the whole layer (`grid = Infinity`): cells draw 4 meshes (blocks, named buildings,
instanced boxes, compact boxes), terrain 1. Spatial groups were tried first (2 km, 16 km and 64 km cells, with a size
class per tile level): at aerial views the selection draws 70-130 tiles spread over 100 km, and every group came out
with a few tiles, so the draws did not fall (21 before, 21 after with 16 km cells). A spatial group also costs
frustum culling: the renderer culls a mesh by its bounding sphere, and a merged mesh is culled only as a whole.

**Culling.** Merged instanced meshes carry `userData.cullInstances`; `gpu-mesh.js` then culls their instances one by
one (as it already did in economy mode for any instanced mesh of 128 or more). The merged plain meshes are not
culled per tile: the terrain draws all its resident patches (about 300K index vertices, about 100K triangles), the
cells' plain meshes a few tens of thousands of vertices.

**Rebuild cost.** Each item's transformed parts are cached (per item, its geometry set and the anchor), so a rebuild
only copies typed arrays and offsets indices. Measured in Node in this container (`batchbench.mjs` in the scratchpad,
130 tiles, 156K plain vertices, 130K instances): first build 130 ms (all parts), then one change 4-7 ms median,
13-16 ms worst (GC). The renderer then uploads the merged buffers again: `gpu-mesh.js` reads plain float arrays
directly now (no `getX` per component), and computes instance bounds inline.

**Memory.** The batch holds CPU copies of the visible items (cached parts) and the merged arrays: about 28 MB for
125 cell tiles at an aerial view, 5.7 MB for 36 terrain patches (in-page `stats.bytes`). They are reported to the
governor as pool `batches` (kind geometry, bytes only, no idle items). The GPU holds only the merged buffers: the
layer's own meshes are never drawn, so `gpu-mesh.js` never uploads them. When a tile is evicted it leaves its group at
the next update; the old merged geometry is disposed, which releases its GPU buffers (`gpu-mesh.js` listens to
`dispose`).

**Switch.** `#moglob?batch=0` draws every tile and patch on its own, as before.

### Far tree chunks: `src/worlds/moglob-trees.js`

The far chunks (200 m chunks past 600 m, already merged per chunk) are now drawn as ONE mesh: the shown chunks are
concatenated (`mergeMeshes`) when the set of shown chunks or a chunk's geometry changes. 14 draws at street level
became 1. The instanced forms (one InstancedMesh per form and level, up to 28) are unchanged.

### Reflection: flat ground layers skipped

The mirror camera sits under the water plane. A surface lying on the ground or a roof is seen from below there and is
hidden by the ground or roof under it, so it cannot show in the reflection. Meshes with `userData.reflect === false`
are skipped in the mirror pass: Moglob roads (`moglob.js`) and the two ground families of `wharf-detail.js`
(Crosswalks and road paint, Granite paving). Three draws fewer in the reflection.

### Mirror pass instance buffers

`gpu-mesh.js` kept one instance buffer per instanced mesh for both passes. With culled instances, the main pass
would overwrite the mirror pass's data in the same submission (both `writeBuffer` calls land before the command
buffer runs). The mirror pass now has its own records (`owner.mirrorDraws`). Before this work the case did not arise:
culling was on only in economy mode, which has no mirror pass.

### Pipelines

`gpu-mesh.js` sorts opaque draws by material and sets a pipeline only when it changes; pipelines are keyed by blending
and depth state only, so a frame uses 2-4 mesh pipelines. Each draw still sets its own bind group (uniforms per mesh).
Not changed.

### Quest tier: cell SSE and vertex cap

Not lowered. After the merges the main pass of the quest scenarios asks for 1.38-1.63 million index vertices at p95
(about 460-545K triangles), under 750K triangles per eye on the flat page. In XR economy mode the instances are culled
as well. If the headset report shows more than 750K triangles per eye, raise `TIERS.quest` SSE (governor.js) first.

## 3. Results

Breakdown after (`breakdown-after-4.json` of this work, build of the working tree with this change; main pass, mean
per frame; p95 over the measured frames):

| Source | street | street-quest | aerial | aerial-quest |
| --- | --- | --- | --- | --- |
| London street fittings | 10.1 | 10.1 | 10.0 | 10.0 |
| Trees (1 merged far mesh + instanced forms) | 9.0 | 9.0 | 3.7 | 3.1 |
| London buildings | 7.0 | 7.0 | 7.0 | 7.0 |
| Traffic | 6.0 | 6.0 | 6.6 | 6.6 |
| Other passes | 5.9 | 5.9 | 5.4 | 5.3 |
| Bramble | 5.0 | 5.0 | 4.6 | 4.4 |
| Cells (merged) | 2.7 | 2.8 | 2.5 | 2.2 |
| Crumble | 1.3 | 1.3 | 1.3 | 1.2 |
| Terrain (merged) | 1.0 | 1.0 | 1.0 | 1.0 |
| Land, roads | 2.0 | 2.0 | 2.0 | 2.0 |
| **Main pass p95 (draws)** | **51** | **52** | **51** | **55** |
| Main pass p95 (index vertices) | 1,553,992 | 1,633,945 | 1,593,201 | 1,376,146 |
| Reflection pass (mean draws) | 35.9 | 36.1 | 35.6 | 34.7 |

Bench, before and after, plain variant, same machine, close in time:
[bench/2026-12-14-7b70847f.md](../bench/2026-12-14-7b70847f.md) (origin/master before this work, clean worktree) and
[bench/2026-12-14-f0115e84.md](../bench/2026-12-14-f0115e84.md) (this change, clean worktree), compared with
`--threshold 0.3`: [bench/2026-12-14-compare-7b70847f-f0115e84.md](../bench/2026-12-14-compare-7b70847f-f0115e84.md).

| Scenario | Draws before | Draws after | Vertices before | Vertices after |
| --- | --- | --- | --- | --- |
| moglob-street | 123 | 86 (-30 %) | 2,251,482 | 2,754,164 (+22 %) |
| moglob-street-quest | 123 | 86 (-30 %) | 2,240,606 | 2,744,204 (+22 %) |
| moglob-aerial | 169 | 80 (-53 %) | 2,430,660 | 3,038,968 (+25 %) |
| moglob-aerial-quest | 131 | 80 (-39 %) | 2,282,340 | 3,176,628 (+39 %) |
| london | 86 | 84 | 2,404,666 | 2,381,980 |
| crumble | 71 | 71 | 2,061,762 | 2,039,144 |

(Flat page, both passes, medians. The baseline of 7fd58dd3 had 149-217 draws; 7b70847f, with the proved tile rule,
had 123-169 in this run. Moglob streams, so its counts vary between runs.)

- Draws: down 30-53 % in all four Moglob scenarios; per eye (main pass, what stereo draws) p95 51-55, under 100.
- Vertices: up 22-39 % on the flat page. The merged terrain is not culled per patch (about +220K index vertices a
  pass) and the cells' plain meshes are not culled per tile; the compare flags moglob-aerial-quest (+39 %) as a
  regression. Per eye the main pass stays inside the triangle guide (p95 1.38-1.63 M index vertices, about
  460-545K triangles; section 2, quest tier).
- `london`: the reflection skips roads, paint and paving (-2 draws). `crumble`: no change.
- Times: the compare flags CPU work p95 of moglob-aerial, 41.9 to 67.9 ms (+62 %): a rebuild of the merged cells and
  their upload happen in the frame in which a streamed tile changes the drawn set. A first version without the cached
  parts and inline instance arithmetic gave 251.8 ms there. The frame and GPU times are lower after in every
  scenario (15-62 %), london and crumble included, which this change does not touch: that is the noise of this
  container (other sessions ran headless browsers in the before run), not a speed-up to claim.

### Visible loss

The merged meshes draw the same triangles with the same materials. Differences that can show: none in the colours
(the material settings are the key), float32 positions relative to an anchor up to tens of kilometres away (a few
millimetres), and the reflection without roads, paint and paving (hidden there by the ground). Not checked with
images on a device (section 6).

## 4. Tests

`tests/mesh-batch.test.js` (Node 22, `node --test --experimental-test-isolation=none`):

1. Batching keeps every visible item's geometry, once, and nothing else: 40 items, each with two plain meshes of
   different materials (one with vertex colours) and an instanced box; 12 random visible sets; the batch members are
   the visible items; the merged vertices (plain, and every instance's vertices) equal the visible items' vertices in
   the source frame as a multiset, to 1 cm; at most 3 meshes a group; dispose restores the source.
2. `mergeMeshes` transforms normals and keeps the index; `materialKey` equal for equal settings, different otherwise.
3. Batched cells keep the replacement rule and free evicted tiles: the real `cellStreamer` (with the proved rule of
   tile-plan.js) over a three-level synthetic tile set, a governor with a 1,500-vertex cap, an eye flying in and out
   over 90 updates. At every update: the batch draws exactly the tiles the streamer chose; no drawn tile has a drawn
   ancestor; the merged vertices are the drawn tiles' vertices, once; only the current merged geometries are alive
   (replaced ones were disposed). Evictions happen, evicted tiles are not in the batch, and after the streamer is
   disposed the batch is empty with no geometry alive.

Whole suite on the commit (f0115e84, clean worktree): 618 tests, 610 pass, 0 fail, 8 skipped (including tests/lean-proofs.test.js with
tests/tile-vectors.js, tests/moglob-trees.test.js, tests/terrain.test.js, tests/moglob.test.js).

## 5. Rebuild cost on the bench

The CPU work p95 of moglob-aerial is the one time that rises (section 3). In Node the rebuild of 130 tiles after one
change takes 4-7 ms (median, this container); in the software browser the frame also uploads the merged buffers and
recomputes the instance bounds. On a Quest this can show as a longer frame when a tile arrives while flying.
`#moglob?batch=0` turns the batching off for a comparison on the device.

## 6. Not verified

- Nothing ran on a Quest 3 or on a hardware GPU. The per-eye numbers are the flat page's main pass; the stereo path
  (economy mode, two eyes) was not measured by the runner. The headset report (`Headset draw calls per eye`,
  docs/quest-profiling-20261214.md) is the check on the device.
- Frame times on a device: the rebuild of a merged layer after a streamed tile (a few ms of CPU in Node here, plus the
  upload) may show as a hitch on the Quest while flying over new ground. `?batch=0` turns the batching off to compare.
- No image comparison of before and after was made on a device; the claim of no visible loss rests on the test of
  section 4 and on the materials being kept.
- The London static meshes (`wharfDetail`, `buildings`: 17 draws), traffic (6) and Bramble (5) are not merged.

## 7. What remains

- London static meshes: 17 draws, about 920K index vertices. Most are instanced families of different geometries and
  materials; merging them needs de-instancing (more memory) or one shared template atlas. The plane trees of
  `buildings` and `wharfDetail` are two copies of the same three families (3 draws).
- Trees: up to 28 instanced form-level meshes; at street level about 8.
- Traffic (6) and Bramble (5): dynamic characters.
- The reflection pass on the flat page (about 35 draws): it could skip small things far from the water, or run at a
  lower rate. In XR it does not run.
- Cells and terrain: per-tile culling of the merged plain meshes (index ranges per tile, drawn when inside the view)
  would win back the extra vertices, at one draw per visible range.

## 8. Second pass: chunks, time slices, partial uploads (2026-12-14, later)

The bench of section 3 flagged two regressions of the first pass: CPU work p95 of moglob-aerial 41.9 to 67.9 ms (a
whole merged layer was rebuilt and uploaded in the frame in which a streamed tile changed the drawn set), and
vertices +22 to +39 % (a merged mesh was culled only as a whole). Since then commit ad66995c added the gap layer
(`src/worlds/moglob-gap.js`: one mesh of 293,936 vertices, about 1.1 M index vertices, for 34,219 Docklands model
buildings), which was not culled at all. This pass changes the batching of cells and terrain and the drawing of the
gap. Sections 2 to 7 describe the first pass; where they differ, this section is current.

### What changed

| File | Change |
| --- | --- |
| `src/engine/mesh-batch.js` | Batches per **chunk**, not per layer. A chunk is updated whole inside one `update()`, oldest change first, with a **time budget** (`budgetMs`, default 2: always one chunk, then more while the time spent is under 2 ms). Plain meshes are **slabs**: each item keeps its vertex ranges; a freed range is reused; only new ranges are written; the index is rewritten compactly and the draw range is the drawn items' indices. Instanced meshes are slabs too: a removed item's matrices become zero (no area), freed slots are reused, compaction when half are holes. Each item's index range has its bounds (`geometry.userData.ranges`). |
| `src/engine/gpu-mesh.js` | Partial uploads: for a geometry with `userData.partial`, only the logged vertex ranges are interleaved and written (`writeBuffer` at an offset), and the index only up to its draw count; for a merged InstancedMesh, the instance bounds are recomputed only for the logged ranges, and zero matrices are skipped when the instances are culled. **Index ranges**: a geometry with `userData.ranges` (start, count, bounding sphere) draws only the ranges in the view frustum, joined into at most `maxRuns` draws (default 4; the smallest gaps are drawn as well); the planar mirror pass takes one run. |
| `src/worlds/moglob-cells.js` | Each tile has a **unit**: the highest tile whose ancestors have no content (in all 129 Moglob tilesets the root has no content, so a unit is a level-1 tile of a cell, about 12 x 20 km). A tile holder gets `userData.batchChunk`: the 32 km square (`CHUNK`) around its unit's centre. The rule of tile-plan.js is not touched. |
| `src/engine/terrain.js` | A patch mesh gets `userData.batchChunk`: its ancestor at level 8 (`CHUNK_LEVEL`, tiles of 0.70 degrees), or null for a level-7 root patch (it spans chunks). |
| `src/worlds/moglob-gap.js` | The gap mesh's index is ordered by 500 m squares (rows, every other row backwards), one range per square with its bounds; at most 2 runs (`GAP_RUNS`). Same vertices, same triangles. |
| `scripts/draw-breakdown.mjs` | Also reports the batch: chunks, meshes, updates, barriers, pending chunks, upload estimate, and the time of each batch update in the measured frames. |
| `scripts/batch-bench.mjs` | New: the batch cost in Node, no browser (the real cell streamer over the local tiles, a fixed flight). |
| `tests/mesh-batch.test.js` | New test: time-sliced chunks on the Lean tile vectors (below). The two older tests run with `budgetMs: Infinity` and read the draw range. |

### Why the replacement rule still holds

`docs/lean-proofs-20261214.md` proves the rule for the drawn set that `moglob-cells.js` chooses (Tiles.disjoint,
Tiles.cover). The batch now shows chunks that were built in different frames, so it must not mix choices in a way
that draws a parent with its child or opens a hole. The argument (comment at `createMeshBatcher`):

1. A chunk changes only as a whole, inside one `update()`, so the renderer sees each chunk either as it was or as the
   layer chose it in that frame.
2. A layer that sets `batchChunk` keeps every **independent subtree** inside one chunk: a tile and its replacement
   share the chunk. For the cells the subtree is the unit (tiles of two units never replace each other: their common
   ancestors have no content, so they are never drawn). For the terrain it is the level-8 ancestor.
3. Items that span chunks (`batchChunk` null: the terrain's level-7 patches) go to the coarse chunk `*`. When `*`
   changes, every changed chunk is updated in that same frame (a **barrier**). So every chunk always holds the
   layer's choice of one frame whose coarse items are the ones drawn now.
4. From 2 and 3: two drawn tiles in different chunks are never parent and child; inside a chunk and with the coarse
   items, the set is one frame's choice of the proved rule. A hole can show only where that frame's own choice had
   one. Oldest change first means no chunk is more than (changed chunks) frames behind.

Test (`tests/mesh-batch.test.js`, "Time-sliced batch chunks keep the replacement rule on the Lean tile vectors"):
the 40 trees of `tests/tile-vectors.js` (generated by `lean/Tiles.lean`) form one layer; each frame tiles load and
evict, change their refine wish, become absent or skipped at random, and the rule of `tile-plan.js` chooses the drawn
set. Roots span chunks (`*`), each subtree under a root is in one chunk, seven trees share a chunk. The batch updates
one chunk a frame (`budgetMs: 0`). In each of 400 frames, then until it settles: no drawn tile has a drawn ancestor;
every chunk holds the layer's choice of a frame no more than (chunk count) frames back, with the coarse tiles drawn
now; no leaf is uncovered that this frame's choice covered; the merged vertices are the members' vertices, once. At
the end the batch equals the layer's set. The test checks it exercised the case (chunks waited in more than 50 frames,
the batch was behind the layer in more than 50, more than 5 barriers). Two deliberate faults make it fail: with the
barrier off ("chunk 0/0 at frame 0 holds no recent choice of the layer"), and with chunks split below the subtree root
("hole at 7:0.0.0, frame 8").

### Choosing the sizes (measured)

Draw breakdowns of `moglob-street`, `moglob-aerial`, `moglob-aerial-quest` (main pass p95 draws; cells draws mean;
software renderer, one run each, streaming state varies between runs):

| Config (cells chunk, terrain level, slab runs, gap runs) | street | aerial | aerial-quest | cell chunks | terrain barriers |
| --- | --- | --- | --- | --- | --- |
| 16 km, 9, 2, 4 | 58 | 88 (cells 19) | 86 (cells 21) | 22-46 | 2-8 |
| 32 km, 8, 1, 2 | 56 | 71 (cells 11) | 71 (cells 12) | 16 | 0 |
| 32 km, 9, 2, 3 | 59 | 71 (cells 9) | 73 (cells 13) | 10-16 | 2-8 |
| 64 km, 8, 2, 2 | 53 | 55 (cells 1) | 59 (cells 6) | 2-5 | 0 |
| **32 km, 8, 2, 2 (chosen)** | 61 | 74 (cells 14) | 74 (cells 14) | 16 | 0 |

Batch update cost in Node (`node scripts/batch-bench.mjs <chunk> 2`, 600 frames of flight, 434 drawn tiles at the
end, 605 loaded; this container with a load average of 7-13, so the times are rough):

| Cells chunk | update p95 | p99 | max | upload estimate over the flight |
| --- | --- | --- | --- | --- |
| one chunk (slabs; instances refilled whole, as in the first pass) | 33-96 ms | 67-119 | 108-176 | 17.6 GB |
| one chunk, slabs and instanced slabs | 20.4 | 48 | 85 | 4.1 GB |
| 16 km | 14.9 | 42 | 81 | 4.9 GB (before instanced slabs) |
| 32 km (chosen) | 20.8-24.4 | 52-57 | 68-271 | 3.3-3.4 GB |
| 64 km | 28.2 | 74 | 361 | 8.2 GB (before instanced slabs) |

Smaller chunks cost less per update and cull better, but each chunk adds up to 4 meshes (blocks, named buildings,
instanced and compact boxes). 32 km keeps the aerial main pass at about 74 draws and needs no barriers for the
terrain (level 8). In the profile (32 km) the rest of the time is the index rewrite of a touched slab
(`slabFinish`), the transform of items new to their chunk (`mergeMeshes`, `mergeInstances`, once per item), slab
growth and garbage collection.

### Results

Draw breakdown, before (`bench/2026-12-14-breakdown-before.json`, build of ad66995c) and after
(`bench/2026-12-14-breakdown-chunks.json`); main pass p95 is what one eye draws in XR (economy mode has no mirror):

| Scenario | Main pass draws p95 before / after | Main pass index vertices p95 before / after | Gap vertices (mean) before / after | Terrain vertices before / after | Reflection draws (mean) before / after |
| --- | --- | --- | --- | --- | --- |
| moglob-street | 51 / 61 | 2,515,679 / 2,262,688 | 1,117,398 / 977,587 | 282,723 / 104,489 | 36 / 40 |
| moglob-street-quest | 52 / 62 | 1,757,632 / 1,619,743 | 355,749 / 326,553 | 325,329 / 104,592 | 37 / 41 |
| moglob-aerial | 49 / 74 | 2,538,018 / 4,018,452 | 1,117,398 / 705,053 | 306,996 / 138,501 | 35 / 48 |
| moglob-aerial-quest | 55 / 74 | 2,711,139 / 3,918,393 | 355,749 / 200,882 | 306,913 / 132,891 | 37 / 48 |

Triangle guide: the quest tier's aerial main pass is over 750K triangles per eye in both builds (p95 2.7 M index
vertices before, about 0.9 M triangles; 3.9 M after, about 1.3 M, with more cells resident). The London static meshes
alone ask for about 0.9 M index vertices. If the headset report shows the same, raise `TIERS.quest` SSE
(governor.js) or lower its vertex cap first (section 2, quest tier). The aerial vertex totals are not comparable: the after runs streamed more cells (governor 634K and 380K resident
vertices after, 437K and 354K before), because they rendered more frames in the same 30 s. Per source, the culled
layers fell: terrain -57 to -68 %, gap -9 to -44 %.

Bench (`scripts/bench.mjs`, plain variant, two runs each, flat page, both passes;
[before-1](../bench/2026-12-14-before-1.md), [before-2](../bench/2026-12-14-before-2.md),
[chunks-1](../bench/2026-12-14-chunks-1.md), [chunks-2](../bench/2026-12-14-chunks-2.md), compares
[1](../bench/2026-12-14-compare-before-chunks-1.md) and [2](../bench/2026-12-14-compare-before-chunks-2.md),
threshold 0.3):

| Scenario | CPU work p95 before (2 runs) | after (2 runs) | Draws median before | after | Vertices median before | after |
| --- | --- | --- | --- | --- | --- | --- |
| moglob-street | 74.9, 91.7 | 24.0, 28.9 | 86, 88 | 98, 98 | 4,939,068, 4,958,724 | 4,494,517, 4,501,537 |
| moglob-aerial | 140.5, 46.3 | 46.8, 69.7 | 80, 82 | 106, 108 | 4,878,356, 4,951,442 | 4,005,892, 4,253,088 |
| moglob-street-quest | 196.6, 50.7 | 22.8, 36.6 | 82, 88 | 98, 94 | 3,203,790, 3,404,898 | 2,982,665, 2,969,744 |
| moglob-aerial-quest | 107.4, 44.0 | 48.7, 71.2 | 82, 82 | 109, 115 | 3,377,250, 3,426,058 | 2,952,681, 3,023,115 |

- Vertices: down 7-18 % on the flat page in every run, with more cells resident after.
- CPU work p95: the before runs vary from 44 to 197 ms between two runs of one build, the after runs from 23 to 71 ms.
  No regression is visible; a gain cannot be claimed from these numbers. The first pass's aerial value was 67.9 ms
  (section 3, before the gap layer).
- Batch update time in the page (draw breakdown, p95 over the updates in the measured frames): cells 3.8-32.9 ms,
  terrain 6.4-16.0 ms after; 4.4-36.3 and 17.9-29.1 ms before (software renderer on a loaded machine).
- Draws: the flat page's total rises (median 94-115 after, 80-88 before; the compare flags the two aerial scenarios),
  because the chunks are drawn in the planar mirror too (48 draws there after, 35-37 before). In XR there is no mirror:
  the main pass p95 is 61-74 per eye, under 100.

### Images: no visible loss

Headless shell 1243 (`chromium_headless_shell-1243`), Dawn SwiftShader, `?offscreen&benchscale=1`, 960 x 600,
`#moglob?view=aerial&trees=0`, camera set by `go_to` with no glide, picture taken when the drawn tiles and the
pending chunks had not changed for 8 s. Four views: Aerial, East, a street view at One Canada Square (range 200 m,
pitch 6), Greenwich (range 1,400 m, pitch 40). Share of pixels that differ by more than 24 of 255 in any channel:

| View | before vs after | after vs after (second run) | after vs after `?batch=0` |
| --- | --- | --- | --- |
| Aerial | 0.05 % | 0.39 % | 0.24 % |
| East | 0.40 % | 0.40 % | 0.17 % |
| Street | 0.00 % | 0.06 % | 0.00 % |
| Greenwich | 2.35 % (see below) | 0.01 % | 0.01 % |

The differences are of the same size as two runs of one build (moving traffic and characters, streaming). Greenwich
"before" ran at full resolution while both "after" runs had switched to Lite (Adaptive rendering), so that pair is not
comparable; against the same build with `?batch=0` the difference is 0.01 %. The `?batch=0` pictures came from a build
one step earlier (the instanced slabs were not in it; the unbatched path is the same). Sheet: rows Aerial, East,
Street, Greenwich; columns before, after, after with `?batch=0`:
[docs/img/draw-chunks-20261214.jpg](img/draw-chunks-20261214.jpg).

### Not verified

- Nothing ran on a Quest 3 or a hardware GPU. Whether a chunk update (up to tens of ms in software here, a few ms in
  Node for most updates) drops a frame on the Quest is not known; the headset report and `?batch=0` are the check.
- The partial uploads (`writeBuffer` at offsets) and the index runs were checked only through the pictures above and
  the draw counts; there is no unit test of `gpu-mesh.js` with a GPU device.
- The stereo path (two eyes, economy) was not measured; per-eye numbers are the flat page's main pass.
- The time budget counts the batcher's own work only; the partial uploads happen later in the renderer.
- Barriers: none were seen in the bench runs with terrain level 8, but a level-7 patch change updates every changed
  chunk in one frame.

### What remains

- The planar mirror on the flat page draws every chunk (about 48 draws): it could skip chunks far from the water.
- `slabFinish` rewrites the whole index of a touched slab; an index kept in place (as the vertices are) would cut the
  largest remaining part of an update.
- The terrain's level-7 patches still force barriers when they change.

## 9. Third pass: a drawn-triangle budget, the mirror cut to the water, smaller barriers (2026-12-14, late)

Three problems were left by section 8: the quest tier's aerial bench view drew about 1.3 M triangles per eye at p95
(Meta's guide: under 750K), the flat page's planar mirror drew every chunk, and a change of a coarse terrain patch
updated all changed chunks in one frame.

### What changed

- **Drawn-triangle budget (governor.js).** A tier can have `triangles`, a budget of drawn triangles per eye in the main
  pass (the planar mirror is not counted: XR has none). `quest` has 600,000. `field-gpu.js` reports the main-pass
  triangles of each rendered eye (`governor.drawn(n)`); `drawController` takes the 90th percentile of the reports since
  its last step and raises an error factor by about the square root of the excess (x1.1 to x1.5 a step, at most x6),
  or lowers it by x1.15 when under 0.6 x budget. `qualityScale()` includes the factor, so the cells and the terrain,
  which select by screen-space error, go coarser at distance first. `?tris=<n>` or `?tris=off` overrides. Details:
  docs/governor-20261214.md, section 4a.
- **Gap squares at distance (moglob-gap.js).** Each 500 m square's index range is split into its major buildings and
  its minor ones (`gapMinor`: under 30 m and under 2,000 m2 in `major` mode, the quest tier's mode; under 12 m and
  under 300 m2 in `all` mode). The minor ranges come last in the index and are drawn only within
  `GAP_NEAR / factor` (2,500 m / factor) of the eye when the factor is over 1. No layer is dropped.
- **Quest tier: no planar mirror.** The quest tier's water samples the sky cube, as XR's economy mode always did
  (`gpu-world.js`). This is the cheaper reflection: it removes a second mesh pass of 41-67 draws.
- **Mirror cut to the water (mirror-portal.js, flat page).** `world.waterAreas(eye)` gives the water as rectangles on
  the water plane: the London extract's water (`waterRects`, 683 rectangles from the land polygons of map.json, 20 m
  cells) plus the terrain's cells under the water level (`terrain.waterBoxes()`, `wetLevel`), within 15 km of the eye.
  `mirrorPortal` clips each rectangle to the main frustum, projects it with the mirror's matrix, and marks a 32 x 32
  grid of screen cells (each polygon's box plus a margin of 0.08 NDC in x and 0.4 in y, for the waves' offset of the
  mirror look-up: up to about 0.04 in x and 0.31 in y at night). The mirror pass then culls with the reflected frustum
  cut to the box of all marked cells (`view.cullVP`), and each mesh and each gap square must touch a marked cell
  (`view.portal.visible(sphere)`, gpu-mesh.js). With no water in view the mirror pass is skipped. In the mirror the gap's
  minor buildings are drawn only within 1 km of the reflected eye (`GAP_MIRROR`). The mirror modes `full` (no cut) and
  `off` (sky cube only) are for A/B checks, set at run time (`world.mirrorStats.mode`; the URL flag was removed on 2026-12-15, docs/compositor-20261215.md).
- **Smaller barriers (mesh-batch.js, terrain.js).** A coarse terrain patch (above the chunk level) now says which chunks
  are under it (`userData.batchCovers(key)`). When coarse items change, the batch updates the coarse chunk and only the
  changed chunks under the changed coarse patches in the same frame; other changed chunks wait for the time budget.
  A coarse item with no `batchCovers` falls back to the old rule (all changed chunks). `mergeMeshes` reads the
  position, normal and index arrays directly (no change in the result).

### Why the tile rule still holds

The rule (no parent drawn with its child) needs a parent and its children to change in the same frame. A parent
above the chunk level lies in the coarse chunk; its children lie in the chunks under it, which `batchCovers` names, and
those are updated in the same frame. A chunk that is not under any changed coarse patch holds no child of a changed
coarse patch. The Lean tile-vector test (`tests/mesh-batch.test.js`, `timeSlicedVectors`) now runs both ways:

| Variant | Result |
| --- | --- |
| covers (the new rule) | passes; 693 chunks forced in 266 barriers (1,041 with the old rule) |
| barrier off | fails: "chunk 0/0 at frame 0 holds no recent choice of the layer" |
| `batchCovers` always false | fails (same message) |
| `batchCovers` names the wrong tree | fails: "12: over 12:0.0" |

### Results: quest tier, main pass (triangles per eye)

Settled views, not the bench: a scratch script loads `#moglob` with `&tier=quest`, `?offscreen&benchscale=0.5`, the
Rendering option pinned to 0.5 (no switch to Lite), trees off, `go_to` with no glide, then waits until the drawn tiles
have not changed for 4 polls (and at least 120 s), and counts 4 frames. Index vertices / 3 = triangles. Dawn
SwiftShader, headless shell 1243, 960 x 600.

| View | before: draws, index p95, triangles | after: draws, index p95, triangles | error factor after | mirror draws before / after |
| --- | --- | --- | --- | --- |
| Aerial | 63, 1,635,846, 545K | 65, 1,714,095, 571K | 1 | 49-53 / 0 |
| East | 74, 2,083,095, 694K | 73, 1,808,952, 603K | 1.1-1.33 | 53-61 / 0 |
| Street (One Canada Square) | 64, 1,609,962, 537K | 67, 1,653,747, 551K | 1 | 45-53 / 0 |
| Greenwich | 53, 1,339,830, 447K | 57, 1,555,725, 519K | 1 | 40-41 / 0 |

An earlier pair of runs with trees on: East 2,269,287 index (756K triangles, over the guide) before, 1,981,098 (660K,
factor 2.59) after; Aerial 569K / 575K; Street 572K / 561K; Greenwich 490K / 518K. The "after" runs had more cells
resident (for example Aerial 102 drawn cells after, 59 before; the vertex cap is the same), so the totals are not a
pure before/after of the selection. At East the budget acted on the gap layer first (355K index before, 78K after)
while the cells stayed at about 530K index: the cell selection did not get visibly coarser at factor 1.33. At
Greenwich the gap layer drew more (57K before, 141K after): the minor ranges come last, so a square's two ranges are
not adjacent and the joining of runs (at most 4 draws a mesh) draws more of the gaps between them. Every view is under
750K triangles per eye after; East is near the 600K budget.

Bench draw breakdown (`scripts/draw-breakdown.mjs`, 2-3 frames per scenario only, because the machine ran at about
0.1 frames a second; docs/bench-20261214.md, section 5): main pass p95 before / after, in triangles:
moglob-street 708K / 710K, moglob-street-quest 489K / 489K, moglob-aerial 746K / 729K, moglob-aerial-quest 488K / 489K.
These runs streamed less than the settled views; they are under 750K both before and after, so they do not show
the 1.3 M of section 8 again.

### Results: the flat page's mirror

The same page, the same settled view, the mode switched at run time (`world.mirrorStats.mode`), two rounds of
portal, full, off, 4 frames each; GPU time is the time from `queue.submit` to `onSubmittedWorkDone` of the frame, in
software (seconds, because SwiftShader ran at about 0.1-0.3 frames a second under a load average of 30-40). Medians:

| View | mirror draws: full / portal | mirror index vertices: full / portal | GPU time, s: full / portal / off |
| --- | --- | --- | --- |
| Aerial | 52 / 53 | 1.92 M / 1.81 M | 12.8 / 11.2 / 8.2 |
| East | 62 / 62 | 2.37 M / 2.19 M | 12.7 / 14.7 / 8.9 |
| Street | 45 / 43 | 1.99 M / 1.80 M | 16.8 / 14.0 / 9.5 |
| Greenwich | 36 / 35 | 2.33 M / 2.08 M | 3.8 / 3.8 / 2.2 |

Per round (the same streaming state, portal measured just before full), the cut saves 1-25 % of the mirror's index
vertices (median about 5 %) and 0-8 draws. In these four views the Thames or a dock is in view across most of the
screen, so the cut keeps most chunks; it helps more where the water is a small part of the view, and it removes the
pass when no water is in view. The mirror itself costs about 35-45 % of the frame's GPU time here (off against
portal). Before this pass the mirror drew 52-54 draws and 2.3-2.8 M index vertices at Aerial and East (a separate run
of the old build). The streaming kept changing during the rounds (the main pass grew by up to 25 % between rounds), so
the vertex comparisons are within a round only, and the GPU times are noise except for "off".

### Results: barriers on a flight

`node scripts/terrain-batch-bench.mjs [covers|all]`: the real `#moglob` terrain in Node (world-base heights from a
local londat clone, geoid, relief, globe, the London hole), batch budget 2 ms, a fixed 600-frame flight (20 km east and
back, 300-3,000 m up).

| Rule | barriers in 600 frames | chunks per barrier p50 / max | barrier frame ms p50 / max | all frames ms p95 |
| --- | --- | --- | --- | --- |
| all changed chunks (before) | 11 | 5 / 7 | 4.5 / 56 | 1.5 |
| chunks under the changed patches (after) | 11 | 4 / 7 | 15.8 / 67 | 1.4 |

A barrier happens in about 2 % of the frames of this flight (11 of 600); in the page, 3 per 30 s bench run, with a
batch update of up to 37-83 ms in software. The new rule takes fewer chunks along (p50 5 to 4; the Lean test 1,041
to 693), but the times on this loaded machine (load average 30-40) do not show a gain: the barrier times of two runs
of one rule differ by more than the difference between the rules. Many barriers carry only the coarse chunk.

### Images

Quest tier, before against after, share of pixels that differ by more than 24 of 255 in any channel. The water mask
is the set of pixels where the flat page's picture changes between `?mirror=portal` and `?mirror=off`, grown by 6
pixels:

| View | all pixels | outside the water (not intended) | inside the water (the intended mirror change) |
| --- | --- | --- | --- |
| Aerial | 3.77 % | 1.66 % | 1.95 % |
| East | 4.45 % | 1.22 % | 6.92 % |
| Street | 0.00 % | 0.00 % | 0.00 % |
| Greenwich | 0.46 % | 0.01 % | 0.34 % |

Outside the water, Aerial and East are over 1 %: the differing pixels are at the far edge and in the lower right,
where the "after" run had more cells resident (102 against 59 at Aerial). Two desktop runs of one build (the old
one), about 45 minutes apart, differ by 7.6 % (Aerial), 0.1 % (Street), 69 % (East) and 79 % (Greenwich): the
light and the sky follow the world clock, so pictures taken at different times are not comparable. The flat
page, portal against full in one page: Aerial 1.76 %, East 4.15 %, Street 0.00 %, Greenwich 0.21 %. The East
difference is on land (cells changing between the two shots), and portal and off agree there; the cut is shown to be
conservative only in Node (`tests/mirror-portal.test.js`: random cameras, every water point in view lies inside the cut
frustum and passes `visible()`).

### Tests

`node --test --experimental-test-isolation=none tests/*.test.js` (Node 22, after the rebase on ba472bf1): 779 tests,
771 pass, 0 fail, 8 skipped. New:
`tests/mirror-portal.test.js` (water rectangles, a narrow channel, the portal's conservativeness, empty and full
views, terrain wet boxes, the drawn-triangle controller), a test of the minor ranges in `tests/moglob-gap.test.js`,
the budget options in `tests/governor.test.js`, and the covers variant in `tests/mesh-batch.test.js`.

### Not verified

- Nothing ran on a Quest 3 or a hardware GPU. All times are from software WebGPU on a loaded machine (load average
  30-40); only the counts are reliable.
- The stereo path was not measured: the per-eye numbers are the flat page's main pass with the quest tier.
- The bench scenarios got only 2-3 frames each, so the settled views above are the main evidence.
- The portal's conservativeness is tested in Node only, against the margin for the waves; a wave offset larger than
  the margin (a new water shader) would show missing reflections at the edge of the water.
- The controller's behaviour while flying (how fast it steps, whether the tiles change visibly when the factor moves)
  was not watched in the page; the test checks only that it converges without oscillation.
- The gap's minor ranges cost some culling when the factor is 1 (Greenwich, above).
