# Bench 2026-12-15 · commit b1a485bb

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity | 24 | 480×300 | 5077.0 | 9153.1 | 12143.9 | 48/48 | 48/48 | 63.3 | 5012.0 | 8805.9 | – | 62 | 2,156,136 | 588,720 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity · finish | frame_ms | 5065.1 | 9153.1 | 24 | 5264.7 | 8864.4 | 24 | 1.04 |
| titancity · finish | work_ms | 21.1 | 77.4 | 24 | 33.7 | 58.5 | 24 | 1.60 |
| titancity · finish | gpu_submit_ms | 4831.0 | 9105.3 | 30 | 5227.6 | 8805.9 | 30 | 1.08 |
| titancity · finish | gpu_scene_ms | 4750.1 | 9038.3 | 30 | 4736.8 | 7490.0 | 30 | 1.00 |
| titancity · finish | draws | 62 | 69 | 24 | 63 | 70 | 24 | 1.02 |
| titancity · finish | vertices | 2,156,136 | 2,260,962 | 24 | 2,156,139 | 2,255,277 | 24 | 1.00 |


## Summaries

```
Bench titancity · 390.0 s · 24 frames (minimum 24) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 5077.0 · p95 9153.1 · max 12143.9 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
CPU update, encode and submit · median 29.4 · p95 63.3 · max 109.1 ms
GPU submission · median 5012.0 · p95 8805.9 · max 12087.9 ms · over 11.1 ms: 60/60 · over 13.9 ms: 60/60
GPU scene pass · median 4736.8 · p95 7490.0 · max 10105.6 ms
Draw calls per frame · median 62 · p95 70 · max 70
Vertices drawn per frame · median 2,156,136 · p95 2,260,890 · max 2,260,962
A/B interleaved · switch finish (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 5065.1 p95 9153.1 (n 24) · B median 5264.7 p95 8864.4 (n 24) · B/A 1.04
work_ms · A median 21.1 p95 77.4 (n 24) · B median 33.7 p95 58.5 (n 24) · B/A 1.60
gpu_submit_ms · A median 4831.0 p95 9105.3 (n 30) · B median 5227.6 p95 8805.9 (n 30) · B/A 1.08
gpu_scene_ms · A median 4750.1 p95 9038.3 (n 30) · B median 4736.8 p95 7490.0 (n 30) · B/A 1.00
draws · A median 62 p95 69 (n 24) · B median 63 p95 70 (n 24) · B/A 1.02
vertices · A median 2,156,136 p95 2,260,962 (n 24) · B median 2,156,139 p95 2,255,277 (n 24) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 23009
Governor · tier desktop · streamed 6 / 700 MB, peak 0 · vertices 588,720 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
```
