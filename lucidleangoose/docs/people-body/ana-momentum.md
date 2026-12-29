# Ana · muscle control and momentum · 29 December 2026

Training is stopped at the owner's request. GitHub run 52479295560 was cancelled. Do not resume the old CPU curriculum or assume its checkpoints control this actor.

## What drives Ana

The live actor in `src/engine/ana/actor.js` keeps a single solver and GPU memory across changes of intent. The studio calls `studio-motor.js` for every movement. There is no compute option or CPU fallback. A device fault stops the trial. Restart, changing the boot and starting a new terrain trial initialise a body. Push and the impact tests apply an external impulse.

`motor-gpu.js` is a recurrent feedback controller written in WGSL. It uses exercise rules, measured joint leverage, a filtered effort history, foot loading, terrain, contact and balance feedback, and some parameters from earlier experiments. It is not a trained end-to-end neural network. It does not run the previous visual reaction network or music listener. Fruit and picnic tasks have no live route. Offline CPU experiments remain for comparison. Old Bin, terrain, mixed practice and response results do not carry over. Those comparison tests have shown regressions.

Each tick has two WebGPU dispatches in one compute pass. The first reconstructs anatomy. The second controls one actor per workgroup. One lane computes the movement request and eight lanes solve the bounded recruitment problem across 71 axes. Every path crossing a joint belongs to the same lane as every other path crossing it, including multi-joint tendons. This preserves sequential updates to each joint residual through six sweeps. The frame builder rejects paths crossing lane boundaries. Merge the affected chains before introducing such a path.

The anatomy pass generates the 2,896-float observation inside WebGPU. It contains measured motion, force capacity and a sparse list of moment arms. The capacity of a moving hand tendon now accounts for signed excursion speed using the same force–velocity curve as the physical solver. The response shrank from 256 to 144 floats, including 140 excitations in [0,1], three status fields and a tick identifier. Only the excitations can actuate the body.

Each actor has two 116-float memory banks on the GPU. The shader writes its proposal into the inactive bank. The host checks the whole response before committing commands and switching banks. Skipping or reordering actors preserves their histories. Call `batch.release(runtime)` when retiring an actor. A new runtime must start at tick zero. Bodies share a dispatch and have independent physics worlds. The studio now samples the render skeleton and path forces on demand, skipping intermediate physics ticks. WebGPU is required. Each physics tick still waits for readback and can run below real time.

Rust/WASM integrates muscle activation, tendon tension, inertia, joint constraints and contacts at 240 ticks per body-time second. The 72 routes use the shared SDF attachment definitions. The other 68 use the bilateral hand and forearm tendon model. The older 12 overlapping hand routes are excluded. The elbow paths use a fixed ulna frame and supination is grouped into the forearm tendons. This omits biceps supination. Some muscles are grouped and the spine, shoulder girdle and feet are simplified. Facial expression, hair and breathing remain presentation systems. The actor is not a validated anatomical model.

## GPU anatomy and data ownership

`rummage/src/d3/gpu_anatomy.rs` packs 7,808 model floats on creation or restart. This includes the actual fitted masses, principal inertias, joint frames, coupling rules, muscle table and hand tendons for that individual. No second skeleton is fitted in JavaScript. A batch can mix people, equipment and terrain. Each dispatch slot indexes the persistent model by actor identity. The transient pose, observation and mass rows follow dispatch order.

Only 416 floats per actor cross to the GPU on subsequent ticks, including a 100-sample terrain profile. The mechanical solver still owns the pelvis transform, joint coordinates and velocities, contact loads and activation history. The controller's history stays on the GPU. `gpu_pose_begin` supplies this compact state. The old `gpu_begin` supplies the high precision reference to tests.

`src/engine/ana/anatomy-gpu.js` evaluates the 49-link tree by depth. The fixed tilt of a child precedes its signed joint rotations. The shader computes the 71 spatial joint axes, coupled limits, subtree gravity moments, world and pelvis-relative velocities at each mass centre, total COM velocity and angular momentum. It then evaluates the shared 72 SDF routes including guides and wraps, and both hands' 68 tendons including cross terms and wrist bowing. The controller consumes that result in the next dispatch. No pose, joint torque or target velocity is written back to the physical solver.

