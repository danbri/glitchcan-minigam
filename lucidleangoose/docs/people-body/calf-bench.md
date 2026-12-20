# Loaded calf on a pedal

Does a muscle shorten under a light load, pull harder against a heavy one and still generate torque when the foot cannot move? This [WebGPU experiment](../../src/engine/characters/calf-bench.js) isolates that question from [walking](heath-gait.md). It uses the same ankle geometry. The new material solve runs on the bench only.

## Where the force acts

The shank stays at 0.10 rad. The foot rotates about the ankle. Clockwise plantar flexion is positive. The heel insertion sits 51.59 mm behind and 40.2 mm below the ankle in the foot frame. There is also a 55.04 mm lateral difference between the attachments. The tendon can wrap around a guide. The lever changes as the foot rotates.

The [independent check](../../scripts/heath-calf.mjs) reconstructs the straight line or two tangents and arc, includes the lateral offset and differentiates the length with a central difference of 0.00001 rad. With a 1,000 N pull the clockwise moments at −0.1, 0, 0.1 and 0.2 rad are 42.532, 43.934, 47.893 and 51.522 N·m. The restrained shank takes the opposite moment.

## What moved

The forefoot load acts upwards from 0.20 to 1.40 s. Recruitment starts at 0.40 s and stops at 1.20 s. These [readings](calf-bench.json) are at 1.20 s, with 60% excitation, 16 sections and a 9 mm sleeve.

| Condition | Foot angle | Tendon tension | Muscle moment |
| --- | ---: | ---: | ---: |
| 0 N | 12.215° | 574.3 N | 29.85 N·m |
| 120 N | 7.055° | 719.5 N | 35.08 N·m |
| 240 N | 0.480° | 890.0 N | 39.41 N·m |
| Clamped at neutral | 0° | 901.7 N | 39.62 N·m |

At 120 N the belly shortened from 225 to 215.40 mm. Near the middle the muscle radius increased by 1.07 mm and the outside radius by 1.42 mm. After release the foot was within 0.001° of neutral at 2 s. A separate test applied 120 N without a voluntary command. The passive foot yielded to −5.82°. Recruiting from stretch after a 12-tick delay (50 ms) reduced this to −4.01°.

## How it runs

One workgroup owns a pedal. Each lane solves a section of the muscle belly. The group reads the previous path stretch, delays feedback, updates activation, then combines section lengths and compliances to solve for the common tension, tendon extension and foot rotation. Five iterations update the lever at the step midpoint. The angle follows from the forces. The test reads back each tick for comparison.

The bonded core and sleeve share a passive incompressible material law. The core also has active fibres. At axial stretch λ each radius scales by 1/√λ. Volume conservation follows by construction. The experiment cannot predict sliding between layers or general 3D skin deformation. These are illustrative coefficients. The spring is 140 N·m/rad, damping 5.8 N·m·s/rad, inertia 0.115 kg·m², tendon stiffness 185 kN/m and force capacity 2,250 N. The stages are fixed in WGSL.

## Numerical checks

* The [first attempt](calf-step-start.json) used the lever at the start of the step. The peak accumulated mismatch between torque times angular travel and tension times shortening was 0.08115 J. Updating the lever at midstep and iterating the activation time constant reduced that to 0.000117 J.
* In the 16-section, 240 Hz run, peak section force residual was 0.00141 N rounded up. Relative volume error stayed below 0.0000006. These test numerical consistency only.
* One section differed from 16 by up to 0.363° and 12.97 N. From 16 to 32 the differences were 0.0000783° and 0.00861 N. Halving the step from 1/240 s changed the result by up to 0.261° and 7.92 N. Halving it again changed it by 0.140° and 4.38 N. Six ticks batched together matched single ticks in angle, tension and activation.

Run `CHROMIUM=/usr/bin/chromium node scripts/heath-calf.mjs` from lucidleangoose with Playwright. Chromium used SwiftShader. The 240 Hz rate is simulated time. Headset speed remains unmeasured. Next, bind the cross sections to the atlas and compare length, torque and recovery against these tests before attempting a walking transfer.
