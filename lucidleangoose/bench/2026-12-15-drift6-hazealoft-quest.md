# Bench 2026-12-15 · commit 99078dfb (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest | 42 | 480×300 | 2851.9 | 8695.0 | 13820.1 | 84/84 | 84/84 | 38.7 | 2840.4 | 8622.9 | 20.8 | 47 | 1,240,593 | 443,955 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest · hazealoft | frame_ms | 2768.1 | 8955.4 | 42 | 2883.6 | 7758.8 | 42 | 1.04 |
| titancity-towers-quest · hazealoft | work_ms | 9.30 | 34.8 | 42 | 10.5 | 38.7 | 42 | 1.13 |
| titancity-towers-quest · hazealoft | gpu_submit_ms | 2756.8 | 8925.0 | 42 | 2860.3 | 7673.3 | 42 | 1.04 |
| titancity-towers-quest · hazealoft | gpu_scene_ms | 2702.0 | 9700.7 | 84 | 2780.3 | 8496.4 | 84 | 1.03 |
| titancity-towers-quest · hazealoft | gpu_fields_ms | 21.8 | 53.0 | 31 | 20.0 | 30.3 | 32 | 0.92 |
| titancity-towers-quest · hazealoft | gpu_after_ms | 10.4 | 295.5 | 31 | 10.2 | 306.6 | 32 | 0.99 |
| titancity-towers-quest · hazealoft | draws | 47 | 55 | 42 | 47 | 55 | 42 | 1.00 |
| titancity-towers-quest · hazealoft | vertices | 1,240,593 | 1,345,329 | 42 | 1,240,593 | 1,345,329 | 42 | 1.00 |


## Summaries

```
Bench titancity-towers-quest · 629.9 s · 42 frames (minimum 40) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 2851.9 · p95 8695.0 · max 13820.1 ms · over 11.1 ms: 84/84 · over 13.9 ms: 84/84
CPU update, encode and submit · median 9.30 · p95 38.7 · max 108.0 ms
GPU submission · median 2840.4 · p95 8622.9 · max 13759.5 ms · over 11.1 ms: 84/84 · over 13.9 ms: 84/84
GPU scene pass · median 2720.1 · p95 8812.7 · max 14143.8 ms
GPU SDF fields pass · median 20.8 · p95 33.6 · max 1860.9 ms
GPU after fields · median 10.2 · p95 306.6 · max 432.4 ms
Draw calls per frame · median 47 · p95 55 · max 55
Vertices drawn per frame · median 1,240,593 · p95 1,345,329 · max 1,345,329
A/B interleaved · switch hazealoft (A off, B on) · blocks of 2 frames, first 1 dropped
frame_ms · A median 2768.1 p95 8955.4 (n 42) · B median 2883.6 p95 7758.8 (n 42) · B/A 1.04
work_ms · A median 9.30 p95 34.8 (n 42) · B median 10.5 p95 38.7 (n 42) · B/A 1.13
gpu_submit_ms · A median 2756.8 p95 8925.0 (n 42) · B median 2860.3 p95 7673.3 (n 42) · B/A 1.04
gpu_scene_ms · A median 2702.0 p95 9700.7 (n 84) · B median 2780.3 p95 8496.4 (n 84) · B/A 1.03
gpu_fields_ms · A median 21.8 p95 53.0 (n 31) · B median 20.0 p95 30.3 (n 32) · B/A 0.92
gpu_after_ms · A median 10.4 p95 295.5 (n 31) · B median 10.2 p95 306.6 (n 32) · B/A 0.99
draws · A median 47 p95 55 (n 42) · B median 47 p95 55 (n 42) · B/A 1.00
vertices · A median 1,240,593 p95 1,345,329 (n 42) · B median 1,240,593 p95 1,345,329 (n 42) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 37243
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 443,955 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
