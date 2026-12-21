# AVBDoll running · 21 December 2026

Try [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=ana&v=1) or [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/run.html?person=mira2&v=1). WebGPU required. Switch runners to reset from rest. Tap 1× twice to examine contact at quarter speed. Drag to orbit and pinch to zoom. **Push** applies a backward 10 N·s shoulder impulse. **Muscles on** cuts active force when tapped. The run ends at loss of support. Restart restores the drive. Speed and distance come from the current centre of mass. Flight is the last completed interval, in simulated milliseconds.

The [GPU solver](../../src/engine/characters/avbd-run.js) adds a twelfth link for the head. Its separate mass (8.2% of body mass) comes out of the original trunk fraction. Link centres, inertias, attachment offsets and rest geometry are in SI units. The contact and pin blocks are shared with the previous sagittal solver. Shoulder rise and reach come from the same rig used to dress Ana and Mira2.

From a static staggered crouch the only external forces are gravity, sole reactions with friction, and any explicitly requested shoulder disturbance. The trunk has no world actuator. An opposing pair at each joint pulls around a fixed guide. Its signed pull difference times moment arm acts equally and oppositely on the links. Equilibrium requests are filtered, limited by peak tensile force, and combined with passive joint stops. Disabling recruitment retains gravity, contacts and stops. The solver ends at loss of trunk support because only the shoes collide.

The controller uses contact to hand over support, measured velocity to adjust sweep and forward lean, and trunk pitch, angular rate and reaction from the other hip, shoulders and neck to recruit the loaded hip. Time since contact still shapes the requests. No phase sets a link pose, advances the root or declares flight. The solver works in a translating coordinate system to preserve float precision. The same horizontal origin shift applies to all links and is added back to measurements and track position.

## Evidence

Run `CHROMIUM=/usr/bin/chromium node scripts/heath-run-check.mjs` from lucidleangoose. [Full 120 Hz WebGPU measurements](run-webgpu.json) summarise the six ten-second trials on Chromium SwiftShader. No playback multiplier. The first two seconds include acceleration. The impulse acts once after three seconds. Flight intervals here require at least three consecutive samples with total sole load under 0.001 body weight. Peak per-pad travel is horizontal movement in one tick under more than 20 N on both samples. Pin and penetration maxima and work include startup. Work sums signed active joint moments times relative angular displacements, separating positive and negative contributions. It does not measure metabolic expenditure.

| Actor | Distance from rest | Mean speed after 2 s | Mean flight | Peak load | Maximum loaded travel per tick after 2 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ana, 74 kg | 24.97 m | 2.657 m/s | 89 ms | 3.66 BW | 0.465 mm |
| Mira2, 110 kg | 25.28 m | 2.683 m/s | 92 ms | 2.90 BW | 0.076 mm |

Both continued through a −10 N·s shoulder impulse. Both recorded 26 alternating support observations in the final eight seconds and zero double support samples there. With drive disabled, positive muscle work was zero and the loss gate stopped the solves at tick 31 and 32. Initial loaded pad travel reached 1.58 and 2.38 mm per tick. Ana's startup peak needs work. Maximum single-step linear impulse residual was 0.43 N·s for the unperturbed runs and below 0.001 N·s during flight.

The first offline prototype decelerated from 2.65 to 1.36 m/s. Subsequent offline cross-entropy search tuned 29 request and feedback constants for speed, flight, angular stability, power and contact, followed by 12 starting posture and launch adjustments. An initial GPU start slipped 10.32 mm in one tick. The source contains the final parameters. The trace harness reproduces evaluation, not the original exploratory tuning.

This is a reduced planar force model. Muscle paths use fixed lever radii. These are simplified paired actuators with parallel stiffness and velocity damping, without physiological Hill curves, independently trained recruitment, spine twist or lateral balance. The net active law is equivalent to a capped proportional and derivative controller. The two tensions are calculated from one demand per joint. The time-varying demands were tuned on these two bodies. Arbitrary terrain and other bodies remain open. The independent [motion judge](motion-judge.md) is not the controller. No external checkpoint has been loaded.

