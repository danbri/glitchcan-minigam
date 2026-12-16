# Performance audit: the frame census, budgets per tier, the gate (2026-12-15 to 2026-12-16)

The owner asked: "How is graphics rendering performance? We are slipping into adding more and more but i hope
foundations are sound". Order of the project: performance first, then beauty, then ease of use. Target: 72-90 Hz
on a Quest 3, smooth on phones.

**Nothing in this document ran on a Quest or a phone.** All numbers come from headless Chromium with WebGPU on
Dawn's SwiftShader adapter, on a shared 4-core VM (load average 10-80 during the runs, with about ten other headless
browsers). So:

- **Counts are exact and device-independent**: passes, pass sizes, draws, triangles, full-screen draws, field
  fragments and march steps, uploads, readbacks, live GPU bytes, governor pools, JS heap. A Quest draws the same
  draws and the same triangles for the same view. These are what the budgets and the gate check.
- **Times are software and relative only**: CPU ms per system (CDP sampling profiler) and JS KB allocated per frame
  (CDP heap sampling). Use them to rank systems in one run, never as a device time.

Raw results: [docs/perf-census-20261216/](perf-census-20261216/) (JSON with every pass, upload and profile; a table
per run).

## 1. The tool: `npm run perf:census` and `npm run perf:gate`

`scripts/bench.mjs --census` (helper `scripts/bench-census.mjs`) extends the existing bench; it is not a second
bench. It builds the app with source maps, opens each census scenario (`census` in `src/bench/scenarios.json`) at
`?offscreen&tier=<quest|phone|desktop>` at 480 x 300 CSS px with Rendering 0.5, and:

1. wraps the WebGPU prototypes in an init script: every render and compute pass (label, size, format, draws,
   triangles, full-screen triangles and their scissor area), `writeBuffer`/`writeTexture` bytes by buffer, submits,
   `mapAsync` readbacks, and the live bytes of every texture and buffer (create minus destroy);
2. calls `lucidGoose.bench.census()` in the page (`src/bench/runner.js`): the field march counters of one frame
   (fragments invoked, hidden, missed, hit, steps, steps x shapes), field characters, Lucid field meshes, meshes and
   visible meshes, layers, the governor's pools and drawn-triangle controller, half-resolution fields on or off;
3. runs the CDP CPU profiler (250 us) and heap sampling (16 KB) over 4 frames and maps every sample through the
   source maps to `src/...` files, grouped into systems (world, crowd, traffic, physics, minds, contact, characters,
   streaming, mesh layers, field upload, compositor, three.js).

Options: `--only a,b`, `--tiers quest,phone`, `--no-profile`, `--settle-cap <s>`, `--verbose`, `--tag`, `--dist`.
Output: `bench/<date>-<commit>-census[-tag].json` and `.md`, written after every scenario.

`npm run perf:gate` is `--gate`: the gate scenarios at the quest tier, no profiles. It fails (exit 1) when a count is
over its budget in `src/engine/budgets.js` and not under a recorded ceiling in `KNOWN_OVER` (a known excess may not
grow), or when a field scene at the quest or phone tier does not have half-resolution fields. One scenario takes
5-25 minutes on this VM; the whole gate about one to two hours. It is not part of `node --test`.

## 2. Budgets per tier: `src/engine/budgets.js`

One file. The governor (`governor.js`: the quest tier's memory total and drawn-triangle budget) and the bench
(`--census`, `--gate`) read it; `gpu-world.js` reads `planarMirror`. Sources: [docs] Meta's Quest guide (quest-webxr
skill, section 2), [measured] this census, [estimate] a judgement to replace with a device report.

| per view and frame | quest (one eye) | phone | desktop | source |
| --- | --- | --- | --- | --- |
| rate, frame time | 90 Hz, 11.1 ms | 60 Hz, 16.7 ms | 60 Hz, 16.7 ms | docs |
| main-thread JS | 5 ms | 8 ms | 8 ms | estimate |
| draws (all passes) | 120 | 200 | 1000 | docs (Quest), estimate |
| triangles (all passes) | 750K | 750K | 4M | docs (Quest), estimate |
| governor drawn triangles (p90, main pass) | 600K | - | - | measured |
| render passes | 8 | 8 | 14 | estimate |
| pixel passes (pass area / view area) | 5 | 5 | 12 | estimate |
| full-screen draw area / view area | 6 | 6 | 16 | estimate |
| shadow map texels | 1 M | 1 M | 4 M | gpu-shadow.js sizes |
| field fragments / view px | 1.5 | 1.5 | 4 | measured |
| field march steps / view px | 12 | 12 | 60 | measured |
| steps x shapes / view px | 150 | 150 | 800 | measured |
| uploads per frame | 512 KB | 512 KB | 2 MB | estimate |
| readbacks per frame | 2 | 2 | 3 | estimate |
| governor pools | 320 MB | 300 MB | 700 MB | governor doc |
| GPU texture memory | 256 MB | 256 MB | 1 GB | docs (Quest) |
| JS heap | 400 MB | 400 MB | 800 MB | estimate |
| planar water mirror | no | no | yes | measured (section 4.1) |


