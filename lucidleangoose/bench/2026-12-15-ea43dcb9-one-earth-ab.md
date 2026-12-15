# Bench 2026-12-15 · commit ea43dcb9 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 390x844 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-wizards | 40 | 195×422 | 3350.0 | 4950.4 | 5517.4 | 80/80 | 80/80 | 76.3 | 3293.1 | 4899.8 | – | 129 | 2,947,723 | 194,303 |
| placed-hearth | 40 | 195×422 | 1613.1 | 3005.4 | 3553.2 | 80/80 | 80/80 | 50.0 | 1573.9 | 3031.3 | – | 12 | 187,275 | 132,164 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-wizards · placed | frame_ms | 3344.3 | 4769.7 | 40 | 3631.6 | 5082.3 | 40 | 1.09 |
| placed-wizards · placed | work_ms | 26.9 | 77.3 | 40 | 29.1 | 50.7 | 40 | 1.08 |
| placed-wizards · placed | gpu_submit_ms | 3204.1 | 4689.0 | 50 | 3296.6 | 5265.6 | 50 | 1.03 |
| placed-wizards · placed | gpu_scene_ms | 1951.8 | 3048.2 | 50 | 2053.3 | 3184.4 | 50 | 1.05 |
| placed-wizards · placed | draws | 106 | 116 | 40 | 131 | 139 | 40 | 1.24 |
| placed-wizards · placed | vertices | 2,929,519 | 2,937,079 | 40 | 2,978,419 | 2,984,281 | 40 | 1.02 |
| placed-hearth · placed | frame_ms | 280.2 | 479.9 | 40 | 2523.4 | 3232.4 | 40 | 9.01 |
| placed-hearth · placed | work_ms | 14.0 | 34.6 | 40 | 23.3 | 50.5 | 40 | 1.66 |
| placed-hearth · placed | gpu_submit_ms | 260.1 | 436.7 | 50 | 2498.2 | 3216.1 | 50 | 9.61 |
| placed-hearth · placed | gpu_scene_ms | 240.1 | 411.0 | 50 | 275.6 | 397.6 | 50 | 1.15 |
| placed-hearth · placed | draws | 10 | 11 | 40 | 12 | 13 | 40 | 1.20 |
| placed-hearth · placed | vertices | 172,407 | 173,307 | 40 | 187,275 | 188,175 | 40 | 1.09 |


## Summaries

```
Bench placed-wizards · 395.4 s · 40 frames (minimum 40) · 195×422 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 3350.0 · p95 4950.4 · max 5517.4 ms · over 11.1 ms: 80/80 · over 13.9 ms: 80/80
CPU update, encode and submit · median 27.1 · p95 76.3 · max 96.6 ms
GPU submission · median 3293.1 · p95 4899.8 · max 5471.2 ms · over 11.1 ms: 100/100 · over 13.9 ms: 100/100
GPU scene pass · median 2025.6 · p95 3076.1 · max 3502.5 ms
Draw calls per frame · median 129 · p95 139 · max 161
Vertices drawn per frame · median 2,947,723 · p95 2,984,281 · max 3,325,126
A/B interleaved · switch placed (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 3344.3 p95 4769.7 (n 40) · B median 3631.6 p95 5082.3 (n 40) · B/A 1.09
work_ms · A median 26.9 p95 77.3 (n 40) · B median 29.1 p95 50.7 (n 40) · B/A 1.08
gpu_submit_ms · A median 3204.1 p95 4689.0 (n 50) · B median 3296.6 p95 5265.6 (n 50) · B/A 1.03
gpu_scene_ms · A median 1951.8 p95 3048.2 (n 50) · B median 2053.3 p95 3184.4 (n 50) · B/A 1.05
draws · A median 106 p95 116 (n 40) · B median 131 p95 139 (n 40) · B/A 1.24
vertices · A median 2,929,519 p95 2,937,079 (n 40) · B median 2,978,419 p95 2,984,281 (n 40) · B/A 1.02
Animation callbacks skipped while the GPU was busy: 23191
Governor · tier phone · streamed 20 / 300 MB, peak 20 · vertices 194,303 / 400,000 · pressure ok · quality step 0 · evicted 0 items
Note · indirect draws counted without vertices
Page errors: 1
```

```
Bench placed-hearth · 167.5 s · 40 frames (minimum 40) · 195×422 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 1613.1 · p95 3005.4 · max 3553.2 ms · over 11.1 ms: 80/80 · over 13.9 ms: 80/80
CPU update, encode and submit · median 20.3 · p95 50.0 · max 80.1 ms
GPU submission · median 1573.9 · p95 3031.3 · max 3492.9 ms · over 11.1 ms: 100/100 · over 13.9 ms: 100/100
GPU scene pass · median 256.1 · p95 407.4 · max 432.7 ms
Draw calls per frame · median 12 · p95 13 · max 13
Vertices drawn per frame · median 187,275 · p95 188,175 · max 191,115
A/B interleaved · switch placed (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 280.2 p95 479.9 (n 40) · B median 2523.4 p95 3232.4 (n 40) · B/A 9.01
work_ms · A median 14.0 p95 34.6 (n 40) · B median 23.3 p95 50.5 (n 40) · B/A 1.66
gpu_submit_ms · A median 260.1 p95 436.7 (n 50) · B median 2498.2 p95 3216.1 (n 50) · B/A 9.61
gpu_scene_ms · A median 240.1 p95 411.0 (n 50) · B median 275.6 p95 397.6 (n 50) · B/A 1.15
draws · A median 10 p95 11 (n 40) · B median 12 p95 13 (n 40) · B/A 1.20
vertices · A median 172,407 p95 173,307 (n 40) · B median 187,275 p95 188,175 (n 40) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 9506
Governor · tier phone · streamed 10 / 300 MB, peak 10 · vertices 132,164 / 400,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```
