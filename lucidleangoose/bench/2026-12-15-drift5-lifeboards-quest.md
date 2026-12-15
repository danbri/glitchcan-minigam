# Bench 2026-12-15 · commit 53249b25 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest | 18 | 480×300 | 3518.6 | 5714.5 | 5985.4 | 38/38 | 38/38 | 46.9 | 3504.5 | 5691.4 | 2.43 | 50 | 1,174,989 | 429,651 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-quest · lifeboards | frame_ms | 2863.7 | 5386.6 | 20 | 5180.0 | 5913.7 | 18 | 1.81 |
| titancity-towers-quest · lifeboards | work_ms | 13.3 | 34.8 | 20 | 17.5 | 50.9 | 18 | 1.32 |
| titancity-towers-quest · lifeboards | gpu_submit_ms | 2803.9 | 5463.1 | 25 | 5035.3 | 5836.7 | 23 | 1.80 |
| titancity-towers-quest · lifeboards | gpu_scene_ms | 2559.6 | 5412.8 | 25 | 3960.6 | 5778.6 | 23 | 1.55 |
| titancity-towers-quest · lifeboards | gpu_fields_ms | 2.09 | 6.67 | 16 | 3.04 | 7.40 | 16 | 1.46 |
| titancity-towers-quest · lifeboards | gpu_after_ms | 242.6 | 356.0 | 16 | 243.6 | 448.9 | 16 | 1.00 |
| titancity-towers-quest · lifeboards | draws | 50 | 55 | 20 | 50 | 55 | 18 | 1.00 |
| titancity-towers-quest · lifeboards | vertices | 1,183,071 | 1,295,961 | 20 | 1,174,989 | 1,296,063 | 18 | 0.99 |


## Summaries

```
Bench titancity-towers-quest · 215.2 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 3518.6 · p95 5714.5 · max 5985.4 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 15.1 · p95 46.9 · max 66.7 ms
GPU submission · median 3504.5 · p95 5691.4 · max 5894.8 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 3097.7 · p95 5607.8 · max 5835.1 ms
GPU SDF fields pass · median 2.43 · p95 7.40 · max 1349.1 ms
GPU after fields · median 242.6 · p95 434.8 · max 455.5 ms
Draw calls per frame · median 50 · p95 55 · max 55
Vertices drawn per frame · median 1,174,989 · p95 1,296,063 · max 1,296,063
A/B interleaved · switch lifeboards (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 2863.7 p95 5386.6 (n 20) · B median 5180.0 p95 5913.7 (n 18) · B/A 1.81
work_ms · A median 13.3 p95 34.8 (n 20) · B median 17.5 p95 50.9 (n 18) · B/A 1.32
gpu_submit_ms · A median 2803.9 p95 5463.1 (n 25) · B median 5035.3 p95 5836.7 (n 23) · B/A 1.80
gpu_scene_ms · A median 2559.6 p95 5412.8 (n 25) · B median 3960.6 p95 5778.6 (n 23) · B/A 1.55
gpu_fields_ms · A median 2.09 p95 6.67 (n 16) · B median 3.04 p95 7.40 (n 16) · B/A 1.46
gpu_after_ms · A median 242.6 p95 356.0 (n 16) · B median 243.6 p95 448.9 (n 16) · B/A 1.00
draws · A median 50 p95 55 (n 20) · B median 50 p95 55 (n 18) · B/A 1.00
vertices · A median 1,183,071 p95 1,295,961 (n 20) · B median 1,174,989 p95 1,296,063 (n 18) · B/A 0.99
Animation callbacks skipped while the GPU was busy: 12763
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 429,651 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
