# Docklands mesh uploads, 16 December 2026

The Quest upload budget is 512 KiB a frame. The [performance audit](performance-audit-20261215.md) measured
855 KiB at the street camera after streaming. Those bytes include fields, uniforms, geometry and instances.

## Instance buffers

The mesh pass still tests every instance against each changed frustum. It preserves source order. Each culled
batch now stores one extra 32-bit offset per source instance for each active pass (main, shadow or mirror).
A match at the same offset skips the copy. Only the span from the first to the last changed instance goes to
`writeBuffer`. The tile log invalidates edited slots. A new buffer, changed template data or expired log
invalidates the corresponding cache. An earlier insertion can still shift a long suffix.

A finite `mesh.userData.maxDistance()` also enables per-instance tests for small batches. Distance is from the
eye to the nearest surface of the world-space bounding sphere. The shadow pass keeps its existing light volume.

### Reproduction

Run `node --test --test-isolation=none tests/gpu-economy.test.js tests/mesh-batch.test.js`.
The recording device counts the bytes passed to the queue. The first case failed on the original renderer.
For a 256-instance batch with 128 visible, 80 bytes each, after the initial upload:

| Operation | Original instance write | New instance write |
| --- | ---: | ---: |
| Eye moves 0.01 units, same visible instances | 10,240 B | 0 B |
| Eye turns 180 degrees, all 128 visible instances change | 10,240 B | 10,240 B |
| One visible matrix and colour change in the tile log | 10,240 B | 80 B |

These are controlled tests of one buffer. They do not measure frame time or total traffic on a headset.

## JavaScript in the instance loop

The [street baseline](perf-census-20261216/2026-12-16-6865662-census-before.json) at 6865662 sampled
8,236 KiB per frame, of which 2,041 KiB were in `gpu-mesh.js` at line 1067 (`instances`).
This is the allocation figure for the whole function. The sampler cannot tell which expression allocated it.

The frustum check now compares the four packed numbers directly with the six plane equations. Only a visible
candidate with a finite distance cutoff needs a world-space sphere. The results matched Three's
`Frustum.intersectsSphere` for 256 instances at each of 16 camera angles, including nonuniform scales and freed
slots. All 23 tests passed in `gpu-economy.test.js`, `mesh-batch.test.js` and `night-windows.test.js`.

A separate Node exercise with two 19,000-instance batches and a moving eye took 2.76 ms per frame before this
frustum change and 1.09 ms after (300 frames after 150 warmup frames, recording device, shared host).
The host load changed during these runs. Treat the times as a local check only. The scene allocation
saving from the plane test has not been measured.

## In the street view

[Isolated upload run](perf-census-20261216/2026-12-16-6865662-census-slots.json). The bench stamped its
checkout at 6865662. The only source change in that checkout was the instance upload code of 6ffa4d7.
It predates the packed plane test and district governor changes. Run with local map and terrain files,
`node scripts/bench.mjs --census --only cw-street --tiers quest --settle-cap 240`.

| Quest tier in Chromium, four frames | Baseline | Changed instance slots |
| --- | ---: | ---: |
| Triangles, median | 783,157 | 783,261 |
| Uploaded bytes, median | 884,624 | 869,808 |
| Uploaded bytes, maximum | 1,084,064 | 2,894,004 |
| Sampled allocation in instances, KiB/frame | 2,041 | 2,117 |

The second run reached the time cap before the bench confirmed quiet streaming. Both runs reported two
missing resources (HTTP 404). There is no evidence yet for a material whole-frame saving in this view.
Uploads still exceed 512 KiB. The largest instance write in the representative frame still covered 265 KiB.
Next, measure how many meshes change their source versions each frame and where the first differing slot
falls. A change near the front can force almost a full write even with this cache.

## Integrated release with six cells

