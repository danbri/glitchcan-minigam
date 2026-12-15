# Bench 2026-12-15 · commit 1fc37886 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 390x844 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth | 30 | 195×422 | 444.2 | 2687.4 | 3109.3 | 62/62 | 62/62 | 49.6 | 382.2 | 2624.2 | – | 13 | 175,293 | 132,164 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth · placed | frame_ms | 286.9 | 410.4 | 32 | 2094.0 | 2953.9 | 30 | 7.30 |
| placed-hearth · placed | work_ms | 12.9 | 41.1 | 32 | 22.8 | 64.1 | 30 | 1.77 |
| placed-hearth · placed | gpu_submit_ms | 256.3 | 366.7 | 40 | 1907.5 | 2806.1 | 38 | 7.44 |
| placed-hearth · placed | gpu_scene_ms | 204.4 | 287.8 | 40 | 211.1 | 332.3 | 38 | 1.03 |
| placed-hearth · placed | draws | 13 | 13 | 32 | 15 | 15 | 30 | 1.15 |
| placed-hearth · placed | vertices | 173,013 | 173,313 | 32 | 188,001 | 191,121 | 30 | 1.09 |


## Summaries

```
Bench placed-hearth · 108.0 s · 30 frames (minimum 30) · 195×422 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 444.2 · p95 2687.4 · max 3109.3 ms · over 11.1 ms: 62/62 · over 13.9 ms: 62/62
CPU update, encode and submit · median 16.4 · p95 49.6 · max 68.3 ms
GPU submission · median 382.2 · p95 2624.2 · max 3024.4 ms · over 11.1 ms: 78/78 · over 13.9 ms: 78/78
GPU scene pass · median 205.7 · p95 302.3 · max 366.3 ms
Draw calls per frame · median 13 · p95 15 · max 15
Vertices drawn per frame · median 175,293 · p95 188,181 · max 191,121
A/B interleaved · switch placed (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 286.9 p95 410.4 (n 32) · B median 2094.0 p95 2953.9 (n 30) · B/A 7.30
work_ms · A median 12.9 p95 41.1 (n 32) · B median 22.8 p95 64.1 (n 30) · B/A 1.77
gpu_submit_ms · A median 256.3 p95 366.7 (n 40) · B median 1907.5 p95 2806.1 (n 38) · B/A 7.44
gpu_scene_ms · A median 204.4 p95 287.8 (n 40) · B median 211.1 p95 332.3 (n 38) · B/A 1.03
draws · A median 13 p95 13 (n 32) · B median 15 p95 15 (n 30) · B/A 1.15
vertices · A median 173,013 p95 173,313 (n 32) · B median 188,001 p95 191,121 (n 30) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 6220
Governor · tier phone · streamed 10 / 300 MB, peak 10 · vertices 132,164 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
