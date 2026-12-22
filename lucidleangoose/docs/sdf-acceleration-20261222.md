# Where to accelerate Lucid Goose

[Renderer audit](sdf-audit-20261222.md) · [Verification workflow](../skills/verified-sdf/SKILL.md) · [Branch](https://github.com/danbri/glitchcan-minigam/tree/graphics/sdf-verified/lucidleangoose)

The Gemini and Grok summaries point to three different ways to reduce cost. We can visit fewer points along rays, evaluate fewer nodes at each point, or keep the results of a previous evaluation. The choice depends on how often the underlying field changes. All numbers below distinguish our measurements from the authors' results.

## What the papers actually measured

- **Local tree simplification.** [Barbier et al., ``3–4 and Table 1](https://wbrbr.org/publications/LipschitzPruning/documents/LipschitzPruning_submitted_to_EG25_lowres.pdf#page=9), [reference code](https://github.com/wbrbr/LipschitzPruning). Hierarchical **spatial** cells allow reuse across primary and shadow rays. Two unit-Lipschitz fields separated at the cell centre by at least `k+2R` retain their order and clear the blend throughout the radius-R cell. Exact local reduction preserves the scalar value. Optional far-field culling preserves a safe outside step and the surface, with less information about distant values. A conservative lower bound alone does not imply a unit Lipschitz constant.
- At 1920 × 1080 on a laptop RTX 4060, using one primary and one shadow ray, the paper compares against a naive full-tree traversal. Character falls from 22.31 ms to 2.79 ms tracing plus 1.02 ms pruning, about **5.9×** including pruning. City goes from 778.69 to 5.17 + 2.52 ms, **101×**. Monument goes from 9,448 to 15.15 + 14.29 ms, **321×**. The printed 629× for Monument excludes pruning and differs slightly from the quotient of the printed tracing times. Our regions usually have only a few operands.
- **Proxies, continuous LOD and normals.** [Hubert-Brierre et al., Table 1 and ``5–6](https://perso.liris.cnrs.fr/eric.galin/Articles/2025-lod.pdf#page=9). On a GeForce 4070, Castle (3,889 nodes) gets **117.4×** with proxy alone and **439.1×** with proxy plus LOD. Organic (92 nodes) gets **1.97×** and **2.52×** respectively. CPU timings use box samples, GPU timings use sphere tracing. An LOD that removes geometry can change a silhouette. High-resolution normals can add shading detail but cannot restore an omitted hole, a contact surface or the correct depth. Topological mismatches are visible in their examples.
- **View-dependent pruning.** [Zanni, Fig. 3](https://arxiv.org/pdf/2304.09673#page=4) and [Fig. 9](https://arxiv.org/pdf/2304.09673#page=9) build A-buffer lists for 8 × 8 screen tiles, then subdivide depth and prune for a subfrustum. This is a different reuse pattern. Our proxy draws already limit a region's screen footprint. Measure overlap of dense *groups* before adding another list.
- **Fewer steps.** [Claybook, slides 24 and 28](https://media.gdcvault.com/gdc2018/presentations/Aaltonen_Sebastian_GPU_Based_Clay.pdf#page=28) shows a coarse 8 × 8 outer-cone prepass on a multilevel volume. A cone needs a bound over its growing footprint throughout the proposed advance. A point gradient or a central ray rescaled by today's radius cannot guarantee that. Our half pass reconstructs colours across depth. It has no such beam guarantee.
- **Grids and hardware.** [Hansson-Söderlund, Evans and Akenine-Möller, JCGT 2022](https://jcgt.org/published/0011/03/06/) tested bounding individual nonempty voxels and [larger bricks](https://jcgt.org/published/0011/03/06/paper.pdf#page=11). Their fastest RTX 3090 route used hardware BVH traversal over individual nonempty voxels. Substituting a ray into a trilinear interpolant yields a cubic or lower polynomial. Its first in-cell root describes the sampled field. Thin features lost on sampling stay lost. [Browser WebGPU](https://www.w3.org/TR/webgpu/#idl-index) has no portable hardware ray-query API. [Native wgpu](https://github.com/gfx-rs/wgpu/blob/trunk/wgpu-types/src/features.rs#L790-L801) has a separate experimental capability. Rasterized bounds and compute work queues are practical browser options.

## Experiment 1 · One cheap bound can cost too much

For each noninitial tapered operand of an ordinary or smooth union we tested a bounding sphere around the midpoint. Its radius is half the axis length plus the larger end radius and a small test margin. If the centre distance minus that radius is above the running minimum plus blend width, the taper cannot contribute. Use a squared comparison to avoid another square root. [FieldGeometry.proxy_sound](../lean/FieldGeometry.lean) proves the generated predicate sufficient given the enclosure, nonnegative length, nonnegative width and exact arithmetic. The 10 µm test margin is empirical. This is a small per-operand experiment rather than a reproduction of the papers' hierarchical methods.

[Raw figures](sdf-audit-20261222/proxy.json) · [Benchmark](../scripts/field-shader-bench.mjs) · [Generated comparison](../scripts/sdf-cell-plan.js)

| SwiftShader path | View | Skipped / eligible evaluations | Current → proxy, median ms | Cost change |
| --- | --- | ---: | ---: | ---: |
| Portable | Wide | 144,055 / 274,283 | 257 → 283 | +10.1% |
| Portable | Near | 797,146 / 1,500,059 | 1042 → 1162 | +11.5% |
| Standard | Wide | 154,630 / 296,894 | 316 → 331 | +4.7% |
| Standard | Near | 877,276 / 1,647,311 | 1040 → 1148 | +10.4% |

Same 96 × 72 Squibb views, seven interleaved pairs and an extra untimed draw for the counters. All four captured RGBA buffers matched byte for byte. Compare times **within each pair**. The baseline varies between runs on this shared CPU. The counter denominator includes only eligible taper calls, so a 53% skip rate is a fraction of the workload. The extra checks and branches appear to cost more than the cheap analytic taper they avoid here. A hardware profile is needed to identify the bottleneck.

**Decision.** Keep the trial outside the shipping shader. The next proxy should protect an expensive subtree and share one decision across many nearby queries. Record primitive types and visits per pose. First test a bounded group of curved strokes against exhaustive evaluation and examine samples near silhouettes, cavities and blend boundaries. Treat the finite Newton search separately from any certified bound.

## Experiment 2 · What mote suggests for our own bricks

[Follow-up experiment](mote-visibility-20261222.md) on resolving the nearest opaque surface using portable WebGPU, including a Lean proof and two-view GPU checks.

The [shared X post](https://x.com/mark_k/status/2134229404452860091?s=46) returned HTTP 403 here. The [creator's repository](https://github.com/3merillon/mote/tree/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804) and [demo](https://mote.gs/) provide a more useful technical record. I did not run mote.

Mote generates opaque surface samples from procedural density. Its [emission shader](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/emit.wgsl#L139-L214) projects sign-crossing cells to a spline surface. Its [visibility shader](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/src/shaders/splat.wgsl#L54-L84) chooses depth and ID together, with a solid-cell hull for occlusion and gaps. The GPU selects and replaces 16³-cell bricks over 29 levels. Parent transitions hide changes in detail. The author's 1.4 mm refers to grit radius. Brick residency changes with the camera and lighting continues to update.

The author reports approximately 10 ms at 1440p standing at the start on an RTX 3080, 16–21 ms at native 4K, and 9–12 ms upscaled to 4K. This does not establish a sustained 100+ FPS fly-through. Their [early reference-ray test](https://github.com/3merillon/mote/blob/30d4bf3f0c1a02922ed5a49c8003cacb84ddb804/docs/log.md#L1007-L1034) used a correctness-oriented marcher. Its timing is an upper bound for that reference. The packed atomic feature, subgroup support, memory budget and workgroup limits need capability checks. A neural SDF plus trained residual Gaussians solves another problem, reconstruction from observations. Neither training nor neural inference is required for this terrain experiment.

Lucid Goose already has [8³-cell incremental bricks](../src/engine/splat-bake-bricks.js), [surface extraction](../src/engine/splat-bake.js) and [a sorted, premultiplied splat pass](../src/engine/gpu-splats.js). The sorted pass keeps transparent contributions. Nearest-wins would destroy those. Give opaque terrain a separate visibility pass with a hardware depth buffer as the first baseline. Keep analytic fields for close contact and rapidly deforming parts.

I ran [our existing edit benchmark](../tests/splat-bake-profile.mjs) with fixed local bounds at resolution 64. Five toggles of Squibb's tail stinger reused **213 of 221 bricks** each. The cached result matched a fresh asset exactly in all trials. Removing it required **2,195 vs 470,007** distance samples. Restoring it required **3,626 vs 471,438**. The median CPU edit bake took **18 ms vs 247 ms**. [Raw results](sdf-audit-20261222/bake.txt). These are rebuild measurements for a local edit. They say nothing about draw FPS or reuse during wholesale deformation.

**Next terrain slice.** Use a small static SDF outcrop with an overhang on Titan. Keep a fixed lattice and stable brick IDs. Compare a near analytic view against cached opaque surfels at distance, then fly both ways through a level transition and edit one brick. Verify parent coverage until all children are ready, shared boundary samples, stable visibility under eviction and correct invalidation of adjacent cells. Reuse [Bake](../lean/Bake.lean) for crossing edges and [Tiles](../lean/Tiles.lean) for replacement invariants. Measure cold build, warm draw, churn, memory, holes, depth disagreement and p95 time. An overhang needs a volumetric source beyond a single-valued height map.

## Run the experiments

```sh
# In lucidleangoose/ on graphics/sdf-verified
CHROMIUM=/usr/bin/chromium npm run verify:sdf
TAPER_PROXY=1 SAMPLES=7 CHROMIUM=/usr/bin/chromium node scripts/field-shader-bench.mjs
node tests/splat-bake-profile.mjs
```