## Check the binding and device handling

The live page dispatches one tick at a time, up to six ticks per submitted frame, and allows at most two frames in flight. The CPU supplies commands and the camera. The solver and vertex deformation stay on WebGPU. One 176-byte readback at a time feeds the display, about 12 times per second plus a final sample when paused. The study has no 240-tick warmup. A lost device offers a page reload. The initial failure reported on a phone has not been reproduced on that hardware.

From `lucidleangoose/` run the following commands with Chromium, Playwright, esbuild and Lean 4.36 available.

```sh
node scripts/build-heath-screen.mjs
node --test --test-isolation=none tests/heath-run.test.js
lean lean/Run.lean
CHROMIUM=/usr/bin/chromium node scripts/heath-run-check.mjs
CHROMIUM=/usr/bin/chromium node scripts/heath-run-smoke.mjs
```

The audit compares the two final published poses against the native link buffers for every trial, including relative cervical and elbow angles, and checks distance, velocity and the flight clock. The angular momentum residual per unforced, zero-load sample reached 0.0214 and 0.0306 N·m·s after launch in the two baseline runs. [Lean](../../lean/Run.lean) checks the exact local algebra for common preload, opposing motor work, pin moment error and horizontal rebasing. These proofs do not establish convergence or float accuracy. The touch test switches runners, changes orientation, perturbs the runner, cuts drive, restarts and destroys the device with a read pending. WebGPU tests use software graphics. Headset and phone performance remain unmeasured.

## What can move to the browser?

This baseline contains no learned weights. The following sizes are from upstream source and configuration. No checkpoint or training data was downloaded. The target is a controller for the body we actually solve.

* **MuscleMimic** supplies a model for tracking short reference windows with muscle excitation. The [full-body configuration](https://github.com/amathislab/musclemimic/blob/main/fullbody/conf_fullbody.yaml#L21-L61) has 354 muscle channels with fingers disabled. Its [reference goal](https://github.com/amathislab/musclemimic/blob/main/musclemimic/core/goals/trajectory.py#L117-L134) alone uses 277 scalars for now and four future samples. Our 11 paired drives have different anatomy and no independent activation state yet. Add activation and force measurements first. Adapt observations and train offline for these paths. Keep JAX, Orbax and MuJoCo Warp outside the runtime. Check [asset and data terms](https://github.com/amathislab/musclemimic/blob/main/README.md#L155-L159) separately.
* **AMP** supplies a training signal for style. A [MimicKit example](https://github.com/xbpeng/MimicKit/blob/main/data/envs/amp_humanoid_env.yaml) uses a [dense actor](https://github.com/xbpeng/MimicKit/blob/main/mimickit/learning/nets/fc_2layers_1024units.py) of 140 → 1024 → 512 → 28, or 683,548 weights and biases, 2.61 MiB at FP32. Export observation order, normalization, clipping, activations and output scaling with our own smaller network. Run inference every fourth physics tick. Keep the discriminator and rollout training offline. Hold out entire bodies and disturbance sequences for evaluation.
* **CLoSD** supplies the loop between task, predicted motion and what the body actually achieved. Its [planner](https://github.com/GuyTevet/CLoSD/blob/main/closd/env/tasks/closd.py#L298-L340) forecasts 40 frames from 20 at 20 Hz. Its [tracker](https://github.com/GuyTevet/CLoSD/blob/main/closd/env/tasks/humanoid.py#L619-L645) produces joint targets for a different rig. Start with rolling goals for speed, heading and terrain, driven from achieved states. Distil a smaller planner before attempting browser text and diffusion inference. See [runtime and asset dependencies](https://github.com/GuyTevet/CLoSD/blob/main/README.md#L26-L61).

The next test is to reduce calf recruitment in mid-stride while leaving the hip drive and clock intact. Inspect the actual changes in toe impulse, flight and speed. Require a learned replacement to survive held-out combinations of mass, friction, impulses and terrain, with no hidden body translation. See [other approaches](motion-control-references.md).
