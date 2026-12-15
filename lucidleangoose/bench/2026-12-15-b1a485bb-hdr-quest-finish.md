# Bench 2026-12-15 · commit b1a485bb

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-quest | 24 | 480×300 | 6199.3 | 8710.2 | 10442.1 | 48/48 | 48/48 | 81.3 | 5846.2 | 9110.7 | – | 41 | 1,237,680 | 396,641 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-quest · finish | frame_ms | 5629.6 | 8710.2 | 24 | 6217.7 | 8594.1 | 24 | 1.10 |
| titancity-quest · finish | work_ms | 32.5 | 86.6 | 24 | 31.2 | 65.5 | 24 | 0.96 |
| titancity-quest · finish | gpu_submit_ms | 5537.5 | 9110.7 | 30 | 6220.7 | 9243.3 | 30 | 1.12 |
| titancity-quest · finish | gpu_scene_ms | 5306.5 | 7593.4 | 30 | 6158.1 | 8385.6 | 30 | 1.16 |
| titancity-quest · finish | draws | 41 | 47 | 24 | 42 | 48 | 24 | 1.02 |
| titancity-quest · finish | vertices | 1,237,680 | 1,480,026 | 24 | 1,237,683 | 1,479,993 | 24 | 1.00 |


## Summaries

```
Bench titancity-quest · 445.8 s · 24 frames (minimum 24) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 6199.3 · p95 8710.2 · max 10442.1 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
CPU update, encode and submit · median 31.2 · p95 81.3 · max 92.6 ms
GPU submission · median 5846.2 · p95 9110.7 · max 10398.6 ms · over 11.1 ms: 60/60 · over 13.9 ms: 60/60
GPU scene pass · median 5767.8 · p95 7970.8 · max 8843.1 ms
Draw calls per frame · median 41 · p95 48 · max 48
Vertices drawn per frame · median 1,237,680 · p95 1,480,026 · max 1,481,181
A/B interleaved · switch finish (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 5629.6 p95 8710.2 (n 24) · B median 6217.7 p95 8594.1 (n 24) · B/A 1.10
work_ms · A median 32.5 p95 86.6 (n 24) · B median 31.2 p95 65.5 (n 24) · B/A 0.96
gpu_submit_ms · A median 5537.5 p95 9110.7 (n 30) · B median 6220.7 p95 9243.3 (n 30) · B/A 1.12
gpu_scene_ms · A median 5306.5 p95 7593.4 (n 30) · B median 6158.1 p95 8385.6 (n 30) · B/A 1.16
draws · A median 41 p95 47 (n 24) · B median 42 p95 48 (n 24) · B/A 1.02
vertices · A median 1,237,680 p95 1,480,026 (n 24) · B median 1,237,683 p95 1,479,993 (n 24) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 26165
Governor · tier quest · streamed 5 / 320 MB, peak 0 · vertices 396,641 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
