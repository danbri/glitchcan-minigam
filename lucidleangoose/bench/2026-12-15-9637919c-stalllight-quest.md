# Bench 2026-12-15 · commit 9637919c (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-quest | 18 | 480×300 | 6569.4 | 13530.8 | 14167.1 | 38/38 | 38/38 | 68.5 | 6469.1 | 13503.5 | – | 51 | 1,385,223 | 508,755 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-quest · stalllight | frame_ms | 6569.4 | 11395.0 | 20 | 6795.4 | 13530.8 | 18 | 1.03 |
| titancity-market-quest · stalllight | work_ms | 26.6 | 87.9 | 20 | 41.6 | 60.9 | 18 | 1.56 |
| titancity-market-quest · stalllight | gpu_submit_ms | 6078.4 | 11346.0 | 25 | 6508.8 | 13503.5 | 23 | 1.07 |
| titancity-market-quest · stalllight | gpu_scene_ms | 4939.4 | 9353.3 | 25 | 5490.1 | 10590.4 | 23 | 1.11 |
| titancity-market-quest · stalllight | draws | 51 | 60 | 20 | 51 | 60 | 18 | 1.00 |
| titancity-market-quest · stalllight | vertices | 1,385,223 | 1,577,277 | 20 | 1,385,223 | 1,571,895 | 18 | 1.00 |


## Summaries

```
Bench titancity-market-quest · 386.8 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 6569.4 · p95 13530.8 · max 14167.1 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 28.7 · p95 68.5 · max 126.6 ms
GPU submission · median 6469.1 · p95 13503.5 · max 14097.2 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 5181.1 · p95 10590.4 · max 11279.2 ms
Draw calls per frame · median 51 · p95 60 · max 60
Vertices drawn per frame · median 1,385,223 · p95 1,575,747 · max 1,581,003
A/B interleaved · switch stalllight (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 6569.4 p95 11395.0 (n 20) · B median 6795.4 p95 13530.8 (n 18) · B/A 1.03
work_ms · A median 26.6 p95 87.9 (n 20) · B median 41.6 p95 60.9 (n 18) · B/A 1.56
gpu_submit_ms · A median 6078.4 p95 11346.0 (n 25) · B median 6508.8 p95 13503.5 (n 23) · B/A 1.07
gpu_scene_ms · A median 4939.4 p95 9353.3 (n 25) · B median 5490.1 p95 10590.4 (n 23) · B/A 1.11
draws · A median 51 p95 60 (n 20) · B median 51 p95 60 (n 18) · B/A 1.00
vertices · A median 1,385,223 p95 1,577,277 (n 20) · B median 1,385,223 p95 1,571,895 (n 18) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 22574
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 508,755 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
