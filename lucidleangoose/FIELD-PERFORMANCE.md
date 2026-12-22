# Field performance in Lucid Goose

The [22 December audit](docs/sdf-audit-20261222.md) covers clipped hits, folded sheets, CPU/GPU parity and paired Squibb timings. Use the [verified SDF workflow](skills/verified-sdf/SKILL.md) to repeat or extend the measurements.

See [the Lean 4 project](LEAN.md) for version 28 measurements and proof coverage.

## Version 27

The [Dreams implementation notes in Lucid](https://github.com/danbri/glitchcan-minigam/blob/354757ca575aaa60f0d3990f6c7de77b1c7f7d1f/lucid/archive/dreams-slides-notes.md) describe compound fields that can be rebuilt in local blocks. This release uses locality in two different places.

**Live bodies.** The dragon, donkey, gull and fox bodies continue to use analytic WebGPU distance-field rendering. Each bounded group has stable slots on a device. When a channel changes, the program recomputes only affected transforms, primitives and bounds. Paint-only changes can skip bounds work. A second eye can reuse data already resident on the GPU and upload just newly visible or changed regions. The shader evaluates colour and analytic gradients during one hit traversal. The tapered and membrane primitives reuse packed frames. These changes keep the authored node tree intact.

**Conversion to Gaussians.** Open **Scene layers → Bake splats** to freeze the current field in Splat studio. Each bounded field is sampled in blocks of 8 × 8 × 8 cells, keeping shared faces consistent across edits. A conservative narrow band limits sampling to possible surfaces. Geometry and paint signatures control reuse. The default cache retains the last bake. For repeated edits from code, pass a cache and fixed local-space bounds covering all planned poses.

```js
import { bakeSplatScene, createSplatBakeCache } from './src/engine/index.js'

const body = window.lucidGoose.world.character.anatomy
const cache = createSplatBakeCache()
const bounds = body.boundingBox.clone().expandByScalar(0.3)
const doc = await bakeSplatScene(body, { resolution: 64, bounds, cache })
console.log(cache.stats)
```

Changing the lattice or moving its bounds invalidates prior samples. Provide larger bounds for larger motions. This spatial cache accelerates repeated conversion of bounded actors. The live raymarcher uses the original fields. Gallery graphs and portable graph bakes use the separate WebGPU sampling path. Gaussian dynamics use collision proxies, including a soft-body cage. They do not infer a biological skeleton from the cloud.

## Measurements

The following tests exercise different parts of the system. None of these numbers is a headset frame rate.

| Test | Before | After |
| --- | ---: | ---: |
| Animated Squibb, standard field writes per stereo pair | 285,024 B | 118,800 B |
| Animated Squibb, portable field writes per stereo pair | 348,864 B | 146,080 B |
| Standard bounds preparation for a jaw-only edit | 14 workgroups | 1 workgroup |
| Standard bounds preparation for eye recolouring | 14 workgroups | 0 workgroups |
| Median CPU bake after toggling Stinger on a fixed grid | 920 ms | 95 ms |

The upload counts exclude camera writes. There were no field writes for identical visible poses. The browser test compared 26 cached frames with cold renders pixel for pixel. The tail benchmark reused 210 of 222 blocks. Five edited bakes matched fresh results and reduced lattice probes by 98.4–98.7%.

In five paired 96 × 72 software WebGPU runs with the previous renderer, the median time to draw and read back Squibb fell 48–49% on the portable path and 28–46% on the standard path. The two test views covered a wide shot and a close-up. Silhouette intersection over union was at least 99.56%. The driver was Chromium SwiftShader on a shared CPU. Native GPU timings, fill rates and thermal behaviour can differ substantially.

```sh
node tests/field-work.mjs
node tests/splat-bake-profile.mjs
node scripts/field-shader-bench.mjs
MERIDIAN_WEBGPU=1 node --test --test-isolation=none tests/field-residency.test.js tests/field-shader.test.js
```

Supply the older field-shader.js and field-gpu.js as positional arguments to the shader benchmark to compare two releases. The Gaussian renderer also performs view-dependent culling and aggregation of distant clusters. Animated studio poses still have CPU work. See [Splat studio](SPLATS.md) for interop, reuse and the limits of the current renderer.
