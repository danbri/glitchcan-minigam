# Bench 2026-12-15 · commit a6a8cbba (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-phone | 16 | 480×300 | 9148.9 | 12624.0 | 13957.7 | 32/32 | 32/32 | 75.5 | 9107.3 | 13432.0 | – | 47 | 1,185,339 | 396,641 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-phone · focus | frame_ms | 10938.6 | 13509.1 | 16 | 9148.9 | 12290.5 | 16 | 0.84 |
| titancity-phone · focus | work_ms | 40.7 | 101.1 | 16 | 30.2 | 70.0 | 16 | 0.74 |
| titancity-phone · focus | gpu_submit_ms | 9898.0 | 13432.0 | 20 | 9107.3 | 12304.6 | 20 | 0.92 |
| titancity-phone · focus | gpu_scene_ms | 7950.3 | 11645.3 | 20 | 9042.3 | 12159.1 | 20 | 1.14 |
| titancity-phone · focus | draws | 47 | 59 | 16 | 47 | 59 | 16 | 1.00 |
| titancity-phone · focus | vertices | 1,186,743 | 1,430,553 | 16 | 1,185,339 | 1,421,913 | 16 | 1.00 |


## Summaries

```
Bench titancity-phone · 428.0 s · 16 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 9148.9 · p95 12624.0 · max 13957.7 ms · over 11.1 ms: 32/32 · over 13.9 ms: 32/32
CPU update, encode and submit · median 35.8 · p95 75.5 · max 126.6 ms
GPU submission · median 9107.3 · p95 13432.0 · max 13888.7 ms · over 11.1 ms: 40/40 · over 13.9 ms: 40/40
GPU scene pass · median 7950.3 · p95 11770.6 · max 13469.0 ms
Draw calls per frame · median 47 · p95 59 · max 59
Vertices drawn per frame · median 1,185,339 · p95 1,430,337 · max 1,430,553
A/B interleaved · switch focus (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 10938.6 p95 13509.1 (n 16) · B median 9148.9 p95 12290.5 (n 16) · B/A 0.84
work_ms · A median 40.7 p95 101.1 (n 16) · B median 30.2 p95 70.0 (n 16) · B/A 0.74
gpu_submit_ms · A median 9898.0 p95 13432.0 (n 20) · B median 9107.3 p95 12304.6 (n 20) · B/A 0.92
gpu_scene_ms · A median 7950.3 p95 11645.3 (n 20) · B median 9042.3 p95 12159.1 (n 20) · B/A 1.14
draws · A median 47 p95 59 (n 16) · B median 47 p95 59 (n 16) · B/A 1.00
vertices · A median 1,186,743 p95 1,430,553 (n 16) · B median 1,185,339 p95 1,421,913 (n 16) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 24808
Governor · tier phone · streamed 5 / 300 MB, peak 0 · vertices 396,641 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
