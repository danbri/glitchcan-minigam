# Bench 2026-12-15 · commit 86b5aacd (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dragon-quest | 17 | 480×300 | 4771.4 | 9281.7 | 12140.5 | 37/37 | 37/37 | 50.7 | 4740.8 | 9262.6 | 1636.6 | 6 | 225,750 | 0 |

## Interleaved A/B (A off, B on)

| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dragon-quest · halffield | frame_ms | 6221.3 | 10021.2 | 20 | 2495.0 | 3948.7 | 17 | 0.40 |
| dragon-quest · halffield | work_ms | 14.6 | 50.7 | 20 | 22.0 | 44.1 | 17 | 1.51 |
| dragon-quest · halffield | gpu_submit_ms | 6155.0 | 9958.8 | 25 | 2463.6 | 3877.1 | 22 | 0.40 |
| dragon-quest · halffield | gpu_scene_ms | 500.0 | 846.7 | 25 | 514.2 | 838.1 | 22 | 1.03 |
| dragon-quest · halffield | gpu_fields_ms | 1485.7 | 1975.0 | 5 | 1646.2 | 2719.4 | 22 | 1.11 |
| dragon-quest · halffield | gpu_after_ms | 64.6 | 96.7 | 5 | 74.2 | 98.9 | 22 | 1.15 |
| dragon-quest · halffield | draws | 6 | 6 | 20 | 8 | 8 | 17 | 1.33 |
| dragon-quest · halffield | vertices | 225,750 | 225,750 | 20 | 225,756 | 225,756 | 17 | 1.00 |


## Summaries

```
Bench dragon-quest · 257.4 s · 17 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 4771.4 · p95 9281.7 · max 12140.5 ms · over 11.1 ms: 37/37 · over 13.9 ms: 37/37
CPU update, encode and submit · median 16.2 · p95 50.7 · max 51.8 ms
GPU submission · median 4740.8 · p95 9262.6 · max 12085.4 ms · over 11.1 ms: 47/47 · over 13.9 ms: 47/47
GPU scene pass · median 500.0 · p95 846.7 · max 1191.6 ms
GPU SDF fields pass · median 1636.6 · p95 2719.4 · max 2800.2 ms
GPU after fields · median 73.4 · p95 98.9 · max 125.7 ms
Draw calls per frame · median 6 · p95 8 · max 8
Vertices drawn per frame · median 225,750 · p95 225,756 · max 225,756
A/B interleaved · switch halffield (A off, B on) · blocks of 6 frames, first 2 dropped
frame_ms · A median 6221.3 p95 10021.2 (n 20) · B median 2495.0 p95 3948.7 (n 17) · B/A 0.40
work_ms · A median 14.6 p95 50.7 (n 20) · B median 22.0 p95 44.1 (n 17) · B/A 1.51
gpu_submit_ms · A median 6155.0 p95 9958.8 (n 25) · B median 2463.6 p95 3877.1 (n 22) · B/A 0.40
gpu_scene_ms · A median 500.0 p95 846.7 (n 25) · B median 514.2 p95 838.1 (n 22) · B/A 1.03
gpu_fields_ms · A median 1485.7 p95 1975.0 (n 5) · B median 1646.2 p95 2719.4 (n 22) · B/A 1.11
gpu_after_ms · A median 64.6 p95 96.7 (n 5) · B median 74.2 p95 98.9 (n 22) · B/A 1.15
draws · A median 6 p95 6 (n 20) · B median 8 p95 8 (n 17) · B/A 1.33
vertices · A median 225,750 p95 225,750 (n 20) · B median 225,756 p95 225,756 (n 17) · B/A 1.00
Animation callbacks skipped while the GPU was busy: 14221
Governor · tier quest · streamed 0 / 320 MB, peak 0 · vertices 0 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
