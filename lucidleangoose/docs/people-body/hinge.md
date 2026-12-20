# Can the tendon lift the link?

20 December 2026 · [48 mm attachment](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=48&load=40) · [At the pivot](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=0&load=40) · [Hold 60°](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=48&load=40&action=hold) · [Splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=48&view=splats&action=hold) · [SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=48&view=sdf&action=hold)

Yes, in a one-joint bench test. Moving the insertion onto the joint axis leaves the muscle able to pull, but its moment about the axis is zero. This is a mechanics test with a lightweight beam and a synthetic specimen. Human anatomy, walking and biological calibration remain open.

## Try it

1. Watch the beam fall under gravity. After 0.75 simulated seconds the muscle gets a 32% shortening request. Use **Release** and **Contract** to repeat. Switch the attachment to the pivot. Check tension and torque independently.
2. Select 48 mm and **Hold 60°**. Wait for the arm to settle with 40 g. Tick **Freeze muscle drive** and raise the end load to 120 g. Untick the box without reducing the load. Watch the effort and angle recover. The gold graduation marks 60° up from vertical.
3. Drag to turn. The thirteen visible strands connect the actual deforming endpoints to the gold pin. On narrow screens the controls scroll independently. The velocity of the display depends on GPU throughput. Elapsed time is simulation time.

## What drives what

- [The volume](../../src/engine/characters/vbd-spindle.js) is the same 325-node muscle, fat and tendon mesh as the [contact comparison](avbd.md), with the extra distal mass removed. Its top is fixed. Fibre contraction is the only active mechanical input. Gravity, elasticity and drag can move it passively.
- [The link](../../src/engine/characters/vbd-hinge.js) rotates around the z axis at (−32, −206, 0) mm. Thirteen tensile springs connect the centre and inner ring of the last slice to the insertion. Each gets 1/13 of 3,500 N/m and its own rest length measured at assembly. Changing the insertion rebuilds those lengths and restarts at −1.06 radians from horizontal. The 240 mm link has mass 120 g. An adjustable point load sits at its end. Rotational inertia is (m/3 + load) L². Damping is 0.019 N·m·s/rad. Stops are at −1.57 and 0.9 radians.
- [The VBD sweep](../../src/engine/characters/vbd-kernel.js) holds the angle fixed while each tissue vertex sees the tension gradient and local curvature. After all colours, it holds the tissue fixed and updates the angle as an extra scalar block. Reaction torque is the sum of the strand forces dotted with the derivative of the insertion position. Angular curvature includes the geometric term and uses a nonnegative contribution per strand. The [driver](../../src/engine/characters/vertex-block-descent.js) orders this step before the AVBD volume update on both GPU schedules.
- The sensed effective arm is total signed tendon torque divided by the sum of strand tension magnitudes. A 48 mm insertion offset gives a changing effective arm as the tissue deforms and the beam turns. The 27 mm projection of the pin along the z axis clears the shaft and leaves the z moment unchanged.
- [The feedback controller](../../src/engine/characters/vbd-feedback.js) reads angle and angular velocity. A bounded integral of angle error, proportional correction and velocity feedback set requested shortening. A 47 ms activation filter limits its rate. The only value the controller sends to the solve is this strain. Freezing reuses the last GPU signal without changing the dynamic state. The display copies 36 bytes per sample for labels. There is no CPU pose stream.
- [The viewer](../../scripts/heath-lever.mjs) and [hardware shader](../../scripts/heath-hinge-draw.mjs) use GPU positions and the same angle buffer. The strip of upright metal, pivot and shaft are a test fixture. The volume and splat renderers are shared with the pressure demo.

## Measurements

Chromium SwiftShader, 120 Hz simulation, five sweeps. The first test uses direct drive without the viewer's activation filter. Gravity acts for 90 steps, the 32% command for 120 steps, then zero drive for 90 steps. Lift is the change from step 90 to 210. The table records force and torque at step 210. The link can still be moving.

| Offset | End load | VBD lift | AVBD lift | AVBD return after release | AVBD tension | AVBD torque |
|---|---|---|---|---|---|---|
| 48 mm | 0 g | 77.56° | 78.04° | 76.04° | 3.02 N | 0.140 N·m |
| 48 mm | 40 g | 71.29° | 73.83° | 71.56° | 4.85 N | 0.221 N·m |
| 48 mm | 120 g | 51.29° | 55.93° | 54.64° | 10.51 N | 0.417 N·m |
| 0 mm | 40 g | 0° | 0° | 0° | 15.29 N | 0 N·m |

AVBD signed volume ratios spanned 0.892–1.190 across all four tests. Both VBD and AVBD used zero extrapolation. Broad and island AVBD lift differed by less than 0.0002°. The [independent checker](../../scripts/heath-hinge-check.mjs) reconstructs each spring from the saved tissue positions in double precision and sums moments by cross product. The maximum AVBD torque discrepancy was below 0.000002 N·m. Excluding stops, the maximum residual after gravity, inertia and damping was below 0.00001 N·m.

In the separate feedback test the command was 60° for 2.5 s with 40 g, followed by another 2.5 s with 120 g. Both runs reached 59.32° at the switch.

| Controller after the switch | Lowest angle | Final angle | Initial → final muscle drive |
|---|---|---|---|
| Frozen | 38.54° | 45.09° | 23.63% → 23.63% |
| Active | 47.80° | 59.76° | 23.63% → 30.00% |

The end load changes the inertia and gravitational torque directly. This experiment omits the impulse of catching a physical object. The regulation test uses simulated joint sensing with no knowledge of the new load. The [24 mm attachment with 120 g](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/lever.html?pin=24&load=120&action=hold) shows a limit. In a 390 px browser test, the controller saturated at 36% drive with the link around 47° after 250 steps. It cannot command the beam to ignore the load.

## Verification and limits

[Lean 4](../../lean/VBD.lean) proves the tangent projection equals the z moment, the zero-offset moment vanishes, and a finite planar rotation changes squared strand length by the derived expression. These are exact identities conditional on a unit rotation. They do not bound shader rounding. On SwiftShader, native sine and cosine caused discrepancies up to 0.031 N in reconstructed tension. A bounded-angle polynomial brought that below 0.000065 N for the AVBD cases. Outside ±1.571 radians the helper still uses native functions.

Run from `lucidleangoose/` with Chromium and the pinned Lean toolchain.

```sh
export CHROMIUM=/usr/bin/chromium
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-vbd-check.mjs --island --avbd --hinge --moving --stress
node scripts/heath-vbd-check.mjs --island --hinge
node scripts/heath-vbd-check.mjs --avbd --hinge
node scripts/build-heath-screen.mjs
node scripts/heath-lever-smoke.mjs
node scripts/heath-vbd-smoke.mjs
```

Only one planar link and one fan per solver are supported. The cables are straight and massless. They can go slack but have no wrapping, sliding or collision with bone. The hinge limits clamp the angle. The solver has no antagonist, no physiological force-length or force-velocity curves and no measurement on a headset. Next, add opposed actuation and a moving obstacle with measured reaction torque. Test recovery, slack, joint limits and attachment slip before applying this to a limb.
