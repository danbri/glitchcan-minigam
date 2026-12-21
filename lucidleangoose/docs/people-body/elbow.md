# What happens when something gets in the way?

21 December 2026 · [Yield to touch](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?action=yield) · [Hold firm](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?action=hold) · [VBD](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?solver=vbd&action=yield) · [SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?view=sdf) · [Splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?view=splats) · [Tet volumes](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?view=volume)

The first push arrives after 2.5 simulated seconds. Compare how hard the lever pushes back and how far it rebounds when the ball retreats. Both controllers aim for the gold graduation. **Hold firm** senses angle and speed. **Yield to touch** also feels the torque on the shaft. Move the slider mid-trial to interrupt the cycle. **Flex** and **Extend** switch to direct muscle commands. Change modes and press **Restart** to repeat from rest. The clock follows simulation time.

## Where the motion comes from

* [Two tissue volumes](../../src/engine/characters/vbd-elbow.js) give 374 vertices and 1,440 tetrahedra. Each has a driven fibre region, tendon ends and a softer, passive outer layer sharing interface vertices. The top ends are pinned. The two regions receive independent shortening commands. Both solve in the same colour passes with the [VBD](vbd.md) or [AVBD](avbd.md) tissue kernel.
* A 248 mm, 120 g beam carries 40 g at its tip. Nine tension-only strands on the front go to an insertion 48 mm from the pivot. Nine on the back go to a fixed guide, wrap a 26 mm circular cam and turn the beam the other way. For angle q from horizontal the rear path length is the straight span plus R(π + q). Its moment is −RT and each taut strand adds kR² to angular curvature. The [joint solve](../../src/engine/characters/vbd-hinge.js) follows each tissue sweep. The 60° goal never enters the mechanical solve.
* The environment supplies a sphere of radius 36 mm on a 200 mm track. The solver finds the closest point along the 13 mm radius shaft, including its endpoints. Overlap gives normal force at 3,500 N/m. The contact moment uses the actual lever arm. Both methods use the same unilateral penalty for this rigid contact. AVBD's pressure and normal multiplier paths apply to the deformable tissue.
* [Feedback](../../src/engine/characters/vbd-feedback.js) reads the last solved angle, angular velocity and optionally the filtered, signed contact torque. It relieves effort and unwinds the integral in the blocked direction. The two outputs are shortening fractions filtered over 47 ms. No hand animation, scripted joint curve or change in material stiffness intervenes. Joint limits, gravity and external forces can move the beam without muscle work.
* WebGPU runs the controller, fibre stress, constitutive law, joint, contact, SDF proxy, splats and rendering. JavaScript assembles the initial volumes, supplies the ball path and user choices, schedules substeps and reads 56 bytes for the gauges. The controller has no access to the path or phase. The visible surfaces use the shared deformed cage. The SDF is a sweep of circular sections and each tet supplies one anisotropic splat. Neither proxy participates in contact.

## Same obstruction, different effort

In this separate interactive check, the ball stayed at 51° while the mode changed from Hold firm to Yield to touch. The two pictures show instantaneous gauge readings. The table below averages sixty samples from a fresh trial in each mode.

| [Hold firm](elbow/held.jpg) | [Yield to touch](elbow/give.jpg) |
|---|---|
| ![Amber ball, 1.83 N, 36 percent front drive](elbow/held.jpg) | ![Same ball angle, 0.86 N, 24 percent front drive](elbow/give.jpg) |

## Measured controls

Chromium WebGPU with SwiftShader, 120 simulation steps per second and five sweeps per step. [Reproduction script](../../scripts/heath-elbow-check.mjs) at [solver revision e169eca](https://github.com/danbri/glitchcan-minigam/commit/e169ecaa8960586e553c8b88e5b870e5b00ebf65).

**Remove gravity and the ball.** After 120 steps from the same initial condition, driving neither muscle gave 0° change. A direct 25% command to the flexor gave +51.84° with AVBD and +52.26° with VBD. The rear muscle alone gave −32.66° in both, reaching the extension stop. With both muscles at 25%, AVBD reached +25.19° with opposing moments of +0.338 and −0.339 N·m. The rear muscle can actively return the beam even in zero gravity.

**Restore Earth gravity and move the ball.** The test starts at 32.7° lift from vertical. At step 300 the ball starts moving from 108° to 51° in 54 steps, dwells for one second and returns over 54 steps. Each row covers the same 828 steps. Sustained force is the mean over the last 60 steps of dwell. Rebound is the highest lift above 60° after withdrawal starts.

| Tissue | Feedback | Peak force | Sustained force | Rebound | Final lift | Range of individual volume ratios |
|---|---|---:|---:|---:|---:|---:|
| VBD | Angle and speed | 6.05 N | 1.21 N | 14.48° | 60.26° | 0.775–1.416 |
| VBD | Also touch | 6.05 N | 0.75 N | 6.96° | 60.08° | 0.820–1.351 |
| AVBD | Angle and speed | 6.24 N | 1.82 N | 18.13° | 60.49° | 0.893–1.117 |
| AVBD | Also touch | 6.23 N | 0.80 N | 4.24° | 60.04° | 0.920–1.094 |

Both AVBD runs started the push at 59.37° and reached about 37° under the ball. The force-aware controller reduced sustained force by 56% and rebound by 77%. Flexor drive at the end of the push fell from 36% to 23.5%. **The initial collision still hit just as hard.** Maximum overlap was 1.79 mm or less. Reactive sensing has latency. Harder, faster impacts need separate tests.

Across both methods and both dispatch schedules, a double-precision reconstruction from the deformed vertices and sphere path found maximum errors below 0.000034 N for tendon tension, 0.000080 N for contact force and 0.000016 N·m for torque. Angular balance residual stayed below 0.000022 N·m during the loaded cycle. No tet inverted. [Lean](../../lean/VBD.lean) proves the fixed-span energy increment of a taut cam cable and cancellation of work by tangential sliding at an interior normal contact. These local rational identities leave f32 rounding, convergence and biological calibration to separate checks.

For the touch trial on SwiftShader, dispatch through readback of every step took 5.70 s for VBD and 7.57 s for AVBD in one workgroup, for 6.9 s simulated. Broad dispatch took 43.79 s and 19.57 s respectively, with other browser tests running during the slowest run. These single wall times include test traffic and exclude rendering. No Quest frame rate follows from them.

## Reproduce from lucidleangoose/

```sh
npm run verify:lean
node --test --test-isolation=none tests/heath-vbd.test.js
export CHROMIUM=/usr/bin/chromium
node scripts/heath-vbd-check.mjs --island --elbow
node scripts/heath-vbd-check.mjs --island --avbd --elbow
node scripts/heath-vbd-check.mjs --elbow
node scripts/heath-vbd-check.mjs --avbd --elbow
node scripts/build-heath-screen.mjs
HEATH_SHOTS=/tmp/heath-elbow node scripts/heath-elbow-smoke.mjs
node scripts/heath-lever-smoke.mjs
node scripts/heath-vbd-smoke.mjs
```

## Limits and next experiment

This is a one-axis bench with idealized muscle paths. Both volumes are synthetic and separated. It lacks inter-muscle collision, physiological force calibration, skin sliding, and the geometry of a human elbow. The ball is kinematic and can supply arbitrary work. The demo does not establish Houdini parity, reactive walking or a change to the live street characters. Next give a free ball finite mass, verify equal and opposite impulses, and test grazing hits, endpoint contact and tunnelling before coupling a second joint.
