# Bench 2026-12-15 · commit baef80c5 (the frame-count harness; engine of a868dffd, before the field depth test of 5647eb53)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| moglob-street | 30 | 480×300 | 6612.0 | 10307.9 | 11998.6 | 29/29 | 29/29 | 133.2 | 6559.7 | 10196.0 | – | 108 | 4,576,364 | 716,675 |
| moglob-street [gputime=split] | 30 | 480×300 | 10388.0 | 18293.2 | 18755.5 | 29/29 | 29/29 | 178.9 | 10302.9 | 18155.5 | 449.6 | 108 | 4,573,124 | 716,675 |
| moglob-aerial | 32 | 480×300 | 9338.3 | 29887.1 | 33738.8 | 31/31 | 31/31 | 298.7 | 9048.1 | 23799.7 | – | 108 | 3,843,868 | 852,164 |
| moglob-aerial [gputime=split] | 32 | 480×300 | 11296.0 | 20219.5 | 25870.3 | 31/31 | 31/31 | 471.6 | 13278.3 | 19018.6 | 6.36 | 112 | 3,862,095 | 832,392 |
| moglob-street-quest | 30 | 480×300 | 12597.3 | 16284.2 | 17880.7 | 29/29 | 29/29 | 195.7 | 12568.2 | 16200.0 | – | 62 | 1,709,238 | 401,903 |
| moglob-street-quest [gputime=split] | 30 | 480×300 | 13921.2 | 22655.1 | 24130.5 | 29/29 | 29/29 | 302.1 | 14094.5 | 22378.6 | 902.8 | 62 | 1,748,332 | 401,903 |
| moglob-aerial-quest | 32 | 480×300 | 8287.2 | 14407.7 | 14658.6 | 31/31 | 31/31 | 318.4 | 8462.6 | 14236.8 | – | 60 | 1,529,821 | 389,952 |
| moglob-aerial-quest [gputime=split] | 32 | 480×300 | 8615.7 | 14486.8 | 17453.5 | 31/31 | 31/31 | 264.5 | 8812.5 | 13172.2 | 7.29 | 58 | 1,529,041 | 400,627 |
| titancity | 32 | 480×300 | 15368.4 | 21269.6 | 21955.9 | 31/31 | 31/31 | 168.8 | 15173.9 | 20400.0 | – | 62 | 1,554,381 | 587,499 |
| titancity [gputime=split] | 32 | 480×300 | 15586.1 | 19580.4 | 25805.7 | 31/31 | 31/31 | 115.1 | 15544.8 | 19281.9 | 0.00 | 62 | 1,625,451 | 587,499 |
| titancity-quest | 32 | 480×300 | 11237.5 | 15013.0 | 18097.6 | 31/31 | 31/31 | 100.0 | 11205.3 | 14901.3 | – | 41 | 1,105,851 | 396,641 |
| titancity-quest [gputime=split] | 32 | 480×300 | 7620.7 | 15371.8 | 15498.4 | 31/31 | 31/31 | 89.8 | 7781.6 | 15138.6 | 0.00 | 40 | 1,119,003 | 396,641 |


## Summaries

