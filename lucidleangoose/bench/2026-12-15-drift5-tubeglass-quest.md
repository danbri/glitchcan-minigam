# Bench 2026-12-15 · commit 53249b25 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest | 18 | 480×300 | 2898.9 | 3799.7 | 4544.4 | 38/38 | 38/38 | 25.0 | 2878.8 | 3814.6 | 3.37 | 50 | 1,174,989 | 429,651 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest · tubeglass | frame_ms | 3384.3 | 3846.7 | 20 | 2832.1 | 3187.2 | 18 | 0.84 |
| titancity-towers-quest · tubeglass | work_ms | 9.60 | 22.2 | 20 | 11.7 | 27.4 | 18 | 1.22 |
| titancity-towers-quest · tubeglass | gpu_submit_ms | 2941.4 | 3814.6 | 25 | 2758.8 | 3592.5 | 23 | 0.94 |
| titancity-towers-quest · tubeglass | gpu_scene_ms | 2879.8 | 3746.5 | 25 | 2555.5 | 3551.4 | 23 | 0.89 |
| titancity-towers-quest · tubeglass | gpu_fields_ms | 2.78 | 7.64 | 15 | 3.50 | 6.38 | 17 | 1.26 |
| titancity-towers-quest · tubeglass | gpu_after_ms | 267.1 | 320.8 | 15 | 263.7 | 360.1 | 17 | 0.99 |
| titancity-towers-quest · tubeglass | draws | 50 | 55 | 20 | 50 | 55 | 18 | 1.00 |
| titancity-towers-quest · tubeglass | vertices | 1,174,989 | 1,295,961 | 20 | 1,174,989 | 1,296,063 | 18 | 1.00 |


## Summaries

```
Bench titancity-towers-quest · 172.8 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 2898.9 · p95 3799.7 · max 4544.4 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 10.6 · p95 25.0 · max 34.8 ms
GPU submission · median 2878.8 · p95 3814.6 · max 5257.1 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 2761.9 · p95 3746.5 · max 4912.0 ms
GPU SDF fields pass · median 3.37 · p95 7.64 · max 1034.7 ms
GPU after fields · median 267.1 · p95 360.1 · max 486.2 ms
Draw calls per frame · median 50 · p95 55 · max 55
Vertices drawn per frame · median 1,174,989 · p95 1,296,063 · max 1,296,063
A/B interleaved · switch tubeglass (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 3384.3 p95 3846.7 (n 20) · B median 2832.1 p95 3187.2 (n 18) · B/A 0.84
work_ms · A median 9.60 p95 22.2 (n 20) · B median 11.7 p95 27.4 (n 18) · B/A 1.22
gpu_submit_ms · A median 2941.4 p95 3814.6 (n 25) · B median 2758.8 p95 3592.5 (n 23) · B/A 0.94
gpu_scene_ms · A median 2879.8 p95 3746.5 (n 25) · B median 2555.5 p95 3551.4 (n 23) · B/A 0.89
gpu_fields_ms · A median 2.78 p95 7.64 (n 15) · B median 3.50 p95 6.38 (n 17) · B/A 1.26
gpu_after_ms · A median 267.1 p95 320.8 (n 15) · B median 263.7 p95 360.1 (n 17) · B/A 0.99
draws · A median 50 p95 55 (n 20) · B median 50 p95 55 (n 18) · B/A 1.00
vertices · A median 1,174,989 p95 1,295,961 (n 20) · B median 1,174,989 p95 1,296,063 (n 18) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 10286
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 429,651 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
