# Bench 2026-12-15 · commit 9c283758 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 390x844 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth [gputime=split] | 48 | 195×422 | 890.9 | 1325.1 | 1551.6 | 96/96 | 96/96 | 35.0 | 874.3 | 1335.2 | 601.1 | 16 | 184,827 | 123,935 |
| placed-hearth [gputime=split] | 48 | 195×422 | 881.2 | 1583.0 | 1906.3 | 96/96 | 96/96 | 32.1 | 778.3 | 1653.9 | 550.0 | 16 | 184,827 | 123,935 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| placed-hearth [gputime=split] · placed | frame_ms | 304.5 | 408.6 | 48 | 1180.4 | 1362.2 | 48 | 3.88 |
| placed-hearth [gputime=split] · placed | work_ms | 13.0 | 35.0 | 48 | 17.1 | 51.2 | 48 | 1.31 |
| placed-hearth [gputime=split] · placed | gpu_submit_ms | 273.2 | 378.3 | 72 | 1164.5 | 1377.7 | 72 | 4.26 |
| placed-hearth [gputime=split] · placed | gpu_scene_ms | 209.0 | 279.7 | 72 | 206.7 | 245.8 | 72 | 0.99 |
| placed-hearth [gputime=split] · placed | gpu_fields_ms | 10.8 | 958.5 | 96 | 836.7 | 1064.8 | 96 | 77.35 |
| placed-hearth [gputime=split] · placed | gpu_after_ms | 12.8 | 19.3 | 96 | 14.1 | 19.7 | 96 | 1.10 |
| placed-hearth [gputime=split] · placed | draws | 15 | 15 | 48 | 16 | 17 | 48 | 1.07 |
| placed-hearth [gputime=split] · placed | vertices | 170,091 | 170,751 | 48 | 184,827 | 188,667 | 48 | 1.09 |
| placed-hearth [gputime=split] · placed | frame_ms | 301.4 | 423.1 | 48 | 1139.4 | 1841.6 | 48 | 3.78 |
| placed-hearth [gputime=split] · placed | work_ms | 12.0 | 28.9 | 48 | 16.8 | 34.0 | 48 | 1.40 |
| placed-hearth [gputime=split] · placed | gpu_submit_ms | 282.4 | 385.4 | 72 | 1114.4 | 1707.4 | 72 | 3.95 |
| placed-hearth [gputime=split] · placed | gpu_scene_ms | 214.4 | 296.4 | 72 | 204.4 | 308.4 | 72 | 0.95 |
| placed-hearth [gputime=split] · placed | gpu_fields_ms | 11.1 | 1096.7 | 96 | 806.0 | 1329.3 | 96 | 72.52 |
| placed-hearth [gputime=split] · placed | gpu_after_ms | 12.5 | 19.6 | 96 | 11.7 | 19.8 | 96 | 0.94 |
| placed-hearth [gputime=split] · placed | draws | 15 | 15 | 48 | 16 | 17 | 48 | 1.07 |
| placed-hearth [gputime=split] · placed | vertices | 170,091 | 170,751 | 48 | 184,827 | 188,667 | 48 | 1.09 |


## Summaries

```
Bench placed-hearth [gputime=split] · 143.8 s · 48 frames (minimum 48) · 195×422 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 890.9 · p95 1325.1 · max 1551.6 ms · over 11.1 ms: 96/96 · over 13.9 ms: 96/96
CPU update, encode and submit · median 14.0 · p95 35.0 · max 69.0 ms
GPU submission · median 874.3 · p95 1335.2 · max 1601.7 ms · over 11.1 ms: 144/144 · over 13.9 ms: 144/144
GPU scene pass before fields · median 207.4 · p95 273.4 · max 344.6 ms
GPU SDF fields pass · median 601.1 · p95 1053.3 · max 1205.5 ms
GPU after fields · median 13.4 · p95 19.7 · max 28.9 ms
Draw calls per frame · median 16 · p95 17 · max 17
Vertices drawn per frame · median 184,827 · p95 185,727 · max 188,667
A/B interleaved · switch placed (A off, B on) · blocks of 4 frames, first 2 dropped
frame_ms · A median 304.5 p95 408.6 (n 48) · B median 1180.4 p95 1362.2 (n 48) · B/A 3.88
work_ms · A median 13.0 p95 35.0 (n 48) · B median 17.1 p95 51.2 (n 48) · B/A 1.31
gpu_submit_ms · A median 273.2 p95 378.3 (n 72) · B median 1164.5 p95 1377.7 (n 72) · B/A 4.26
gpu_scene_ms · A median 209.0 p95 279.7 (n 72) · B median 206.7 p95 245.8 (n 72) · B/A 0.99
gpu_fields_ms · A median 10.8 p95 958.5 (n 96) · B median 836.7 p95 1064.8 (n 96) · B/A 77.35
gpu_after_ms · A median 12.8 p95 19.3 (n 96) · B median 14.1 p95 19.7 (n 96) · B/A 1.10
draws · A median 15 p95 15 (n 48) · B median 16 p95 17 (n 48) · B/A 1.07
vertices · A median 170,091 p95 170,751 (n 48) · B median 184,827 p95 188,667 (n 48) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 8312
Governor · tier phone · streamed 8 / 300 MB, peak 8 · vertices 123,935 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```

```
Bench placed-hearth [gputime=split] · 147.5 s · 48 frames (minimum 48) · 195×422 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 881.2 · p95 1583.0 · max 1906.3 ms · over 11.1 ms: 96/96 · over 13.9 ms: 96/96
CPU update, encode and submit · median 13.0 · p95 32.1 · max 43.6 ms
GPU submission · median 778.3 · p95 1653.9 · max 1856.8 ms · over 11.1 ms: 144/144 · over 13.9 ms: 144/144
GPU scene pass before fields · median 207.6 · p95 308.0 · max 350.8 ms
GPU SDF fields pass · median 550.0 · p95 1212.4 · max 1466.2 ms
GPU after fields · median 12.1 · p95 19.8 · max 32.5 ms
Draw calls per frame · median 16 · p95 17 · max 17
Vertices drawn per frame · median 184,827 · p95 185,727 · max 188,667
A/B interleaved · switch placed (A off, B on) · blocks of 4 frames, first 2 dropped
frame_ms · A median 301.4 p95 423.1 (n 48) · B median 1139.4 p95 1841.6 (n 48) · B/A 3.78
work_ms · A median 12.0 p95 28.9 (n 48) · B median 16.8 p95 34.0 (n 48) · B/A 1.40
gpu_submit_ms · A median 282.4 p95 385.4 (n 72) · B median 1114.4 p95 1707.4 (n 72) · B/A 3.95
gpu_scene_ms · A median 214.4 p95 296.4 (n 72) · B median 204.4 p95 308.4 (n 72) · B/A 0.95
gpu_fields_ms · A median 11.1 p95 1096.7 (n 96) · B median 806.0 p95 1329.3 (n 96) · B/A 72.52
gpu_after_ms · A median 12.5 p95 19.6 (n 96) · B median 11.7 p95 19.8 (n 96) · B/A 0.94
draws · A median 15 p95 15 (n 48) · B median 16 p95 17 (n 48) · B/A 1.07
vertices · A median 170,091 p95 170,751 (n 48) · B median 184,827 p95 188,667 (n 48) · B/A 1.09
Animation callbacks skipped while the GPU was busy: 8505
Governor · tier quest · streamed 8 / 320 MB, peak 8 · vertices 123,935 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
