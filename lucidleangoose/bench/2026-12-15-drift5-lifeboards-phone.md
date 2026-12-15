# Bench 2026-12-15 · commit 53249b25 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-phone | 18 | 480×300 | 4718.1 | 6728.5 | 8061.4 | 38/38 | 38/38 | 48.3 | 4701.3 | 6128.3 | 1.09 | 50 | 1,138,971 | 429,651 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-phone · lifeboards | frame_ms | 4749.4 | 7739.5 | 20 | 4620.2 | 5841.3 | 18 | 0.97 |
| titancity-towers-phone · lifeboards | work_ms | 17.9 | 46.7 | 20 | 19.2 | 48.4 | 18 | 1.07 |
| titancity-towers-phone · lifeboards | gpu_submit_ms | 4701.3 | 7716.9 | 25 | 4647.0 | 5830.2 | 23 | 0.99 |
| titancity-towers-phone · lifeboards | gpu_scene_ms | 4642.6 | 6980.3 | 25 | 4560.2 | 5550.7 | 23 | 0.98 |
| titancity-towers-phone · lifeboards | gpu_fields_ms | 1.20 | 5.23 | 12 | 0.80 | 34.5 | 14 | 0.67 |
| titancity-towers-phone · lifeboards | gpu_after_ms | 488.7 | 676.4 | 12 | 415.0 | 555.4 | 14 | 0.85 |
| titancity-towers-phone · lifeboards | draws | 51 | 55 | 20 | 50 | 55 | 18 | 0.98 |
| titancity-towers-phone · lifeboards | vertices | 1,224,429 | 1,228,755 | 20 | 1,137,567 | 1,224,531 | 18 | 0.93 |


## Summaries

```
Bench titancity-towers-phone · 262.3 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 4718.1 · p95 6728.5 · max 8061.4 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 17.9 · p95 48.3 · max 58.1 ms
GPU submission · median 4701.3 · p95 6128.3 · max 8008.5 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 4599.0 · p95 5787.1 · max 7130.1 ms
GPU SDF fields pass · median 1.09 · p95 34.5 · max 1184.3 ms
GPU after fields · median 483.7 · p95 676.4 · max 763.5 ms
Draw calls per frame · median 50 · p95 55 · max 55
Vertices drawn per frame · median 1,138,971 · p95 1,224,531 · max 1,230,159
A/B interleaved · switch lifeboards (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 4749.4 p95 7739.5 (n 20) · B median 4620.2 p95 5841.3 (n 18) · B/A 0.97
work_ms · A median 17.9 p95 46.7 (n 20) · B median 19.2 p95 48.4 (n 18) · B/A 1.07
gpu_submit_ms · A median 4701.3 p95 7716.9 (n 25) · B median 4647.0 p95 5830.2 (n 23) · B/A 0.99
gpu_scene_ms · A median 4642.6 p95 6980.3 (n 25) · B median 4560.2 p95 5550.7 (n 23) · B/A 0.98
gpu_fields_ms · A median 1.20 p95 5.23 (n 12) · B median 0.80 p95 34.5 (n 14) · B/A 0.67
gpu_after_ms · A median 488.7 p95 676.4 (n 12) · B median 415.0 p95 555.4 (n 14) · B/A 0.85
draws · A median 51 p95 55 (n 20) · B median 50 p95 55 (n 18) · B/A 0.98
vertices · A median 1,224,429 p95 1,228,755 (n 20) · B median 1,137,567 p95 1,224,531 (n 18) · B/A 0.93
Animation callbacks skipped while the GPU was busy: 15554
Governor · tier phone · streamed 4 / 300 MB, peak 0 · vertices 429,651 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
