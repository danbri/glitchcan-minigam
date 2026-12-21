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

### Augmented solver

[Replay the same impact with both solvers](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&test=cycle&view=volume&tick=32). The [AVBD implementation and tests](avbd.md) cover hard volume constraints, finite stiffness ramps, floor contact, indentation and repeated loading. The unqualified viewer URL still runs the baseline below.

### Loaded specimen

[Live WebGPU cutaway](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html) · [SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?view=sdf) · [Splats with feedback](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?view=splats&hold=1)

The [spindle](../../src/engine/characters/vbd-spindle.js) has a fixed proximal section and 180 g extra mass distributed across its distal nodes. One conforming mesh has 325 vertices, 1,296 tetrahedra and nine independent colour groups. Muscle, tendon and fat use distinct density, shear, bulk penalty and damping. They share vertices across interfaces. There is no relative fascia sliding yet. Parameters describe an idealised test, without calibration to a patient or whole limb.

An additional energy V k/2 max(0, |F a| − (1−s))² pulls along the material fibre a. Its analytic gradient and local curvature enter the same solve. The user can command shortening s or enable a [GPU length controller](../../src/engine/characters/vbd-feedback.js) that reads endpoint separation and adjusts drive, with integral bounds and rate feedback. Side pressure introduces a kinematic sphere. The slider specifies probe travel, with zero switching the probe off. A nominal setting in millimetres is not a force measurement.

Five sweeps at 120 Hz with Chebyshev radius 0.85, Chromium SwiftShader. The test examines signed volume ratios J at every substep, checks pin drift and sends no target positions. Run the same numerical command above and `CHROMIUM=/usr/bin/chromium node scripts/heath-vbd-smoke.mjs` for the four live views.

| Direct test | Duration | Endpoint distance | Range of J |
|---|---:|---:|---:|
| Passive | 0.5 s | 301.10 mm | 0.961–1.169 |
| 32% fibre shortening | 0.5 s | 249.02 mm | 0.799–1.354 |
| 260 mm feedback target | 2 s | 260.33 mm | 0.894–1.193 |
| 18 mm side probe | 0.5 s | 301.29 mm | 0.590–1.191 |

The axial lift under load was 52.09 mm at 0.5 s. Side pressure moved the distal centre 8.28 mm laterally. No tet inverted in these tests. Up to 41% local compression is a substantial limitation for flesh. A separate unconstrained fall differed from the discrete solution by 0.157 µm. Over 48 steps on a plane, changing friction from zero to 0.6 reduced travel from 160.5 to 59.8 mm.

[Drawing](../../scripts/heath-vbd-draw.mjs) reads current solver positions directly. The muscle and outer sheets interpolate sections. Visible striations are procedural. One additive Gaussian per tet uses current projected covariance. The [SDF proxy](../../src/engine/characters/vbd-field.js) marches twelve variable-radius sphere sweeps. A mean radius loses angular detail. Neither proxy feeds back into contacts. The controller and renderer stay on the GPU. A 24-byte sample updates the labels, including the volume range. This solver is separate from the reduced leg and tissue system in the street demo.

### Scheduling and verification

For the 325-node specimen, the default small-island schedule gathers one node per lane and orders colours by storage barriers in a single workgroup. Fixed vertices are excluded. A sweep still reads the latest other colours. The precondition is that every force element linking multiple free nodes appears in the colour graph. Adding self-collisions without changing that assumption would introduce races. The [broad schedule](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?island=0) runs one workgroup per node. It remains the general solver default. The viewer opts into the island path. More than 1,024 points fall back to the broad schedule.

Use `CHROMIUM=/usr/bin/chromium node scripts/heath-vbd-check.mjs --compare`. On Chromium SwiftShader, after one warm-up pair, three alternating runs of 60 active steps took 1,084 / 1,159 / 1,197 ms sorted for the broad schedule and 343 / 349 / 350 ms for the island. Median speedup was 3.32×. Maximum difference over every step, vertex and axis was 5.96e−8 m. These wall times include queue submission to mapped readback of the full trace. They exclude rendering, pipeline construction and command encoding. They are software timings, with no inference about headset frame rate. Use `--island` to repeat the complete numerical checks on that path.

`npm run verify:lean` built the Render library and verified all five emitted files. `node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js` passed 43 tests with Chromium configured. The VBD tests cover mass conservation, shape gradients, adjacency, colouring, invalid elements and a damped closed-form case. The JavaScript tests check the implementation and input structures. The Lean theorems establish specific algebraic identities. Neither certifies arbitrary shaders.

