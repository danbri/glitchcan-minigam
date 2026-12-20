# How far does the probe sink into a contracting muscle?

20 December 2026 · [Run the load test](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&view=volume&test=cycle) · [Stop at impact with AVBD](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&view=volume&test=cycle&tick=32) · [The same step with VBD](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=vbd&view=volume&test=cycle&tick=32) · [Manual control](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&hold=1&press=12)

**AVBD reduced peak probe overlap by 78% across six load cycles. It also produced a larger local expansion on impact.** Keep both solvers. The [plain baseline](vbd.md) remains the default for existing links. Use AVBD to explore contact. The expansion needs work before scaling this to actors.

## Inspect it

- In **Volume change**, drag to rotate the cut through the tetrahedra. Blue means compressed, orange means expanded, pink means inverted. Colour saturates at ±8%. The readout includes every element, even those hidden by the cut. Rest volume is 100% for each element.
- **Load test** commands 36% fibre shortening, inserts an 18 mm probe, releases the muscle, then removes the probe. Each phase lasts 30 steps at 120 Hz. There are six cycles. The [input sequence](../../src/engine/characters/vbd-spindle.js) bypasses the normal activation filter. No vertex pose is prescribed apart from the fixed upper attachment. Inserting the sphere in one step is an extreme stress test.
- **Pause** records the step in the URL. **Step** advances 1/120 s. **Restart with** replays the same inputs to that step. **End test** restores manual control. Try [splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&view=splats&hold=1&press=12) and the [SDF proxy](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?solver=avbd&view=sdf&hold=1&press=12). Both follow the solver. Contact samples vertices, so smoothed surfaces can intersect even when vertices clear the probe.
- A WebGPU reduction reads the signed determinant divided by its rest value. The viewer reads back 24 bytes per sample. The test harness separately checks every step in double precision from all positions. The muscle and fat share nodes, the sphere is kinematic and the controller senses endpoint distance. This is an isolated specimen. There is no skeletal joint, sliding fascia or crowd integration here.

## Implementation