```
Bench moglob-street · 201.4 s · 30 frames (minimum 30) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 6612.0 · p95 10307.9 · max 11998.6 ms · over 11.1 ms: 29/29 · over 13.9 ms: 29/29
CPU update, encode and submit · median 46.6 · p95 133.2 · max 142.7 ms
GPU submission · median 6559.7 · p95 10196.0 · max 11839.2 ms · over 11.1 ms: 30/30 · over 13.9 ms: 30/30
GPU scene pass · median 4908.2 · p95 7510.6 · max 8915.6 ms
Draw calls per frame · median 108 · p95 131 · max 136
Vertices drawn per frame · median 4,576,364 · p95 5,766,279 · max 5,768,619
Animation callbacks skipped while the GPU was busy: 11830
Governor · tier desktop · streamed 66 / 700 MB, peak 66 · vertices 716,675 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-street [gputime=split] · 307.6 s · 30 frames (minimum 30) · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 10388.0 · p95 18293.2 · max 18755.5 ms · over 11.1 ms: 29/29 · over 13.9 ms: 29/29
CPU update, encode and submit · median 101.2 · p95 178.9 · max 193.5 ms
GPU submission · median 10302.9 · p95 18155.5 · max 18630.4 ms · over 11.1 ms: 30/30 · over 13.9 ms: 30/30
GPU scene pass before fields · median 7089.3 · p95 12394.2 · max 13131.6 ms
GPU SDF fields pass · median 449.6 · p95 724.2 · max 830.2 ms
GPU after fields · median 120.7 · p95 207.7 · max 208.2 ms
Draw calls per frame · median 108 · p95 131 · max 135
Vertices drawn per frame · median 4,573,124 · p95 5,766,279 · max 5,768,619
Animation callbacks skipped while the GPU was busy: 17719
Governor · tier desktop · streamed 66 / 700 MB, peak 66 · vertices 716,675 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-aerial · 360.4 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 9338.3 · p95 29887.1 · max 33738.8 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 145.6 · p95 298.7 · max 432.3 ms
GPU submission · median 9048.1 · p95 23799.7 · max 33289.9 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass · median 6144.0 · p95 17290.2 · max 24675.3 ms
Draw calls per frame · median 108 · p95 126 · max 136
Vertices drawn per frame · median 3,843,868 · p95 8,419,494 · max 8,463,114
Animation callbacks skipped while the GPU was busy: 19733
Governor · tier desktop · streamed 83 / 700 MB, peak 83 · vertices 852,164 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-aerial [gputime=split] · 394.0 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 11296.0 · p95 20219.5 · max 25870.3 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 174.2 · p95 471.6 · max 572.5 ms
GPU submission · median 13278.3 · p95 19018.6 · max 25562.5 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass before fields · median 6639.4 · p95 12144.4 · max 14029.7 ms
GPU SDF fields pass · median 6.36 · p95 24.7 · max 806.7 ms
GPU after fields · median 421.8 · p95 696.7 · max 841.6 ms
Draw calls per frame · median 112 · p95 124 · max 141
Vertices drawn per frame · median 3,862,095 · p95 8,032,035 · max 8,059,836
Animation callbacks skipped while the GPU was busy: 21336
Governor · tier desktop · streamed 82 / 700 MB, peak 82 · vertices 832,392 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-street-quest · 383.8 s · 30 frames (minimum 30) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 12597.3 · p95 16284.2 · max 17880.7 ms · over 11.1 ms: 29/29 · over 13.9 ms: 29/29
CPU update, encode and submit · median 124.7 · p95 195.7 · max 213.9 ms
GPU submission · median 12568.2 · p95 16200.0 · max 17671.8 ms · over 11.1 ms: 30/30 · over 13.9 ms: 30/30
GPU scene pass · median 12566.6 · p95 16199.2 · max 17314.9 ms
Draw calls per frame · median 62 · p95 86 · max 91
Vertices drawn per frame · median 1,709,238 · p95 2,016,478 · max 2,099,406
Animation callbacks skipped while the GPU was busy: 20937
Governor · tier quest · streamed 50 / 320 MB, peak 50 · vertices 401,903 / 400,000 · pressure high · quality step 0 · evicted 32 items
Page errors: 1
```

```
Bench moglob-street-quest [gputime=split] · 448.3 s · 30 frames (minimum 30) · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 13921.2 · p95 22655.1 · max 24130.5 ms · over 11.1 ms: 29/29 · over 13.9 ms: 29/29
CPU update, encode and submit · median 162.3 · p95 302.1 · max 387.4 ms
GPU submission · median 14094.5 · p95 22378.6 · max 23679.5 ms · over 11.1 ms: 30/30 · over 13.9 ms: 30/30
GPU scene pass before fields · median 12499.6 · p95 20834.0 · max 21851.6 ms
GPU SDF fields pass · median 902.8 · p95 1447.0 · max 2021.3 ms
GPU after fields · median 258.9 · p95 473.3 · max 2081.3 ms
Draw calls per frame · median 62 · p95 85 · max 91
Vertices drawn per frame · median 1,748,332 · p95 2,014,618 · max 2,099,406
Animation callbacks skipped while the GPU was busy: 23140
Governor · tier quest · streamed 50 / 320 MB, peak 50 · vertices 401,903 / 400,000 · pressure high · quality step 0 · evicted 32 items
Page errors: 1
```

