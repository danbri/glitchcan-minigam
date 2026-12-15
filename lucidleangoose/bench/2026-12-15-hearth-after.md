# Bench 2026-12-15 · commit 1fc37886 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 390x844 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth | 30 | 195×422 | 369.1 | 2514.0 | 2718.4 | 62/62 | 62/62 | 37.4 | 397.1 | 2464.3 | – | 13 | 173,313 | 132,164 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth · placed | frame_ms | 238.4 | 313.9 | 32 | 2070.7 | 2618.7 | 30 | 8.69 |
| placed-hearth · placed | work_ms | 8.50 | 17.0 | 32 | 14.1 | 39.2 | 30 | 1.66 |
| placed-hearth · placed | gpu_submit_ms | 214.1 | 295.6 | 40 | 1934.8 | 2482.2 | 38 | 9.04 |
| placed-hearth · placed | gpu_scene_ms | 176.9 | 247.7 | 40 | 193.5 | 316.3 | 38 | 1.09 |
| placed-hearth · placed | draws | 12 | 13 | 32 | 15 | 15 | 30 | 1.25 |
| placed-hearth · placed | vertices | 172,413 | 173,313 | 32 | 187,413 | 191,193 | 30 | 1.09 |


## Summaries

```
Bench placed-hearth · 93.5 s · 30 frames (minimum 30) · 195×422 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 369.1 · p95 2514.0 · max 2718.4 ms · over 11.1 ms: 62/62 · over 13.9 ms: 62/62
CPU update, encode and submit · median 10.5 · p95 37.4 · max 62.2 ms
GPU submission · median 397.1 · p95 2464.3 · max 2682.3 ms · over 11.1 ms: 78/78 · over 13.9 ms: 78/78
GPU scene pass · median 179.0 · p95 292.4 · max 328.7 ms
Draw calls per frame · median 13 · p95 15 · max 15
Vertices drawn per frame · median 173,313 · p95 188,253 · max 191,193
A/B interleaved · switch placed (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 238.4 p95 313.9 (n 32) · B median 2070.7 p95 2618.7 (n 30) · B/A 8.69
work_ms · A median 8.50 p95 17.0 (n 32) · B median 14.1 p95 39.2 (n 30) · B/A 1.66
gpu_submit_ms · A median 214.1 p95 295.6 (n 40) · B median 1934.8 p95 2482.2 (n 38) · B/A 9.04
gpu_scene_ms · A median 176.9 p95 247.7 (n 40) · B median 193.5 p95 316.3 (n 38) · B/A 1.09
draws · A median 12 p95 13 (n 32) · B median 15 p95 15 (n 30) · B/A 1.25
vertices · A median 172,413 p95 173,313 (n 32) · B median 187,413 p95 191,193 (n 30) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 5399
Governor · tier phone · streamed 10 / 300 MB, peak 10 · vertices 132,164 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
