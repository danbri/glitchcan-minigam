# Canary Wharf street budget, 16 December 2026

## Baseline

The Quest tier allows 750,000 triangles per eye across all passes. Its controller targets 600,000.
The [baseline run](perf-census-20261216/2026-12-16-6865662-census-before.json) reproduced the handoff
on 6865662. The four frames had a median of 783,157 triangles, 738,291 in the main pass, and 74 draws.
The controller had reached its maximum scale of 6.

The fixture used headless Chromium 156 with SwiftShader WebGPU, viewport 960 × 600, rendering 0.5.
The synthetic tile host used Moglob 1.1 b70c816 and londat 3804e80. Two peripheral cell indexes
(8-254-201 and 8-257-201) were absent from the first local checkout. This accounts for two 404s.
The count matches the earlier [full gate](perf-census-20261216/2026-12-16-0c4c90e4-gate.json)
to within 1%. This is a geometry check. It cannot establish Quest frame times.

## Control

The world passes its existing drawn scale to these layers only when a triangle budget is active.

* The street crowd changes the far mesh threshold to the tier threshold times the scale, up to the
  original mid threshold. People change to the smaller mesh through their existing fade. Population,
  close body slots, near and middle CPU thresholds, and the last visible pixel size stay the same.
* The outer London buildings and gap fill use the same 500 m spatial ranges. Each layer can use up
  to five draws on a budgeted view, so merging separate ranges puts less hidden geometry back in.
  Ranges retain whole buildings. The city centre, buildings at least 30 m tall and footprints at
  least 2,000 m² keep their detail. Above scale 1, smaller outer London buildings have a range of
  4,000 m divided by the scale. The gap keeps its previous 2,500 m rule. A range stays if any part
  of its bounding sphere is near enough.
* Street fittings, pavement detail and roof equipment use per-instance frustum and distance tests
  above scale 1. Their reach is 1,100 m divided by the scale, in world units after the 0.1 transform.
  Trees and their contact shapes stay together. No automatic distance cut applies at scale 1.
  The distances and five-draw limit are engineering estimates.

The London layer uses the model footprints. Wharf detail adds fittings to them. Roof plant on
buildings from 18 m up to 45 m is in the city dressing. At 45 m and above it is in wharf detail.
The gap test checks model row coverage, named Moglob cells, selected landmarks and the source area
data. It found no duplicate ownership in those checks. This does not audit every anonymous tile mesh.

## Reproduce

Set CHROMIUM to the Chromium executable, MOGLOB_DIR to the parent of moglob-1.1, and LONDAT_DIR to
the londat checkout. The street view requests cells 8-255-200, 8-256-200 and 8-254-201 through 8-257-201,
road tiles and the world-base height data.

```
node --test --test-isolation=none tests/{district-detail,moglob-gap,governor,night-windows,crowds,london,reactive-trees,rook-towers,budgets,gpu-economy,moglob,mesh-batch}.test.js
npm run perf:gate -- --only cw-street --settle-cap 500
```

All 75 tests passed. They include the real street loop, a check against londat area.js, a check
of the bounds after a ground change, and restoration of the crowd threshold after pressure ends.

## Matched street runs

The [changed run](perf-census-20261216/2026-12-16-6ffa4d7-census-after.json) used the same local
tiles and the same two missing peripheral indexes. The JSON commit field records HEAD at build
time, 6ffa4d7. The build included the working street changes committed as ff8e812.
The source maps matched 349 of 351 bundled source files at ff8e812. The other two, anatomy.js and
fox-body.js, had work in progress on fox gait. The camera follows a moving character, so counts can vary.

| Four settled frames, Quest tier | Before | After |
|---|---:|---:|
| All passes, median triangles | 783,157 | 571,366 |
| All passes, highest triangles | 787,157 | 573,144 |
| Main pass, median triangles | 738,291 | 526,682 |
| Draws | 74 | 80 |
| Controller scale | 6.00 | 2.14 |
| Upload KiB | 864 | 881 |
| Sampled JS allocation KiB per frame | 8,236 | 7,497 |

The median fell by 27%. The gate now rejects 750,001 triangles. The upload exception remains.
The per-layer table counts full visible meshes before the GPU pass selects instances and index
ranges. Its building totals remain unchanged. The pass counters measure submitted geometry.

## Gate with all six cells

The [complete street run](perf-census-20261216/2026-12-16-a1324ff-gate-complete.json)
used the same built files as the changed run above. The recorded commit is the local revision of
ff8e812 before the rebase. All six map cells were present. The page reported no errors. The
stream settled after 123 seconds. I checked the row again after removal of the triangle exception.

The Quest street gate passed at **573,170 median triangles**, 524,966 in the main pass, and 81 draws.
Uploads were 945 KiB, still above 512 KiB. The gate checks medians. One peak reached **757,882**
triangles, 7,882 over the target. The main pass peaked at 530,964. A 1,024 × 1,024 shadow pass
also ran during these four frames. The report stores a pass list only for a frame at the median
draw count. Capture the peak frame's pass list before attributing the full increase to shadows.

## Integrated release check

[Eight frames and the allocation profile](perf-census-20261216/2026-12-16-ab56f91-census-integrated.json)
at ab56f91 include the full source behind fafb90e5, the tightened gate and a pass list for the peak frame.
The source map build used all six cells, Chromium 156 and SwiftShader. The stream passed the quiet check after
107 seconds. There were no page errors. Repeat with the same environment variables as above.

