# Bench 2026-12-15 · commit 624cf39e (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-phone | 42 | 480×300 | 9999.1 | 14210.9 | 16294.1 | 84/84 | 84/84 | 69.8 | 9953.9 | 14157.2 | 60.2 | 60 | 1,400,979 | 527,303 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-market-phone · focus | frame_ms | 10123.6 | 13167.9 | 42 | 9972.4 | 15275.7 | 42 | 0.98 |
| titancity-market-phone · focus | work_ms | 27.2 | 59.7 | 42 | 32.5 | 69.8 | 42 | 1.20 |
| titancity-market-phone · focus | gpu_submit_ms | 10064.4 | 13141.9 | 42 | 9906.4 | 15236.7 | 42 | 0.98 |
| titancity-market-phone · focus | gpu_scene_ms | 7895.0 | 10811.0 | 84 | 7755.4 | 11927.0 | 84 | 0.98 |
| titancity-market-phone · focus | gpu_fields_ms | 61.9 | 113.5 | 84 | 59.1 | 138.5 | 84 | 0.95 |
| titancity-market-phone · focus | gpu_after_ms | 1550.9 | 2866.2 | 84 | 1607.7 | 3293.9 | 84 | 1.04 |
| titancity-market-phone · focus | draws | 60 | 67 | 42 | 60 | 67 | 42 | 1.00 |
| titancity-market-phone · focus | vertices | 1,400,187 | 1,577,211 | 42 | 1,401,177 | 1,577,211 | 42 | 1.00 |


## Summaries

```
Bench titancity-market-phone · 1674.4 s · 42 frames (minimum 40) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 9999.1 · p95 14210.9 · max 16294.1 ms · over 11.1 ms: 84/84 · over 13.9 ms: 84/84
CPU update, encode and submit · median 30.1 · p95 69.8 · max 95.4 ms
GPU submission · median 9953.9 · p95 14157.2 · max 16221.4 ms · over 11.1 ms: 84/84 · over 13.9 ms: 84/84
GPU scene pass · median 7844.0 · p95 11849.2 · max 15629.0 ms
GPU SDF fields pass · median 60.2 · p95 130.6 · max 2703.0 ms
GPU after fields · median 1563.9 · p95 3241.9 · max 4130.7 ms
Draw calls per frame · median 60 · p95 67 · max 67
Vertices drawn per frame · median 1,400,979 · p95 1,577,211 · max 1,595,697
A/B interleaved · switch focus (A off, B on) · blocks of 2 frames, first 1 dropped
frame_ms · A median 10123.6 p95 13167.9 (n 42) · B median 9972.4 p95 15275.7 (n 42) · B/A 0.98
work_ms · A median 27.2 p95 59.7 (n 42) · B median 32.5 p95 69.8 (n 42) · B/A 1.20
gpu_submit_ms · A median 10064.4 p95 13141.9 (n 42) · B median 9906.4 p95 15236.7 (n 42) · B/A 0.98
gpu_scene_ms · A median 7895.0 p95 10811.0 (n 84) · B median 7755.4 p95 11927.0 (n 84) · B/A 0.98
gpu_fields_ms · A median 61.9 p95 113.5 (n 84) · B median 59.1 p95 138.5 (n 84) · B/A 0.95
gpu_after_ms · A median 1550.9 p95 2866.2 (n 84) · B median 1607.7 p95 3293.9 (n 84) · B/A 1.04
draws · A median 60 p95 67 (n 42) · B median 60 p95 67 (n 42) · B/A 1.00
vertices · A median 1,400,187 p95 1,577,211 (n 42) · B median 1,401,177 p95 1,577,211 (n 42) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 98108
Governor · tier phone · streamed 4 / 300 MB, peak 0 · vertices 527,303 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