The WGSL trigonometric functions on SwiftShader gave a neutral ankle axis of 0.999484 after three rotations that should cancel. The joint rotation code now reduces the angle to ±π/4 before evaluating sine and cosine. The heading calculation treats signed zero explicitly. These tests concern numerical agreement with the existing model. Clinical accuracy and hardware-specific performance need separate verification.

## Accounting for mass

`rummage/src/d3/mass_motion.rs` returns a row per simulated link, including the small joint carriers. The left forearm and hand now reserve their mirrored mass before fitting the other segments. All twelve bodies retain their prescribed total mass. The optional foot load is a 24 × 10 × 10 cm box centred at the foot mass centre, aligned with its principal axes. Its mass and inertia enter the actual mass matrix. The boot has no separate mesh or collision surface. Changing it during a spin would require modelling an incoming load, so this control starts a new trial.

`ana.state.massMotion` and the anatomy data expose 49 SI rows. Position, linear and angular velocities are available in world axes and relative to the translating, rotating pelvis origin. For a point at offset r from the pelvis, relative linear velocity is Rᵀ(v − v₀ − ω₀ × r). Link inertia is in its principal frame. Energy includes translation and local spin. The displayed bones group short joint carriers by link number. Sum the ledger only once.

`ana.state.momentum` exposes total mass, world COM, linear momentum, angular momentum about the COM, vertical inertia, kinetic energy and the latest external contact angular impulse about the sampled COM. It excludes internal contacts. A separate shove must be accounted for separately. The controller frame retains the three components of angular momentum about the COM at words 88–90 in simulation units. The shader writes a separate 49-row SI ledger on the device each tick. The UI still reads the Rust ledger on demand after integration. Only the parity test reads the GPU ledger back for comparison at the same pre-integration instant. Angular momentum includes both the spin of each segment and the motion of its centre about the whole-body COM. Vertical momentum divided by inertia here means Lᵧ / Iᵧ, an equivalent spin rate, which can differ from pelvis yaw rate during articulation.

The secondary tissue solver exposes `await ana.layers.soft.gpu.readMotion()` for the free volume nodes. Four vec4 lanes contain world position with solver mass in w, pelvis-frame position and the two velocities. Positions are differenced in each frame. The rigid mass budget already includes tissue. The secondary solver does not yet return tissue reaction impulses to the skeleton. Its motion cannot be added again to the rigid momentum totals. A future two-way coupling needs an explicit mass partition and equal and opposite exchange impulses.

## Skater checks

Run `cargo test --manifest-path rummage/Cargo.toml --release --features hands --lib mass_motion -- --nocapture`. Only test fixtures specify initial spin or a lifted starting leg. No pose or velocity is prescribed during integration.

At 3 rad/s initial spin in free flight the same hip muscle stimulus for 96 ticks gave the following results. Uniform gravity has zero torque about the COM.

| Right load | Hip flexion at 0.4 s | Iᵧ start → end (kg·m²) | Lᵧ start → end (kg·m²/s) | Equivalent spin at end |
|---|---:|---:|---:|---:|
| 0 kg | 1.562 rad | 1.137 → 2.659 | 3.410 → 3.410 | 1.282 rad/s |
| 3 kg | 1.449 rad | 1.175 → 2.785 | 3.526 → 3.526 | 1.266 rad/s |

The second fixture starts with only the left foot supporting the body and no muscle excitation. Over 24 ticks the integrated ground angular impulse was −0.438 and −0.445 kg·m²/s respectively. The third fixture combines a 3 rad/s spin and a lifted right knee with active hip flexion and knee extension. Only the left foot bore load on all 30 ticks. Both runs received identical excitations. At 125 ms the unloaded knee extended by 39.9° and the weighted knee by 23.5°. Vertical inertia grew from 1.611 to 1.780 without the weight and 1.729 to 1.874 with it. The loaded trial began with more momentum because the starting rate was the same. Comparing rates at identical geometry would require a separate matched-pose experiment.

The old velocity update left 4.41% of initial vertical angular momentum unexplained in the unloaded powered test. The GPU actor now integrates linear and angular momentum about the COM, including gravity, applied impulses and external contacts. At the new geometry it solves the floating 6×6 mass block for base rates with the articulated rates held at their solved values. This changes no joint rates and never prescribes a spin rate. The remaining vertical angular momentum residual in both trials is below 1e−12 of initial momentum. A separate airborne test checks that a shove enters exactly once at the chest. This does not establish energy conservation, sustained one-leg balance or a skating skill. The surface uses normal shoe friction.

