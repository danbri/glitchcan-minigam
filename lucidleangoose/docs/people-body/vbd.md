# Vertex Block Descent in Lucid Goose

First milestone, 20 December 2026. The method is [Chen, Liu, Yang and Yuksel, Vertex Block Descent, v4](https://arxiv.org/pdf/2403.06321v4), especially §§3.1–3.9 and Algorithm 1. [SideFX describes Otis in Houdini 21](https://www.sidefx.com/docs/houdini21.0/muscles/overview.html) as a VBD architecture with muscle and tissue solved together. The [Otis solver](https://www.sidefx.com/docs/houdini21.0/nodes/sop/otissolver.html) has many features beyond this implementation. Its internal equations and performance cannot be inferred from the name.

[WebGPU driver](../../src/engine/characters/vertex-block-descent.js) · [tetrahedra, shape gradients and colouring](../../src/engine/characters/vbd-mesh.js) · [WGSL](../../src/engine/characters/vbd-kernel.js) · [Lean proofs](../../lean/VBD.lean) · [independent CPU reference](../../scripts/vbd-reference.mjs)

### Baseline

All lengths are in metres. For rest shape gradients g and current deformation F, moving a single vertex by d gives F + d gᵀ. Its determinant changes by d · cof(F) g exactly, including at singular F. Set J = det F, m = V μ, l = V λ for rest volume V. The passive model uses the stable Neo-Hookean energy without a logarithm, up to a constant.

```
E = m/2 (F:F) + l/2 (J−1)² − m J
q = cof(F) g
grad_i E = m F g + (l (J−1) − m) q
H_ii E = m (g·g) I + l q qᵀ
```

Lean 4.36.0 proves this finite energy difference over the rationals and verifies the numerator of the direct 3×3 solve. Run `cd lean && lake build VBD`. This supports omitting the 9×9 Hessian, division by J and a separate determinant second derivative. These proofs concern exact algebra. They leave finite precision, mesh quality, dispatch ordering, damping, fibres, contact and global convergence to other checks.

GPU prediction keeps the inertial target separate from the adaptive starting estimate. The solver uses lumped mass, one 16-lane workgroup per free vertex, adjacency reduction, sequential colours with shared positions, local stiffness damping (10–11), a small-determinant guard and velocity reconstruction. Each colour is independent for the fixed tet graph and single-vertex obstacles. Optional Chebyshev updates follow (18–19) after full sweeps. Fixed points are excluded. Contact uses a discrete plane with smoothed friction and a frictionless spherical indenter. No moving triangle pairs, self-contact, continuous collision detection, stitching, remeshing or general inversion prevention yet.

Run `CHROMIUM=/usr/bin/chromium node scripts/heath-vbd-check.mjs`. On Chromium SwiftShader, maximum absolute coordinate errors against the separate double precision, opposite-face calculation on two skew tetrahedra with two fixed vertices were 9.35e−9 m (one step, one sweep), 1.60e−7 m (20 steps, six sweeps, stiffness damping 0.0004 s), 5.47e−8 m (eight steps, twelve sweeps). These are parity checks at fixed work, separate from convergence or biomechanical validity.

### Next phase

Dan queued [Augmented Vertex Block Descent](https://graphics.cs.utah.edu/research/projects/avbd/). Preserve the plain solver and its tests. Compare attachment drift, compression, slip and error at equal wall time and sweep counts before selecting augmented constraints. Use the same input trajectories and measure GPU timing on target hardware.