[The profile at ab56f91](perf-census-20261216/2026-12-16-ab56f91-census-integrated.json)
uses the [street command](street-budget-20261216.md#integrated-release-check). The eight measured frames
had a median upload of 944 KiB against 512 KiB. The frame at the median draw count includes an unlabelled
272.2 KiB upload, 198.1 KiB of field parameters and an unlabelled 173.5 KiB upload. Label the buffers before
assigning them to a scene or assuming a cause.

The separate four-frame allocation sample was 6,941.5 KiB per frame. Of this, 4,173.7 KiB (60%) came from
`characters/anatomy.js`. The largest functions were `chainLoads` (1,492.55), `motor` (1,248.48) and
`solvedSubstep` (440.27), all in KiB per frame. `gpu-mesh.js` accounted for 164.09. These samples include
collected objects. They identify functions, with no attribution to individual expressions. Two different map
fixtures and actor states preclude a direct saving estimate from the earlier run. Start with a fixed actor and
compare allocations, pose, force and contact traces before and after changing the inner loops. Check the same
scenario again with all six cells present.

## Labelled buffers and anatomy follow-up

The [next eight-frame sample](perf-census-20261216/2026-12-16-66938d0-census-refresh-after.json)
includes the [joint layout change](anatomy-allocation-20261216.md) and the
[instance range change](upload-range-20261216.md). It also changes tower ranges and foot control.
The [forced sun run](street-budget-20261216.md#count-the-peak-casters) gave 922,928 bytes at the
median and 1,259,080 bytes at peak. The median is **901 KiB against 512 KiB**. On the frame at
the median draw count, the new labels show 341.2 KiB for Moglob compact boxes, 196.3 KiB for
field parameters and 71.6 KiB for street and rooftop fittings. A label can cover several buffers.
Find out which visible slots move when the camera turns and which source versions change on a fixed view.

The separate four-frame sample found 5,406.8 KiB of JS allocation per frame. The anatomy code accounted
for 2,621.1 KiB (48%), with 1,396.5 KiB in `chainLoads`. The earlier integrated sample was 6,941.5 KiB
with 4,173.7 KiB in anatomy. The samples vary with actors, camera and garbage collection. Use the linked
fixed-body runs to compare code changes. The 19,000-instance replay saved 11% of written bytes with more
queue calls. The current street still exceeds the upload budget.

## Trace the compact buildings

[Eight frames by buffer](perf-census-20261216/2026-12-16-24d5587-census-compact-trace.json)
used the unmodified app built at 4aecedd7. The benchmark at 24d5587 attaches a short-lived hook to
WebGPU and the mesh draw log. Use the same six map cells and environment as the
[street test](street-budget-20261216.md#keep-the-shadows-and-drop-unused-outfit-geometry).

```sh
node scripts/bench.mjs --census --only cw-street --tiers quest --settle-cap 500 --verbose --frames 8 --refresh-shadow --dist app --no-profile --trace-instances 'compact boxes' --tag compact-trace
```

Read `gpu.instance_frames` in frame order. The keys identify GPU buffers within one run. Each pair
in `writes` gives the destination byte offset and byte length. Divide by 80 to get the first instance
and count. An empty list means drawn without a write. A source matrix version can change on a tile
update. Check it on each frame before assuming the camera caused a write.

| Buffer | Source mesh in this run | Source count | Matrix version | Bytes of GPU capacity | Second frame write |
| --- | ---: | ---: | ---: | ---: | --- |
| 1 | 381 | 18,211 | 16 | 2,054,800 | 805 records from slot 27 |
| 2 | 481 | 19,688 | 14 | 2,226,880 | 3,562 records from slot 0 |

Neither source version changed over eight frames. Neither had per-instance colours. Both buffers received
writes on every frame, averaging **343,490 bytes combined** in 18 calls over the run. The full frame had
a median of 953,056 bytes. The gate's quiet check means that streaming has settled. The eye still follows
a person. A change in visibility near the start of the packed list can move every subsequent matrix.
This is the reason to test stable slots for compact blocks. Preserve order for blended geometry.

## Reuse slots in the full street

The [slot run](perf-census-20261216/2026-12-16-a9ae87c-census-slot-trace.json) at a9ae87c used
the same command with `--tag slot-trace` and the app staged from that revision. Stream quiet after
140 seconds. Both runs had all six cells and no page errors. The [grid replay](upload-range-20261216.md#second-experiment--reuse-slots-for-interchangeable-opaque-boxes)
explains the algorithm, checks and tradeoffs.

| Measure over eight frames | Source order | Reuse opaque slots |
| --- | ---: | ---: |
| Compact building bytes, mean per frame | 343,490 | 53,280 |
| Compact building writes, total | 18 | 22 |
| All upload bytes, median | 953,056 | 673,200 |
| All upload bytes, maximum | 1,094,424 | 836,904 |
| All writes, median | 117 | 120 |
| Triangles per eye, median | 548,486 | 546,374 |
| Triangles per eye, maximum | 679,729 | 676,637 |
| Draws, median | 84 | 84 |

The compact buffers received 84% fewer bytes on average. The median upload for the whole street fell
29% to **657 KiB**, still about **145 KiB above 512 KiB**. The first source group changed size
between runs (18,211 and 17,596). The second had 19,688 entries in both. The camera follows a moving
actor. The replay is the control for exact equality of visible sets. Do not infer frame time from bytes.

On the frame at the median draw count the largest remaining labels are `Lucid field parameters`
at 193 KiB and `Street and rooftop fittings` at 112 KiB. First measure how many field regions and
parameter rows actually changed. Keep the 4,640-byte moving person in the [studio test](visual-studies.md#motion-check)
as a control. Trace the fittings separately before allowing any change in their order. Keep the upload
exception in the gate until the median passes without it. Test a fast turn on hardware to price the
additional queue calls.

## Ordered fittings and sparse poses

The [starting run](perf-census-20261216/2026-12-16-30ffd8c-census-fields-before.json)
used the app from a9ae87c0 and the recorder at 30ffd8c. The
[second run](perf-census-20261216/2026-12-16-c0ad741-census-fields-after.json) used
c0ad7417. Both followed Crumble on the Quest tier in Chromium 156 with SwiftShader, 480 × 300,
eight frames including a forced sun refresh. The cells pool held 202,255 vertices in each.
Streaming settled after 118 and 102 seconds respectively. Neither run had page errors.

| Measure | Original | Ordered indices and sparse poses |
| --- | ---: | ---: |
| Fittings bytes per frame, mean | 90,840 | 4,542 |
| Fittings writes over eight frames | 10 | 10 |
| Pose records sent | 17,508 | 14,415 |
| Of those, first / changed / identical | 0 / 14,140 / 3,368 | 21 / 13,992 / 402 |
| Pose writes | 88 | 149 |
| Rest records sent | 2,524 | 14 |
| Rest writes | 4 | 5 |
| All uploads, median bytes per frame | 684,608 | 534,884 |
| All uploads, peak bytes per frame | 862,984 | 696,940 |
| All writes per frame, median | 120 | 129 |
| Triangles per eye, median | 546,332 | 546,830 |
| Triangles per eye, peak | 677,185 | 676,601 |
| Draws, median / peak | 84 / 113 | 84 / 113 |

**Keep the order of the railings.** The last experiment allowed a change of order among
interchangeable opaque boxes. A bridge deck and its rail can share a face plane but have different
colours. At equal depth, the last surface drawn wins. Keep all 6,048 transforms and tints in a single
483,840-byte storage buffer per mesh. Each view gets a 24,192-byte index buffer in source order.
The two buffers in the trace received the same instance ranges in both runs, in four bytes per
instance instead of 80. That saves 95% of the fittings traffic after the first upload. The first
view pays for a complete table. An edit of the source matrix or colour attribute rebuilds it.
Use `mesh.userData.staticInstances` only for stable, culled sets. Streamed batches with partial
updates and skinned meshes stay on their own paths. Measure the extra vertex fetch on hardware.

`CHROMIUM=/usr/bin/chromium node scripts/check-instance-rows.mjs` renders 160 boxes in coincident
pairs, with nonuniform scales and different tints. At two angles 96 and 126 boxes survived culling.
Colour and sun depth were byte-identical between paths at both angles. Exchanging the tints within
each pair changed the image. The test also requires a single shared table.

**Keep the character's original slots.** Changing the order of a Boolean operation changes its
shape. The soft-body solver also uses the original primitive addresses. Leave both in place.
For tables of at least 256 primitives, keep up to twelve changed ranges instead of four.
Small gaps of up to 512 bytes still travel in the same write. The 720-row table sent 4,140
records before and 1,478 after. It used 96 calls instead of 32. Send only changed spans of the
rest pose, which fixes surface patterns to the moving body. The stroke of a wing should move the
paint without resending every feather's starting pose.

Whole-street median uploads fell from **669 to 522 KiB**. The second run was still 10,596 bytes
above the 512 KiB target. Actor visibility and pose vary between runs. The queue counts are useful
for finding the remaining cost. They cannot predict a frame rate.

### Repeat the field trace

Run from `lucidleangoose/` with the data directories set. Put the tested build at `app/` or point
`--dist` at the staged copy. Regenerating the table from a saved JSON file needs no browser.

```sh
CHROMIUM=/usr/bin/chromium node scripts/bench.mjs --census --only cw-street --tiers quest \
  --settle-cap 500 --frames 8 --refresh-shadow --no-profile --trace-fields \
  --trace-instances 'Street and rooftop fittings' --dist app --tag fields
node scripts/bench.mjs --table docs/perf-census-20261216/2026-12-16-c0ad741-census-fields-after.json
```

The recorder starts before settling. `gpu.field_records` counts first writes and compares later
ones bit for bit against the preceding CPU write to the same GPU buffer and address. A GPU solve
can change the value in between. One pose has six vectors in storage order (origin, rotation,
dimensions, paint, profile, tip), one rest record has two. A vector counts once if any word changed.
Only 159 paint vectors changed among the 17,508 uploaded poses in the starting run. Splitting off
paint would need a check of all consumers, including skinning, before changing the record layout.

The optional compute probe used to read all zeroes because its inspection kernel omitted binding 8
after rest frames were added to the surface shader. It now binds the real rest records and reports
GPU validation errors. Both WGSL paths passed their distance, gradient and pigment checks.

## Skip whole actors outside the eye

The [third run](perf-census-20261216/2026-12-16-d46ac8e-census-fields-clip.json) used the
app at d46ac8e5, the same command and the same 202,255 cell vertices. Streaming settled after
127 seconds. No page errors. The full suite was running at low priority during this replay.
Compare counts only.

| Eight frames including a sun refresh | Before | Ordered fittings and sparse poses | Also check each eye |
| --- | ---: | ---: | ---: |
| Median upload, KiB | 669 | 522 | **380** |
| Maximum upload, bytes | 862,984 | 696,940 | 535,332 |
| Median queue calls | 120 | 129 | 123 |
| Median draws / maximum | 84 / 113 | 84 / 113 | 82 / 111 |
| Median triangles per eye | 546,332 | 546,830 | 553,053 |
| Maximum triangles per eye | 677,185 | 676,601 | 695,048 |

In the second run, Squibb sent 1,285 shapes and Bramble 207 on each frame. Both had zero
marching steps in the later profile. Zero steps could mean an object was hidden by scenery.
That alone cannot justify skipping it.

The full quality renderer now tests the current eye against each actor's current inflated
region bounds in local coordinates. It stops at the first intersection and retains the whole
actor if any part meets the view. An absent actor keeps its slots and continues its simulation.
The first eye that sees it again receives any edits or movement. This leaves the existing
per-region clipping for economy and portable rendering alone. A fleet has multiple transforms
and the GPU skin solver needs its dispatch. Neither uses the new rejection test.

The new profile lists the actor, primitive count and active region count. Squibb and Bramble both
had zero active regions. Neither buffer received a pose write during the trace. That accounts for
**143,232 bytes per frame** of the 146,036-byte difference in medians in these two moving runs.
The input data and visible crowd can still vary. Test a camera following Squibb before claiming
the same saving in flight.

The 512 KiB upload check uses the median. The **peak was 523 KiB**, 11,044 bytes above the
target. We removed the 2,600 KiB exception for `cw-street/quest`. Rechecking the saved rows
against the new gate rejects the first two for uploads and passes the third without any exception.
A 513 KiB median or 750,001 triangles now fails the street test. The aerial, rooftop and fox
scenarios retain their own limits. Repeat a fast turn on Quest 3 to check the cost of the extra
queue calls and first visible frame. These are software counts, with no measurement of headset Hz.

```sh
CHROMIUM=/usr/bin/chromium MERIDIAN_WEBGPU=1 node --test --test-isolation=none \
  tests/{field-residency,field-shader,bench,budgets}.test.js
```

32 tests passed, including exact cached and fresh pixels after a turn away, an edit and the
first view back. The full-quality test also checks a partly visible, mirrored actor. The
separate 18 budget and bench checks passed again after removing the exception.

### Standard gate after removing the allowance

[Normal street gate](perf-census-20261216/2026-12-16-fd46fd5-gate-normal-street.json) on the
app at fd46fd5, built from d46ac8e5. This run used the default four frames with the normal
sun schedule, no tracing and the 512 KiB limit. Streaming was quiet after 130 seconds. The
cell pool had 202,255 vertices. No page errors. Median uploads were **453,988 bytes (443 KiB)**,
maximum 536,004 bytes. Median and peak triangles were 554,843 and 697,084. The test passed.
A different moving sample can exceed 512 KiB for a frame even when the gate passes.

```sh
CHROMIUM=/usr/bin/chromium node scripts/bench.mjs --gate --only cw-street --tiers quest \
  --settle-cap 500 --verbose --dist app --tag normal-street
```

## Combined street and aerial gates

[Both views at 2d3a384c](perf-census-20261216/2026-12-16-2d3a384-gate-merged-views.json)
used the [combined build](https://github.com/danbri/glitchcan-minigam/commit/1358aae0cb46dde4d12a5736fc8d01f8f4d484d7).
It includes the other contributor's per-view culling of far and dot people at 542ceb1.
Normal sun schedule, four frames per view at 480 × 300, Chromium 156 with SwiftShader.
No page errors. These are independent samples of two moving scenes.

| Quest tier | Street | Aerial |
| --- | ---: | ---: |
| Streaming quiet after, seconds | 116 | 79 |
| Cell vertices | 202,255 | 213,653 |
| Draws, median / maximum | 82 / 110 | 99 / 141 |
| Triangles per eye, median | 456,023 | 486,163 |
| Triangles per eye, peak | 597,766 | 692,427 |
| Uploads in bytes, median | 418,948 | 427,752 |
| Uploads in bytes, peak | 499,524 | 516,456 |
| Queue calls, median / peak | 121 / 167 | 117 / 166 |

Both medians and both sampled peaks were below 512 KiB. The aerial peak was only 7,832 bytes
under. The previous aerial sample of 1,111 KiB had exceeded even its 1,100 KiB exception.
The aerial view now passes the normal budget. The later profile still includes all 399 active
Squibb regions and 87 Bramble regions. They are visible from above. The field parameters
still cost 142.2 KiB on the frame at the median draw count. That makes this a useful view
for the next test of distant Squibb, especially when the wings cross a tower.

```sh
CHROMIUM=/usr/bin/chromium node scripts/bench.mjs --gate --only cw-street,moglob-aerial \
  --tiers quest --settle-cap 500 --verbose --dist app --tag merged-views
```

After this run we removed the aerial allowance too. The budget tests replay both saved rows
and check that a 513 KiB upload fails either view. All 19 bench and budget checks passed.
The rooftop and fox studies still have upload exceptions. No other scenarios changed here.

## Rolling hand and Docklands release

At 16:59 GMT the [two-view gate](perf-census-20261216/2026-12-16-4b1377c-gate-rolling-contact.json)
passed on the [published app](https://github.com/danbri/glitchcan-minigam/commit/6505a4542a8a32d71c4e1c1c96b87d3b66eaa1b4)
from 4b1377c7. This includes both the [rolling hand](visual-studies.md#roll-the-hand-into-contact)
and the [allocation work](performance-audit-20261215.md). When the projected body is under
eight pixels tall Crumble keeps his pose while travelling. Check both views after an edit to
that rule. The street normally animates him and the aerial view can hold him.

| View | Draws median / peak | Triangles per eye median / peak | Upload bytes median / peak |
| --- | ---: | ---: | ---: |
| Street | 82 / 110 | 456,209 / 597,908 | 420,292 / 500,404 |
| Aerial | 99 / 141 | 486,163 / 692,415 | 418,312 / 506,936 |

Both views use the standard peak triangle budget of 750,000 and median upload budget
of 512 KiB. These are four frames each after streaming settled, Chromium 156 and SwiftShader
at 480 × 300. Peaks depend on pose, visibility and shadow refresh. The gate gives no Quest
frame time. Next check a fast turn on device with Squibb crossing a tower.

```sh
CHROMIUM=/usr/bin/chromium node scripts/bench.mjs --gate --only cw-street,moglob-aerial \
  --tiers quest --settle-cap 600 --verbose --dist app --tag rolling-contact
```

## Patrol in stride

[Build a8c60ae1](perf-census-20261216/2026-12-16-a8c60ae-gate-patrol-in-stride.json)
passed both views in the published app files. Use the command above with
`--tag patrol-in-stride`. Same four-frame software test at 480 × 300 after streaming.

| View | Draws median / peak | Triangles per eye median / peak | Upload bytes median / peak |
| --- | ---: | ---: | ---: |
| Street | 82 / 110 | 457,971 / 599,624 | 421,492 / 502,132 |
| Aerial | 98 / 141 | 486,113 / 692,427 | 416,600 / 488,856 |

Neither peak exceeded 512 KiB. The upload gate uses the median. The triangle gate uses
the peak. Check both again during a fast turn on Quest 3. Device frame time is unknown.

## Street impacts and aerial uploads

[Build ab5309ce, four frames](perf-census-20261216/2026-12-16-ab5309c-gate-stomp-load.json)
passed both triangle checks. The aerial upload gate **failed**. Use the previous gate
command with `--tag stomp-load`. The
[24-frame run](perf-census-20261216/2026-12-16-982137f-gate-stomp-aerial.json)
uses the same app files on the release commit. It also failed.

| Quest tier, 480 × 300 | Draws median / peak | Triangles per eye median / peak | Upload bytes median / peak |
| --- | ---: | ---: | ---: |
| Street | 82 / 110 | 457,577 / 598,748 | 430,064 / 497,268 |
| Aerial | 97 / 98 | 485,647 / 485,751 | 661,956 / 951,016 |
| Aerial, 24 frames | 99 / 142 | 486,408 / 692,600 | 641,096 / 712,712 |

The buffer list in `uploads_kb` describes the frame at the median draw count.
It misses texture writes. Add `--samples` to keep the byte counts for every frame.
The budget and its lower median are unchanged.

```sh
CHROMIUM=/usr/bin/chromium node scripts/bench.mjs --gate --only moglob-aerial \
  --tiers quest --settle-cap 600 --verbose --dist app --samples --frames 24 --tag stomp-aerial
```

The first seven frames use 112,640 texture bytes apiece. From frame eight all 17
remaining frames use 336,864. The increase is exactly the size of Squibb's 308 × 182
contact shadow in RGBA. Crumble's 320 × 88 footprint accounts for the first 112,640.
The masks use only alpha. Keeping the same grid and uploading one byte per texel
would save 252,648 bytes in a frame with both. Test this with the same gate, including
frames with both masks. A four-frame sample can miss Squibb completely. The first
run's 951,016-byte peak has no individual write record and may have other causes.
No headset measurements were made.

## One channel for the two contact shadows

Crumble and Squibb rasterise the same ovals and clip the same receiver outlines.
The old maps held three zero bytes and one opacity byte at each sample.
The first version used Three's `AlphaFormat`. The [17 December check](mesh-growth-20261216.md#two-contact-shadows-on-webgl2)
changed the storage to `RedFormat` and marked the data as coverage for both renderers.
The WebGPU mesh renderer sends an `r8unorm` texture.
It reconstructs black with the sampled opacity in the colour and cut-out passes.
The format travels in the second bit of the texture flags. The first bit still
flips the vertical coordinate. Ordinary red textures keep the old interpretation.

| Mask in one frame | Size | RGBA bytes | Opacity bytes | Saved bytes |
| --- | ---: | ---: | ---: | ---: |
| Crumble | 320 × 88 | 112,640 | 28,160 | 84,480 |
| Squibb | 308 × 182 | 224,224 | 56,056 | 168,168 |
| Both | | 336,864 | 84,216 | 252,648 |

The combined saving is 75% of these two writes. The total for a frame also
depends on pose, camera, shadow refreshes and streaming. Neither the texel
spacing nor the number of updates has changed.

### Check the samples and the rendered result

Use the game source at 8d47fe8 and an older checkout with dependencies at 982137f.

```sh
node scripts/check-shadow-masks.mjs /path/to/982137f/lucidleangoose
node --test --test-isolation=none tests/gpu-economy.test.js tests/patrol-shadow.test.js tests/crumble-world.test.js
CHROMIUM=/usr/bin/chromium node scripts/check-alpha-format.mjs
CHROMIUM=/usr/bin/chromium node scripts/check-instance-rows.mjs
```

The first check compares every opacity value in nine Crumble frames and eight
Squibb poses, including a bank and both sides of three roof clips. All 701,888
texels agreed. All the old colour channels were zero. The pavilion edge alone
removed 30,697 covered samples. The recording device also checks the bytes
per row, vertical flip and reuse of an unchanged texture.

For the shader check, render an asymmetric 17 × 13 test map with linear filtering
on a 64 × 64 target. Compare RGBA and alpha after blending, then compare depth
with a 0.5 cut-out threshold. Repeat with the vertical flip and check it changes
the image. All 16,384 pixel comparisons agreed on Chromium with SwiftShader.
The independent instance test also matched colour and depth from two angles.

### Both views after the change

Same 480 × 300 software census with the Quest tier. Use the commands above with
`--samples --only moglob-aerial --frames 24 --tag alpha-aerial` and
`--samples --only cw-street --frames 4 --tag alpha-street`. The gate used
the files built from 8d47fe8, published in 31bfe43. Both checks passed.
These are draw and upload counts. Quest 3 frame times are still unknown.

| View | Draws median / peak | Triangles per eye median / peak | Upload bytes median / peak |
| --- | ---: | ---: | ---: |
| [Street](perf-census-20261216/2026-12-16-8d47fe8-gate-alpha-street.json) | 82 / 110 | 457,171 / 598,664 | 334,516 / 415,796 |
| [Aerial](perf-census-20261216/2026-12-16-8d47fe8-gate-alpha-aerial.json) | 98 / 141 | 485,993 / 692,427 | 365,560 / 4,583,276 |

### Aerial peak on frame 14

The 24-frame aerial sample contains nine frames with both masks. Their median
is 388,448 bytes. The old run's most frequent value with both was 641,096.
The difference in these two values is exactly the 252,648 mask bytes saved.
The number of frames showing each actor varied, so the change in the whole
sample's median cannot be attributed entirely to the masks.

Frames 2, 3 and 14 still exceeded 512 KiB. On frame 14 the texture count fell to
28,160 bytes and the total reached 4,583,276 bytes (4.37 MiB). The four largest
building writes explain 91% of the total.

| Moglob cell geometry | Vertex bytes | Index bytes |
| --- | ---: | ---: |
| Blocks | 3,253,712 | 258,456 |
| Named buildings | 612,864 | 53,868 |

The label can cover several buffers. The two vertex totals correspond to
29,051 and 5,472 vertices at 112 bytes per vertex. An early blocks write was
114,688 bytes. A growth or compaction in `mesh-batch.js` changes the attributes
and the partial base. The fallback in `gpu-mesh.js` interleaves full capacity.
A newly seen mesh or expired change log can also cause a full write. These
frame totals alone cannot identify the cause.

Next capture buffer identity, capacity, active span, old and new partial base,
log floor and version for these two labels. Reproduce with a fixed set of
tile additions and removals. Check first draw, growth, a hole, compaction,
the mirror and a return after culling. Preserve index order and test cold
and warm buffers before estimating a saving. Keep the 512 KiB median and
750,000 peak triangles per eye gates. Review individual upload peaks too.