## Studio checks

Build with `bash scripts/build-ana-controller.sh`. Run `node tests/ana-unified.test.js`, `node scripts/ana-motor-webgpu.mjs` and `node scripts/swing-gpu-check.mjs`. The expanded GPU test exercises 14 actors for 1,920 ticks each, reverses batch order every tick and checks identical dancers after an interrupted batch, skipped ticks and slot reuse. The gait test records the first fall tick, forward pelvis displacement up to that point and loaded steps before falling. Pelvis displacement includes the start of the fall. These measurements do not establish sustained locomotion.

The catch step now uses whole-body angular momentum about the COM. The horizontal velocity equivalent of tipping is (−Lz, Lx) divided by mass times COM height above support. Only the emergency step planner uses this correction. Ordinary ankle feedback uses translational velocity. The walk-to-run trial waits until at least one loaded step and double support after the walking lead-in. A reported transition means that the run commands started. It does not establish a running gait.

In the previous build `97a30d74` the flat and hill walking trials reached six and five loaded steps. On the three walk-to-run courses 3000021, 38 and 9124 the old build reached six, five and four loaded steps before falling at ticks 1033, 1036 and 986. That build reached five, four and five steps before falling at 1061, 930 and 1024. Course 38 regressed. The test is a minimum motion check. It remains unsafe to treat this as a trained walking or recovery policy.

Build `97a30d74` completed the 14-actor check on Chromium SwiftShader in 43.45 seconds for eight seconds of simulation. This includes host physics, readbacks and instrumentation. It is a software adapter result. Both dancers, both balance actors, both squat actors, hands and shadowboxing stayed upright. All three hill transition trials had sufficient support at tick 701. All eventually fell. Recovery after the 100 N·s shove reached the attempt phase and did not regain standing.

Run `node scripts/ana-motor-webgpu.mjs --parity` to check parallel recruitment against a single-lane WGSL sweep in original muscle order. The reference exists only in the test server. It reads identical compact geometry and uses the same solver equations. The test intercepts commands immediately before integration. On SwiftShader all 403,200 excitations matched exactly over 240 ticks for 12 different bodies with varied strength, boot mass and a common shove. This checks scheduling equivalence and actor isolation. It cannot detect an anatomical error shared by both implementations.

## Testing the GPU anatomy

The same `--parity` check takes an independent Rust observation before integration, reorders the actors and compares all fields except the host dispatch metadata. It also compares every field of all 49 link rows across 2,880 actor frames. One runtime changes body and moves its boot from right to left at tick 80. The cohort receives an external shove at tick 125. Topology, activation inputs and the terrain table must agree exactly. On Chromium SwiftShader the largest capacity difference was 0.001465 N in model units and the largest moment-arm difference was 2.99 × 10⁻⁸ m in model units. The largest absolute difference across all SI link fields was below 0.000020. All 403,200 serial and parallel drives agreed exactly.

Small observation differences can change contact timing and which leg catches a fall. The following first-fall measurements use the same 14-actor test. Each cell gives loaded steps followed by the first fall tick out of 1,920. The run cue fired in all three transition trials.

| Trial | Host observation (97a30d74) | GPU observation |
|---|---:|---:|
| Walk | 6 / 1197 | 5 / 1062 |
| Hill walk | 5 / 1079 | 6 / 1248 |
| Walk to run, 3000021 | 5 / 1061 | 5 / 1008 |
| Walk to run, 38 | 4 / 930 | 4 / 1000 |
| Walk to run, 9124 | 5 / 1024 | 5 / 1040 |

The 100 N·s recovery trial still falls. Balance, hands, dance, shadowboxing and squats all stayed upright. These results measure the cost of changing numerical precision. They provide no evidence of reliable locomotion.

The 16-lane anatomy pass and the 64-lane trial gave identical 14-actor summaries. The 16-lane run took 74.59 s for eight simulated seconds on SwiftShader. This was slower than the earlier 43.45 s host-observation run, despite reducing per-tick host uploads by 85.6%. CPU contention varies between runs. Measure on a hardware adapter with `--hardware` before drawing conclusions about throughput.

The next boundary is mechanical integration. Retain the Rust snapshot comparison while moving the implicit tendon response, mass matrix and contact impulses to WGSL. Match the airborne angular-momentum and powered single-support checks before switching authoritative state. The 416-float pose upload and 144-float command readback still synchronise every tick.
