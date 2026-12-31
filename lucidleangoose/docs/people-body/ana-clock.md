# Ana's neural and muscle clocks

31 December 2026 · Fixed-weight WebGPU measurements

A full excitation can arrive in one tick. A full contraction from rest cannot. Neural activity, the excitation sent to each muscle, its integrated activation, its tension and its length are five different measurements. Shortening depends on the load. Tension can change sharply under impact even while activation is smooth.

## What is integrated

The [room](../../src/engine/ana/studio-motor.js) budgets ticks from elapsed time. With length ratio L relative to Ana, one tick lasts √L / 240 physical seconds. Reference Ana therefore takes 4.167 ms per tick. The simulation can run slower than real time. Rendering, dispatch size and the 24-tick observation window do not set the neural update frequency. Tick zero initializes the sensory history. On subsequent live ticks, the feedback shader and mechanics run once each.

| State | Equation | Time |
| --- | --- | --- |
| [Six recurrent cells](../../src/engine/ana/ctrnn-gpu.js) | h ← h + (tanh(z) − h) × (1 − exp(−Δt / τ)) | Physical seconds. Default τ values run from about 40 to 220 ms. Each tick freezes its input and uses all six old states to compute the new states. |
| [Activation of each muscle](../../src/engine/ana/mechanics-gpu.js) | a ← a + (u − a) × Δt / (τ + Δt) | Backward Euler. Reference rise time constant 25 ms, release 50 ms. Model-specific slowing is stored in solver units. |
| Active tension | Integrated activation times capacity at the current length and velocity | Recomputed every mechanical tick. Tendon stretch and damping also contribute to the mechanical solve. |

The CTRNN, recent command memory and [PPO replay and gradient](../../scripts/ana-ctrnn.mjs) now account for the physical time of the body. The prior fixed 1/240 second value was correct for Ana and differed for other lengths. [Recruitment](../../src/engine/ana/motor-gpu.js) and contraction now share the same [activation step](../../src/engine/ana/anatomy-gpu.js). Recruitment computes a reachable range. Mechanics writes the new activation once. Recovery milestones and practice windows are still counted in solver ticks, so their physical durations vary slightly by body size.

For sustained full excitation on the reference body, the first update gives 1/7 activation. After n ticks activation is 1 − (6/7)ⁿ. Reaching 90% takes 15 ticks or 62.5 ms. Releasing from full gives 12/13 after the first tick and falls below 10% in 29 ticks or 121 ms. This assumes the muscle remains enabled. Setting external strength to zero removes active force capacity immediately.

## Verification

[Lean](../../lean/AnaClock.lean) proves the implicit step identity, strict approach to a changed target, interval preservation, the reference rates, cancellation of body time scaling, composition of two recurrent updates at constant target, and non-overlap of the 150 activation addresses in rows of 154 words. These are rational equations. The recurrent result takes the decay as a parameter. The proof does not certify floating-point exp, WGSL compilation or the anatomical estimates.

[The browser probe](../../scripts/ana-cohort-check.mjs) on Chromium with SwiftShader used the real shaders with the practice observation tape, zero exploration and no optimization. It copied excitation before release and read committed activation directly from the GPU. [Measured results](captures/ana-clock.json) cover six bodies over the first 24 ticks, including bootstrap.

| Check | Result |
| --- | ---: |
| Muscle updates compared | 21,600 |
| Largest activation prediction error | 3.28 × 10⁻⁸ |
| Largest activation rise in one tick | 0.14285715 |
| Largest recurrent replay error across cells and readouts | 4.98 × 10⁻⁷ or less |
| Largest absolute mass discrepancy | 1.81 × 10⁻⁶ kg |
| Final sampled report and ledger differences for 24 single ticks, three batches of eight, and one reversed batch of 24 | 0 |
| Restoring one saved body into two other lanes and comparing after 24 ticks | 0 |

Run `npm run verify:lean` and `npm run audit:ana-clock` in `lucidleangoose`. The latter needs Chromium with WebGPU. The separate `npm run audit:ana-control -- --replay` still returns 2 for the historical [joint-command violation](ana-control-postmortem.md).

## Generalization and remaining work

[Six-body practice](../../scripts/ana-cohort.mjs) uses one rotating reference and five variations. Strength spans up to ±5%, wind up to 4 m/s and terrain includes seeded uneven courses. Variation starts at 35% of its range. Adult reference models supply corresponding physical coefficients with up to 15% interpolation toward another preset. This changes proportions, mass distribution, inertia, capsule geometry and muscle properties. Connectivity, joint axes and rotation frames are fixed. These are approximate mechanical variants for practice. They have no separate rendered skin bakes. The original pose seed comes from the shared reference actor.

Held-out conditions use a separate random stream. The incumbent and challenger see the same bodies, shoves, terrain, wind and distractors. Retries carry the original body's parameters, floor, sensory scene and dynamic state. The weight check rejects mismatched conditions. No improvement in generalization or recovery has been measured.

There are 72 proximal, 70 hand and forearm, and eight shoulder-girdle activation states. Some represent muscle groups. The [reference slot test](../../tests/ana-cohort.test.js) checks names and packed capacities. These are downstream states. The existing 22 joint-oriented outputs remain incompatible with the owner requirement. For a direct controller, each path should own a bounded motor output with persistent state, and the update should distinguish neural excitation from physiological activation. Avoid integrating the same activation delay twice. Training remains stopped.
