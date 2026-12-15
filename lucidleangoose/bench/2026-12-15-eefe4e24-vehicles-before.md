# Bench 2026-12-15 · commit eefe4e24 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| moglob-street | 0 | 480×300 | – | – | – | – | – | 492.0 | 23528.0 | 23528.0 | – | 81 | 4,229,868 | 303,273 |
| moglob-street [gputime=split] | 1 | 480×300 | 19523.5 | 19523.5 | 19523.5 | 1/1 | 1/1 | 270.7 | 20623.3 | 20623.3 | 1656.0 | 85 | 4,244,052 | 311,194 |
| moglob-night | 1 | 480×300 | 13228.4 | 13228.4 | 13228.4 | 1/1 | 1/1 | 494.8 | 13065.6 | 13065.6 | – | 86 | 4,249,017 | 308,949 |
| moglob-night [gputime=split] | 1 | 480×300 | 13874.0 | 13874.0 | 13874.0 | 1/1 | 1/1 | 912.2 | 15268.5 | 15268.5 | 587.2 | 86 | 4,249,017 | 308,949 |


## Summaries

```
Bench moglob-street · 30.3 s · 0 frames · 480×300 · software WebGPU · timestamps on
CPU update, encode and submit · median 492.0 · p95 492.0 · max 492.0 ms
GPU submission · median 23528.0 · p95 23528.0 · max 23528.0 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
GPU scene pass · median 15288.2 · p95 15288.2 · max 15288.2 ms
Draw calls per frame · median 81 · p95 81 · max 81
Vertices drawn per frame · median 4,229,868 · p95 4,229,868 · max 4,229,868
Animation callbacks skipped while the GPU was busy: 1499
Governor · tier desktop · streamed 9 / 700 MB, peak 9 · vertices 303,273 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-street [gputime=split] · 30.4 s · 1 frames · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 19523.5 · p95 19523.5 · max 19523.5 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
CPU update, encode and submit · median 270.7 · p95 270.7 · max 270.7 ms
GPU submission · median 20623.3 · p95 20623.3 · max 20623.3 ms · over 11.1 ms: 2/2 · over 13.9 ms: 2/2
GPU scene pass before fields · median 12888.1 · p95 12888.1 · max 12888.1 ms
GPU SDF fields pass · median 1656.0 · p95 1656.0 · max 1656.0 ms
GPU after fields · median 553.9 · p95 553.9 · max 553.9 ms
Draw calls per frame · median 85 · p95 85 · max 85
Vertices drawn per frame · median 4,244,052 · p95 4,244,052 · max 4,244,052
Animation callbacks skipped while the GPU was busy: 1712
Governor · tier desktop · streamed 11 / 700 MB, peak 11 · vertices 311,194 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-night · 30.4 s · 1 frames · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 13228.4 · p95 13228.4 · max 13228.4 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
CPU update, encode and submit · median 494.8 · p95 494.8 · max 494.8 ms
GPU submission · median 13065.6 · p95 13065.6 · max 13065.6 ms · over 11.1 ms: 2/2 · over 13.9 ms: 2/2
GPU scene pass · median 7197.9 · p95 7197.9 · max 7197.9 ms
Draw calls per frame · median 86 · p95 86 · max 86
Vertices drawn per frame · median 4,249,017 · p95 4,249,017 · max 4,249,017
Animation callbacks skipped while the GPU was busy: 1632
Governor · tier desktop · streamed 11 / 700 MB, peak 11 · vertices 308,949 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-night [gputime=split] · 30.3 s · 1 frames · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 13874.0 · p95 13874.0 · max 13874.0 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
CPU update, encode and submit · median 912.2 · p95 912.2 · max 912.2 ms
GPU submission · median 15268.5 · p95 15268.5 · max 15268.5 ms · over 11.1 ms: 2/2 · over 13.9 ms: 2/2
GPU scene pass before fields · median 6656.4 · p95 6656.4 · max 6656.4 ms
GPU SDF fields pass · median 587.2 · p95 587.2 · max 587.2 ms
GPU after fields · median 552.5 · p95 552.5 · max 552.5 ms
Draw calls per frame · median 86 · p95 86 · max 86
Vertices drawn per frame · median 4,249,017 · p95 4,249,017 · max 4,249,017
Animation callbacks skipped while the GPU was busy: 1575
Governor · tier desktop · streamed 11 / 700 MB, peak 11 · vertices 308,949 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```