[Giles, Diaz and Yuksel, Augmented Vertex Block Descent](https://graphics.cs.utah.edu/research/projects/avbd/) · [SIGGRAPH 2025 paper](https://graphics.cs.utah.edu/research/projects/avbd/Augmented_VBD-SIGGRAPH25.pdf) · [WebGPU driver](../../src/engine/characters/vertex-block-descent.js) · [Volume kernel](../../src/engine/characters/avbd-volume.js) · [Contact kernel](../../src/engine/characters/avbd-contact.js)

`createVBD(device, mesh, {island:true, iterations:5, avbd:{contacts:true}})` selects this adaptation of Algorithm 1. Omit `avbd` for VBD. Use `avbd:{}` to isolate volume. Use `avbd:{mode:'finite', start:.25, beta:.5}` for a finite stiffness ramp. The same API accepts a disconnected batch of tetrahedra. Keep spectralRadius at zero with AVBD.

For volume, the original violation is J−1. Let L = rest volume × material λ. All pressures below include the rest volume. For a hard constraint, initialise each step with k = max(start × L, γ k_old), p = αγ p_old and bias = α(J_old−1). We use α = 0.95 and γ = 0.99. The default start and beta are 1. The scale L accounts for element size. These coefficients are a design choice for this tissue.

```
C = J − 1 − bias
q = cof(F) g
pressure = p + k C
gradient = m F g + (pressure − m) q
curvature = m (g·g) I + k q qᵀ
```

The baseline fibre force and damping still apply. After **all colours**, read the new J, add k C to p, then add beta × L × |C| to k. For finite materials, p and bias stay zero and k stops at L (eq. 16). A separate dispatch handles large batches. A barrier inside the small-island workgroup orders this pass before the next sweep. Reset also clears the pressure and contact history. The additional state is 12 bytes per tet plus 32 bytes per vertex for both contact normals.

For contacts the violation is positive on penetration. Project force to a nonnegative value. When it would go negative, use the secant stiffness −p/C (eq. 14). For the sphere, add the column norms of the geometric curvature on the diagonal (§3.5). Only active normals accumulate stiffness. Each 10 mm of residual adds one nominal penalty. Retain prior overlap for continuing contacts. New contacts start with zero bias. A normal here depends on one free vertex, so it can update immediately after that vertex. This would be wrong for coupled deformable bodies. Floor friction retains the smoothed sliding law from the baseline. The projection covers the normal only.

## Fixed work

Chromium SwiftShader. The same spindle has 325 vertices, 1,296 tetrahedra and a 180 g load. Five sweeps per step. RMS means the square root of the mean of (J−1)² over all elements and times, equally weighted. Overlap is the greatest distance a vertex lies inside the 35 mm radius sphere after a step.

| Six cycles, 720 steps | VBD | AVBD |
|---|---:|---:|
| Peak overlap | 4.165 mm | 0.932 mm |
| Smallest J | 0.514 | 0.652 |
| Largest J | 1.547 | 1.586 |
| Endpoint length | 242.1–304.3 mm | 241.0–307.7 mm |
| Inversions | 0 | 0 |
| Max coordinate difference after reset and 30 steps | 0 | 0 |

Separate 60-step trials from rest isolate the changes. The two stiffer runs share the same final λ target. The hard volume run uses the original λ as a starting scale. Changing the material law changes the solution.

| Variant | 32% contraction RMS | 18 mm probe RMS | Probe J range | Peak overlap | Lateral tip travel at 0.5 s |
|---|---:|---:|---:|---:|---:|
| VBD, Chebyshev 0.85 | 4.69% | 3.25% | 0.590–1.191 | 3.88 mm | 8.28 mm |
| VBD, no acceleration | 4.98% | 3.40% | 0.585–1.218 | 3.94 mm | 8.47 mm |
| VBD, 4× λ, no acceleration | 2.59% | 1.73% | 0.738–1.254 | 5.75 mm | 1.68 mm |
| Finite ramp to 4× λ | 2.62% | 1.83% | 0.738–1.231 | 4.94 mm | 6.01 mm |
| AVBD volume | 1.83% | 1.39% | 0.848–1.187 | 6.59 mm | 10.38 mm |
| AVBD volume and normals | 1.83% | 1.75% | 0.771–1.419 | 0.97 mm | 10.08 mm |

Volume alone made penetration worse. The normals restored contact at the cost of a larger expansion. At 32% drive the lifted load rose 49.91 mm with AVBD versus 52.09 mm with VBD. At 240 steps the 260 mm feedback control reached 260.39 and 260.33 mm respectively. In the separate 48-step, 24-sweep floor test, peak vertex overlap fell from 2.812 mm to 0.00098 mm. Travel with friction 0.6 changed from 59.81 mm to 59.36 mm.

## Cost and checks

One warm-up per variant, then three timed runs with rotating order. Times cover submission to mapped readback including positions after every step. The first 30 steps contract the muscle. The next 30 maintain drive and insert the probe. The errors in this table cover only the 30 steps with pressure. The six-sweep case is the closest measured baseline by cost.

| Island schedule | 60 steps, ms | Median | RMS | Peak overlap | Peak J |
|---|---|---:|---:|---:|---:|
| VBD 5 | 351, 385, 356 | 356 ms | 5.01% | 4.17 mm | 1.190 |
| VBD 6 | 410, 423, 436 | 423 ms | 5.01% | 4.20 mm | 1.181 |
| AVBD 5 | 459, 451, 438 | 451 ms | 2.73% | 0.93 mm | 1.586 |

The 60-step, 32% drive AVBD schedule comparison gave medians of 1,196 ms broad and 427 ms island, with a maximum coordinate difference of 5.22e−8 m. Software timings exclude rendering, command encoding and pipeline creation. Hardware timing on Quest remains open.

- [CPU reference](../../scripts/vbd-reference.mjs) uses opposite faces, oriented volume ratios, pressure in Pa and elimination. The maximum coordinate error across five skew-mesh AVBD cases was 2.14e−7 m over all sampled steps. The independent two-sweep free-apex test gave 1.07e−8 m error for both the sphere and the plane.
- [Lean 4](../../lean/VBD.lean) verifies the exact local augmented energy change, finite limit, pressure scaling and separation stiffness bound. Lake built the library and checked all five generated files. These algebraic proofs do not establish floating point accuracy or convergence.
- 45 tests passed. The [browser test](../../scripts/heath-vbd-smoke.mjs) exercises the five views, rotation, reset, touch, a 390 px viewport and matched steps 31–32. At step 32 the sampled local range was 69.8–158.6% for AVBD and 54.2–119.0% for VBD.

Run from `lucidleangoose/` with the pinned Lean toolchain, Chromium and the project dependencies.

```sh
export CHROMIUM=/usr/bin/chromium
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-vbd-check.mjs --island --stress --compare
node scripts/heath-vbd-check.mjs --avbd --island --stress --controls --compare
node scripts/heath-vbd-check.mjs --island --budget
node scripts/heath-vbd-check.mjs
node scripts/heath-vbd-check.mjs --avbd
node scripts/build-heath-screen.mjs
node scripts/heath-vbd-smoke.mjs
```

**Rejected trial.** At start 0.25 and beta 10, combining a Chebyshev radius of 0.85 with hard volume produced J as low as −2.35 under 32% drive. The driver rejects that combination of extrapolation and augmented updates. Five iterations do not guarantee incompressibility or prevent inversion.

## Move the probe

The [tendon and hinge experiment](hinge.md) now couples this tissue to a moving link and measures the effect of the attachment point.

[125 ms, step 43](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?test=cycle&view=volume&solver=avbd&tick=43&travel=15) · [250 ms, step 55](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/vbd.html?test=cycle&view=volume&solver=avbd&tick=55&travel=30)

The initial test introduces a 35 mm radius sphere centred at x = 64 mm on step 31. Move it there from x = 100 mm with cubic smoothstep, starting at step 31. Hold until step 90 and reverse. Force law, mesh, activation, timestep and five sweeps stay fixed. The table covers steps 31–60 only, before relaxation. Slower approaches give fewer samples at full depth. These are transient peaks.

| Approach | VBD J range | VBD overlap | AVBD J range | AVBD overlap | AVBD largest expansion |
|---|---|---|---|---|---|
| Sudden | 0.514–1.190 | 4.17 mm | 0.652–1.586 | 0.93 mm | Fat 858, step 32 |
| 50 ms | 0.562–1.182 | 3.22 mm | 0.769–1.227 | 0.60 mm | Fat 655, step 37 |
| 125 ms | 0.639–1.179 | 3.01 mm | 0.809–1.177 | 0.60 mm | Fat 655, step 43 |
| 250 ms | 0.696–1.142 | 2.73 mm | 0.848–1.131 | 0.51 mm | Fat 655, step 55 |

Element IDs are zero-based. Use `node scripts/heath-vbd-check.mjs --island --moving` with and without `--avbd`. The viewer stages the path once and copies a probe vector on the GPU before each substep. The checker submits each input separately. The strong sensitivity to speed is a reason to retain both rapid and gradual tests. Discrete contact can still miss a fast crossing.
