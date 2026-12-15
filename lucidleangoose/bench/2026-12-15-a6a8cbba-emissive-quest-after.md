# Bench 2026-12-15 · commit a6a8cbba (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| titancity-quest | 16 | 480×300 | 7321.4 | 10118.9 | 11276.3 | 15/15 | 15/15 | 104.8 | 8052.2 | 11196.7 | – | 47 | 1,270,875 | 390,536 |


## Summaries

```
Bench titancity-quest · 125.3 s · 16 frames (minimum 16) · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 7321.4 · p95 10118.9 · max 11276.3 ms · over 11.1 ms: 15/15 · over 13.9 ms: 15/15
CPU update, encode and submit · median 51.5 · p95 104.8 · max 140.5 ms
GPU submission · median 8052.2 · p95 11196.7 · max 12236.1 ms · over 11.1 ms: 16/16 · over 13.9 ms: 16/16
GPU scene pass · median 6994.4 · p95 8312.8 · max 9284.9 ms
Draw calls per frame · median 47 · p95 58 · max 59
Vertices drawn per frame · median 1,270,875 · p95 1,498,371 · max 1,500,501
Animation callbacks skipped while the GPU was busy: 7295
Governor · tier quest · streamed 4 / 320 MB, peak 0 · vertices 390,536 / 400,000 · pressure ok · quality step 0 · evicted 0 items
```