```
node scripts/bench.mjs --census --only cw-street --tiers quest --settle-cap 500 --verbose --frames 8 --tag integrated
```

| Quest tier | Median | Maximum |
| --- | ---: | ---: |
| All triangles per eye | 567,944 | 761,222 |
| Main pass triangles | 523,358 | 530,964 |
| Upload bytes | 966,232 | 1,085,264 |

The peak frame had **570,332** triangles outside the shadow pass. The 1,024 × 1,024 sun shadow map added
**190,890** triangles in 24 draws. That frame exceeded the target by 11,222 triangles. The median gate
passed with 81 draws and the existing upload exception. Its result cannot guarantee a peak or headset rate.
Check which distant casters contribute to the sun map. Reducing map resolution alone cannot remove triangles.
Compare the same low sun, stationary camera and a turning camera before changing shadow coverage. Check the
periphery and contact shadows in both eyes. See [allocation and upload costs](docklands-uploads-20261216.md).

## Count the peak casters

Use `--refresh-shadow` with the eight-frame command to request one sun map on the first measured
frame. The report stores the pass list and caster totals on the **same** peak frame. The ordinary gate
still measures natural refreshes. Use all six cells. The benchmark instrumentation is in f2e0c3a.

| Quest street, eight frames | [Earlier app](perf-census-20261216/2026-12-16-e6c6cd8-census-refresh-before.json) | [Tower ranges and other Wednesday changes](perf-census-20261216/2026-12-16-66938d0-census-refresh-after.json) |
| --- | ---: | ---: |
| Median triangles per eye | 569,860 | 587,227 |
| Median draws | 81 | 85 |
| Peak triangles per eye | 772,344 | 765,903 |
| Sun map on peak frame | 195,582 | 178,306 |
| Central façades and roofs in sun map | 27,548 | 4,160 |
| People, far and dot in sun map | 135,288 | 142,428 |
| Median upload, KiB | 943 | 901 |

The earlier app was built from a22d36c, run with local instrumentation at e6c6cd8 and `--no-profile`.
Its two unnamed casters are the central buildings. The second capture used local 66938d0, published as
28d01a1 after rebase. Both use the same six-cell map, browser, dimensions and request for a sun refresh.
The stream was quiet after 283 and 184 seconds. Neither page reported an error. The crowd and governor
continue to change. Only the second run includes profiles, taken after the counted frames.

At dac1ba0 the central London building batches keep whole buildings in 125 m cells. Each of the two
index lists has a limit of three runs. The test in `tests/district-detail.test.js` checks bounds, triangles
and window attributes. In this sample, four extra shadow draws cut 23,388 tower triangles. The rest
of the scene grew. The peak was still **15,903 triangles over budget**. The far and dot people account
for 80% of the revised sun pass. Removing their shadows would change the scene. Check the triangles the
outfit flags already collapse in the vertex shader, for both the eye and the sun.

## Keep the shadows and drop unused outfit geometry

The full mesh costs 804 triangles for each far person and 150 per dot. A street crowd uses none
of its pressure suits, helmets, capes or drones. The vertex stage moved those parts to a point after
we had already submitted the triangles. At 4aecedd the ordinary street wardrobe has its own shared
bake from the same mid field. It costs **456 triangles far and 114 per dot**. An additional feature
outside that wardrobe brings back the complete group. Robots have their own mesh. The change adds
no draw, texture or runtime option. It applies to both eyes and to the sun.

The new test in `tests/crowd-sdf.test.js` compares the ordered positions, normals, pivots, colour
slots, feature bits and knee data on all retained triangles for the sampled outfits. It also checks
a mixed crowd and reuse across districts. It failed against the old mesh count and passed with the
new bake. The WebGL2 fallback uses a simpler material. It can now omit unused suit geometry too.
Check the silhouettes at the screen edge on a real device.

[Eight frames at 4aecedd](perf-census-20261216/2026-12-16-4aecedd-census-street-clothes.json)
settled with all six cells, 182 seconds in the quiet check and no page errors. Run from lucidleangoose
with the same three environment variables as above.

```sh
node --test --test-isolation=none tests/{crowd-sdf,drift-crowd,crowds}.test.js
node scripts/bench.mjs --census --only cw-street --tiers quest --settle-cap 500 --verbose --frames 8 --refresh-shadow --no-profile --tag street-clothes
```

| Quest per eye | Before street bake | With street bake |
| --- | ---: | ---: |
| Median triangles | 587,227 | 547,342 |
| Peak triangles | 765,903 | 678,181 |
| Median draws | 85 | 84 |
| Peak draws | 113 | 113 |
| Sun map on peak | 178,306 | 131,375 |
| Far and dot on peak sun map | 142,428 | 98,724 |
| Median upload, KiB | 901 | 951 |

The new peak is **71,819 below 750,000**. The camera and governor select different counts over time.
For the exact 199 far and 70 dot people on the last peak sun map, the old bake would have cost
170,496 triangles instead of 98,724, a difference of 71,772 for that pass alone. Do not attribute
the full change between two runs to one cause. The upload target is still missed. Check the
[trace by buffer](docklands-uploads-20261216.md), then repeat the test while turning. No timings
on a Quest 3 are available from this run.

The next [compact buffer check](docklands-uploads-20261216.md#reuse-slots-in-the-full-street)
at a9ae87c repeated the street with the forced refresh. It measured 546,374 median triangles per eye,
676,637 at peak, 84 median draws and 657 KiB median uploads. The triangle result held. The upload
target is still open.
