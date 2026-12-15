# Bench 2026-12-15 · commit 53249b25 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-quest | 18 | 480×300 | 3053.4 | 3350.7 | 3655.6 | 38/38 | 38/38 | 19.3 | 2960.4 | 3370.9 | 13.8 | 57 | 1,391,313 | 511,399 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-quest · stalllight | frame_ms | 3062.6 | 3233.5 | 20 | 3053.4 | 3350.7 | 18 | 1.00 |
| titancity-market-quest · stalllight | work_ms | 9.40 | 19.3 | 20 | 10.7 | 15.4 | 18 | 1.14 |
| titancity-market-quest · stalllight | gpu_submit_ms | 3018.1 | 3541.2 | 25 | 2952.8 | 3324.2 | 23 | 0.98 |
| titancity-market-quest · stalllight | gpu_scene_ms | 2416.5 | 2877.9 | 25 | 2398.1 | 2829.9 | 23 | 0.99 |
| titancity-market-quest · stalllight | gpu_fields_ms | 14.4 | 20.5 | 30 | 13.7 | 18.6 | 28 | 0.95 |
| titancity-market-quest · stalllight | gpu_after_ms | 522.1 | 681.9 | 30 | 503.2 | 629.8 | 28 | 0.96 |
| titancity-market-quest · stalllight | draws | 57 | 65 | 20 | 57 | 65 | 18 | 1.00 |
| titancity-market-quest · stalllight | vertices | 1,391,313 | 1,583,799 | 20 | 1,391,313 | 1,578,417 | 18 | 1.00 |


## Summaries

```
Bench titancity-market-quest · 174.0 s · 18 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 3053.4 · p95 3350.7 · max 3655.6 ms · over 11.1 ms: 38/38 · over 13.9 ms: 38/38
CPU update, encode and submit · median 9.60 · p95 19.3 · max 26.5 ms
GPU submission · median 2960.4 · p95 3370.9 · max 3635.5 ms · over 11.1 ms: 48/48 · over 13.9 ms: 48/48
GPU scene pass · median 2413.4 · p95 2872.3 · max 3034.7 ms
GPU SDF fields pass · median 13.8 · p95 19.5 · max 1230.6 ms
GPU after fields · median 514.9 · p95 671.5 · max 2569.3 ms
Draw calls per frame · median 57 · p95 65 · max 65
Vertices drawn per frame · median 1,391,313 · p95 1,582,269 · max 1,587,525
A/B interleaved · switch stalllight (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 3062.6 p95 3233.5 (n 20) · B median 3053.4 p95 3350.7 (n 18) · B/A 1.00
work_ms · A median 9.40 p95 19.3 (n 20) · B median 10.7 p95 15.4 (n 18) · B/A 1.14
gpu_submit_ms · A median 3018.1 p95 3541.2 (n 25) · B median 2952.8 p95 3324.2 (n 23) · B/A 0.98
gpu_scene_ms · A median 2416.5 p95 2877.9 (n 25) · B median 2398.1 p95 2829.9 (n 23) · B/A 0.99
gpu_fields_ms · A median 14.4 p95 20.5 (n 30) · B median 13.7 p95 18.6 (n 28) · B/A 0.95
gpu_after_ms · A median 522.1 p95 681.9 (n 30) · B median 503.2 p95 629.8 (n 28) · B/A 0.96
draws · A median 57 p95 65 (n 20) · B median 57 p95 65 (n 18) · B/A 1.00
vertices · A median 1,391,313 p95 1,583,799 (n 20) · B median 1,391,313 p95 1,578,417 (n 18) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 10363
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 511,399 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
