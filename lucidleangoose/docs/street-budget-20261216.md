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

All 75 tests passed, including the real street loop and the check against londat area.js, the bounds after a ground
change and restoration of the crowd threshold after pressure ends.

## Matched street runs

The [changed run](perf-census-20261216/2026-12-16-6ffa4d7-census-after.json) used the same local
tiles and the same two missing peripheral indexes. The JSON commit field records HEAD at build
time, 6ffa4d7. The build included the working street changes committed as a1324ff. It also
included character work in progress. The camera follows a moving character, so counts can vary.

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
