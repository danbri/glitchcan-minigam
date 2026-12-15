# Bench 2026-12-15 · commit 9c283758 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 390x844 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth [gputime=split] | 48 | 195×422 | 1138.9 | 2324.8 | 2792.0 | 96/96 | 96/96 | 57.9 | 1012.5 | 2266.5 | 809.1 | 16 | 187,359 | 132,164 |
| placed-hearth [gputime=split] | 48 | 195×422 | 827.5 | 1950.5 | 2252.4 | 96/96 | 96/96 | 40.3 | 809.9 | 1876.6 | 629.0 | 16 | 187,359 | 132,164 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth [gputime=split] · placed | frame_ms | 373.7 | 523.4 | 48 | 1783.1 | 2490.8 | 48 | 4.77 |
| placed-hearth [gputime=split] · placed | work_ms | 13.6 | 38.4 | 48 | 22.5 | 77.9 | 48 | 1.65 |
| placed-hearth [gputime=split] · placed | gpu_submit_ms | 345.4 | 497.6 | 72 | 1711.5 | 2460.7 | 72 | 4.96 |
| placed-hearth [gputime=split] · placed | gpu_scene_ms | 264.5 | 409.2 | 72 | 265.2 | 384.7 | 72 | 1.00 |
| placed-hearth [gputime=split] · placed | gpu_fields_ms | 13.1 | 1701.0 | 96 | 1094.9 | 1885.8 | 96 | 83.55 |
| placed-hearth [gputime=split] · placed | gpu_after_ms | 15.0 | 25.0 | 96 | 16.1 | 27.1 | 96 | 1.07 |
| placed-hearth [gputime=split] · placed | draws | 14 | 15 | 48 | 17 | 17 | 48 | 1.21 |
| placed-hearth [gputime=split] · placed | vertices | 172,419 | 176,259 | 48 | 187,599 | 188,259 | 48 | 1.09 |
| placed-hearth [gputime=split] · placed | frame_ms | 359.9 | 470.9 | 48 | 1610.0 | 2034.0 | 48 | 4.47 |
| placed-hearth [gputime=split] · placed | work_ms | 11.1 | 26.0 | 48 | 20.8 | 48.3 | 48 | 1.87 |
| placed-hearth [gputime=split] · placed | gpu_submit_ms | 325.6 | 434.5 | 72 | 1610.8 | 1969.0 | 72 | 4.95 |
| placed-hearth [gputime=split] · placed | gpu_scene_ms | 249.3 | 328.6 | 72 | 237.7 | 342.5 | 72 | 0.95 |
| placed-hearth [gputime=split] · placed | gpu_fields_ms | 12.0 | 1394.5 | 96 | 1075.8 | 1526.8 | 96 | 89.70 |
| placed-hearth [gputime=split] · placed | gpu_after_ms | 14.0 | 24.0 | 96 | 15.3 | 30.1 | 96 | 1.09 |
| placed-hearth [gputime=split] · placed | draws | 14 | 15 | 48 | 17 | 17 | 48 | 1.21 |
| placed-hearth [gputime=split] · placed | vertices | 172,419 | 176,259 | 48 | 187,599 | 188,259 | 48 | 1.09 |


## Summaries

```
Bench placed-hearth [gputime=split] · 204.1 s · 48 frames (minimum 48) · 195×422 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 1138.9 · p95 2324.8 · max 2792.0 ms · over 11.1 ms: 96/96 · over 13.9 ms: 96/96
CPU update, encode and submit · median 19.0 · p95 57.9 · max 100.0 ms
GPU submission · median 1012.5 · p95 2266.5 · max 2995.1 ms · over 11.1 ms: 144/144 · over 13.9 ms: 144/144
GPU scene pass before fields · median 264.6 · p95 409.2 · max 503.0 ms
GPU SDF fields pass · median 809.1 · p95 1863.7 · max 2516.5 ms
GPU after fields · median 15.3 · p95 25.9 · max 39.6 ms
Draw calls per frame · median 16 · p95 17 · max 17
Vertices drawn per frame · median 187,359 · p95 188,259 · max 191,199
A/B interleaved · switch placed (A off, B on) · blocks of 4 frames, first 2 dropped
frame_ms · A median 373.7 p95 523.4 (n 48) · B median 1783.1 p95 2490.8 (n 48) · B/A 4.77
work_ms · A median 13.6 p95 38.4 (n 48) · B median 22.5 p95 77.9 (n 48) · B/A 1.65
gpu_submit_ms · A median 345.4 p95 497.6 (n 72) · B median 1711.5 p95 2460.7 (n 72) · B/A 4.96
gpu_scene_ms · A median 264.5 p95 409.2 (n 72) · B median 265.2 p95 384.7 (n 72) · B/A 1.00
gpu_fields_ms · A median 13.1 p95 1701.0 (n 96) · B median 1094.9 p95 1885.8 (n 96) · B/A 83.55
gpu_after_ms · A median 15.0 p95 25.0 (n 96) · B median 16.1 p95 27.1 (n 96) · B/A 1.07
draws · A median 14 p95 15 (n 48) · B median 17 p95 17 (n 48) · B/A 1.21
vertices · A median 172,419 p95 176,259 (n 48) · B median 187,599 p95 188,259 (n 48) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 11675
Governor · tier phone · streamed 10 / 300 MB, peak 10 · vertices 132,164 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```

```
Bench placed-hearth [gputime=split] · 184.4 s · 48 frames (minimum 48) · 195×422 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 827.5 · p95 1950.5 · max 2252.4 ms · over 11.1 ms: 96/96 · over 13.9 ms: 96/96
CPU update, encode and submit · median 14.7 · p95 40.3 · max 50.4 ms
GPU submission · median 809.9 · p95 1876.6 · max 2216.4 ms · over 11.1 ms: 144/144 · over 13.9 ms: 144/144
GPU scene pass before fields · median 238.1 · p95 342.5 · max 399.7 ms
GPU SDF fields pass · median 629.0 · p95 1472.6 · max 1786.7 ms
GPU after fields · median 14.6 · p95 25.0 · max 36.5 ms
Draw calls per frame · median 16 · p95 17 · max 17
Vertices drawn per frame · median 187,359 · p95 188,259 · max 191,199
A/B interleaved · switch placed (A off, B on) · blocks of 4 frames, first 2 dropped
frame_ms · A median 359.9 p95 470.9 (n 48) · B median 1610.0 p95 2034.0 (n 48) · B/A 4.47
work_ms · A median 11.1 p95 26.0 (n 48) · B median 20.8 p95 48.3 (n 48) · B/A 1.87
gpu_submit_ms · A median 325.6 p95 434.5 (n 72) · B median 1610.8 p95 1969.0 (n 72) · B/A 4.95
gpu_scene_ms · A median 249.3 p95 328.6 (n 72) · B median 237.7 p95 342.5 (n 72) · B/A 0.95
gpu_fields_ms · A median 12.0 p95 1394.5 (n 96) · B median 1075.8 p95 1526.8 (n 96) · B/A 89.70
gpu_after_ms · A median 14.0 p95 24.0 (n 96) · B median 15.3 p95 30.1 (n 96) · B/A 1.09
draws · A median 14 p95 15 (n 48) · B median 17 p95 17 (n 48) · B/A 1.21
vertices · A median 172,419 p95 176,259 (n 48) · B median 187,599 p95 188,259 (n 48) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 10591
Governor · tier quest · streamed 10 / 320 MB, peak 10 · vertices 132,164 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
