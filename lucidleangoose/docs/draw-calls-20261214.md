# Draw calls in #moglob (2026-12-14)

Goal: `#moglob` under 100 draw calls per eye and inside the triangle guide (750K per eye) on the quest tier, with no
visible loss at street level, and fewer draws on desktop too. The Quest numbers come from Meta's IWSDK skill (draw
calls under 100-120 on Quest 3, "fewer than 100" in its performance-tips.md; triangles under 750K per eye): see the
`quest-webxr` skill, section 2 ([skills/quest-webxr/SKILL.md](../skills/quest-webxr/SKILL.md)).

Baseline: [bench/2026-12-14-7fd58dd3.md](../bench/2026-12-14-7fd58dd3.md): `#moglob` drew 149-217 draws a frame
(median) and 2.4-3.2 million vertices on the flat page.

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