```
Bench moglob-aerial-quest · 293.4 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 8287.2 · p95 14407.7 · max 14658.6 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 132.3 · p95 318.4 · max 430.0 ms
GPU submission · median 8462.6 · p95 14236.8 · max 14804.5 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass · median 8442.9 · p95 14176.7 · max 14796.4 ms
Draw calls per frame · median 60 · p95 65 · max 85
Vertices drawn per frame · median 1,529,821 · p95 2,520,489 · max 2,617,758
Animation callbacks skipped while the GPU was busy: 15002
Governor · tier quest · streamed 45 / 320 MB, peak 45 · vertices 389,952 / 400,000 · pressure high · quality step 0 · evicted 52 items
Page errors: 1
```

```
Bench moglob-aerial-quest [gputime=split] · 271.8 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 8615.7 · p95 14486.8 · max 17453.5 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 121.2 · p95 264.5 · max 357.3 ms
GPU submission · median 8812.5 · p95 13172.2 · max 17371.3 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass before fields · median 7944.1 · p95 12759.0 · max 16614.7 ms
GPU SDF fields pass · median 7.29 · p95 22.9 · max 580.6 ms
GPU after fields · median 485.4 · p95 746.8 · max 3750.7 ms
Draw calls per frame · median 58 · p95 68 · max 84
Vertices drawn per frame · median 1,529,041 · p95 3,213,060 · max 3,482,928
Animation callbacks skipped while the GPU was busy: 14400
Governor · tier quest · streamed 49 / 320 MB, peak 49 · vertices 400,627 / 400,000 · pressure high · quality step 0 · evicted 65 items
Page errors: 1
```

```
Bench titancity · 485.3 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 15368.4 · p95 21269.6 · max 21955.9 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 67.8 · p95 168.8 · max 347.6 ms
GPU submission · median 15173.9 · p95 20400.0 · max 21786.5 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass · median 15056.3 · p95 20317.2 · max 21594.2 ms
Draw calls per frame · median 62 · p95 66 · max 73
Vertices drawn per frame · median 1,554,381 · p95 1,682,301 · max 1,835,643
Animation callbacks skipped while the GPU was busy: 27605
Governor · tier desktop · streamed 6 / 700 MB, peak 0 · vertices 587,499 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
```

```
Bench titancity [gputime=split] · 471.1 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 15586.1 · p95 19580.4 · max 25805.7 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 65.2 · p95 115.1 · max 124.2 ms
GPU submission · median 15544.8 · p95 19281.9 · max 25752.2 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass before fields · median 13796.8 · p95 17246.2 · max 19074.0 ms
GPU SDF fields pass · median 0.00 · p95 0.00 · max 0.05 ms
GPU after fields · median 1984.0 · p95 3934.5 · max 6569.1 ms
Draw calls per frame · median 62 · p95 66 · max 73
Vertices drawn per frame · median 1,625,451 · p95 1,682,301 · max 1,857,903
Animation callbacks skipped while the GPU was busy: 26643
Governor · tier desktop · streamed 6 / 700 MB, peak 0 · vertices 587,499 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
```

```
Bench titancity-quest · 351.1 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 11237.5 · p95 15013.0 · max 18097.6 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 36.9 · p95 100.0 · max 161.0 ms
GPU submission · median 11205.3 · p95 14901.3 · max 18143.9 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass · median 11183.3 · p95 14873.9 · max 18098.5 ms
Draw calls per frame · median 41 · p95 44 · max 44
Vertices drawn per frame · median 1,105,851 · p95 1,266,027 · max 1,267,347
Animation callbacks skipped while the GPU was busy: 20135
Governor · tier quest · streamed 5 / 320 MB, peak 0 · vertices 396,641 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```

```
Bench titancity-quest [gputime=split] · 296.1 s · 32 frames (minimum 30) · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 7620.7 · p95 15371.8 · max 15498.4 ms · over 11.1 ms: 31/31 · over 13.9 ms: 31/31
CPU update, encode and submit · median 37.7 · p95 89.8 · max 117.9 ms
GPU submission · median 7781.6 · p95 15138.6 · max 15352.9 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
GPU scene pass before fields · median 7027.2 · p95 12982.7 · max 13099.2 ms
GPU SDF fields pass · median 0.00 · p95 0.00 · max 0.00 ms
GPU after fields · median 1095.6 · p95 2230.5 · max 3286.1 ms
Draw calls per frame · median 40 · p95 44 · max 44
Vertices drawn per frame · median 1,119,003 · p95 1,266,027 · max 1,267,347
Animation callbacks skipped while the GPU was busy: 17158
Governor · tier quest · streamed 5 / 320 MB, peak 0 · vertices 396,641 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
