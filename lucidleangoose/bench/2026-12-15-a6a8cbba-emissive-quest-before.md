# Bench 2026-12-15 · commit a6a8cbba (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-quest | 16 | 480×300 | 6449.2 | 8462.8 | 8695.9 | 15/15 | 15/15 | 133.6 | 6408.2 | 8641.5 | – | 42 | 1,270,767 | 390,536 |


## Summaries

```
Bench titancity-quest · 108.1 s · 16 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 6449.2 · p95 8462.8 · max 8695.9 ms · over 11.1 ms: 15/15 · over 13.9 ms: 15/15
CPU update, encode and submit · median 63.4 · p95 133.6 · max 188.8 ms
GPU submission · median 6408.2 · p95 8641.5 · max 8747.4 ms · over 11.1 ms: 16/16 · over 13.9 ms: 16/16
GPU scene pass · median 6132.3 · p95 7203.8 · max 7473.4 ms
Draw calls per frame · median 42 · p95 48 · max 48
Vertices drawn per frame · median 1,270,767 · p95 1,480,029 · max 1,480,029
Animation callbacks skipped while the GPU was busy: 6293
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 390,536 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
