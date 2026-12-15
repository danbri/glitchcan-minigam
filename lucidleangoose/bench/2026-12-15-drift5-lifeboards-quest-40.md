# Bench 2026-12-15 · commit 53249b25 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest | 42 | 480×300 | 2753.8 | 3129.5 | 4162.7 | 84/84 | 84/84 | 20.2 | 2712.0 | 3120.6 | 15.2 | 47 | 1,191,705 | 429,651 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest · lifeboards | frame_ms | 2763.8 | 3129.5 | 42 | 2753.8 | 3031.2 | 42 | 1.00 |
| titancity-towers-quest · lifeboards | work_ms | 10.2 | 20.8 | 42 | 8.90 | 17.9 | 42 | 0.87 |
| titancity-towers-quest · lifeboards | gpu_submit_ms | 2710.0 | 3296.2 | 63 | 2715.3 | 3094.2 | 63 | 1.00 |
| titancity-towers-quest · lifeboards | gpu_scene_ms | 2664.6 | 3044.3 | 63 | 2665.8 | 3060.0 | 63 | 1.00 |
| titancity-towers-quest · lifeboards | gpu_fields_ms | 15.6 | 29.5 | 30 | 15.2 | 24.3 | 31 | 0.97 |
| titancity-towers-quest · lifeboards | gpu_after_ms | 12.7 | 310.8 | 30 | 12.5 | 268.2 | 31 | 0.99 |
| titancity-towers-quest · lifeboards | draws | 47 | 55 | 42 | 47 | 55 | 42 | 1.00 |
| titancity-towers-quest · lifeboards | vertices | 1,191,705 | 1,296,369 | 42 | 1,191,705 | 1,296,369 | 42 | 1.00 |


## Summaries

```
Bench titancity-towers-quest · 455.0 s · 42 frames (minimum 40) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 2753.8 · p95 3129.5 · max 4162.7 ms · over 11.1 ms: 84/84 · over 13.9 ms: 84/84
CPU update, encode and submit · median 9.70 · p95 20.2 · max 28.3 ms
GPU submission · median 2712.0 · p95 3120.6 · max 3916.6 ms · over 11.1 ms: 126/126 · over 13.9 ms: 126/126
GPU scene pass · median 2665.8 · p95 3060.0 · max 3544.0 ms
GPU SDF fields pass · median 15.2 · p95 29.0 · max 1346.7 ms
GPU after fields · median 12.6 · p95 268.2 · max 403.3 ms
Draw calls per frame · median 47 · p95 55 · max 55
Vertices drawn per frame · median 1,191,705 · p95 1,296,369 · max 1,296,369
A/B interleaved · switch lifeboards (A off, B on) · blocks of 4 frames, first 2 dropped
frame_ms · A median 2763.8 p95 3129.5 (n 42) · B median 2753.8 p95 3031.2 (n 42) · B/A 1.00
work_ms · A median 10.2 p95 20.8 (n 42) · B median 8.90 p95 17.9 (n 42) · B/A 0.87
gpu_submit_ms · A median 2710.0 p95 3296.2 (n 63) · B median 2715.3 p95 3094.2 (n 63) · B/A 1.00
gpu_scene_ms · A median 2664.6 p95 3044.3 (n 63) · B median 2665.8 p95 3060.0 (n 63) · B/A 1.00
gpu_fields_ms · A median 15.6 p95 29.5 (n 30) · B median 15.2 p95 24.3 (n 31) · B/A 0.97
gpu_after_ms · A median 12.7 p95 310.8 (n 30) · B median 12.5 p95 268.2 (n 31) · B/A 0.99
draws · A median 47 p95 55 (n 42) · B median 47 p95 55 (n 42) · B/A 1.00
vertices · A median 1,191,705 p95 1,296,369 (n 42) · B median 1,191,705 p95 1,296,369 (n 42) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 27093
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 429,651 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
