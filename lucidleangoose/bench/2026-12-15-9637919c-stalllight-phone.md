# Bench 2026-12-15 · commit 9637919c (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-phone | 18 | 480×300 | 11497.7 | 15505.8 | 18588.9 | 38/38 | 38/38 | 75.1 | 11344.8 | 15464.0 | – | 51 | 1,338,279 | 508,755 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-phone · stalllight | frame_ms | 10629.9 | 15150.3 | 20 | 11965.3 | 15505.8 | 18 | 1.13 |
| titancity-market-phone · stalllight | work_ms | 30.6 | 90.0 | 20 | 38.8 | 64.8 | 18 | 1.27 |
| titancity-market-phone · stalllight | gpu_submit_ms | 10566.3 | 15464.0 | 25 | 11588.2 | 15411.9 | 23 | 1.10 |
| titancity-market-phone · stalllight | gpu_scene_ms | 8350.7 | 12403.0 | 25 | 9456.0 | 12886.9 | 23 | 1.13 |
| titancity-market-phone · stalllight | draws | 51 | 59 | 20 | 51 | 59 | 18 | 1.00 |
| titancity-market-phone · stalllight | vertices | 1,338,531 | 1,527,453 | 20 | 1,338,279 | 1,518,609 | 18 | 1.00 |


## Summaries

```
Bench titancity-market-phone · 615.6 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 11497.7 · p95 15505.8 · max 18588.9 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 33.3 · p95 75.1 · max 116.2 ms
GPU submission · median 11344.8 · p95 15464.0 · max 18520.8 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 9215.7 · p95 12886.9 · max 15633.7 ms
Draw calls per frame · median 51 · p95 59 · max 59
Vertices drawn per frame · median 1,338,279 · p95 1,525,617 · max 1,531,683
A/B interleaved · switch stalllight (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 10629.9 p95 15150.3 (n 20) · B median 11965.3 p95 15505.8 (n 18) · B/A 1.13
work_ms · A median 30.6 p95 90.0 (n 20) · B median 38.8 p95 64.8 (n 18) · B/A 1.27
gpu_submit_ms · A median 10566.3 p95 15464.0 (n 25) · B median 11588.2 p95 15411.9 (n 23) · B/A 1.10
gpu_scene_ms · A median 8350.7 p95 12403.0 (n 25) · B median 9456.0 p95 12886.9 (n 23) · B/A 1.13
draws · A median 51 p95 59 (n 20) · B median 51 p95 59 (n 18) · B/A 1.00
vertices · A median 1,338,531 p95 1,527,453 (n 20) · B median 1,338,279 p95 1,518,609 (n 18) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 35482
Governor · tier phone · streamed 4 / 300 MB, peak 0 · vertices 508,755 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
