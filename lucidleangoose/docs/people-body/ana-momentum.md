# Ana · muscle control and momentum · 29 December 2026

Training is stopped at the owner's request. GitHub run 52479295560 was cancelled. Do not resume the old CPU curriculum or assume its checkpoints control this actor.

## What drives Ana

The live actor in `src/engine/ana/actor.js` keeps a single solver and GPU memory across changes of intent. The studio calls `studio-motor.js` for every movement. There is no compute option or CPU fallback. A device fault stops the trial. Restart, changing the boot and starting a new terrain trial initialise a body. Push and the impact tests apply an external impulse.

`motor-gpu.js` is a recurrent feedback controller written in WGSL. It uses exercise rules, measured joint leverage, a filtered effort history, foot loading, terrain, contact and balance feedback, and some parameters from earlier experiments. It is not a trained end-to-end neural network. It does not run the previous visual reaction network or music listener. Fruit and picnic tasks have no live route. Offline CPU experiments remain for comparison. Old Bin, terrain, mixed practice and response results do not carry over. Those comparison tests have shown regressions.

One workgroup per actor computes the movement request and solves bounded recruitment across 71 axes. The controller has no access to pose writes. A 5632-float observation per actor includes measured joint motion and muscle geometry. Only 140 excitations in [0,1] return to the mechanical solver. Persistent state is copied on-device by actor identity. Multiple actors can share a dispatch but have independent physics worlds. There is a readback each tick. WebGPU is required and slower devices can run below real time.

Rust/WASM integrates muscle activation, tendon tension, inertia, joint constraints and contacts at 240 ticks per body-time second. The 72 routes use the shared SDF attachment definitions. The other 68 use the bilateral hand and forearm tendon model. The older 12 overlapping hand routes are excluded. The elbow paths use a fixed ulna frame and supination is grouped into the forearm tendons. This omits biceps supination. Some muscles are grouped and the spine, shoulder girdle and feet are simplified. Facial expression, hair and breathing remain presentation systems. The actor is not a validated anatomical model.

## Accounting for mass

`rummage/src/d3/mass_motion.rs` returns a row per simulated link, including the small joint carriers. The left forearm and hand now reserve their mirrored mass before fitting the other segments. All twelve bodies retain their prescribed total mass. The optional foot load is a 24 × 10 × 10 cm box centred at the foot mass centre, aligned with its principal axes. Its mass and inertia enter the actual mass matrix. The boot has no separate mesh or collision surface. Changing it during a spin would require modelling an incoming load, so this control starts a new trial.

`ana.state.massMotion` and the anatomy data expose 49 SI rows. Position, linear and angular velocities are available in world axes and relative to the translating, rotating pelvis origin. For a point at offset r from the pelvis, relative linear velocity is Rᵀ(v − v₀ − ω₀ × r). Link inertia is in its principal frame. Energy includes translation and local spin. The displayed bones group short joint carriers by link number. Sum the ledger only once.

`ana.state.momentum` exposes total mass, world COM, linear momentum, angular momentum about the COM, vertical inertia, kinetic energy and the latest external contact angular impulse about the sampled COM. It excludes internal contacts. A separate shove must be accounted for separately. Rows are also supplied to WebGPU from word 4352 and totals from 4254. Angular momentum includes both the spin of each segment and the motion of its centre about the whole-body COM. Vertical momentum divided by inertia here means Lᵧ / Iᵧ, an equivalent spin rate, which can differ from pelvis yaw rate during articulation.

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

Build with `bash scripts/build-ana-controller.sh`. Run `node tests/ana-unified.test.js`, `node scripts/ana-motor-webgpu.mjs` and `node scripts/swing-gpu-check.mjs`. The GPU test exercised 12 actors for 1920 ticks each on Chromium SwiftShader. Two identical dance actors agreed across batch permutations. Both balance trials, both squats, hands, shadowboxing and dance stayed upright. Walking, hill walking and the transition to running fell after 6, 5 and 6 loaded steps. Recovery after the 100 N·s shove did not return to standing. The gait tests check actual steps, not successful completion. No phone hardware performance claim is supported by this run.
