# Bench 2026-12-15 · commit a6a8cbba (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-phone | 16 | 480×300 | 6142.9 | 11397.0 | 15604.4 | 32/32 | 32/32 | 60.4 | 5953.7 | 14207.3 | – | 47 | 1,185,339 | 396,641 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-phone · market | frame_ms | 6142.9 | 9618.5 | 16 | 6248.4 | 11397.0 | 16 | 1.02 |
| titancity-phone · market | work_ms | 31.8 | 58.2 | 16 | 19.6 | 62.4 | 16 | 0.62 |
| titancity-phone · market | gpu_submit_ms | 5953.7 | 9566.1 | 20 | 6215.4 | 14207.3 | 20 | 1.04 |
| titancity-phone · market | gpu_scene_ms | 5358.7 | 7943.0 | 20 | 5291.9 | 14070.6 | 20 | 0.99 |
| titancity-phone · market | draws | 47 | 53 | 16 | 47 | 59 | 16 | 1.00 |
| titancity-phone · market | vertices | 1,186,743 | 1,406,709 | 16 | 1,185,339 | 1,421,913 | 16 | 1.00 |


## Summaries

```
Bench titancity-phone · 326.3 s · 16 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 6142.9 · p95 11397.0 · max 15604.4 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
CPU update, encode and submit · median 21.2 · p95 60.4 · max 69.5 ms
GPU submission · median 5953.7 · p95 14207.3 · max 15552.3 ms · over 11.1 ms: 40/40 · over 13.9 ms: 40/40
GPU scene pass · median 5304.2 · p95 14070.6 · max 15390.5 ms
Draw calls per frame · median 47 · p95 59 · max 59
Vertices drawn per frame · median 1,185,339 · p95 1,421,913 · max 1,424,721
A/B interleaved · switch market (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 6142.9 p95 9618.5 (n 16) · B median 6248.4 p95 11397.0 (n 16) · B/A 1.02
work_ms · A median 31.8 p95 58.2 (n 16) · B median 19.6 p95 62.4 (n 16) · B/A 0.62
gpu_submit_ms · A median 5953.7 p95 9566.1 (n 20) · B median 6215.4 p95 14207.3 (n 20) · B/A 1.04
gpu_scene_ms · A median 5358.7 p95 7943.0 (n 20) · B median 5291.9 p95 14070.6 (n 20) · B/A 0.99
draws · A median 47 p95 53 (n 16) · B median 47 p95 59 (n 16) · B/A 1.00
vertices · A median 1,186,743 p95 1,406,709 (n 16) · B median 1,185,339 p95 1,421,913 (n 16) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 18970
Governor · tier phone · streamed 5 / 300 MB, peak 0 · vertices 396,641 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
