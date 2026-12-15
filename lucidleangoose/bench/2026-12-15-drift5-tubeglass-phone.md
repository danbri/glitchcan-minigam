# Bench 2026-12-15 · commit 53249b25 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-phone | 18 | 480×300 | 3355.8 | 6191.3 | 7378.9 | 38/38 | 38/38 | 29.9 | 3509.8 | 6390.8 | 0.55 | 50 | 1,138,971 | 429,651 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-towers-phone · tubeglass | frame_ms | 4115.0 | 6619.0 | 20 | 2814.2 | 4776.4 | 18 | 0.68 |
| titancity-towers-phone · tubeglass | work_ms | 13.8 | 29.9 | 20 | 10.0 | 25.3 | 18 | 0.72 |
| titancity-towers-phone · tubeglass | gpu_submit_ms | 3814.2 | 6538.1 | 25 | 2792.3 | 5439.2 | 23 | 0.73 |
| titancity-towers-phone · tubeglass | gpu_scene_ms | 3686.9 | 6477.9 | 25 | 2488.4 | 5388.0 | 23 | 0.68 |
| titancity-towers-phone · tubeglass | gpu_fields_ms | 0.93 | 19.8 | 13 | 0.34 | 15.5 | 16 | 0.37 |
| titancity-towers-phone · tubeglass | gpu_after_ms | 280.7 | 383.7 | 13 | 255.9 | 382.9 | 16 | 0.91 |
| titancity-towers-phone · tubeglass | draws | 50 | 55 | 20 | 50 | 55 | 18 | 1.00 |
| titancity-towers-phone · tubeglass | vertices | 1,194,609 | 1,225,623 | 20 | 1,137,567 | 1,224,531 | 18 | 0.95 |


## Summaries

```
Bench titancity-towers-phone · 212.3 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 3355.8 · p95 6191.3 · max 7378.9 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 11.1 · p95 29.9 · max 56.6 ms
GPU submission · median 3509.8 · p95 6390.8 · max 7341.3 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 3094.9 · p95 6340.9 · max 7257.4 ms
GPU SDF fields pass · median 0.55 · p95 19.8 · max 921.4 ms
GPU after fields · median 259.7 · p95 384.6 · max 453.2 ms
Draw calls per frame · median 50 · p95 55 · max 55
Vertices drawn per frame · median 1,138,971 · p95 1,224,531 · max 1,230,159
A/B interleaved · switch tubeglass (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 4115.0 p95 6619.0 (n 20) · B median 2814.2 p95 4776.4 (n 18) · B/A 0.68
work_ms · A median 13.8 p95 29.9 (n 20) · B median 10.0 p95 25.3 (n 18) · B/A 0.72
gpu_submit_ms · A median 3814.2 p95 6538.1 (n 25) · B median 2792.3 p95 5439.2 (n 23) · B/A 0.73
gpu_scene_ms · A median 3686.9 p95 6477.9 (n 25) · B median 2488.4 p95 5388.0 (n 23) · B/A 0.68
gpu_fields_ms · A median 0.93 p95 19.8 (n 13) · B median 0.34 p95 15.5 (n 16) · B/A 0.37
gpu_after_ms · A median 280.7 p95 383.7 (n 13) · B median 255.9 p95 382.9 (n 16) · B/A 0.91
draws · A median 50 p95 55 (n 20) · B median 50 p95 55 (n 18) · B/A 1.00
vertices · A median 1,194,609 p95 1,225,623 (n 20) · B median 1,137,567 p95 1,224,531 (n 18) · B/A 0.95
Animation callbacks skipped while the GPU was busy: 12581
Governor · tier phone · streamed 4 / 300 MB, peak 0 · vertices 429,651 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