### Mesh frame regression · 21 December 2026

A rig import can change axes, origin and element winding together. On the two-tet fixture cycle xyz to zxy, translate by (0.25, −0.125, 0.5) m and swap two indices of the second tet. Rotate gravity and initial velocity too. Compare every component over 20 steps at 120 Hz with six sweeps each. Chromium SwiftShader gave these maxima in micrometres for both separate dispatch and fused island runs.

| Solver | Against transformed GPU baseline | Against independent CPU reference |
|---|---:|---:|
| VBD | 1.369 | 1.209 |
| AVBD | 2.261 | 2.226 |

The CPU tolerance is 3 µm. Comparing two float runs allows twice that. Lean proves the signed volume flips under this rotation and edge swap. Translation cancels in edge differences. This small test does not cover large world coordinates, arbitrary rotations or collisions.

From lucidleangoose run

```sh
(cd lean && lake build VBD)
export CHROMIUM=/usr/bin/chromium
for args in '' '--island' '--avbd' '--avbd --island'; do
  node scripts/heath-vbd-check.mjs --frame $args || exit 1
done
```

### Large world coordinates

Pass `{worldOrigin:[x,y,z]}` in metres to createVBD for a compact volume batch. Supply world mesh points, drive floor height and sphere centre in JS double precision. The solver subtracts the fixed origin before float packing. The default floor is 1000 m below the origin. GPU positions, history and encodeProbe input stay local. Add solver.origin on CPU for world readback or subtract the camera position from the origin in double precision before drawing. Keep distant batches separate. Already rounded float inputs cannot regain detail. Supply explicit hinge pivots and launch centres in world coordinates. The built-in single spindle pivot stays local. Do not translate velocity, gravity, lengths or forces. All GPU contact, hinge and ball samples stay local. Live origin changes and cross-batch collisions remain open.

Chromium SwiftShader, same two-tet setup as above. Translate by (d,d,−d) and compare against the matching near-origin GPU trajectory over all 20 steps. Maximum component differences in mm without rebasing, no external contact, identical for fused and separate dispatches.

| d in metres | VBD | AVBD |
|---:|---:|---:|
| 1 | .0021 | .0017 |
| 10 | .093 | .128 |
| 100 | .439 | .697 |
| 1000 | 2.212 | 2.139 |
| 10000 | 39.692 | 62.741 |
| 1000000 | 104.840 | 105.228 |

With rebasing, both free and combined floor/sphere runs matched their respective near-origin traces exactly through 10000 m. At 1000000 m the largest difference was 0.109 µm rounded up. This measures translation sensitivity only. Lean local_gap covers exact subtraction. Repeat the preceding commands with --distance replacing --frame. Output columns are d, raw drift, local drift and local contact drift, all in metres.


### Tendon leverage and ball impact far from the origin

[Try the distant rig](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?test=tennis&world=far&view=splats). Change **Rig origin** to **Local** to repeat with the same throw. The rig and camera move together. Look for a 0.178 N·s hit, a drop from 60° and recovery. The renderer reads the same local state as the solver. A fixed relative camera does not test navigation between distant rigs.

In Chromium with SwiftShader, translate all CPU points by (d, −d/2, d/4) m. Repeat the [nine analytic impact cases](../../scripts/heath-ball-check.mjs), a 240-step single tendon contraction, and a 600-step opposing pair with angle and load feedback. Launch at step 300. Both VBD and AVBD with separate dispatches and fused islands passed at 10,000 and 1,000,000 m. The impact step was unchanged in every pair. Upper bounds on the largest absolute difference from each matching local trace, rounded up across distances and dispatch modes, follow.

| Solver | Single angle (µrad) | Pair angle (µrad) | Tension (mN) | Torque (µN·m) | Ball coordinate (µm) | Impulse (µN·s) | Hit time (µs) |
|---|---:|---:|---:|---:|---:|---:|---:|
| VBD | 2.15 | 4.00 | 0.195 | 5.09 | 13.36 | 0.328 | 0.107 |
| AVBD | 2.42 | 1.91 | 0.082 | 3.33 | 15.26 | 0.194 | 0.095 |

Lean `local_moment` checks the cancellation of the origin in the moment about the pivot over exact rationals. The table measures finite precision drift on this fixture. See [ball mechanics](ball.md) for the reference calculation and physical limits.

```sh
export CHROMIUM=/usr/bin/chromium
for flags in "--island --avbd" "--island" "--avbd" ""; do
  node scripts/heath-vbd-check.mjs --joint-distance $flags || exit 1
done
node scripts/heath-ball-smoke.mjs
```
