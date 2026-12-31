# Ana · which forces can move her?

27 December 2026. Experimental code on [wip/ana-anatomical-paths](https://github.com/danbri/glitchcan-minigam/tree/wip/ana-anatomical-paths), from [master 32cd6054](https://github.com/danbri/glitchcan-minigam/commit/32cd6054048e8b6f98b6693aeeb2a999c4aa0710). [Changes](https://github.com/danbri/glitchcan-minigam/compare/32cd6054048e8b6f98b6693aeeb2a999c4aa0710...wip/ana-anatomical-paths). No Pages release.

**Voluntary mechanical work must come from muscle tension.** A falling person can gain kinetic energy with no muscle tension at all. Measure gravity, external impulses, contact, passive tissue and numerical error separately. A camera must never turn a physical link.

## Scope

The ordinary Balance solver uses opposing ideal actuators at each axis. The stored bone fields are detailed, and the visible muscle layer has 17 groups. Those fields did not define the actuators. The experimental **Balance** routes use the same 17-link solver with a different source of force. After building this branch, append `#ana?do=push&solver=paths` for the audited reference or `#ana?do=push&solver=paths-gpu` for the WebGPU experiment. The default, Dance, Bin, Orchard, Hall and older snapshots have not switched. Other tasks do not acquire anatomical dynamics by visiting them from Balance.

- [Mechanical SDF](../../src/engine/characters/muscle-body/osteology.js) uses annotated mass and round-cone nodes with socket and airway cuts, and Mirror about Z. Link-local millimetres become solver metres once. The right hand has three digit axes. The left forearm includes the hand. The shoulder girdle and sacrum still travel with their parent links. The jaw has a constrained rotation and translation for field queries. No independent jaw dynamics yet.
- [Muscle paths](../../src/engine/characters/muscle-body/paths.js) use named surface sites, via points and circular guides. Attachment fitting rejects a site over 18 mm from its seed or more than 0.01 mm off its own field. A change to the patellar guide changes knee leverage. The scanner-derived visible bones and soft tissue are still separate. No full-volume MRI fit, sliding scapula, wrapping over every bone, or independent tendon elasticity. External contacts still use the existing capsules and sole probes.
- 84 tensile paths cover 31 axes. Some are separate heads or slips of one muscle. 36 paths on each side plus 12 on the articulated right forearm and hand. A single rectus femoris tension can flex the hip and extend the knee. Gastrocnemius acts across knee and ankle. Each section uses the negative length derivative, including tangent and arc length at the knee and elbow. Their rotation signs follow the solver.
- A reflex proposes generalized moments. Six bounded coordinate sweeps recruit muscles across all axes. Excitation, activation lag, length and shortening velocity determine the nonnegative tension. Only those tensions can supply active moments. An unmet request is discarded. The old 62 actuator outputs stay zero in this mode. A one-way projection feeds the older tissue and face art. The Anatomy panel reads the 84 tensions in N and marks the origins. It does not draw a line through a bone to suggest a straight tendon. The camera-facing head transform is disabled.
- The [GPU variant](../../src/engine/characters/muscle-body/paths-gpu.js) consumes the same compiled landmarks and guides. A batch has a single solver mode. The CPU constructs the tables and the GPU recomputes leverage, activation and force each step. The per-step audit runs only in the JavaScript reference. The full visual pipeline and other forms of motion such as facial animation are outside this assurance case.

## Evidence and gaps

The [requested muscle list](https://en.wikipedia.org/wiki/List_of_skeletal_muscles_of_the_human_body) gives names, groups, attachments and actions. The live article was inaccessible here. We cross-checked a selection through Adam Pease’s [Wikipedia-derived SUMO inventory](https://github.com/ontologyportal/sumo/blob/af29c932f479e255ba5cb43f75931fa24a86bca8/Muscles.kif), including the three deltoid origins, radial tuberosity, AIIS, tibial tuberosity and pes anserinus. Its labels are incomplete and sometimes inconsistent. No text, code or data table was imported. Path geometry, fibre lengths, strengths and cavity dimensions are estimates, not properties measured on a person. See [existing scan sources and restrictions](body-sdf.md#sources) and [Geckospeach credits](../../../third_party/geckospeach/README.md).

[Work accounting](../../src/engine/characters/muscle-body/energy.js) independently forms impulses from path tensions and recomputed moment arms, the actual contact Jacobians and final impulses including warm start, the shoulder impulse and passive terms. It compares those with the change of generalized momentum at frozen mass plus bias, before updating the pose. It rejects unexplained impulses even at zero speed and changes to coordinates or velocities between steps. It reports energy change from the new mass matrix and separates the gravitational potential drop from the remaining integration defect. Passive and contact work can be positive. The ledger does not certify that they always return less energy than they stored. This is a diagnostic of one body in the solver. There is no end-to-end guarantee for the scene.

[Lean obligations](../../lean/AnaWork.lean) cover virtual work for any list of axes, zero tension, symmetric mass cross terms, detection of an extra impulse, and summation over continuous traces. For a closed passive environment and a non-creating integrator the increase in kinetic energy cannot exceed net active work. The general trace keeps external transfers and integration error explicit. The hypotheses are essential. We have a counterexample to assuming the integration error is always nonpositive. Lean 4.36.0 compiled AnaWork in the Lake Render target. All ten generated plan checks passed. Exact rational statements cannot establish that unverified WGSL implements them.

### Measurements

The measurements below use the JavaScript reference in V8. At [143a35d9](https://github.com/danbri/glitchcan-minigam/commit/143a35d9c7c20cecc5b4150ef8794ef4ab11bda1) all four targeted Node test files passed. The full app suite and visual inspection remain outstanding.

**WebGPU parity passed on Chromium SwiftShader.** With the [original drive](ana-handover.md#the-reproducible-failure), maximum tension differences at steps 1, 2, 20 and 60 were 0.0000412, 0.0001594, 0.002743 and 0.007584 N. Off stayed at zero. Legacy stand completed 120 steps. Hardware still needs testing.

The initial sole gap was −2.78e−17 m in JS. A positive gap disabled compliance. Raising the old JS initial state just 1e−10 m changed the first sole normal impulse from 0.3782 to 0.5206 N·s, velocity component 23 from 0.06127 to 0.07373 rad/s and next right fibularis brevis tension from 37.96933 to 45.00543 N (GPU 45.00498). JS and WGSL now share a 1 µm threshold for switching to open contact, preserving the measured gap in the bias. This affects shared contact handling. No change to recruitment, activation, geometry or parity tolerances.

- 84 paths × 31 axes × 5 postures gave 13,020 central differences at ±1e−6 rad. Maximum absolute discrepancy was 8.50e−11 m/rad. This tests the derivative of the model. It cannot validate human leverage. An early calf route reversed knee action in deep flexion. The revised route kept flexion through the tested 2.2 rad. A deliberately injected knee torque failed the impulse audit.
- At 0.25 s with a +0.25 excitation change in one right path, elbow flexion was 17.04° for the control, 25.28° for biceps long head, 8.17° for triceps long head. Rectus femoris changed hip flexion from 5.39° to 6.43° and knee flexion from 11.53° to 9.37°.
- Two one-second runs with 240 steps each gave these signed amounts in joules. The 5 N·s push was applied in one step at step 120 along +X. The app spreads a push over 24 steps.

| Run | Supplied | Absorbed magnitude | Gravity | Push | Passive | Floor | Self | Integration | Final kinetic |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Balance and push | 1.665 | 2.677 | 0.852 | 0.711 | −0.059 | −0.482 | −0.00009 | −0.00068 | 0.00855 |
| Strength zero | 0 | 0 | 562.028 | 0 | −372.776 | −149.870 | −40.607 | +2.558 | 1.333 |

The strength-zero run had **13.79 J of positive integration errors** before cancellation. Largest unexplained impulse component was 1.62e−13 in its SI unit. Discrete impulse closure does not imply energy conservation. A midpoint position trial reduced net integration error to +0.013 J but worst contact overlap grew from 9.12 to 20.45 mm. Rejected. At 480 and 960 Hz, the original update gave +1.125 and +0.506 J respectively, with 21.31 and 9.51 mm worst overlap. Keep 240 Hz until a contact-aware integration method passes both tests. Never rescale a velocity or teleport a joint to make the ledger look right.

### Measured upper bound

For each self or surface row, split impulse times midpoint speed into prescribed support work and relative work. Include linear and rotational support motion. Sum positive relative work per row and positive net passive work per generalized axis before cancellation. Dynamic partners stay in the signed other column. The JS upper bound adds these allowances, signed muscle, gravity and push work, positive integration defect and absolute impulse residual work. Support work is already inside surface work in the signed ledger. Never add it twice.

Lean proves the row inequality and conditional step bound over rationals. These are measured allowances, not a proof of passivity. Positive returns can include released elastic energy. The push run gave 0.5251 J contact and 0.0000184 J passive allowances. The disabled fall gave 6.3665 J and 50.0915 J. Peak floor overlap was 9.116 mm and peak self-overlap 12.947 mm both before and after the fix. Tests guard both, along with signed and positive integration error. Next derive storage changes at moving limits and contacts to tighten these bounds.

### Speech

The optional `?sinus=ana` on the branch’s Geckopeach page uses the [same mirror geometry](../../src/engine/ana/sinuses.js) for two maxillary sinuses and their ostia. The 1D nasal guide exchanges pressure and volume velocity with a lumped acoustic mass, resistance and compliance. The 27.34 mL total volume gives a nominal 433 Hz resonance. The seed quality factor is 3. This is a tract experiment with the existing Man 3 source. The jaw does not yet drive the voice. The older speaking Ana snapshots have their own copies of the engine.

At 24, 44.1, 48 and 96 kHz the closed-velum response was unchanged sample for sample. The relative L2 difference for an open 1.2 cm² velum was 8.27%, 12.72%, 12.86% and 10.24%. Peak discrepancy in the midpoint power equation was below 9e−21 W in the driven test. The separate default compact voice regression found zero word differences in 49,497 texts and zero faults in 91 cases across 73 texts. The largest sample difference relative to the signal was −138.6 dB over 287 s of audio. No listening or intelligibility result is implied.

## Reproduce before release

From the repository root, with the project dependencies and Lean 4.36 installed, run the following checks.

```sh
node geckopeach/tools/sinus-check.mjs
node geckopeach/tools/compact-check.mjs
cd lucidleangoose
node --test tests/ana-paths.test.js tests/ana-paths-gpu.test.js tests/ana-anatomy.test.js tests/muscle-body.test.js
npm run verify:lean
node scripts/muscle-body-gpu-check.mjs stand paths off
```

Check the two Balance routes in the built app from the front and side. Verify perceptual effects of force, opening the Anatomy panel, a shove, muscles off and reset. Confirm CPU/GPU tension parity before enabling any route by default. Next, bound passive energy at the moving joint limits and every contact, including moving supports, and reduce the integration defect in unaided falls.
