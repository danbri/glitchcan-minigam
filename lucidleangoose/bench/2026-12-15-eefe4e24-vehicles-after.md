# Bench 2026-12-15 · commit eefe4e24 (working tree has changes)

**Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.**

Browser: chromium_headless_shell-1243 headless 158.0.8127.88 · adapter: google swiftshader · viewport 960x600 · Rendering 0.5 · made by `node scripts/bench.mjs` (docs/bench-20261214.md).

| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| moglob-street | 1 | 480×300 | 20772.0 | 20772.0 | 20772.0 | 1/1 | 1/1 | 177.6 | 20554.9 | 20554.9 | – | 103 | 4,406,988 | 311,194 |
| moglob-street [gputime=split] | 0 | 480×300 | – | – | – | – | – | 291.5 | 23534.6 | 23534.6 | 1598.5 | 99 | 4,392,804 | 303,273 |
| moglob-night | 1 | 480×300 | 16923.8 | 16923.8 | 16923.8 | 1/1 | 1/1 | 1481.8 | 13276.6 | 13276.6 | – | 90 | 4,595,580 | 332,506 |
| moglob-night [gputime=split] | 1 | 480×300 | 13369.7 | 13369.7 | 13369.7 | 1/1 | 1/1 | 997.9 | 14306.5 | 14306.5 | 592.2 | 86 | 4,249,017 | 308,949 |


## Summaries

```
Bench moglob-street · 30.3 s · 1 frames · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 20772.0 · p95 20772.0 · max 20772.0 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
CPU update, encode and submit · median 177.6 · p95 177.6 · max 177.6 ms
GPU submission · median 20554.9 · p95 20554.9 · max 20554.9 ms · over 11.1 ms: 2/2 · over 13.9 ms: 2/2
GPU scene pass · median 15796.4 · p95 15796.4 · max 15796.4 ms
Draw calls per frame · median 103 · p95 103 · max 103
Vertices drawn per frame · median 4,406,988 · p95 4,406,988 · max 4,406,988
Animation callbacks skipped while the GPU was busy: 1660
Governor · tier desktop · streamed 11 / 700 MB, peak 11 · vertices 311,194 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-street [gputime=split] · 30.3 s · 0 frames · 480×300 · software WebGPU · timestamps on, split
CPU update, encode and submit · median 291.5 · p95 291.5 · max 291.5 ms
GPU submission · median 23534.6 · p95 23534.6 · max 23534.6 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
GPU scene pass before fields · median 11463.6 · p95 11463.6 · max 11463.6 ms
GPU SDF fields pass · median 1598.5 · p95 1598.5 · max 1598.5 ms
GPU after fields · median 582.0 · p95 582.0 · max 582.0 ms
Draw calls per frame · median 99 · p95 99 · max 99
Vertices drawn per frame · median 4,392,804 · p95 4,392,804 · max 4,392,804
Animation callbacks skipped while the GPU was busy: 1666
Governor · tier desktop · streamed 9 / 700 MB, peak 9 · vertices 303,273 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-night · 30.4 s · 1 frames · 480×300 · software WebGPU · timestamps on
Frame interval (CPU clock) · median 16923.8 · p95 16923.8 · max 16923.8 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
CPU update, encode and submit · median 1481.8 · p95 1481.8 · max 1481.8 ms
GPU submission · median 13276.6 · p95 13276.6 · max 13276.6 ms · over 11.1 ms: 2/2 · over 13.9 ms: 2/2
GPU scene pass · median 9357.4 · p95 9357.4 · max 9357.4 ms
Draw calls per frame · median 90 · p95 90 · max 90
Vertices drawn per frame · median 4,595,580 · p95 4,595,580 · max 4,595,580
Animation callbacks skipped while the GPU was busy: 1551
Governor · tier desktop · streamed 14 / 700 MB, peak 12 · vertices 332,506 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```

```
Bench moglob-night [gputime=split] · 30.3 s · 1 frames · 480×300 · software WebGPU · timestamps on, split
Frame interval (CPU clock) · median 13369.7 · p95 13369.7 · max 13369.7 ms · over 11.1 ms: 1/1 · over 13.9 ms: 1/1
CPU update, encode and submit · median 997.9 · p95 997.9 · max 997.9 ms
GPU submission · median 14306.5 · p95 14306.5 · max 14306.5 ms · over 11.1 ms: 2/2 · over 13.9 ms: 2/2
GPU scene pass before fields · median 6124.6 · p95 6124.6 · max 6124.6 ms
GPU SDF fields pass · median 592.2 · p95 592.2 · max 592.2 ms
GPU after fields · median 680.3 · p95 680.3 · max 680.3 ms
Draw calls per frame · median 86 · p95 86 · max 86
Vertices drawn per frame · median 4,249,017 · p95 4,249,017 · max 4,249,017
Animation callbacks skipped while the GPU was busy: 1605
Governor · tier desktop · streamed 11 / 700 MB, peak 11 · vertices 308,949 / 1,500,000 · pressure ok · quality step 0 · evicted 0 items
Page errors: 1
```