## 3. The census table (quest tier, software renderer, 480 x 300 view)

Counts per frame, median of 4 frames. Draws and triangles are summed over all passes (main pass in brackets).
"Fields" are the SDF region fields (field-gpu.js batches): fragments, march steps and steps x shapes per view pixel.
Uploads are `writeBuffer` + `writeTexture` bytes. GPU memory is the live bytes of every texture and buffer. CPU and
allocation columns are software samples over 4 frames (relative only).

| scenario (route) | passes | pixel passes | draws | triangles | fields: batches, frag/px, steps/px, evals/px | upload KB | GPU tex / buf MB | heap MB | CPU named systems ms* | JS alloc KB/frame* |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street (`#moglob`, Crumble's street, crowd, traffic) | 6 | 3.56 | 66-67 (48-50) | 686-690K (642-651K) | 4, 0.13, 0.68, 2.8 | **1260-1976** | 70.9 / 54 | 125-132 | 473 | 6799 |
| moglob-aerial (One Canada Square, 700 m) | 6 | 3.56 | 72 (52) | 585K (546K) | 2, 0, 0, 0 | 342 | 70.9 / 51 | 141 | 662 | 8688 |
| fox-fight (Ken Wood, range 7 m) | 7 | 3.56 + shadow 1 M | 76 (40) | 487K (346K) | 4, 0.01, 0.04, 0.34 | **967** | 72.3 / 64 | 152 | 360 | 9011 |
| crumble-close (`#crumble`) | 6 | 3.56 | 48 (25) | 456K (451K) | 8, 0.21, 0.94, 3.7 | 377 | 67 / 29 | 43 | 108 | 1711 |
| titan-market-day | 6 | 3.56 | 69 (55) | 599K (579K) | 3, 0.02, 0.07, 0.11 | 156 | 18.5 / 21 | 74 | 48 | 2042 |
| titan-market-night | 6 | 3.56 | 70 (55) | 599K (579K) | 3, 0.02, 0.07, 0.11 | 158 | 18.5 / 21 | 74 | 101 | 3047 |
| titan-room (`cold_tap`) | 6 | 3.56 | 77 (65) | 445K (438K) | 3, 0.76, 1.67, 3.7 | 149 | 18.3 / 22 | 73 | 73 | 1414 |
| rooftop-stand (patrol doc link) | 6 | 3.56 | 71 (57) | 613K (569K) | 3, 0.01, 0.04, 0.38 | **1014** | 70.9 / 60 | 159 | - | - |
| loris (`#loris`, 4 lorises) | 6 | 3.56 | 9 (4) | 317 (312) | 4, 0.53, 4.66, 35.3 | 9 | 14.3 / 0.8 | 18 | 32 | 1517 |

**Streaming changes the counts.** The first runs counted while tiles still streamed (settle capped by time): Docklands
governor pools 17 MB and cw-street 690K triangles. The census now waits until the live GPU buffers and the drawn
triangles are still (three samples within 2%, `quiet_s` in the JSON). Fully streamed (37 MB of pools, 61-84 s after
the settle frames): cw-street 75 draws, **786K triangles**, 861 KB uploads; moglob-aerial 88 draws, 600K, 762 KB;
rooftop stand 608K, 798 KB. The table above keeps the earlier rows; the gate uses the quiet counts.

Every view: 1 compute-only frame of 3-11 compute passes (fleets, field residency), 1 readback (`?offscreen` only;
a device has none), half-resolution fields on, 5 full-screen draws (sky, depth-to-half, compositor) for 3.31 view
areas, no Lucid field mesh visible. The pass list is the same everywhere: scene pass at full size; depth to half
size; fields at half size; the transparent and finish pass at full size; the finish at a quarter (bloom) and full.
The fox fight adds the sun's 1024 x 1024 shadow map (13 draws, 74K triangles).

Phone tier (`?tier=phone`, before the mirror fix, commit 7937b9e1 build): cw-street 7 passes, 108 draws, **1.18M
triangles**, **4232 KB** uploads; moglob-aerial 124 draws, **1.05M triangles**, 510 KB; loris 9 draws, 317
triangles, fields 0.53 frag/px, 4.66 steps/px, 35 evals/px. After the mirror fix (build of 378995fc): cw-street
6 passes, 73 draws, 794K triangles (main 713K), uploads 5.4 MB while tiles still streamed; moglob-aerial 84 draws,
626K triangles. After the phone drawn budget (3cae7957): cw-street 75 draws, 740K triangles (main 696K).

## 4. Findings

### 4.1 Over budget, by feature and tier

| feature | tier | count | budget | status |
| --- | --- | --- | --- | --- |
| planar water mirror (gpu-world.js) | phone | +44 draws, +574K triangles (cw-street 1.18M, aerial 1.05M a frame) | 750K | **fixed** (section 5) |
| merged street batches: visible instances re-packed and re-uploaded on every eye move (gpu-mesh.js `instances`, `cullInstances`) | quest, phone | 432 KB + 2 x 141 KB a frame of the cw-street uploads (1.26-1.98 MB); rooftop stand 1.0 MB | 512 KB | known, ceiling in `KNOWN_OVER` |
| fox coats: about 8,000 fur Gaussians rebuilt in JS and uploaded every frame (spar-coat.js, gpu-splats.js) | quest | 967 KB uploads, 2.5 MB JS allocated a frame in spar-coat.js | 512 KB, 256 KB | known, ceiling |
| drawn triangles in Docklands street views, no drawn budget | phone | 794K after the mirror fix | 750K | **fixed** (section 5): 740K |
| drawn triangles in the Docklands street view, fully streamed | quest | **786K** (main 741K) with the governor's drawn scale at its limit (6); layers it does not scale, in view: characters up to 234K, buildings 164K, wharfDetail 144K, gap 119K | 750K | **over**; known, ceiling 850K |
| JS allocation (all Docklands views) | all | 6.8-9.0 MB a frame | 256 KB (reported, not gated) | over; GC 0.1-1.5 s per 4 software frames |

At the quest tier no scenario is over the draw (120), pass (8), pixel-pass (5), field-step (12/px) or memory
budgets; only the fully streamed street view passes 750K triangles. The SDF fields are cheap everywhere in this set: at most 1.67 steps per view pixel (titan-room)
and 4.66 in `#loris` at the phone tier, against a budget of 12.

### 4.2 Foundations

- **Half-resolution fields are on** at the quest and phone tiers in every census view (`half_fields` true; the
  gate fails a field view without them). The field pass is 240 x 150 for a 480 x 300 view in every pass list.
- **The governor enforces two things, and only in two places.** Memory: only streamed pools register (Docklands
  17-27 MB, Titan 5 MB, of 320 MB); textures (scene targets, finish chain, shadow maps, sky cube) are not in any pool,
  so the census's live GPU bytes (67-72 MB in Docklands) are the better number. Triangles: the drawn controller
  works in `#moglob` (scale 1.46 in cw-street, 1.61 on the rooftop: the main pass stays at 642-651K). In Titan the
  controller moves (market: scale 1.1, 603K drawn) but **nothing reads its scale**: `titan-city-stream.js` uses
  `sseScale` only, so Titan does not answer the triangle budget. Today Titan is at 599K, under 750K; a denser district
  would pass the budget with nobody noticing (the gate would).
- **Governor vertex cap**: Titan reports 670-695K vertices against `vertex_cap` 400K with pressure "ok": the cap is
  not enforced.
- **The planar mirror re-renders every frame on desktop.** Its reuse interval (`age < interval` in gpu-world.js)
  needs `world.revision` unchanged, and traffic and the crowd bump the revision every frame. Not changed: it would
  change desktop looks.
- **Full-screen Lucid field meshes.** `gpu-lucid.js` draws every visible Lucid field mesh (`createLucid`,
  `createSDF`: the Titan shuttles, harbor.json, artwork) as a full-screen triangle at full resolution with a box
  test in the fragment shader, no frustum cull, no scissor and no half resolution. No census view had one visible
  (the drift route had none in view in 10 minutes either), so no count shows the cost yet. The census now counts
  full-screen draws and their area (`screen_px`, budget 6 view areas at quest), so one more visible shuttle costs
  +1 and the gate shows it. A cull and scissor to the box's screen rectangle was written and backed out: with no
  view that draws one, no count could show the gain (section 7, item 5). Also: `gpu-lucid.js` writes its uniform
  with `queue.writeBuffer` during encoding, so the same mesh drawn twice in one submit (two eyes in one command
  buffer, a mirror) gets the last values in both draws.
- **Hidden work.** Layers have no hidden objects in the census views (every `world.layers` entry visible). At 700 m
  (moglob-aerial) the characters still cost 39 ms* (Crumble's anatomy steps at full rate when he is a few pixels)
  and traffic 22 ms*, against 42 and 10 at street level: the character systems have no distance gate.
- **Per-frame allocation.** The top allocators (sampled): gpu-mesh.js per-draw closures and queue objects (1.1-1.6
  MB), moglob-compact.js tile decoding while streaming (1.0-2.3 MB), mesh-batch.js (0.4 MB), mirror-portal.js and
  `waterAreas` (0.3-0.7 MB, only where the mirror runs), the anatomy (0.4-0.6 MB in Docklands, 2.5 MB in `#loris`
  before the fix), spar-coat.js (2.5 MB in the fox fight).
- **Duplicated work.** `scene.updateMatrixWorld(true)` runs in gpu-world.js `prepare` and again at the top of every
  gpu-mesh.js `draw` (shadow, mirror, opaque, transparent): 3-5 full traversals a frame. The profile puts
  `updateMatrixWorld` at 7-23 ms* of 360-660 ms*: small, not changed.
- **CPU.** Docklands views cost 5-10 times the Titan views in named JS (360-660 ms* against 48-101 ms* over 4 software
  frames): three.js scene work, GLTF parsing of streamed tiles, the world and player loop, the mesh layers. On a
  Quest the main-thread budget is about 5 ms; Docklands is the CPU risk, not the GPU.

## 5. What was fixed

| commit | change | before | after |
| --- | --- | --- | --- |
| 7937b9e1 | anatomy step allocates no arrays per substep (anatomy.js; minimal, owned by the tetrapod and whole-body work) | `#loris` 293 KB a step in Node; 2.06 MB of the 2.4 MB a frame in the page | 184 KB a step; in the page (quest) 2403 -> 1517 KB a frame, characters 2096 -> 1289 KB; trajectories bit-identical (SHA-256 of 600 steps unchanged) |
| 29125097 | no planar water mirror on the phone tiers (`budgets.js` `planarMirror`, as the Quest already had) | phone cw-street 7 passes, 108 draws, 1.18M triangles; aerial 124 draws, 1.05M | 6 passes, 73 draws, 794K; aerial 84 draws, 626K |
| 3cae7957 | phone tiers keep the governor's drawn-triangle budget (600K, as the Quest; governor.js TIERS from budgets.js) | phone cw-street 794K triangles, no drawn budget | 740K (main 696K), controller at scale 2.23 and still stepping |
| 3407b7bc, 2129deeb, 03359626, later | the census and the gate, `budgets.js` read by the governor and the bench | no budgets file, no gate | section 1 and 2 |

Desktop looks did not change: the mirror rule keeps `planarMirror: true` on desktop, and the anatomy change is
bit-identical.

## 6. What needs a real device

- Every time: GPU ms per pass, the 72/90 Hz question, thermal throttling. Use `?bench=headset` and Settings,
  **Copy performance report** (docs/quest-profiling-20261214.md); the owner's Quest report is still pending.
- Whether 5 full-screen passes and 3.56 pixel passes fit Adreno's tile bandwidth at 1100 x 1100 per eye.
- The cost of the instance re-upload (1-2 MB a frame) on a unified-memory device: likely small in bandwidth, but
  `writeBuffer` copies through a staging buffer each time.
- CPU: the Docklands JS on a Quest's cores (5 ms budget). The software profile only ranks the systems.
- Memory: the census's live GPU bytes (up to 72 MB textures, 64 MB buffers) are exact; the browser's own overhead
  is not.

## 7. Ranked plan

1. **Docklands street triangles** (the one hard budget over at quest): bring the layers outside the drawn
   controller under it: the characters' mesh tiers (up to 234K in view), the hand-built wharf detail and buildings
   (144K + 164K) and the gap layer (119K); check that `wharfDetail`/`buildings` and the streamed cells do not draw the
   same Canary Wharf blocks twice.
2. **Docklands CPU** (highest risk at 5 ms): cut per-draw closures and queue objects in gpu-mesh.js `draw`, call
   `updateMatrixWorld` once per frame, gate the character systems by distance (Crumble's anatomy at 700 m).
3. **Street batch uploads**: keep the culled instance set across small eye moves (a frustum with a margin, re-pack
   only when an instance leaves it), or cull on the GPU (indirect draws). Target under 512 KB in cw-street.
4. **Titan triangle budget**: multiply `titan-city-stream.js`'s screen-space error by the governor's `drawScale` (as
   terrain.js and moglob-cells.js do); it changes nothing until a view passes 600K.
5. **Lucid field meshes**: before a view with shuttles goes to the headset, cull them by box and scissor them to
   their screen rectangle (or move them into the region-field batches at half resolution); show the counts with a
   census scenario that has one in view.
6. **Fox fur**: upload only the changed fur, or animate it on the GPU (the 967 KB and 2.5 MB a frame).
7. **The governor's texture accounting**: register the scene targets, finish chain and shadow maps, so the 256 MB
   texture budget is enforced, not only measured.
8. **Desktop mirror interval**: do not let crowd and traffic revisions defeat the mirror's reuse (desktop only; a
   looks change to agree with the owner).

## 8. The gate run of 2026-12-16 (build 0c4c90e4, quiet counts)

`npm run perf:gate` passed: 9 scenarios at the quest tier, 0 failures, about 30 minutes at load average 8. Raw:
[docs/perf-census-20261216/2026-12-16-0c4c90e4-gate.md](perf-census-20261216/2026-12-16-0c4c90e4-gate.md).

| scenario | draws (main) | triangles (main) | field steps/px | upload KB | GPU tex/buf MB | heap MB | over (all known) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| cw-street | 74 (55) | 783K (738K) | 1.05 | 855 | 70.9 / 72.7 | 184 | triangles, uploads |
| moglob-aerial | 88 (66) | 600K (557K) | 0 | 762 | 71.2 / 76.9 | 200 | uploads |
| fox-fight | 76 (53) | 414K (348K) | 0.04 | 1001 | 72.3 / 67.8 | 155 | uploads |
| crumble-close | 50 (27) | 477K (472K) | 0.71 | 364 | 67 / 29 | 47 | - |
| titan-market-day | 70 (55) | 631K (611K) | 0.08 | 166 | 18.5 / 20.8 | 75 | - |
| titan-market-night | 71 (55) | 632K (611K) | 0.08 | 168 | 18.5 / 20.8 | 75 | - |
| titan-room | 79 (65) | 473K (466K) | 1.6 | 154 | 18.3 / 22.5 | 76 | - |
| loris | 9 (4) | 317 | 4.67 | 9 | 14.3 / 0.8 | 19 | - |
| rooftop-stand | 78 (64) | 618K (574K) | 0.03 | 798 | 70.9 / 61.5 | 168 | uploads |

Every view: 6 passes, 3.56 pixel passes, 5 full-screen draws (3.31 view areas), half-resolution fields on. Titan's
market drew 631K: over the governor's 600K, which Titan's stream does not read (plan item 4).

## 9. Running it

```
cd lucidleangoose
npm run perf:census -- --only cw-street,loris --tiers quest,phone   # the table, with profiles
npm run perf:gate                                                    # quest tier, counts only; exit 1 on a regression
node scripts/bench.mjs --census --dist <build> --no-profile --settle-cap 240 --only titan-room
```

A loaded machine makes it slow (5-25 minutes a scenario at load average 30-80); counts do not change with load,
times do. Results here: docs/perf-census-20261216/. Live page (after the owner's build of app/):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob

## 10. Per-frame JS allocation in Docklands (2026-12-16, plan items 2 and 3)

Task: Docklands views allocated 6.8-9.0 MB of JS a frame (budget 256 KB, reported, not gated). This section records
what was cut, by file, with uploads and triangles before and after. Commits on master: a8ac4088 (the change), b3e4a94b
(`scripts/alloc-probe.mjs`), 9f835eef (`boundAt`), 4814ad2d to 4b1377c7 (this record, the skill and the raw data).
The builds measured below carry their ids from before the last rebase: `64678c39` = 9f835eef and `284407a2` = the
commit before it, on master 1a10f377; the rebase brought no change to the files measured here.

### 10.1 Method

- `scripts/alloc-probe.mjs <dist> <census scenario> <out prefix>`: the census scenario at the quest tier, wait for
  quiet streaming, then a CDP sampling heap profile (2 KB interval) over 12 frames, twice, mapped through the build's
  source maps to files and functions; the census's upload counter per buffer; a paused screenshot. Build with
  `npx vite build --sourcemap --outDir <dist>` (without `--sourcemap` every sample maps to `index-*.js`). The first
  run reads high (code still warming); the tables give run 2. Raw results: `docs/perf-census-20261216/alloc-*.json`.
- Allocation bytes do not change with machine load; times do. Character systems (anatomy, wing) change from run to
  run with the pose, so compare the files that were changed.
- Tile decoding (moglob-compact.js) allocates only while tiles stream, so the settled probe does not see it. It was
  measured in Node on 250 real Moglob 1.1 tiles (243,645 boxes) with GLTFLoader and a sampling profile at 512 B.

### 10.2 What changed

1. **gpu-mesh.js `draw`** (plan item 2): the traversal callbacks (`visit`, `enqueue`, `enqueueRanges`, `push`) are
   functions over per-call state, not closures made per draw; queue entries are pooled; one sort comparator;
   pipeline keys are numbers (the label keeps the string); the geometry field list, the window clock and the sun
   write into reused arrays; `interleave` uses a reused scratch array up to 4M floats.
2. **gpu-mesh.js `instances`**: the bounds helper `boundAt` is one function, not a closure made per call (about 100
   KB a frame in cw-street); the distance test (`maxDistance`) is in numbers, with no `Sphere` written per instance
   (the same arithmetic as `Sphere.applyMatrix4` and `distanceTo`).
3. **`scene.updateMatrixWorld(true)` once a frame**: gpu-world.js `prepare` already updates the view's scene and now
   marks `view.matricesFresh`; gpu-mesh.js does not update it again for each mesh pass of that view.
4. **moglob-compact.js `withCompact`**: boxes are decoded straight into the instance matrices; no object per box.
   `decodeCompact` and `compactMesh` stay for tests and scripts.
5. **moglob.js underwater test**: `inWater` tests the extract's water rectangles and the terrain's water boxes with
   no arrays when the desktop mirror is off (`waterAreas` stays for the mirror).
6. **floating-origin.js `rebaseMatrix`**: no array per call.
7. **crumble.js**: his anatomy and soft layers are not stepped when he is under 8 view pixels (`STILL_BELOW`); he
   still moves along his route. Gated from the world side: anatomy.js, fox-body.js and person-body.js are unchanged.

Plan item 3 (street batch uploads) was done by another session at the same time: slot reuse (6ffa4d7), the plane
test with no `Sphere` per instance (fa7c2ab), dense reuse for compact buildings (a9ae87c0) and ordered-index rows for
static fittings (02a7436b). A margin cull of mine (pack in a frustum widened by 25 % in clip x and y, keep the set
while it holds the exact frustum) was measured on top of 6ffa4d7 and fa7c2ab and then dropped, one fix per problem:
cw-street's street batch buffer went from 183-268 KB every frame to 64-161 KB in 2-5 frames of 12, the view median
from 772 to 544-596 KB, for +2-3 % triangles (moglob-aerial 513K to 530K). Raw: `alloc-762c152-*.json`,
`alloc-581e5b05-*.json` (builds not on master).

### 10.3 Results

KB allocated a frame (run 2 of the sampling profile, settled view, quest tier). Before: `1a10f377` (master at the
landing, with all of the other session's upload work). After: `64678c39` (this work, rebased on it). The task's start, `32c27d0`, is also shown.

| file (KB a frame) | cw-street 32c27d0 | cw-street before | cw-street after | aerial 32c27d0 | aerial before | aerial after |
| --- | --- | --- | --- | --- | --- | --- |
| engine/gpu-mesh.js | 2082 | 375 | **183** | 3285 | 539 | **62** |
| worlds/moglob.js (`waterAreas`) | 125 | 133 | **0** | 115 | 119 | **0** |
| engine/characters/anatomy.js (Crumble) | 1630 | 2996 | 3095 (1) | 985 | 981 | **0** (2) |
| engine/characters/system.js | 319 | 315 | 321 | 135 | 130 | 156 |
| engine/mesh-batch.js | 0 | 0 | 35 | 0 | 0 | 32 |
| engine/characters/wing.js (Squibb) | 387 | 738 | 736 | 2409 | 2184 | 2169 |
| worlds/squibb-body.js | 196 | 408 | 404 | 933 | 931 | 952 |
| engine/field-program.js | 273 | 258 | 275 | 252 | 246 | 240 |
| **total** | 6812 | 7017 | 6834 | 9739 | 6726 | **5179** |
| uploads, KB a frame (median of 12) | 838 | 438 | 438 | 982 | 570 | 626 (3) |
| triangles (all passes) | 787K | 462,237 | 462,225 | 600K | 486,492 | 486,480 |
| draws | 74 | 83 | 83 | 88 | 99 | 99 |

(1) Crumble is 139 pixels tall in cw-street: simulated, as before; his anatomy is most of what is left there.
(2) 6 pixels: held (`STILL_BELOW`). (3) The same uploads frame for frame (407-634 against 416-643 KB); the median
falls on the other side of a two-level spread. mesh-batch.js reads 0 in the before runs because its samples fell
under other files' frames; it is unchanged. The rows that changed are in bold. The 12-triangle differences are the
crowd's level of detail at the moment of the count.

Tile decoding while streaming (Node, 250 Moglob 1.1 tiles, 243,645 boxes): moglob-compact.js 48,369 KB before,
244 KB after (three.js's own instance buffers, about 1.1 MB, are the same in both). The instance matrices, names,
counts, bounds and colours are bit-identical on all 250 tiles.

### 10.4 Pixels

Paused screenshots, `1a10f377` against `64678c39` (the same code as after but `boundAt`, which writes the same
numbers): moglob-aerial 6.1K of 576K pixels differ, 1.6K by more than 8 levels, all at moving cars, people and lights;
cw-street 34K differ, all at the walking people of the street crowd (their poses), nothing in the buildings, street,
trees or sky. Two paused screenshots of one build differ more than that (the animation continues while paused; 159K
pixels by more than 8 levels in moglob-aerial). Triangles and draws are the same before and after (486,492 and 99 in
moglob-aerial). The one intended difference: Crumble's pose is held under 8 pixels (6 pixels in moglob-aerial).

### 10.5 What is left

- Squibb's wing.js and squibb-body.js: about 3.1 MB a frame in moglob-aerial (no pixel or distance hook for the dragon
  yet).
- Crumble's anatomy in cw-street, where he is 139 pixels tall: 2.6-3.0 MB a frame (another session works on
  anatomy.js).
- field-program.js, about 250 KB a frame; the rest of gpu-mesh.js `instances` (the packing of changed sets).
- mirror-portal.js runs on desktop only and is unchanged.

### 10.6 The gate

`npm run perf:gate` on `284407a2` (this work but the `boundAt` change of `64678c39`, which writes the same numbers):
passed, 9 scenarios, 0 failures, exit 0, about 70 minutes at load average 10-40. Raw:
[docs/perf-census-20261216/2026-12-16-284407a2-gate.md](perf-census-20261216/2026-12-16-284407a2-gate.md). Over, all
known: uploads in cw-street (573 KB), moglob-aerial (646 KB) and fox-fight (898 KB). cw-street drew 462,559 triangles
(417,635 main). The unit tests: 1155 pass; the 2 crowd tests that failed under load pass alone (crowds.test.js, 6 of 6).

The final gate, on `37f1be9c` (= 9f835eef before the last rebase; master d2a26228 below it, with cw-street and
moglob-aerial back under the normal 512 KB upload budget): passed, 9 scenarios, 0 failures, exit 0, about 25 minutes at
load average 4. cw-street 81 draws, 454,929 triangles, 288 KB uploads; moglob-aerial 99, 486,151, 408 KB;
rooftop-stand 93 KB. Over: fox-fight uploads 882 KB (known). Raw:
[docs/perf-census-20261216/2026-12-16-37f1be9c-gate.md](perf-census-20261216/2026-12-16-37f1be9c-gate.md).

Plan status (section 7): item 2 is done for the mesh pass, `updateMatrixWorld` and Crumble; Squibb is not gated yet.
Item 3 was done by the other session (section 10.2).
