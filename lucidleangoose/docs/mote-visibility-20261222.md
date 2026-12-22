# Opaque visibility for SDF-derived splats

[Lucid Goose graphics branch](https://github.com/danbri/glitchcan-minigam/tree/graphics/sdf-verified/lucidleangoose) · [Mote source inspected](https://github.com/3merillon/mote/tree/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804) · [Earlier brick measurements](sdf-acceleration-20261222.md#experiment-2--what-mote-suggests-for-our-own-bricks)

**Decision.** Keep Lucid Goose’s [sorted Gaussian renderer](../src/engine/gpu-splats.js) for translucent records. For opaque surfaces we can reproduce Mote’s depth and identity selection with two standard WebGPU dispatches. That removes one feature dependency for this operation. This branch adds an experiment and proof only. No changes to the default viewer.

## Where the Gaussian enters

The author calls the representation Gaussian splats. The placement and visibility steps can be understood independently of the filter.

1. [Emission](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/emit.wgsl#L139-L214) starts from a procedural density field. A density crossing can locate a surface without guaranteeing a safe marching distance. Our existing [SDF bake](../src/engine/splat-bake.js) also produces oriented surface samples.
2. [Visibility](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/splat.wgsl#L38-L81) resolves one sample per pixel. Larger footprints use ray intersections with [bounded discs or curved patches](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/common.wgsl#L167-L201). A positive reciprocal depth becomes the high word of the maximum. The ID occupies the low word and breaks exact depth ties. [Shading](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/shade.wgsl#L155-L173) treats zero depth as background. ID zero is valid.
3. [Reconstruction](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/filter.wgsl#L28-L64) fits a local plane to lit RGB, using Gaussian weights on projected offsets and a normal-agreement factor. It rejects neighbours more than 4% away in reciprocal depth. The 3 × 3 or 5 × 5 filter clamps the result to nearby colours and keeps the centre depth. Colour blending is between nearby surface observations. Transparency along a ray requires keeping additional layers.

## A portable maximum

For each pixel start both words at zero. Use a positive finite key with the nearest sample ranked highest. In the test we reinterpret the binary32 bits of `1/t` as an unsigned integer for positive finite camera-space depth `t`.

- First dispatch takes the maximum unsigned key.
- Second dispatch allows only candidates matching that winning key to compete for maximum unsigned ID. The test visits the list in reverse order.

Two independent maxima can pair a nearby depth with a farther surface’s identity. Updating an ID after winning a depth race is also unsafe if another invocation wins before the ID store. The separate dispatches provide the necessary global ordering. Workgroup barriers alone cannot synchronize different workgroups.

[SurfaceVisibility.two_pass](../lean/SurfaceVisibility.lean) proves equality with a single packed 64-bit maximum for every finite pair of lists with the same members, including different orders and duplicate counts. Both words are bounded to 32 bits. The theorem covers empty pixels and ties. It starts at the integer keys. Coverage, floating-point conversion, dispatch synchronization and memory layout require independent checks.

## Test results

[Readback test](../tests/surface-visibility.test.js) on Chromium SwiftShader. The adapter did not advertise `atomic-vec2u-min-max`. Both GPU words matched a CPU BigInt packed maximum at every pixel.

| Squibb camera | Candidate hits | Covered pixels | Wrong IDs with independent maxima | Two-pass errors |
| --- | ---: | ---: | ---: | ---: |
| Wide | 91,076 | 6,805 | 4,782 | 0 |
| Near | 353,363 | 16,514 | 10,189 | 0 |

Both views were 160 × 120. A separate 262-hit case tested a clear pixel, zero ID, a maximum-ID tie, repeated hits, adjacent depth keys and contention across workgroups.

The test bakes Squibb at resolution 64, treats the baked samples as opaque tangent discs and projects them on the CPU. Both dispatches consume the same frozen candidate records. This tests the visibility reduction independently of Mote’s coverage, curvature, lighting and filter. It does not run Mote or measure its speed.

**Cost warning.** The near fixture stages 353,363 records at 16 bytes each for just 19,200 pixels. A full-frame list at high resolution would be expensive. For a live path compare an opaque hardware depth attachment plus ID target against two GPU passes that regenerate the same candidates. When replaying, freeze pose, LOD, camera and table ownership. If floating-point recalculation changes a key between passes, the theorem’s hypothesis may fail. Hardware depth tie behaviour also needs a deterministic test. Benchmark holes, depth agreement, flicker, peak storage and GPU time on a moving overhang.

## Reproduce

From `lucidleangoose/` on `graphics/sdf-verified` with Node 24, the pinned Lean toolchain and Chromium installed, run the focused check or the [full graphics workflow](../skills/verified-sdf/SKILL.md).

```sh
npm run verify:lean
CHROMIUM=/usr/bin/chromium MERIDIAN_WEBGPU=1 node --test --test-isolation=none tests/surface-visibility.test.js
```
