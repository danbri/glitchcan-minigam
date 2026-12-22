---
name: verified-sdf
description: Audit, prove and measure Lucid Goose field bounds, ray intersections, smooth CSG, WGSL optimization and CPU/GPU parity with Lean 4 and Lake. Use before changing the renderer or its optimizations.
---

# Verified distance fields

For [Aster Vale](../../docs/studies/titan-flight/README.md) check the generated plan, both tour clocks, pause and retreat, touch input and the public bundle. Point the local flight planner at the landing site. Filter slope estimates on both axes over the wider grid footprint. Inspect the mid-descent views for seams and the crossing for blocked exits.

For [opaque surface visibility](../../docs/mote-visibility-20261222.md), keep depth and identity together. Compare the winning pair with a packed integer oracle and preserve zero as a valid ID. When splitting the reduction across dispatches, freeze the candidate set between them. Verify tie handling and background separately. The two-pass fixture measures correctness on precomputed hits and cannot predict live memory or GPU time.

The [acceleration comparison](../../docs/sdf-acceleration-20261222.md) explains why a proxy that skipped half of eligible taper evaluations stayed out of the viewer. Separate empty-space steps, per-step operand cost, rebuilds and draw time. Keep sorted alpha splats distinct from opaque depth-winning surface samples.

Work from `lucidleangoose/`. The [audit and primary sources](../../docs/sdf-audit-20261222.md) describe what has been measured. Read [LEAN.md](../../LEAN.md) and the [field performance record](../../FIELD-PERFORMANCE.md). For finishes, compositing and colour follow [node-compositing](../node-compositing/SKILL.md). For real camera views follow [goose-visual-studies](../goose-visual-studies/SKILL.md). Keep graphics changes on a dedicated branch and check the current upstream diff by path before integrating. Other contributors can work anywhere.

## Choose the right representation

- For the live region renderer follow `field-program.js` → `field-gpu.js` / `field-portable.js` → both variants of `field-shader.js`. Follow `field-sample.js` for CPU distance queries and `field-pick.js` for touch tolerance. CPU, portable and standard bounds can differ.
- For implicit meshes in the graph or Lucid compiler, follow `gpu-lucid.js` back to the actual graph. For the WebGL2 field fallback inspect `field-material-gl.js` and the sampled mesh. A change in one path needs its own evidence before claiming parity in another.
- Label the mathematical object. A signed zero set, a lower distance bound, an exact distance and a Lipschitz bound have different uses. State the domain, units, transform, degeneracies, blend order and interior behaviour. A correct exterior step can still skip an exit. A point gradient does not bound a segment.

## Prove the change and connect it to the implementation

1. Write a failing case against an independent reference. Include starts inside, tangency, clipped roots, unequal radii, rotations, both signs of displacements, collapse and empty space where applicable. Include at least two views and a changed pose for a visual optimization.
2. Model the decision in `lean/`. Reuse `March`, `AirExit` and `FieldGeometry`. Specify the inequalities required from the geometry. For a skip prove preservation of the value throughout the region where the decision will be reused. Keep hit tolerances, material ties, frame blends and normals explicit.
3. Use `Js.E`, `Js.B` or the small shared choice in `FieldGeometry`. Prove the evaluation lemma for the term actually printed. Register the output in `Main.lean`, add new proof modules to `lakefile.toml` and `CheckRender.lean` and named results to `Axioms.lean`. Check diffs of regenerated sources. The printers and floating-point implementations still need executable tests.
4. For an optimization record the cost of deciding it, including updates, uploads and both eyes. Count operations and compare interleaved paired times on the same device. Report slower views. Require real device data to make a hardware claim.

## Tools

Use the pinned Lean toolchain, Node 24, installed dependencies and a Chromium build with WebGPU. `verify:sdf` runs the Lake build, byte checks, kernel axiom audit, CPU cases, GPU probes and a separate offline cell experiment.

```sh
# Only after changing the Lean generator
npm run generate:lean
# Routine check
CHROMIUM=/usr/bin/chromium npm run verify:sdf
# Human-readable named dependencies
(cd lean && lake env lean Axioms.lean)
# Offline only
node scripts/sdf-cell-audit.mjs
TAPER_PROXY=1 SAMPLES=7 CHROMIUM=/usr/bin/chromium node scripts/field-shader-bench.mjs
node tests/splat-bake-profile.mjs
CAPTURES=/tmp/goose-smoke node scripts/sdf-build-smoke.mjs
```

[Repeat the view benchmarks](../../docs/sdf-audit-20261222.md#repeat-the-measurements) with `scripts/field-shader-bench.mjs` and `scripts/jelly-browser.mjs`. Include raw measurements, shots, assumptions, failures and the next falsifiable question in the branch. The generated pruning guard is for experiments. Do not apply a mask from one pose to another without an invalidation rule. Do not prune colour or frame evaluation using a scalar-only theorem.
