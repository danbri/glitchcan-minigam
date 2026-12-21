# AVBDoll running · 21 December 2026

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

This is a reduced planar force model. Muscle paths use fixed lever radii. These are simplified paired actuators with series stiffness and damping, without physiological Hill curves, independently trained recruitment, spine twist or lateral balance. The time-varying demands were tuned on these two bodies. Arbitrary terrain and other bodies remain open. The independent [motion judge](motion-judge.md) is not the controller. No external checkpoint has been loaded.
