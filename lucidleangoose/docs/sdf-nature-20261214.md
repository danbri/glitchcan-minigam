# Evocative SDF trees in parks and woods (convergence step 7, first cut, 2026-12-14)

Step 7 of [convergence-plan-20261214.md](convergence-plan-20261214.md): "evocative" nature in `#moglob`. Real open
data says WHERE there are parks, woods and scrub; the trees in them are illustrative forms authored as signed distance
fields after Drift's broadleaf crown. Owner direction, 2026-12-14: Drift-like visuals for "forests ... glimpses of
natural beauty in urban areas", "if fast!" (target 72-90 Hz on Quest 3).

Live only after the committed `app/` is rebuilt (this commit does not rebuild it):
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial (default style, `lod`)
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&trees=0 (no trees)

Pictures (Node Dawn on Mesa lavapipe, the engine's own mesh pass; section 5):
[Greenwich Park from the north-west](img/moglob-trees-greenwich-aerial-20261214.jpg),
[a lawn edge in Greenwich Park](img/moglob-trees-greenwich-walk-20261214.jpg) (and the
[same view with `blob`](img/moglob-trees-greenwich-walk-blob-20261214.jpg)),
[Mudchute and Island Gardens](img/moglob-trees-mudchute-20261214.jpg).

## 1. Data and licences

| Input | Where | Licence | Used |
| --- | --- | --- | --- |
| OSM green areas, Greater London extract (download.openstreetmap.fr, data as of 2026-10-01) | danbri/londat `cwplans/docklands/data/trees.json`, field `greens`, rows with `source: "osm"` (built by londat `cwplans/tools/build-trees.mjs`) | ODbL 1.0, © OpenStreetMap contributors | `public/moglob/greens.json` (2,242 rings, 331 kB, 119 kB gzipped) by `scripts/build-greens.mjs` |

- Kinds kept: `natural=wood` (205 rings, 60.4 ha), `landuse=forest` (22, 9.0 ha), `natural=scrub` (91, 6.7 ha),
  `leisure=park` (328, 377.7 ha), `landuse=grass` (1,596, 108.1 ha); areas are sums of rings less holes, so nested
  rings count twice. Kept per ring: kind, OSM id, outer ring and holes
  in the Docklands model frame (decimetres). Nothing else.
- Coverage: the Docklands model box only (the rings reach x -5,150..2,350 m, z -2,000..3,600 m in the model frame). Outside it there is no green-area data in this repository yet: no trees there.
- Not used: the tree inventories in the same londat file (GLA London Public Realm Trees, TPO trees, OSM
  `natural=tree`, Forest Research TOW), OS Open Greenspace and the TOW woodland rings. They are open (OGL v3.0 or ODbL),
  but the task was placement from OSM polygons, and point inventories are a separate decision. The Bristol trees
  dataset is not read anywhere in this work.
- Credit: the `#moglob` credit line adds "Trees: illustrative forms in OSM parks and woods, © OpenStreetMap
  contributors (ODbL 1.0)." `greens.json` carries its own `credit`, `source.licence` and the SHA-256 of the input.
  `greens.json` is a derivative database of OSM (ODbL share-alike applies to it).
- First places, found in the data by position (no names in the input; check the ways on openstreetmap.org):

| Place | OSM way | Area | Trees placed (ring itself) |
| --- | --- | --- | --- |
| Greenwich Park | https://www.openstreetmap.org/way/4483968 | 74.8 ha | 1,202 (plus the wood rings inside it) |
| Mudchute Park | https://www.openstreetmap.org/way/21365057 | 9.3 ha | 223 |
| Island Gardens | https://www.openstreetmap.org/way/4358991 | 1.3 ha | 29 |

## 2. Placement (`src/worlds/moglob-greens.js`)

One jittered lattice per kind in frame metres; a hash of the lattice cell decides jitter, keep, form, height, yaw and
tone, so the same data always give the same trees. Rules (`PLANTING`):

| Kind | Lattice | Kept | Forms | Height |
| --- | --- | --- | --- | --- |
| natural=wood | 6.5 m | 0.9 | wood-a, wood-b, broad-b, conifer | 11-21 m |
| landuse=forest | 6 m | 0.9 | conifer, wood-a, wood-b | 12-22 m |
| natural=scrub | 3.6 m | 0.75 | shrub-a, shrub-b | 1.2-3.2 m |
| leisure=park | 13 m | 0.75, then groves: a 70 m value noise over 0.48, or within 14 m of the edge | broad-a, broad-b, wood-a, conifer | 9-21 m |
| landuse=grass | 20 m | 0.22 | broad-a, broad-b | 6-13 m |

Priority is the table order: a point in a ring of a higher kind (a wood inside a park) is left to that kind; holes are
respected. Result on the whole box: 29,396 trees (wood 12,781, park 10,045, scrub 3,907, forest 2,268, grass 395),
placed in about 150 ms. Heights come from `groundAt` (the terrain of [terrain-20261214.md](terrain-20261214.md), or
the London world's 3.8 m inside its extract), read lazily, nearest first, at most 3,000 reads an update, and again
after a terrain change; each tree sinks 0.15 m.

## 3. Rendering: what was built

The Dreams lesson ([convergence plan, 3a](convergence-plan-20261214.md)): author as SDF, display a bake.

1. **Forms as SDFs** (`src/worlds/nature-forms.js`). Broadleaf: Drift's `treesSDF` species 0 ported from
   `src/expedition/scene.wgsl` (three smoothly joined ellipsoids, a sine lump term, two octaves of leaf-clump noise
   near the skin, a trunk). Woodland (taller, narrower), a conifer (four overlapping cone tiers) and a shrub (four
   blobs) were added. Seven forms: broad-a, broad-b, wood-a, wood-b, conifer, shrub-a, shrub-b.
2. **Bake** (`src/engine/sdf-mesh.js`): surface nets on a grid, one vertex per crossed cell from the Lean-generated edge
   table (`bake-plan.js`, as the splat bake), one quad per crossed edge, normals from the field gradient, vertex colour
   from a three-colour leaf palette by height and facing, times an occlusion term sampled from the field. Closed and
   outward-facing (tested on a sphere: F = 2V - 4, error under 0.1 cell).
3. **Levels.** The same field at 32, 14 and 6 cells, with less noise at the coarser levels (a low-pass of the form);
   coarse levels thicken the trunk and dilate the form by part of a cell so thin parts survive. A fourth, far level is
   a 26-vertex ellipsoid fitted to the coarse bake's crown, because surface nets under about 6 cells lose whole forms
   (wood-a at 3 cells gave 0 triangles). Vertices / triangles:

| Form | L0 (< 40 m) | L1 (< 140 m) | L2 (< 600 m) | L3 proxy (< 1,800 m) |
| --- | --- | --- | --- | --- |
| broad-a | 2,451 / 4,932 | 426 / 842 | 105 / 200 | 26 / 48 |
| broad-b | 2,164 / 4,380 | 362 / 718 | 97 / 184 | 26 / 48 |
| wood-a | 1,156 / 2,348 | 198 / 390 | 68 / 126 | 26 / 48 |
| wood-b | 1,299 / 2,630 | 232 / 458 | 76 / 142 | 26 / 48 |
| conifer | 1,081 / 2,180 | 200 / 402 | 49 / 80 | 26 / 48 |
| shrub-a | 611 / 1,220 | 108 / 212 | 28 / 42 | 26 / 48 |
| shrub-b | 588 / 1,172 | 90 / 176 | 28 / 42 | 26 / 48 |

   All 28 bakes take 130-400 ms at world load (main thread, measured in Node and in the page).
4. **Drawing** (`src/worlds/moglob-trees.js`): one `InstancedMesh` per form and level (`MeshStandardMaterial` with
   vertex colours, so `gpu-mesh.js` shades it as kind 0 with the scene's sun and sky); instance colour gives each tree a
   tint (1 in 10 golden, 1 in 20 cool dark green). No change to any renderer file.
5. **Selection per update** (only when the eye moves more than 3 m, or 2 % of its height, or turns 3.4 degrees, or the
   cap or the ground changed): trees in 200 m chunks; chunks and trees outside the four side planes of the view are
   skipped (trees within 30 m always count, and the test has a 30 m margin; the planes do not depend on the depth convention); trees sorted by distance; each gets
   the level its distance asks for, is demoted while the cap does not allow it, and is dropped when no level fits.
6. **Far chunks** (style `lod`): chunks wholly past 600 m are drawn as one merged mesh each (the far proxies of their
   trees, transformed on the CPU, rebuilt after a ground change, at most six built an update, freed when far away).
7. **Far thinning**: past 600 m only trees with a hash under 0.4 are drawn, 1/sqrt(0.4) = 1.58 times wider, so the
   canopy covers about the same ground with 40 % of the trees.
8. **Budget** (`vertex-budget.js` pool `trees`, or the memory governor's `geometry` pool when the governor is there):
   the cap is half of the layer's share (reserved) up to the whole share while the other pools leave 5 % of the cap
   free. Share 0.12 (0.08 lite or on Quest and phone tiers); with `?budget=1500000` that is 90,000 to 180,000 drawn
   vertices. The trees report drawn vertices (instances times bake vertices), not resident vertices: the resident
   templates are 11,599 vertices in all. Instance cap 24,000 (6,000 lite).

Options (route hash, for measurement): `?trees=0`, `?treeshare=<0..1>`, `?treefar=<m>` (default 1,800; 1,000 lite).
`?treestyle` was removed on 2026-12-15 (no look flags, docs/convergence-plan-20261214.md section 3c); the styles are
now an argument of `treeOptions` for `scripts/trees-dawn.mjs` only. Styles: `lod` (default, as above), `instanced` (far proxies as instances, no merged
chunks), `blob` (far proxy at every distance: the fewest vertices), `fine` (L0 at every distance: a ceiling).

### Not built, and why

- **Raymarching the tree SDFs per pixel** (Drift's way): it needs a new WGSL pass inside the renderer files
  (`gpu-*.js`, `wgsl.js`, `field-*.js`), which another agent was changing at the same time (floating origin and
  reversed-Z). It is also the costliest option for VR. A bounded raymarch with tight per-tree bounds stays a candidate
  for the nearest few trees, where the baked L0 shows facets.
- **Splats or points** (Dreams' display form): the splat pass sorts per frame; 30,000 trees of a few hundred splats each
  would need their own budget. Not tried.
- **Billboard impostors**: not tried. The far proxy plus far thinning was tried first because it needs no textures and
  no new shader kind.

## 4. Measurements

GPU time from `src/engine/gpu-timing.js` (`frameTiming`, timestamp queries around one render pass of
`gpu-mesh.js`). Headless Chromium here gives WebGPU on SwiftShader only (the adapter stayed SwiftShader with
`VK_ICD_FILENAMES` set to lavapipe, with `--use-vulkan=native`, with `CHROMIUM_WEBGL_RENDERER=lavapipe` and with the
default arguments removed; the Vulkan loader does find llvmpipe, Dawn in Chromium does not offer it), and
`#moglob` then fails with "A valid external Instance reference no longer exists." (as in
[webmcp-20261214.md](webmcp-20261214.md)). So the measurements use **Node Dawn on Mesa lavapipe**
(`scripts/trees-dawn.mjs`, adapter `mesa / software / llvmpipe`, timestamps available): the real
terrain (local world-base tiles), the real Moglob cells (local moglob-1.1, streamed until settled: 1.35 M cell vertices,
73,260 terrain vertices) and the trees, drawn by the engine's mesh pass at 960 x 600, three passes interleaved per
frame (all, without trees, trees alone), 20 frames each. Run:
`VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json DAWN=<path>/node_modules/webgpu/index.js node scripts/trees-dawn.mjs --view greenwich --jpg`
(`npm i webgpu` in a scratch folder gives Node Dawn). Not in these passes: the London world (its facades, ground and
water), sky, SDF fields, splats, water.

On lavapipe the absolute numbers mean little (and this machine ran other agents' jobs: medians of the same scene moved
by 2x between runs). The table gives **paired ratios**: per frame, (all) / (without trees) and (trees alone) /
(without trees), median over 20 frames. Last run of 2026-12-14, default share 0.12 (cap 90,000 vertices, the
reserve, because the cells filled the budget):

| View | Style | Trees drawn (instances + merged) | Tree vertices | Tree triangles | Draws | All / without | Trees alone / without |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Greenwich Park, aerial 900 m | lod | 681 + 2,137 in 27 chunks | 73,268 | 132,240 | 32 | 1.56 | 0.52 |
| | instanced | 2,734 | 71,084 | 131,232 | 7 | 1.40 | 0.57 |
| | blob | 2,734 | 71,084 | 131,232 | 7 | 1.49 | 0.66 |
| | fine | 43 (6,806 dropped) | 89,999 | 181,528 | 5 | 1.14 | 0.12 |
| Greenwich Park, lawn edge, camera 50 m from its target, pitch 3 degrees | lod | 377 (357 at L1) | 89,976 | 177,908 | 10 | 1.37 | 0.34 |
| | instanced | 377 | 89,976 | 177,908 | 10 | 1.37 | 0.32 |
| | blob | 1,486 | 38,636 | 71,328 | 5 | 1.27 | 0.24 |
| | fine | 61 | 90,000 | 182,056 | 9 | 1.19 | 0.22 |
| Mudchute, aerial 700 m | lod | 1,242 + 614 in 36 chunks | 78,523 | 140,576 | 46 | 2.25 | 1.56 |
| | instanced | 1,420 | 67,187 | 121,952 | 12 | 2.17 | 1.35 |
| | blob | 1,420 | 36,920 | 68,160 | 7 | 2.24 | 1.20 |
| | fine | 81 | 89,982 | 182,078 | 8 | 1.43 | 0.46 |

The terrain and cells in the same frames: 1.17 M (Greenwich), 1.37 M (lawn edge) and 0.67 M (Mudchute) triangles in
meshes that meet the view frustum (an upper bound: `gpu-mesh.js` culls whole meshes, not triangles). Mudchute's rest is
small because the London extract (where the London world would draw) is empty in this test. Absolute medians, for the
record (lavapipe, ms, all / without / trees alone): Greenwich `lod` 100.5 / 65.9 / 33.4; lawn edge `lod` 273.7 / 210.3 /
70.1; Mudchute `lod` 76.7 / 28.8 / 47.9.

Other costs: selection update 2-35 ms in Node when it runs (only after a move or turn past the
thresholds); placement 150 ms once; bakes 130-400 ms once; chunk builds at most six an update.

What the measurements say:
- Tree triangles cost several times more on lavapipe than the cells' and terrain's (Greenwich: 132,000 tree
  triangles = 0.52 of a pass with 1.17 M other triangles in view). Likely causes: many small triangles and crown
  overdraw. Merging the far trees into chunk meshes (`lod` vs `instanced`) did not change the cost here: on lavapipe the
  per-instance work is not what costs.
- Far thinning and the smaller share (0.20 to 0.12, far 2,400 to 1,800 m) cut the Greenwich aerial tree cost from
  about the cost of the whole rest of the pass (earlier runs, same view) to about half of it.
- `fine` is cheapest per pass only because the cap lets it draw 43-81 trees: it shows what L0 everywhere would cost per
  tree (about 2,000 vertices), not a usable style.

## 5. The speed condition

Not decided by these numbers: the plan's condition is frame time on a real Quest 3 at 72 Hz (13.9 ms for both eyes),
and nothing here ran on one. On this container's software GPU the tree layer adds 0.4-1.2 times the terrain-and-cells
mesh pass at the default settings, so the trees are not "free"; on lavapipe the mesh pass alone is far over any frame
budget. What is in place for the headset decision:
- a hard cap from the shared vertex budget (90,000-180,000 drawn vertices desktop; 60,000-120,000 on the Quest and phone
  tiers, with far 1,000 m), an instance cap, and `?trees=0`;
- the cost moves with `?treeshare=` and `?treefar=`, and the GPU timing report ("Copy performance report")
  shows the scene pass with and without trees when the owner opens the two URLs at the top;
- suggested Quest test: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?gputime=split#moglob?view=aerial
  and the same with `&trees=0`, after an `app/` rebuild; compare the GPU pass times in the performance report.

## 6. Tests

`node --test --experimental-test-isolation=none tests/moglob-trees.test.js` (Node 22): 9 tests, all pass:
surface nets (closed, outward, accurate); every form at every level (on the ground, near its height, fewer vertices at
coarser levels, proxy 26 vertices); the greens file (kinds, licence, credit, the three places and Greenwich Park's area);
placement from polygons (inside, deterministic, wood density, park groves, wood over park priority, holes, forms by
kind); placement on the real data; LOD selection (levels by distance, styles, far limit, chunks agree with the flat
scan); far thinning; the cap (never over, nearest first, demote then drop, instance cap, frustum); the layer with the
shared budget (share, reserve, giving way to other pools, standing on `groundAt`, merged far chunks, `instanced` style
against `lod`, options, dispose).

The whole suite (`tests/*.test.js`): 565 tests, 555 pass, 2 fail, 8 skipped. The two failures are in
`tests/webmcp-world.test.js` (list_worlds/get_view/describe_view and set_time), from another agent's uncommitted change
to `src/engine/webmcp-world.js` at the time of the run; they do not touch the trees.

In the page (vite build in a scratch folder, headless Chromium, SwiftShader): the world loaded, the tree layer was
created and updated (`world.moglob.trees.stats()`: 1,487 trees drawn at the Greenwich aerial view, 6 draws), no page
error from the trees; the picture was the SwiftShader failure above, so no page capture shows the trees.

## 7. Not verified

- Any frame time on real hardware; the Quest 3; whether the trees pass the speed condition.
- The look in the app with the London world's sky, lights and ground (the captures use the mesh pass with default
  lights and no sky); the trees inside the London extract stand on its 3.8 m ground there.
- Trees inside the London extract can stand on quays, paths or buildings inside a park ring (no exclusion by building
  footprints or paths yet), and next to the London world's own illustrative plane trees in its parks (both are drawn).
- XR: the frustum test uses the camera the stream update gets; if the headset looks outside it, trees past 30 m can be
  missing until the next update.
- The three place names are inferred from position and area (the input has no names).
- Remote loading of `greens.json` from GitHub Pages (local copies only here).
