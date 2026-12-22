# Lean 4 and the renderer

The [Lake project](lean/) generates small JavaScript modules that the browser can run on its own. Verification checks eight outputs, including the WGSL chord expression and offline pruning experiments. See the [SDF audit and research](docs/sdf-audit-20261222.md), [graphics skill](skills/verified-sdf/SKILL.md) and [earlier proofs](docs/lean-proofs-20261214.md). Changing a pose may change bounds and work while preserving the authored node tree, channels and materials.

[Aster Vale](docs/studies/titan-flight/README.md) uses [TitanFlight](lean/TitanFlight.lean) to generate the tunnel, erosion, smooth minimum, step limit and LOD weights. Its bore proof establishes the field sign. Test floating-point flight and contact separately.

## Reproduce the build

Install [Lean and Lake](https://lean-lang.org/install/) or use an existing Elan install. The toolchain is pinned to Lean 4.36.0 and uses only the standard library. From the source root on Node 24 run

```sh
npm ci
npm run verify:lean
CHROMIUM=/usr/bin/chromium npm run verify:sdf
npm run build
FIELD_PROFILE=1 BAKE_PROFILE=1 node --test --test-isolation=none tests/render-plan.test.js tests/splat-bake-plan.test.js
MERIDIAN_WEBGPU=1 npm test
```

Lake compiles the proofs and the generator. Verification compares the generated outputs byte for byte with their checked-in copies. [CheckRender](lean/CheckRender.lean) inspects theorem dependencies in the renderer modules and fails on any axiom beyond `propext`, `Classical.choice` and `Quot.sound`. After changing the plan in Lean, run `npm run generate:lean` and review the differences. Ordinary web builds consume the generated files and have no Lean dependency. The SDF command includes the Lean checks and requires Chromium with WebGPU.

## What the checks establish

| Source and output | Checked in Lean | Implementation boundary |
| --- | --- | --- |
| [SurfaceVisibility](lean/SurfaceVisibility.lean) | A maximum key followed by a maximum ID restricted to that key equals a packed maximum over the same candidate set. | [Two-dispatch readback test](docs/mote-visibility-20261222.md) on WebGPU. Inputs are 32-bit words. Coverage, float conversion and synchronization lie outside the proof. |
| [FieldGeometry](lean/FieldGeometry.lean) and [AirExit](lean/AirExit.lean) → [field geometry plan](src/engine/field-geometry-plan.js) and [experiments](scripts/sdf-cell-plan.js) | First available root of a clipped chord, scaled margin for a rotated ellipsoid, shear stretch, a bounded premultiplied channel, cell and ball skip decisions. | The root choice uses a shared CPU/WGSL term. The proof assumes exact arithmetic and geometric bounds. Shader packing, sqrt, transforms, gradients and actual f32 error need separate tests. Pruning experiments remain outside the viewer. |
| `Field.lean` → `src/engine/field-plan.js` | A tighter hull contains every sphere along a quadratic stroke. A distant stroke cannot change a smooth maximum beyond its blend width. A left fold of smooth minima lowers the result by at most `k` times the proved inflation (0.67 k for 8 operands), and the JavaScript is printed from terms proved equal to these definitions. | Proofs use rational arithmetic and the geometric fact that the length of a vector bounds its signed projection on an axis. JavaScript updates the boxes and sends the resulting bounds to both GPU paths. CPU queries apply the distance guard only to eligible strokes. |
| `Pyramid.lean` → `src/expedition/pyramid-plan.js` | Each changed row maps to exactly one band of eight rows at each level of a 2×2 reduction. Every table index is in range for Titan's 768-row map and nine levels. | During streaming only the building texels change. The base reads buildings at the same coordinate. A change in the underlying terrain always triggers a full rebuild. |
| `Bake.lean` → `src/engine/bake-plan.js` | For all 256 corner masks the compact table enumerates the crossing cube edges exactly once. Reusing four signs from the previous column preserves the mask. | The input sign is a strict comparison with zero. The extractor still interpolates the crossing positions, normals and colours. This proof concerns the sampled lattice. Thin features between samples can still be missed. |

For a sweep, let **a, b, c** be the signed projections of its three control points, each increased by its own radius. Set **e = max(a, c)**. The upper support bound is **max(e, (e + b) / 2)**. Subdivision at the midpoint proves that this covers the full stroke, including bends and asymmetric radius changes. Applying it in all six axis directions gives a tighter box once per changed pose. A taper uses the convex hull of the two endpoint balls. Both optimizations save work before ray marching begins.

The proofs check the mathematical rules and table definitions. The code generator, floating-point operations, data packing, animated poses, WebGPU driver and complete rendered images are tested separately. No formal claim covers the complete renderer or frame rate.

## Measurements on this build

All timings are local medians on shared CPU hardware. The browser used Chromium with software WebGPU. Budget and device performance will differ on a phone or headset.

| Experiment | Earlier path | Updated path |
| --- | ---: | ---: |
| 350 Squibb point queries | 62.3 ms | 11.7 ms |
| Extract crossings on a pre-sampled 64³ grid | 24.27 ms | 7.66 ms |
| Extract crossings on a pre-sampled 96³ grid | 79.98 ms | 23.75 ms |
| Titan height pyramid, 32 batches of 24 rows | 393,312 workgroups | 24,145 workgroups |
| Distant walks across nine Compact views | 36,864 | 20,649 |
| Height texture reads in those views | 306,635 | 190,418 |
| Local SDF samples in those views | 296,967 | 279,188 |

All 1,050 distance queries on three Squibb poses matched exhaustive evaluation. The extraction timings exclude sampling, readback and scene construction. The height test used the wraparound order from row zero. Real batch sizes depend on time available. Independent full and partial WebGPU rebuilds matched in all four channels of 3,932,145 texels across five snapshots. Lowering a building was included. Compact's near-first shader matched the prior colour and depth bits for the nine views and two additional fallback views, 45,056 rays in all.

The seven-run Squibb comparison rendered 96 × 72 views and read them back. Portable wide and near views took 142 → 138 ms and 526 → 512 ms. Standard took 179 → 169 ms and 631 → 617 ms. Tighter intervals change initial ray positions and the hit tolerance. Silhouette intersection over union was 99.65–99.93%. Small pixel differences remained. The timing changes here are modest enough that another driver or run could reverse them. A per-step guard also tested during development cost time in three of four views and was dropped.

To repeat that comparison, supply the prior version's three files in this order.

```sh
SAMPLES=7 node scripts/field-shader-bench.mjs ../v27/src/engine/field-shader.js ../v27/src/engine/field-gpu.js ../v27/src/engine/field-program.js
```

See [Titan](TITAN.md) for flight controls, narrative coverage and VR limitations, [field performance](FIELD-PERFORMANCE.md) for caching and [Splat studio](SPLATS.md) for the available import, composition and physics paths.
