# Bench 2026-12-15 · commit a6a8cbba (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-quest | 16 | 480×300 | 6437.8 | 12073.4 | 12793.1 | 32/32 | 32/32 | 110.1 | 6371.0 | 11881.5 | – | 47 | 1,239,195 | 396,641 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-quest · market | frame_ms | 6437.8 | 11297.4 | 16 | 10413.5 | 12073.4 | 16 | 1.62 |
| titancity-quest · market | work_ms | 55.5 | 110.1 | 16 | 40.1 | 78.2 | 16 | 0.72 |
| titancity-quest · market | gpu_submit_ms | 6371.0 | 11352.8 | 20 | 10244.5 | 11881.5 | 20 | 1.61 |
| titancity-quest · market | gpu_scene_ms | 5932.7 | 10147.4 | 20 | 8382.3 | 11474.6 | 20 | 1.41 |
| titancity-quest · market | draws | 47 | 51 | 16 | 47 | 59 | 16 | 1.00 |
| titancity-quest · market | vertices | 1,239,987 | 1,414,971 | 16 | 1,239,195 | 1,497,657 | 16 | 1.00 |


## Summaries

```
Bench titancity-quest · 371.4 s · 16 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 6437.8 · p95 12073.4 · max 12793.1 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
CPU update, encode and submit · median 44.9 · p95 110.1 · max 179.6 ms
GPU submission · median 6371.0 · p95 11881.5 · max 12757.2 ms · over 11.1 ms: 40/40 · over 13.9 ms: 40/40
GPU scene pass · median 5932.7 · p95 11188.0 · max 12626.1 ms
Draw calls per frame · median 47 · p95 59 · max 59
Vertices drawn per frame · median 1,239,195 · p95 1,497,657 · max 1,500,465
A/B interleaved · switch market (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 6437.8 p95 11297.4 (n 16) · B median 10413.5 p95 12073.4 (n 16) · B/A 1.62
work_ms · A median 55.5 p95 110.1 (n 16) · B median 40.1 p95 78.2 (n 16) · B/A 0.72
gpu_submit_ms · A median 6371.0 p95 11352.8 (n 20) · B median 10244.5 p95 11881.5 (n 20) · B/A 1.61
gpu_scene_ms · A median 5932.7 p95 10147.4 (n 20) · B median 8382.3 p95 11474.6 (n 20) · B/A 1.41
draws · A median 47 p95 51 (n 16) · B median 47 p95 59 (n 16) · B/A 1.00
vertices · A median 1,239,987 p95 1,414,971 (n 16) · B median 1,239,195 p95 1,497,657 (n 16) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 21597
Governor · tier quest · streamed 5 / 320 MB, peak 0 · vertices 396,641 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
