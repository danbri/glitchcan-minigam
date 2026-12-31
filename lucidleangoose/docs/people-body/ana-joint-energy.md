# Passive support throughout Ana

Each of the 82 joint coordinates has a preferred rest angle relative to its parent. A rotated or fallen body has the same rest angles. Gravity and muscle forces can move the actual equilibrium. This model cannot balance a rigidly tilted body in midair.

For signed displacement `x = q − rest`, take `b` as half the travel from rest to the anatomical limit on this side, with a minimum of 0.05 rad. Use the fixed anatomical range here so a moving adjacent joint cannot change this energy for free.

```
u = (x / b)²
E = (k x² + c b² (u − log(1 + u))) / 2
moment = −x (k + c u / (1 + u))
```

The potential is minimized at rest. The tangent rises from k and is bounded by k + 9c/8. The implicit solve uses this bound and separate velocity damping. The estimates for k and c in N m/rad live in [passive.rs](../../rummage/src/d3/passive.rs). Hands use the authored resting cascade and material stiffness. The same table supplies the Rust reference and WebGPU. Voluntary control still changes muscle excitation only. Joint energy is a mechanical cost. No new PPO reward or controller output was introduced.

The [Lean checks](../../lean/AnaWork.lean) cover the sign of the restoring moment for a nonnegative effective stiffness and the algebraic tangent bound. The Rust tests check the energy derivative, neutral point, work inequality and bilateral parameters. Neither proves passivity of the entire floating-point contact solve.

## Collision response

Contact impulses can load any joint after elastic forces have been evaluated. The reference and GPU now include all joint excursions in the impulse solve, together with four scapular planes. For a moving limit the reaction follows the coupled gradient, so an adjacent joint shares the impulse. Existing shoulder cones, hand webbing, volar plates and spanning tendons still act. First-order constraints and finite solver iterations allow small residual errors.

The hip socket is shared by pelvis and thigh. Abdomen and ribs move with the chest and must be able to bear load against **either** thigh. The previous table excluded the entire trunk. Four new self-contact rows restore those interactions. These are compliant capsule approximations. They do not measure exact skin clearance. The animated tetrahedral volume still follows the skeleton and does not supply reaction forces to it.

## Replaying a failure

From the repository root, recover the archived checkpoint even after it rotates out of the mobile switcher.

```sh
git show c08a4b460:ana-preview/holosuite/weights/400.bin > /tmp/ana-400.bin
cd lucidleangoose
node scripts/ana-fold-check.mjs /tmp/ana-400.bin
node scripts/ana-fold-check.mjs /tmp/ana-400.bin --relaxed
node scripts/tissue-gpu-check.mjs --live-balance --weights=/tmp/ana-400.bin
```

The first check uses WebGPU, six seeded bodies with one reference, and no exploration noise. It samples committed frames every eight ticks for three simulated seconds. It measures both thighs against both trunk capsules, plus excursions beyond the instantaneous coupled limits. The second run disables voluntary force. The tissue check uses a single reference body, varying frame intervals, and the shared studio motor and tissue solver. It checks attachment, volume, distortion, inversion, skin transfer and thoracic registration over 2.5 simulated seconds. To compare revisions run against each revision's matching shaders and model.

In the original reference replay at round 400 the worst torso–thigh overlap settled near 97 mm. With contact restored alone it settled near 7 mm. With the joint changes as well, the six-body replay showed no overlap at the sampled frames. Peak trunk flexion ranged from 57.8° to 60.6°. The largest sampled coupled limit overshoot was 0.334° at left little finger spread. These results apply to this checkpoint and sampled postures.

With all voluntary strength disabled, the peak transient overlap across the six runs was 36.4 mm. All six had zero overlap throughout the final half-second of samples. Peak coupled overshoot in this condition was 0.550° at right little finger spread.

### Round 400 tissue measurements

Each row covers 86 samples on Chromium WebGPU with SwiftShader. The contact-only run used the original joint law and impulse solver. Peak attachment error is the largest distance from a strongly bound node to its sliding skeletal support. The volume ratio sums the modeled tetrahedra. Individual elements can compress further and separate surfaces can still intersect.

| Model | Minimum volume / rest | Minimum individual volume / rest | Peak attachment error | Longest edge / rest | Rejected predictions | Failed samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 89.6% | 8.0% | 75.63 mm | 5.03 | 28 | 39 |
| Restored trunk contacts | 91.9% | 8.7% | 14.22 mm | 2.53 | 0 | 2 |
| Contacts and all-axis passive mechanics | 96.9% | 30.2% | 2.45 mm | 1.99 | 0 | 0 |

No sampled tetrahedron inverted in any run. Inversion count alone missed the failure. The improvement includes a different fall trajectory at the same frozen weights. This experiment does not isolate a change in tissue material properties.
