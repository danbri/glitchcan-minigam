# Ana · muscle control and momentum · 29 December 2026

Training is stopped at the owner's request. GitHub run 52479295560 was cancelled. Do not resume the old CPU curriculum or assume its checkpoints control this actor.

[Moving shoulders](#moving-shoulders) · [Two wrist centres](#two-wrist-centres) · [Opening the thumb](#opening-the-thumb) · [Anatomical fidelity](#anatomical-fidelity) · [Acceleration and measured gait](#acceleration-and-measured-gait) · [Foot pressure and recovery steps](#foot-pressure-and-recovery-steps) · [Earlier bilateral hand views](#paired-views-from-22aebf301) · [Weight transfer results](#weight-transfer-trial) · [Earlier neck and gait baseline](#three-axis-neck-trial-ffee803b)

## Palm inertia

[Shadowbox in Holosuite](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=box&view=hands&activation=1), then open **Body → Palm inertia**. Displacement describes the moving fraction relative to the hand bones. Positive points towards the back of each hand. The actuator overlay shows recruitment, which can differ from the response to acceleration.

Each Holosuite actor has two additional passive coordinates, one per palm. They travel along the local normal through the fitted mass centre. The muscle and tendon paths still supply all voluntary movement. A change in wrist acceleration can load the palm, whose inertia then affects the wrist, elbow, shoulder and base through the same matrix factorisation. The solver updates the two coordinates at 240 Hz, including between display frames. A passive mode cannot receive a motor command.

The [bake](../../scripts/layers/palm-modes.mjs) samples a smooth pad shape h in the SDF-derived hand cells. The shape tapers at the metacarpal core, wrist and digits. We integrate A = ∫ρh, B = ∫ρh² and K = ∫μ(|∇h|² + 5(∂h/∂z)²) over the cells using linear shape functions. The effective moving mass is A²/B and the amplitude scale is A/B. This preserves the first momentum and kinetic energy of the assumed shape under normal translation. Shear modulus, density and damping come from the body swing solver. Compression along the pad normal uses the hand solver’s Poisson ratio of 0.4, giving λ = 4μ. These are estimates.

| Side | Link | Share of link mass | Moving mass at reference size | Undamped frequency |
|---|---:|---:|---:|---:|
| Right | 4 | 29.47% | 74.7 g | 26.84 Hz |
| Left | 33 | 29.05% | 74.0 g | 27.07 Hz |

The core keeps the remaining mass. As for the thigh calculation below, the centre of mass, relative kinetic energy, angular inertia and velocity-dependent forces change with the moving mass. The active modes have separate state in each actor's committed GPU snapshot. `readPalmMass()` provides core and pad positions and velocities in world and pelvis coordinates for inspection. These subdivide rows 4 and 33 and must never be added again to whole-body totals.

The [fine volume](ana-fields.md#hands-and-wrists) uses the corresponding surface-normal displacement as a boundary target. The returned force in this version comes from a single moving mass per hand. The complete set of hand cells still lacks independent momentum, direct contact and two-way stress transfer. Tangential pad movement and variations in pad thickness around individual metacarpals are unresolved. The model uses the original palm contact shapes. The CPU hand replay retains its historical visual filter for archived samples only.

Run `node scripts/layers/palm-modes.mjs --write` after changing the hand volume, pad shape or shear parameters. Run `node scripts/ana-motor-webgpu.mjs --palm-inertia` to compare mobile and fixed palm masses, `node scripts/hand-volume-check.mjs --cycle` for the live gesture cycle and `node scripts/holosuite-check.mjs dist/holosuite /tmp/ana-inertia --inertia` for the phone controls.

### Validation on Chromium SwiftShader

Five actors shared a dispatch. Tests reversed their order between submissions and compared actors with moving and fixed palm mass. During 96 ticks in free flight after the first step, with and without a 3 kg boot, the largest angular momentum drift was 0.0000195 kg m²/s and gravity-adjusted linear momentum drift was below 0.00030 kg m/s. The mass sums agreed exactly at readback precision. In world and pelvis coordinates, the largest discrepancy in a mass-weighted position or velocity component was under 0.00000024 m or m/s. Peak absolute pad travel was 0.247 mm right and 0.233 mm left. Compared with an otherwise identical rigid-palm actor, the maximum radiocarpal flexion difference was 0.016°. This measures a small mechanical reaction in a short test.

A second batch ran matched fixed and mobile palms for 480 ticks per task. No falls were reported among the eight actors. The measured peak below is the largest absolute mechanical displacement on either hand at eight-tick intervals. It can miss peaks between samples. The hand skin also responds to tendon, pressure and intrinsic activation. The test does not establish sustained balance.

| Task | Peak pad travel (mm) |
|---|---:|
| Balance | 0.186 |
| Dance | 1.035 |
| Hands, Fist | 0.592 |
| Shadowbox | 1.602 |

## Thigh inertia experiment

[Open the test in Holosuite](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?inertia=1). The comparison uses the same GPU controller and muscle paths. Two extra passive coordinates participate in the articulated solve, one along each femur's local X axis. They receive no motor commands. The 82 skeletal axes keep their indices. A change of the inertia setting starts a fresh trial.

### From SDF volume to reduced coordinates

Run `node scripts/layers/thigh-modes.mjs --write` after changing the installed tissue volume or shear parameters. The script uses the same tetrahedra and passive shear stiffness as the surface solver. It assigns each node to the largest bone weight, fixes the boundaries of each selected region and solves K u = M 1 for transverse unit acceleration by preconditioned conjugate gradients.

The effective mass is (1ᵀMu)² / (uᵀMu). Divide by the total assigned mass including attached nodes, then apply this fraction to the existing link mass. The spring rate per unit mobile mass is (uᵀKu) / (uᵀMu). The damper uses the surface model's mass and stiffness coefficients. The generated file contains the two reduced coefficients and participating fraction per side. Only the dimensionless body scaling changes with the individual on the GPU. A body-shape edit does not refit the modes.

| Side | Free nodes | Participating fraction | Frequency at reference scale |
|---|---:|---:|---:|
| Right | 585 | 0.66148 | 5.15 Hz |
| Left | 590 | 0.66195 | 5.21 Hz |

These are effective parameters for one translational mode. The model centres that mode at the fitted link mass centre, retains the link's intrinsic spin inertia and ignores spatial asymmetry within each cross-section. Static compliance estimates neither a measured tissue fraction nor a true first eigenvector. Each side uses passive shear even during recruitment. The higher-resolution visual volume and surface still deform separately. The readout is the mechanical displacement, which can differ from individual points on the visible skin.

### Mechanical accounting

For original mass M, moving fraction f and local offset q, the combined centre moves by f q. Inertia about the combined centre increases by M f (1−f) q² on the two perpendicular axes. The spatial bias includes the Coriolis terms and the change of inertia with q. Each leaf's cross terms enter the same tree factorization as its femur. The passive spring and damper are implicit, so contact impulses on a leg can excite the mass and the mass can react against the skeleton. No force from the renderer enters the solve.

The ordinary mass ledger still totals 60 links, including the thigh mass once. Each thigh's translational energy includes the relative kinetic term ½ M f (1−f) q̇². The spring energy and instantaneous dissipated power are available separately in `ana.state.thighMotion`. The kinetic total excludes stored spring energy. `await ana.state.readThighMass()` reads the last committed core and moving mass centres, their velocities in world and rotating pelvis frames, and world translational energy. These four rows subdivide the two ledger entries. Adding them again would count the mass twice. The split rows omit intrinsic spin energy.

### Verification

`node scripts/ana-motor-webgpu.mjs --elastic` starts a spinning actor in flight, its loaded counterpart and a rigid control. It reverses dispatch order between batches. A separate sum uses the reference transforms and the two offsets and speeds to rebuild mass, COM, momentum, inertia and kinetic energy. This checks accounting for the motion seen, not the underlying anatomical fit.


Over 96 ticks on Chromium SwiftShader, peak absolute angular momentum drift was 0.000022 kg·m²/s per component and linear residual after gravity was 0.000321 N·s. The 74 kg and 77 kg actors had initial vertical angular momenta of 8.051 and 12.213 kg·m²/s. The loaded actor carried 3 kg on the right foot. Maximum excursions were 3.98 mm right and 3.71 mm left. The unloaded hip angle differed from the rigid control by up to 0.00244 rad.

Five paired trials over 720 ticks tested other intents. These are individual deterministic examples sampled every eight ticks. Travel is signed forward displacement of the pelvis from its initial −27.55 mm position. The run request uses a walking lead-in for at least 700 ticks and requires two loaded landings. This trial does not establish running.

| Intent | Peak excursion mm | Forward travel mm, rigid | Forward travel mm, compliant | First observed fall, both |
|---|---:|---:|---:|---|
| Balance | 1.41 | 41.7 | 41.8 | None |
| Dance | 4.51 | 15.3 | 15.5 | None |
| Walk | 12.58 | 129.5 | 3.7 | None |
| Run request | 12.58 | 129.5 | 3.7 | None |
| Balance with a −50 N·s shove at tick 120 | 55.42 | −1242.4 | −1237.5 | Tick 344 |

**Keep this experiment opt-in.** The loss of forward travel is substantial. The impact excursion is large for a linear mode. Before enabling it by default, check the actual support transfer, derive strain limits and recruitment-dependent stiffness, and compare the reduced response with the full tissue solve across speeds. The full tetrahedral model still contributes no direct reaction impulse.

## Neck impacts

The [cervical fit](ana-fields.md) supplies the physical head pivot and the paired sternocleidomastoid and splenius capitis routes. The former estimated mastoid and occipital attachments lay below the skull field. Fitting a straight line from sternum to mastoid also gave poor leverage. The anterior routes now pass through a chest-fixed point inside the neck and then pull on the skull. All four actuators enter the same tension and work calculation as the other muscle paths. The controller weights are unchanged.

Head mass and collision centres move laterally to the fitted sagittal plane. The fit preserves their forward and vertical coordinates at rest. Keeping the old lateral centre would add about 0.57 N·m of roll torque from gravity. The reference tests check world and body-relative head mass velocities against finite differences, and check all four moment arms about each neck axis. The reference camera and face wind sample use the model eye landmark. Visible exercise lamps emit light even in darkness, with depth testing against the body and room.

The passive limits for flexion, axial rotation and side bend now share the articulated impulse solve with ground contact and both wrists. Each row uses the gradient of its coupled range and permits zero rate under pre-existing strain. Elastic tissue can unload the joint. There is no target pose, stored pose correction or direct velocity write after integration.

The two test controllers have different behaviour. The task-specific CPU Dance replay with a size 24 shove at 0.5 seconds fell on frame 195 with the former body. The revised replay stayed upright for six seconds. Its maximum head tilt relative to the chest fell from 59.0° to 43.1°. This result applies only to that replay.

Run `node scripts/ana-motor-webgpu.mjs --cervical` to drive the unified controller on four simultaneous actors for 1,440 ticks. The test reads the three display frames at 60 Hz and measures relative head tilt, change of head direction, coupled joint limits and disagreement at each disc centre. It verifies that the GPU owns all 240 Hz steps. An optional `--prior path/to/controller.wasm` compares two body tables using the current shaders. The earlier figures here came from a separate run with the previous shader and body on master at eb5393182. The shove is size 24 along [-1, 0.5] at tick 120.

| SwiftShader trial | Prior gap mm | New gap mm | Peak tilt | Largest axis excess | First fall, prior → new tick |
| --- | ---: | ---: | ---: | ---: | --- |
| Balance | 0.620 | 0.006 | 3.75° | 0° | Neither |
| Dance | 0.683 | 0.077 | 3.09° | 0° | Neither |
| Balance with shove | 11.514 | 1.818 | 67.42° | 0.010° | 668 → 656 |
| Dance with shove | 12.210 | 1.974 | 70.37° | 0.151° | 476 → 476 |

The concerted rotations can produce a large head tilt within individual axis limits. These are sampled errors for a reduced neck. The gaps measure registration, with no measurement of disc compression or injury risk. Balance fell 50 ms earlier in this one forced trial. No recovery improvement is established for the unified GPU controller.

## Contact at the fingers

A rightward 70 N·s reference shove delivered at one second exposed an impact failure in the fingers. At tick 193 after the shove, joints 61 and 57 reached 222 and 190 rad/s. The solver failed its finite-state guard two ticks later. Both hands now provide all 40 digit axes to the same impulse solve as the wrist, palm and neck. The GPU prepares the 53 rows in strides of 16 lanes. Each row uses the full articulated inverse mass. A stop can resist further motion at its limit. It cannot command a grasp or straighten an unloaded finger.

The reference solver now completes 5.6 seconds in all four forced falls at 70 N·s sideways or 90 N·s fore and aft. The fall check records whether a fall occurred during the replay because the final recovery status can be “Trying to stand”. The wardrobe test samples forward reach, Dance and these four falls for open seams and penetration. A second test changes the neck pivot to force wardrobe refitting and compares every draw index to the fitted cache. The old fallback restored retired head triangles when the SDF arms were bound.

The expanded `--stops` check starts 106 WebGPU actors in free flight near the two ends of each of 53 axes. Forty reached the tested end in the first tick. Twelve wrist and palm impacts cleared the limit within eight more ticks. The six neck impacts cleared their moving limits within 16 more ticks, and 11 finger impacts per hand had released at tick 24 after the initial impact. The remaining 66 trials stayed short of the end. These are controlled impacts, separate from whole-body falls.

## Impact loads at the wrist and palm

Both solvers put ten passive hand and wrist constraints into the same iterative solve as ground contact and friction. Each side has radiocarpal flexion, midcarpal flexion, wrist deviation and two metacarpal cupping axes. The elastic tissue still acts before impact. It could not anticipate a ground impulse arriving later in that tick.

For coupled excursion x, the permitted rate interval is [min(0, lo − x), max(0, hi − x)] / dt. Zero always lies inside. The impulse opposes motion past a stop and releases as the joint unloads. The reaction uses the excursion gradient and the factored mass matrix, including the shoulder and torso. It neither counts as external support nor sets a pose. Muscle recruitment remains the only source of voluntary motion.

The original running fall took the right wrist 0.1504 rad beyond its deviation limit at one 30 Hz sample. These CPU reference results include every 240 Hz tick on the revised body.

| Trial | Ticks | Peak lateral excess, right | Peak lateral excess, left | Peak cupping excess |
| --- | ---: | ---: | ---: | ---: |
| Running fall | 912 | 0.0042 rad | 0.0062 rad | <0.0001 rad |
| Backward shove and recovery | 2,400 | 0.0069 rad | 0.0017 rad | <0.0001 rad |

The deviation envelope changes as the wrist flexes during a tick. The linearized solve leaves a small residual. The backward recovery cue reduces requested trunk curl during the rock and places the hands closer to the hips when loading the feet. In the reference trial she reached supported sitting, with head height 0.495 m at ten seconds. She did not stand. The running trial still ended on the ground. Neither trial establishes a safe landing, a reliable gait or general recovery.

The original Chromium SwiftShader check `node scripts/ana-motor-webgpu.mjs --stops` ran 20 actors in one batch, one for each direction on each tested axis. Twelve reached their stops and all twelve released within eight more ticks. The largest single-axis excess was 1.46 × 10⁻⁸ rad. This is an artificial free-flight test of the constraint equations. It does not exercise the complete fall.

## Anatomical fidelity

The movement studio is a reduced experimental musculoskeletal model. Its 60 moving links include joint carriers and its 82 joint axes count rotations. Neither number counts bones. Visual landmarks can agree with the solver while both depart from a human subject.

| Region | What the solver represents | What still limits realism |
|---|---|---|
| Hand and wrist, each side | 15 digit segments, a central palm, two mobile metacarpals, 22 digit and palm axes, three wrist axes at two centres, forearm rotation, 35 muscle–tendon units | The proximal row is a single link and the distal row is grouped with the palm. Deviation is concentrated at the midcarpal joint. Each mobile metacarpal has one oblique hinge. Estimated thumb saddle, finger roll, passive stiffness and contact pads. Grouped intrinsic muscles. |
| Shoulder and elbow | Independent clavicle elevation and scapular upward rotation on each side, three shoulder axes, elbow hinge, muscle attachments and coupled limits | No scapulothoracic contact, scapular tilt, axial clavicle rotation or protraction. The elbow is still a hinge. The two forearm groups share an origin and approximate the longitudinal rotation axis. |
| Head and trunk | Three axes each at neck and trunk with muscle recruitment and coupled stops | Each region rotates at a single pivot. No vertebra-by-vertebra load distribution. |
| Lower limb | Three hip axes, one knee hinge, two ankle axes and measured ground impulses | No independent toe roll or compliant arch. Limited evidence for human-like weight transfer. |
| Soft tissue | GPU deformation, local hand relief and measured secondary motion | Tissue mass is budgeted in the rigid links. Secondary deformation does not exchange reaction impulses with those links. |

In the bilateral WebGPU check the maximum disagreement between the sampled digit SDF endpoints and the corresponding link landmarks was 0.267 mm, over 12 poses. This measures internal registration. It says nothing about the correct thumb angle in a person. In the Open hold of `ccf04aac` the distal thumb endpoint sat about 62 mm out of the palm plane on both sides. The release measurements below supersede that result. No measured human trajectory has established the correct value for Ana.

See [hand data and assumptions](hands.md), [joint topology](../../rummage/src/d3/body.rs), [bilateral model](../../rummage/src/d3/hand.rs) and [registration test](../../scripts/ana-hand-registration.mjs).

## Moving shoulders

### Separate shoulder blades · experimental

The clavicle now raises the outer shoulder at the sternoclavicular joint (SC). A second joint between the clavicle and shoulder blade, the acromioclavicular joint (AC), lets the scapula turn relative to the clavicle. The humeral head moves with the scapula. The shared rig uses both measured rotations and transports the AC centre with the clavicle. No animation curve determines either angle.

For the reference actor each side divides the previous girdle mass into 158 g for the clavicle region and 316 g for the scapular region. These include assigned tissue. Both have inertia and velocities in world and pelvis frames. Rust checks the neutral total mass, mass moment and diagonal inertia against the unsplit trunk. The pivots come from `bone-rig.json`. The effective rotation axes are parallel, with an estimated range of −8° to 31° at the AC joint. This remains a planar reduction of shoulder-blade motion.

The upper trapezius acts on the lateral clavicle. Pectoralis minor, lower serratus anterior and rhomboid major each act on the blade from a chest attachment. WebGPU evaluates the shortening and both signed moment arms from a single line for each of those muscles. The long trunk-to-humerus routes also load both joints. The tests vary each angle independently across 12 bodies, differentiate path lengths and check that velocity along the line equals the sum of the two joint contributions. Attachment sites and force capacities need validation against human measurements.

| Star stretch, Chromium SwiftShader | Clavicle elevation | Extra scapular rotation | Chest-relative socket rise | Peak serratus force |
|---|---:|---:|---:|---:|
| Right | 13.03° | 10.35° | 40.50 mm | 201 N |
| Left | 13.07° | 10.35° | 40.57 mm | 201 N |

These are separate peaks during two seconds of muscle activity after the mass correction. The first implementation (`3fa4e45a`) mistakenly applied two SC-relative offsets in chest coordinates. This preserved the neutral mass budget by compensating in the trunk, while putting the centres of mass below the moving bones. Build `0658d8ea` fixes the origin. The new bilateral test checks the clavicle midpoint and the blade centroid relative to AC. All 45 Rust tests passed.

The WebGPU mechanics test caught a difference in hand motion between single and grouped submissions. Dispatch rows now clear their contact and hand histories on first use. The repeated mechanics test passed, including the single versus grouped check. The earlier parallel and serial recruitment comparison agreed on 432,000 excitations across 2,880 body ticks before the mass correction.

The original 49 frame IDs remain stable. Clavicles use frames 56–57 and scapulae 58–59. In the articulated sample, words 1114–1139 carry the clavicle transforms and angles, 1140–1165 the scapular transforms and angles, 1166–1245 the eight span measurements. The line table begins at 1264. Dance applies the room transform at those actual frame offsets and to the attachment pairs. This fixes a write into the touch block at word 588. The GPU report transmits only the coupled limits alongside the existing angles, so the two new links fit without expanding the 4096-word report.

### Rear view during the stretch

All three images use one paused WebGPU frame in the shipped-mode build of `3fa4e45a`. The capture checks that switching layers leaves the sampled body pose unchanged. Reproduce with `node scripts/ana-hand-webgpu.mjs <build-directory> <output-directory> star --back --active`.

| Dressed | Muscles and tendons | Bones |
|---|---|---|
| ![Star stretch from behind](ana/3fa4e45a/star-active-Dressed.png) | ![Shoulder and back muscle layer](ana/3fa4e45a/star-active-Muscles.png) | ![Both scapulae and clavicles during the same stretch](ana/3fa4e45a/star-active-Bones.png) |

The pale regions down the back include two deliberate approximations in the [muscle field](../../scripts/layers/body-muscles-bake.mjs), the trapezius tendon plate and the broad tendon of latissimus dorsi. Their outlines are estimated. The head and neck still have limited muscle detail.

After correcting the masses, the independent landmark check sampled four times in each of Hands, Shadowbox, Dance and Star stretch. Across both sides, maximum disagreement between the solver and the rig was 0.00010 mm at the AC joint and 0.00011 mm at the socket, rounded up. The digit SDF differed by up to 0.267 mm. These figures measure registration within the software. Neither a small error nor the layer pictures establish human joint accuracy.

### Terrain response · ed4ab813

Using the previous acceleration settings with the added shoulder joints, one hill trial fell at tick 1849 and another advanced only 0.196 m. A lower initial effort worked on the three uneven trials but failed on the level surface. During acceleration the GPU now samples the contact height profile at the midpoint of the feet and 16, 32 and 48 cm ahead. The initial stride and arm swing request scales from 14% to 11% as the height spread grows from 1 to 4 mm. Forward speed still controls subsequent increases. Forces come from recruitment. These four courses were used for tuning and give no evidence of performance on unseen terrain.


The first run of the new pace rule finished all six locomotion trials. After correcting the mass centres, three trials fell. This is a release blocker. Below are the previous live controller and the new mass distribution in `0658d8ea`, before clearing dispatch rows. Units are metres of pelvis displacement up to the first fall or eight seconds, at 240 Hz. The separate intentional shove reached recovery phase 6 and stayed down. There was no sustained run.

| Trial | Previous steps | Previous m | Steps | m | Fall tick | Running tick |
|---|---:|---:|---:|---:|---:|---:|
| Level walk | 8 | 0.218 | 7 | 0.079 | 1753 | — |
| Hill walk 3000021 | 7 | 0.283 | 9 | 0.330 | — | — |
| Acceleration 3000021 | 9 | 0.519 | 8 | 0.083 | 1638 | — |
| Acceleration 38 | 9 | 0.412 | 8 | 0.250 | 1888 | — |
| Acceleration 9124 | 9 | 0.330 | 8 | 0.289 | — | — |
| Level acceleration | 9 | 0.313 | 8 | 0.311 | — | — |

A further blocker is the CPU backward fall. With the corrected inertia the supported seat test ends in phase 6. The articulated CPU run crosses a wrist stop and the legacy Bin grip test fails. Do not loosen the checks, resume training or publish these dynamics over the previous live controller.

### First moving shoulder model · 1b9f499d

The upper arms used to pivot at fixed points in the chest while a separate visual rule moved each shoulder blade. In the articulated WebGPU actor each socket now rides on a massive link pivoting near the sternoclavicular joint. Each side receives 1.8% of the former chest mass (474 g for Ana). The chest loses the same mass. The neutral first mass moment and diagonal inertia are preserved. The new masses have velocities in world and pelvis frames, and take part in gravity, acceleration, joint limits and contact response. Link IDs 56 and 57 come after their children in storage. Both solvers factor the tree in physical dependency order.

Upper trapezius and pectoralis minor are estimated effective lines of pull. Each draws on the shared recruitment and activation model. Peak capacity scales with upper-arm strength, independently of grip. The nominal reference values of roughly 295 N and 213 N are estimates. Force can exceed these isometric values under stretch. Pectoralis major and latissimus dorsi retain trunk origins and contribute effort across the new joint. Arm elevation changes the effort request. The solver determines the actual displacement. The clavicle, blade, upper limb, fitted skin and garment references consume the same solved frames. The two rotations and four spans occupy hand replay words 1114–1179. The hinges have estimated limits of −10° to 27°. The model still lacks independent scapulothoracic sliding, clavicular axial rotation and measured subject-specific attachments.

### Star stretch

The same paused pose in the shipped-mode build from the shoulder change. The capture script checks that switching layers leaves the link array unchanged. Reproduce with `node scripts/ana-hand-webgpu.mjs <build-directory> <output-directory> star`.

| Dressed | Muscle layer | Bone layer |
|---|---|---|
| ![Star stretch with shirt](ana/1b9f499d/star-active-Dressed.png) | ![Star stretch showing both shoulder muscles](ana/1b9f499d/star-active-Muscles.png) | ![Same stretch showing both clavicles](ana/1b9f499d/star-active-Bones.png) |

The Chromium SwiftShader mechanics test measured the socket positions along the moving chest's vertical axis. Peak values need not coincide in time.

| Side | Girdle elevation | Socket rise | Upper trapezius force |
|---|---:|---:|---:|
| Right | 15.86° | 45.36 mm | 303 N |
| Left | 15.84° | 45.28 mm | 303 N |

Across twelve body models, the Rust checks differentiate trunk path lengths, compare span shortening against endpoint velocities and verify that moving one girdle leaves the opposite socket in place. Parallel and serial WebGPU recruitment agreed on 420,480 excitations over 2,880 body ticks. Maximum bilateral digit landmark discrepancy in the mechanics run was 0.267 mm. These are implementation checks. Human motion and clinical force measurements are still needed.

The older back-rise offsets brought the hands forward of support. The seated push now requests neutral arm flexion and 0.23 rad spread through recruitment. The CPU fall test held a supported seat. This does not establish a return to standing. The older CPU Bin lift assertion still fails. Training remains off.

### Balance under the new shoulder load

In the first test all six walking or acceleration trials fell before tick 1100 of 1920. The capture target was pulled a quarter of the way back to the midpoint of the feet during weight transfer. Reducing this fraction to 0.19 let both walks complete. Three of the four accelerations still fell in the last 1.1 seconds. The ordinary test accepted this, because it checked only that the actor advanced and stayed upright into the second half.

Results below compare the earlier two-centre wrist build with the shoulder build at `a05c89e7`. Step counts require a loaded transfer. Distance in metres is measured before the first fall or at the end of eight seconds. Dashes indicate that the event was never detected. The deliberate shove is excluded. Its WebGPU recovery went through phases 0, 1, 2 and 6 and ended on the ground.

| Trial | Previous steps | Previous m | Steps | m | Fall tick | Running tick |
|---|---:|---:|---:|---:|---:|---:|
| Level walk | 8 | 0.230 | 8 | 0.218 | — | — |
| Hill walk 3000021 | 8 | 0.453 | 7 | 0.283 | — | — |
| Acceleration 3000021 | 8 | 0.385 | 8 | 0.310 | 1724 | — |
| Acceleration 38 | 8 | 0.365 | 9 | 0.283 | 1700 | — |
| Acceleration 9124 | 9 | 0.301 | 9 | 0.377 | — | — |
| Level acceleration | 10 | 0.345 | 8 | 0.358 | 1674 | — |

### Eight-second stability check · 10653ffe

The revised controller starts the acceleration phase at a lower fraction of the stride and arm swing request. It builds effort as forward speed increases. In the four-course comparison, initial fractions of 0.18 and 0.21 each led to two falls. With 0.14 all four actors finished upright. That comparison sampled every sixteen ticks. On the 3000021 course Ana drifted about 25 cm laterally. Eight seconds without falling is limited evidence of balance.

The full test below checks every tick. It now fails on **any** fall in these six trials, fewer than six loaded steps, less than or equal to 20 cm net advance, or failure to reach that distance upright. The left pair of columns is the earlier wrist build. The right pair is the revised shoulder model. As above, distance is in metres.

| Trial | Previous steps | Previous m | Steps | m | Fall tick | Running tick |
|---|---:|---:|---:|---:|---:|---:|
| Level walk | 8 | 0.230 | 8 | 0.218 | — | — |
| Hill walk 3000021 | 8 | 0.453 | 7 | 0.283 | — | — |
| Acceleration 3000021 | 8 | 0.385 | 9 | 0.519 | — | — |
| Acceleration 38 | 8 | 0.365 | 9 | 0.412 | — | — |
| Acceleration 9124 | 9 | 0.301 | 9 | 0.330 | — | — |
| Level acceleration | 10 | 0.345 | 9 | 0.313 | — | — |

The two walks lost distance. All four acceleration requests occurred after loaded steps. None reached the running criterion. The deliberately pushed actor still failed to get up on WebGPU. No other actor fell. The batch included two identical dancers, a second body model and the 3 kg boot comparison. The tests also checked isolated actor memory, reordering, cancellation and replacement. These results use Chromium SwiftShader. Timing on a physical GPU remains unmeasured.

## Two wrist centres

The forearm now carries a proximal carpal row, followed by a second joint at the palm. Both rows can flex. The distal row also permits radial and ulnar deviation. The distance between centres is an estimated 12 mm at reference hand size. Flexion limits are −35° to 40° proximally and −30° to 35° distally. The combined envelope retains the earlier −65° to 75° range. These are model assumptions. The model does not yet resolve individual scaphoid motion, carpal translation or the full oblique wrist axes.

Six percent of the fitted palm mass goes to the proximal row (about 18.5 g per side for Ana). At rest, the first mass moment and the three diagonal moments of inertia are preserved. During movement, both links carry world and pelvis-relative velocities. An isolated check drives neither link and evaluates the kinematics of equal and opposite initial joint rates. As expected the hand translates while its orientation stays fixed. The two joints have separate damping and passive end stops. Paired restraints begin after 5° of differential motion.

Total flexion enters the polynomial excursion and bowing of each long tendon once. The same tendon tension acts through both derivatives. The controller requests a total bend through the shared muscle allocation. It does not prescribe the angle of either row. Rust finite differences check both moment arms in all twelve bodies. The live WebGPU solver evaluates the corresponding leverage on the device.

The first 49 rendering frames keep their identifiers. Carpal frames 54 and 55 occupy hand sample words 1088–1111. Words 1112 and 1113 hold the respective midcarpal angles in radians. The inspector and interpolation follow the physical parent chain. The skin continues to blend between forearm and palm. The SDF uses the resulting palm frame and does not draw eight separately articulated wrist bones. Controller memory reserves 82 filter slots followed by two intent words, so changes in movement never write through to a finger filter.

### WebGPU wrist checks

Chromium on SwiftShader, build `c31f87aa`. These are software WebGPU measurements. There is no mobile GPU or human motion-capture reference in this test.

| Registration over 12 sampled poses | Right | Left |
|---|---:|---:|
| Peak absolute radiocarpal bend | 8.47° | 8.50° |
| Peak absolute midcarpal bend | 11.02° | 10.97° |
| Upper bound on reconstructed centre error | 0.00015 mm | 0.00015 mm |
| Largest digit SDF endpoint error | 0.267 mm | 0.267 mm |

The two bends peak independently. These are observed excursions, not anatomical range limits. The 24 fist–open–fist trials across 12 bodies each produced at least 3.73° extra little metacarpal flexion, 0.78 mm of shortening and 0.077 mm of additional local surface relief in both closed holds. Changing the command on one of two identical actors with activation disabled produced identical states. Serial and parallel muscle recruitment agreed on all 408,960 commands across 2,880 actor frames.

The built studio was inspected in dorsal and palmar views of both hands at rest, open, pointing and making a fist. The web of the thumb and the contours around the knuckles still look simplified.

| Studio capture | Right | Left |
|---|---|---|
| Rest at tick 120 | ![Resting right palm](hands/c31f87aa/hands-rest-palm-right.png) | ![Resting left palm](hands/c31f87aa/hands-rest-palm-left.png) |
| Fist at tick 240 | ![Right wrist and knuckles](hands/c31f87aa/hands-fist-right.png) | ![Left wrist and knuckles](hands/c31f87aa/hands-fist-left.png) |
| Open at tick 360 | ![Right palm and thumb](hands/c31f87aa/hands-open-palm-right.png) | ![Left palm and thumb](hands/c31f87aa/hands-open-palm-left.png) |

The separate CPU `ana-articulated` suite passed 11 checks and failed one. In the retired Bin trial, the index stayed extended while the other fingers curled in 40 of 100 samples. The limit is fewer than 20. This trial is outside the WebGPU studio. Its assertion remains unchanged.

### Walking with the new wrists · 84debb5b

On the first build the old speed bias drove the level walk into a fall after four loaded steps. Increasing the gain from 0.08 to 0.12 helped on level ground but failed the uneven walk and acceleration test on course 3000021. Removing that extra shift of the pressure target leaves velocity feedback in the balance estimate and foot placement. The level acceleration trial still fell at tick 1211. Increasing the acceleration ramp alone also failed. The level start was using the shoulder gains for reaching and boxing. Both acceleration starts now recruit the same arm swing as walking. Both wait at least 700 ticks and require two loaded landings, followed by double support with at least 10% of body weight on each foot. All corrections go through muscle recruitment. Training stayed off.

Each entry gives loaded steps / forward displacement in metres / outcome. Displacement is measured immediately before the fall or at the end of eight seconds. It can include tipping. The previous build is the single-centre wrist on master. Level acceleration now includes a longer walk before acceleration, which changes the trial.

| 240 Hz trial | c0e7a7b8 | 84debb5b |
|---|---|---|
| Walk, level | 9 / 0.284 / no fall | 8 / 0.230 / no fall |
| Walk, 3000021 | 10 / 0.343 / no fall | 8 / 0.453 / no fall |
| Accelerate, 3000021 | 10 / 0.409 / no fall | 8 / 0.385 / no fall |
| Accelerate, 38 | 7 / 0.308 / fell at 6.49 s | 8 / 0.365 / no fall |
| Accelerate, 9124 | 9 / 0.390 / no fall | 9 / 0.301 / no fall |
| Accelerate, level | 10 / 0.962 / fell at 7.38 s | 10 / 0.345 / no fall |

The four acceleration requests started at ticks 792–794 after three or four loaded steps. All six locomotion trials reached tick 1920 without triggering a fall. This trades away forward progress in four trials. The uneven walk finished low at 0.82 m pelvis height. In a separate 16-tick batch replay the pelvis drifted to 0.70 m laterally on that course. No trial recorded a qualifying forward landing or an aerial running step. These slow, short steps do not demonstrate sustained balance or running. The deliberately shoved actor fell and remained down. None of the eight other exercise actors fell.

Reproduce with `node scripts/ana-motor-webgpu.mjs` and separate `--parity`, `--mechanics` and `--thumbs` runs. The final walking and parity checks used `84debb5b`. The measurements and hand captures above used `c31f87aa` before the locomotion adjustment. Both builds use the same hand mechanics and WASM.

## Opponens digiti minimi · 20aac242

Each palm has a dedicated muscle from the estimated hook of the hamate to the ulnar border of the fifth metacarpal. The proximal attachment is fixed to the central palm. The hamate has no separate dynamics yet. The distal attachment sits 74% along the ray with an offset to the ulnar and palmar sides. Estimated fibre length is 26 mm before scaling. The nominal force coefficient of 33 N uses the same strength scaling as the other hand muscles (22.65 N in the default hand table). This represents existing hypothenar tissue and adds no mass to the hand.

The two fitted attachments and the signed hinge axis give three coefficients per body and side. For angle q, squared separation is A + B cos(q) + C sin(q). Shortening is rest length minus current separation. The moment arm is the derivative of that shortening, so the controller and mechanical solve use the same angle-dependent leverage. Rust checks the independent world-space endpoints, length and finite-difference derivative at four angles on both hands of all 12 body presets. The production WGSL computes the length, leverage, recruitment, tension and mechanical response. The viewer receives the two endpoint positions with force and activation. The command history is stored separately from the 142 muscle outputs.

A passive restraint between metacarpals IV and V permits 3° of relative play in either direction. Beyond that range the estimated stiffness is 0.55 Nm/rad at reference scale. Common rotation stores no energy. The restraint approximates distributed intermetacarpal tissue and has no active drive. It reduced isolated little-ray travel and increased ring-ray travel in the same 12-pose check.

| Peak cupping across hands, shadowboxing and dance | Right IV | Right V | Left IV | Left V |
|---|---:|---:|---:|---:|
| 5cf5850a | 1.20° | 3.38° | 0.53° | 2.38° |
| Direct muscle alone added | 1.29° | 9.44° | 0.78° | 8.80° |
| Direct muscle and passive restraint | 2.46° | 8.10° | 1.34° | 7.15° |

In `node scripts/ana-motor-webgpu.mjs --thumbs`, 12 bodies held each command for 120 ticks. Means across 24 hands in Chromium SwiftShader follow.

| End of hold | Fist | Open | Fist again |
|---|---:|---:|---:|
| CMC V flexion | 6.33° | 1.19° | 6.51° |
| CMC IV flexion | 0.35° | −0.68° | 0.52° |
| Muscle tension | 9.45 N | 3.87 N | 9.50 N |
| Attachment separation | 48.91 mm | 50.02 mm | 48.87 mm |

The new muscle path in every hand shortened by at least 0.77 mm in each fist relative to opening. Two additional identical actors with muscles disabled received opposite gestures and returned identical hand samples. Opening and closing in air do not establish load-bearing grip. The ring metacarpal still moves very little. This trial preceded the wrist split. Validation against measured human motions is outstanding.

### Whole-body checks for 20aac242c

On Chromium SwiftShader, serial and batched WebGPU recruitment agreed on all 408,960 commands (142 outputs × 12 bodies × 240 ticks). This tests implementation agreement. It does not validate the estimated forces against human data.

The 15-body trial ran for eight simulated seconds at 240 Hz. The six locomotion actors are compared below with the preceding build, 5cf5850a. Displacement is sampled immediately before a fall or at the end of the trial and can include tipping. A dash means the actor stayed upright until the trial ended.

| Task | Loaded steps, previous → current | Displacement in metres, previous → current | First fall tick, previous → current |
|---|---:|---:|---:|
| Walk on flat ground | 7 → 9 | 0.466 → 0.284 | 1883 → — |
| Walk on terrain 3000021 | 8 → 10 | 0.196 → 0.343 | — → — |
| Accelerate on 3000021 | 10 → 10 | 0.428 → 0.409 | 1886 → — |
| Accelerate on 38 | 8 → 7 | 0.285 → 0.308 | 1705 → 1557 |
| Accelerate on 9124 | 9 → 9 | 0.328 → 0.390 | 1777 → — |
| Run from standing | 6 → 10 | 0.292 → 0.962 | 1133 → 1772 |

Four locomotion actors finished upright. None registered two aerial steps. The actor on terrain 38 fell earlier, and the deliberately shoved actor also fell. These single trials show sensitivity to the whole-body dynamics. They do not establish reliable walking, running or recovery.

## Cupping the palm

The ring and little finger bases used to swing with a single rigid palm. Each now sits on its own metacarpal. On each side the fourth and fifth carpometacarpal (CMC) joints rotate around oblique axes. Their children, contact capsules and inertias move with them. Both sides use the same dimensions with the transverse coordinate and direction of flexion mirrored. The mass comes out of the central palm. At neutral the split preserves its first moment and diagonal inertia. Off-diagonal products of inertia within each link are still omitted.

| Assumed parameter | Ring | Little |
|---|---:|---:|
| Flexion limits | −3 to 10° | −3 to 22° |
| Axis skew | −10° | −22° |
| Return stiffness at reference scale | 0.65 Nm/rad | 0.40 Nm/rad |
| FDP / FDS / EDC moment arms | 3 / 4 / −3 mm | 4.5 / 5.5 / −4 mm |

These are engineering estimates. The initial 5cf5850a build used only the shared finger tendons. The current model adds the intrinsic muscle below. The controller requests cupping from measured knuckle flexion. Recruitment shares the long flexors and extensor with the fingers. The same tendon excursion determines leverage and shortening speed. An unmet request produces no extra torque. The Rust derivative test perturbs each CMC separately, checks the mirrored knuckle displacement and confirms that the middle finger stays still relative to the palm.

The first 49 drawing frames retain their indices. Additional frames and angles are in the extended hand sample from `append_hands`. The joint inspector, replay and knuckle skin follow both moving bones. The outer SDF pad follows the fifth metacarpal. Overlying mesh weights blend towards that pad. The central palm surface and the shared pressure channel are still approximations. The standalone historical bench uses an older snapshot format.

In 5cf5850a on Chromium SwiftShader the hands, shadowboxing and dance checks sampled twelve poses. Peak observed cupping was 1.20° and 3.38° on the right and 0.53° and 2.38° on the left (ring then little). Neither side exceeded the CMC stops. The fifth knuckle and outer SDF pad differed from their physical references by at most 0.135 mm. The limited cupping under active load remains a fidelity issue. The open palm is smooth and the thumb base can show a ridge in a fist. Registration alone cannot establish a natural grip.

The serial and batched WebGPU recruitment passes agreed on 403,200 commands across 12 independently parameterised bodies for 240 ticks. The comparison includes all four metacarpals in the presentation and mass reports. Geometry and muscle parameters remain estimates. This run used software WebGPU and gives no mobile hardware timing.

### Gait with the mobile palms · 5cf5850a

The first palm build fell at tick 1261 after four loaded steps and only 0.094 m on level ground. Applying a speed correction during the initial weight transfer made the fall earlier. The tested build waits for two loaded landings, then uses the error between 0.14 m/s and measured forward COM speed to bias the requested pressure centre by at most 10 mm back or 15 mm forward. This feeds recruitment only. No joint state, root speed, contacts or scoring thresholds changed to achieve a pass.

Results of `node scripts/ana-motor-webgpu.mjs` on Chromium SwiftShader, 15 simultaneous actors, 1,920 ticks at 240 Hz. Each entry gives loaded steps, forward displacement in metres before falling, then first fall tick. Displacement can include toppling. A dash means the actor finished the test upright.

| Task | Forearm build 592feeb1 | Mobile palms 5cf5850a |
|---|---:|---:|
| Flat walk | 7 / 0.266 / 1630 | 7 / 0.466 / 1883 |
| Uneven walk | 6 / 0.305 / 1510 | 8 / 0.196 / — |
| Transition 3000021 | 7 / 0.392 / 1435 | 10 / 0.428 / 1886 |
| Transition 38 | 5 / 0.407 / 1471 | 8 / 0.285 / 1705 |
| Transition 9124 | 6 / 0.421 / 1483 | 9 / 0.328 / 1777 |
| Run request from standing | 9 / 0.585 / 1699 | 6 / 0.292 / 1133 |

The direct run regressed. All acceleration trials ended in falls without consecutive aerial steps. The hill walk stayed up but advanced less. Standing, hand work, shadowboxing, dance and the exercise poses stayed up. These are deterministic regression cases. They cannot show generalization to other surfaces or prove human motion quality.

39 Rust library tests passed with hands enabled. The ten focused JS suites passed. The wider JS suite still has failures in historical bin, cleanup, motor, stretch and terrain tasks that also failed on the preceding master, and a hair suite failure. Do not use those older task pages as evidence of WebGPU behaviour. No training was run.

## Forearm and biceps

Previously the whole right forearm mass rotated during pronation while the left forearm had two mass groups. Both arms now have an elbow group and a rotating radial group. Indices 49 and 3 represent the right pair, 9 and 32 the left. The solver assembles links in tree order and accumulates child loads in reverse tree order. The original 49 skin transforms keep their indices. The new internal frame occupies space after the hand sample. Each forearm in the inspector sums both groups.

The groups include soft tissue. Equal mass and 8 mm offsets either side of the fitted centre at a 247 mm forearm length are estimates. Subtracting the parallel-axis contributions preserves the neutral inertia. A pronation-only test across all twelve bodies checks the stationary and moving groups separately. The neutral inertia test recombines the two groups and checks all three moments against the original forearm.

The biceps heads share one distal wrap model per arm. With elbow flexion `e` and pronation `q` in radians, the winding adds `0.006 (0.55 + 0.45 sin e) q` metres of excursion in model units. Each moment arm is the negative partial derivative of total path length. The same tension thus contributes to shoulder, elbow and forearm moments. A finite-difference test checks the elbow and forearm derivatives on each head. The SDF provides the attachment sites. The inspector shows the insertions rotating on the radius and omits the intervening wrap curvature.

The effective radius and its angle dependence are estimates. To avoid keeping the full combined supination capacity twice, the separate supinator uses 250 N in place of the old combined 850 N reference strength before body scaling. The two biceps heads together have 1,010 N reference strength and at most 6 mm of supination leverage. That gives 8.56 N·m combined nominal capacity at 90° elbow flexion, compared with the old 8.50 N·m. This arithmetic assumes full activation at optimal length and zero shortening velocity. It does not predict the torque available during a gesture.

Each arm and hand now share one recruitment lane because the biceps crosses both sets of axes. Unused lane heads contain the end-of-list value in the Rust and GPU tables. Changing the ledger length requires matching controller WASM and GPU modules. The studio checks the length before the first upload.

### Checks for the forearm revision

The 38 Rust library tests with the hands feature passed. The standard and paths-only libraries compiled. Nine focused JavaScript test files passed after rebuilding the studio and hand study WASM. The older CPU task suites for articulated skills, cleanup and the old motor failed in a separate run, including the old bin lift assertion. Those tests do not exercise the deployed WebGPU solver.

On Chromium SwiftShader, the parallel and serial recruitment paths agreed on 403,200 commands across 2,880 actor frames with twelve actors. The largest absolute differences against Rust were 3.73 × 10⁻⁸ m in model units for moment arms and 1.23 × 10⁻⁵ across the SI mass ledger fields. The latter mixes units. All 24 hands completed the fist, open, fist test. The sampled digit SDF endpoints stayed within 0.267 mm of the solver landmarks. Neither this internal agreement nor the joint limit tests establish correct human proportions.

With a 3 kg boot the airborne spin test measured 77 kg and vertical inertia increasing from 4.07 to 7.57 kg·m². Vertical angular momentum changed from 12.20174 to 12.20172 kg·m²/s. The unweighted test measured 74 kg and inertia increasing from 2.68 to 4.79 kg·m².

The 15-actor comparison used 1,920 ticks per actor. Each cell gives loaded steps, pelvis displacement in metres before the first fall, and the fall tick. The coupled trial used the new GPU dynamics. The subsequent correction to the offline Rust reference initialised the two unused lane headers for the parity test and did not change GPU dynamics.

| Course | Previous body | Split forearms alone | Split forearms and biceps |
|---|---|---|---|
| Flat | 10 / 0.494 / 1896 | 6 / 0.441 / 1800 | 7 / 0.266 / 1630 |
| Hill | 8 / 0.486 / 1628 | 6 / −0.005 / 1651 | 6 / 0.305 / 1510 |
| Transition 3000021 | 8 / 0.371 / 1600 | 5 / 0.117 / 1425 | 7 / 0.392 / 1435 |
| Transition 38 | 6 / 0.144 / 1283 | 5 / 0.002 / 1075 | 5 / 0.407 / 1471 |
| Transition 9124 | 5 / 0.147 / 1461 | 5 / −0.003 / 1071 | 6 / 0.421 / 1483 |
| Run request from standing | 8 / 0.481 / 1715 | 11 / 0.366 / 1730 | 9 / 0.585 / 1699 |

The anatomical change cost three flat steps and two hill steps. Travel during the run attempts includes toppling. No actor achieved alternating flight. Balance, shadowboxing, dance, the hand exercise and squats stayed upright. Recovery from the large shove still failed. No training or checkpoint change was involved.

## Opening the thumb

Build `7c798835` changes the **Open** request. Previously the fingers extended while the thumb base moved from about −8° towards −2° on its abduction axis. Together with the oblique joint frame, this carried the tip further out of the palm plane. Applying the same angle on both hands reproduced the error symmetrically.

On every tick the WebGPU anatomy pass measures the direction of the first metacarpal from its saddle joint towards its knuckle. The direction, its rate relative to the rotating palm and its two derivatives with respect to the saddle angles occupy unused observation words 104–115 and 116–127. The left side reflects the resulting vectors after the angular cross products. There is no new transfer. In the Rust reference the rate comes from the relative velocities of the two joint origins. The tests perturb both joint angles independently and apply different wrist rotations.

During opening, a direction error and relative velocity drive tendon recruitment through the transpose of the measured direction Jacobian. The estimated request is 37° radial and 13° palmar in the rigid palm frame. The restoring term is limited to 0.28 N·m before projection. This reduced the sampled peak angular speed of the ray from 14.5 to 5.9 rad/s versus the uncapped version. Neither the solver nor the renderer sets a thumb angle from the target. Rest, Point and Fist retain their own requests. The bones, wrist constraints and skin weights are unchanged.

| Fist to Open, after 120 ticks | Right | Left |
|---|---:|---:|
| Previous endpoint depth from the rigid palm plane | 62.14 mm | 62.14 mm |
| New endpoint depth | 40.64 mm | 40.63 mm |
| New lateral reach from wrist | 66.73 mm | 66.73 mm |
| Time to enter and remain inside the opening test range | 133 ms | 133 ms |

The time is simulated at 240 Hz and sampled every four ticks. It excludes perception, decision time, display latency and device speed. It cannot establish a 250 ms general reaction time. The 12-body serial and parallel checks agreed on 403,200 commands. The largest component disagreements with the Rust observation were 5.97 × 10⁻⁷ for direction or derivative and 5.73 × 10⁻⁶ per second for rate.

Run `node scripts/ana-motor-webgpu.mjs --thumbs` for a separate Rest → Fist → Open → Fist → Rest trial. The first hold lasts 144 physics ticks, with a sample at tick 120. Each later hold lasts 120 ticks. All 24 hands across the 12 models completed the sequence at strength settings from 0.80 to 1.13. Measured from the joint origins in each rigid palm, metacarpal elevation ranged from 42.2–46.2° in the initial fist to 15.3–16.0° in Open and 42.1–45.0° in the second fist. Two additional copies of Ana began the release with identical samples. With muscle strength zero, one received Open and the other Fist. Their 1,246-float hand samples remained identical at the end of the interval. Passive motion is still possible.

The measurements and images here use Chromium WebGPU with SwiftShader. To reproduce the images after building the studio, run `node scripts/ana-hand-webgpu.mjs app /tmp/ana-hands hands --both` with the build directory in place of `app`.

### Independent geometry comparison

In the [Mixed Reality Toolkit simulation examples](https://github.com/microsoft/MixedRealityToolkit-Unity/blob/7b3b118410acc57ce65d374361cf8d811d955e6a/Assets/MRTK/Core/Providers/InputSimulation/SimulatedArticulatedHandPoses.cs), the thumb metacarpal tilts about 10° out of the palm in Flat and 25° in Open. Some fingers are curled in that Open example. Ana's measured tilt is 18° in both hands during Open. Her lateral spread is about 32°, versus 42° and 39° respectively in those examples. The examples are simulated gestures. They provide a comparison of directions and do not establish healthy ranges or individual anatomy.

For this comparison only, reconstruct the same frame for each sample. Take the wrist-to-middle-knuckle vector as the distal direction, then project the little-to-index knuckle vector perpendicular to that direction to define the radial direction. Use the angle of the thumb base-to-knuckle line out of this plane and measure lateral spread in the plane from distal towards radial. This landmark plane differs slightly from the rigid palm frame used by the controller.

The four images show the same committed physics tick after Relax, Fist and Open. The web still forms an angular ridge near the thumb base, and knuckle contours are faint. A closed fist still has a gap around the index finger.

| View | Right | Left |
|---|---|---|
| Back | ![Right hand open](hands/release/hands-open-right.png) | ![Left hand open](hands/release/hands-open-left.png) |
| Palm | ![Right palm open](hands/release/hands-open-palm-right.png) | ![Left palm open](hands/release/hands-open-palm-left.png) |

## What drives Ana

The live actor in `src/engine/ana/actor.js` keeps a single solver and GPU memory across changes of intent. The studio calls `studio-motor.js` for every movement. There is no compute option or CPU fallback. A device fault stops the trial. Restart, changing the boot and starting a new terrain trial initialise a body. Push and the impact tests apply an external impulse.

`motor-gpu.js` is a recurrent feedback controller written in WGSL. It uses exercise rules, measured joint leverage, a filtered effort history, foot loading, terrain, contact and balance feedback, and some parameters from earlier experiments. It is not a trained end-to-end neural network. It does not run the previous visual reaction network or music listener. Fruit and picnic tasks have no live route. Offline CPU experiments remain for comparison. Old Bin, terrain, mixed practice and response results do not carry over. Those comparison tests have shown regressions.

Each tick has eight WebGPU dispatches in one compute pass. The first reconstructs anatomy. The second controls one actor per workgroup. One lane computes the movement request and six of the eight lanes solve the bounded recruitment problem across 82 axes. Every path crossing a joint belongs to the same lane as every other path crossing it, including multi-joint tendons. This preserves sequential updates to each joint residual through six sweeps. The frame builder rejects paths crossing lane boundaries. Merge the affected chains before introducing such a path.

The anatomy pass generates the 3,206-float observation inside WebGPU. It contains measured motion, force capacity and a sparse list of moment arms. The capacity of a moving hand tendon now accounts for signed excursion speed using the same force–velocity curve as the physical solver. The controller writes 154 floats, including 150 excitations in [0,1], three status fields and a tick identifier. Only the excitations can actuate the body.

The remaining six passes integrate the physical body at 240 steps per second of body time.

1. `factor` evolves activation, tension and passive tissue forces. It uses the articulated mass matrix, including velocity products, implicit tendon damping, joint stops, shoulder cones, thumb webs, volar plates and ligament ties. It eliminates distal joints first in a sparse LDLᵀ factorisation.
2. `collisions` tests terrain, body and hand contact candidates. Ground has no finger tissue. Previously the placeholder second zone on an external surface was interpreted as a digit pad. This changed sole compliance and invalidated the previous gait calibration.
3. `gather` collects the active contacts in stable order. Overflow rejects the submission.
4. `jacobians` computes contact responses in mass-scaled coordinates and matches cached impulses by physical pair.
5. `integrate` resolves unilateral normal impulses and two tangential components with Coulomb friction, advances the joint coordinates, translates the pelvis and integrates the root quaternion.
6. `transport` rebuilds inertia at the new configuration and solves for floating-base rates that carry the integrated linear and angular momentum. It publishes corrected velocities, kinetic energy and a display sample.

The 72 routes use the shared SDF attachment definitions. The other 70 use the bilateral hand and forearm tendon model. The older 12 overlapping hand routes are excluded. The elbow paths use the ulna frame for flexion. Both biceps heads also wind around the radius and contribute to supination. Some muscles are grouped and the spine, shoulder girdle and feet are simplified. Facial expression, hair and breathing remain presentation systems. The actor is not a validated anatomical model.

## GPU anatomy and data ownership

`rummage/src/d3/gpu_anatomy.rs` packs 17,824 model floats on creation or restart. This includes the actual fitted masses, principal inertias, joint frames, coupling rules, muscle table and hand tendons for that individual. No second skeleton is fitted in JavaScript. A batch can mix people, equipment and terrain. Each dispatch slot indexes the persistent model by actor identity. The transient pose, observation and mass rows follow dispatch order.

The CPU constructs the initial standing body and uploads a 446-float seed once per start. Thereafter the GPU carries a 1,616-float physical state including warm contacts, plus 120 controller memory words per actor. The host supplies intent, strength, the terrain profile and external disturbances. Work slots are separate from committed snapshots. Reordering, skipping and retiring actors do not transfer their state. Call `batch.release(runtime)` when retiring a body. Actors in one dispatch have independent physical worlds. There are no inter-actor contacts.

The studio groups up to eight ticks per GPU submission. A scheduled impact splits the interval at the exact tick. The initial CPU transfer maps a 2,592-word presentation report, 1,440 mass-ledger values and 154 motor words per actor per submission. At that size the download drops from 22,760 to 16,744 bytes (26.4%). The GPU retains all 126 contact slots and their warm starts. The presentation copy skips zero-impulse candidates and starts with space for 32 rows. If necessary, another copy fetches the remaining rows from the same frame before committing. The batch remembers the peak number of active contacts, rounding capacity up in groups of eight to avoid repeated extra reads. At 48 rows each transfer is 17,768 bytes, 21.9% below the full download. The buffer reserves the full capacity on creation. The solver never reruns a tick to fill a report. `batch.transfers` counts normal display bytes and overflow reads, excluding optional audit buffers. Set `contactRows: 126` to inspect all contact candidates. The entire cohort must validate before GPU copy commands commit any body or recurrent state. This still incurs a synchronization cost. A slow GPU can run below wall time. Rust/WASM unpacks that display mirror and supplies geometry to the shared renderer. The next simulation step never reads back the mirror's mechanical state. `gpu_begin` and `gpu_commit` remain offline numerical references.

`src/engine/ana/anatomy-gpu.js` evaluates the 60-link tree by depth. The fixed tilt of a child precedes its signed joint rotations. The shader computes the 82 spatial joint axes, coupled limits, subtree gravity moments, world and pelvis-relative velocities at each mass centre, total COM velocity and angular momentum. It then evaluates the shared 72 SDF routes with guides and wraps, 70 hand tendons with cross terms and wrist bowing, and eight direct shoulder spans. The controller consumes that result in the next dispatch. No pose, joint torque or target velocity is written back to the physical solver.

The WGSL trigonometric functions on SwiftShader gave a neutral ankle axis of 0.999484 after three rotations that should cancel. The joint rotation code now reduces the angle to ±π/4 before evaluating sine and cosine. The heading calculation treats signed zero explicitly. These tests concern numerical agreement with the existing model. Clinical accuracy and hardware-specific performance need separate verification.

## Acceleration and measured gait

Build `ccf04aac` removes the 400-tick clock-driven run and brake overrides. The controller requests more speed after a loaded step and a return to double support. As forward speed rises it changes the swing timing, landing target, ankle effort and arm swing. Muscle recruitment and physical contact still determine whether the leg moves.

A run command alone appears as **Run attempt**. The **Running** label needs two consecutive alternating forward steps with flight. On every physics tick the GPU checks upright posture, non-foot loading, six sustained single-support samples and at least four airborne samples with combined foot force below 0.1% of body weight. Each qualifying step covers over 8 cm in 24–144 ticks at over 0.5 m/s in reference body units. These are operational thresholds. A separate shader test rejects same-foot hops, normal walking, transient unloading, vertical jumps, falls and a sequence split by a mode change. The detector uses 16 reserved GPU state words and four previously unused words in the existing display report.

The six-body test below used eight ticks per display update on Chromium SwiftShader. Time to fall is rounded up to the next sample at 30 Hz. The last pelvis displacement can include toppling. A counted step only requires sustained loading, so repeated short shuffles can increase the count.

| Trial | Loaded steps before first fall | Last pre-fall pelvis displacement | First observed fall |
|---|---:|---:|---:|
| Flat walk | 10 | 0.491 m | 7.90 s |
| Hill walk 3000021 | 8 | 0.484 m | 6.80 s |
| Run attempt from standing | 8 | 0.481 m | 7.17 s |
| Walk to run 3000021 | 8 | 0.386 m | 6.67 s |
| Walk to run 38 | 6 | 0.144 m | 5.37 s |
| Walk to run 9124 | 5 | 0.149 m | 6.10 s |

The first implementation changed ordinary swing timing numerically even at zero requested acceleration. Hill walking dropped to five steps and only 0.054 m before the fall. Keeping the original constant expression until acceleration restored the walking baseline. This sensitivity to small numerical differences is itself a warning against extrapolating one trace to other bodies or devices.

### Full-rate verification

The 15-actor test sampled all 1,920 ticks per actor. No actor recorded even one qualifying aerial step. The standing run attempt made eight loaded steps but only one forward landing matching the stricter distance and stance requirements. The maximum forward pelvis displacement while the pelvis was above 0.85 m and the chest up-vector had vertical component above 0.85 was 0.491 m. That posture filter is a proxy and can include the early part of a fall.

| Trial | First fall tick | Time in seconds | Loaded steps |
|---|---:|---:|---:|
| Flat walk | 1896 | 7.90 | 10 |
| Hill walk 3000021 | 1628 | 6.78 | 8 |
| Run attempt from standing | 1715 | 7.15 | 8 |
| Walk to run 3000021 | 1600 | 6.67 | 8 |
| Walk to run 38 | 1283 | 5.35 | 6 |
| Walk to run 9124 | 1461 | 6.09 | 5 |

All three hill acceleration trials stayed up longer than the earlier 1036, 1050 and 1048 ticks, but travelled less before falling. Balance, hands, dance, shadowboxing and squats lasted eight seconds. Recovery after the 100 N·s shove still failed. The 12-body parallel versus serial WebGPU comparison passed for 403,200 muscle commands. These runs used Chromium SwiftShader with concurrent workloads. They establish neither hardware speed nor clinical validity.

## Foot pressure and recovery steps

The contact solver accumulates the centre of normal force on each foot from ground impulses. It includes the sole corners and foot capsules, excluding contact with another body part. On a slope with different normals, this weighted centroid approximates the centre of pressure. The velocity is the current velocity of the foot at the previous pressure point. It includes rotation about the ankle. It does not measure how fast pressure moves from heel to toe.

Each centre uses three previously unused pose words, starting at 1572 after the two hand histories. In the 3,206-word GPU observation, 92–97 hold the right centre and point velocity, and 98–103 hold the left. Positions and velocities use the solver's body units in world axes. Normal loads at 35 and 55 determine whether the observations are valid. Unloaded feet and the first observation have zero values. The shader computes them on every tick, even inside a multi-tick submission. They add no CPU readback.

The earlier forward catch could lift the loaded foot based solely on which side of the midline the body occupied. On a predominantly forward or backward loss of support the controller now selects the lighter foot. A sideways escape still selects the falling side. When at least a quarter of body weight rests on the stance foot, the controller predicts the capture point 240 ms ahead around the measured pressure centre, using the inverted pendulum approximation. Confidence fades between horizontal point speeds of 0.08 and 0.30 in body units per second. The prediction only changes the swing muscle request. These settings are estimates.

The reference test in `rummage/src/d3/motor_frame.rs` loads one heel and toe in a 1:3 ratio and rotates the ankle. The WebGPU parity test also checks slot reuse, unloaded feet and rotation during motion. Run `node scripts/ana-motor-webgpu.mjs --parity` from this directory. The numerical comparison uses the same reported contact impulses, so it checks reconstruction and the transfer between ticks. It does not independently validate the contact law.

A diagnostic comparison on flat ground started from the same anatomy and used the first sampled fall at 30 Hz. All variants fell. Choosing the lighter leg for sagittal catches delayed the fall until tick 1872. Projecting the pressure response in both directions lasted until 1896 with ten loaded steps. Feeding pressure error directly into the ankle muscle requests caused a fall by tick 800 and backward drift. That modification was discarded. The projection uses a short time horizon because loading can move rapidly between heel and toe.

### Pressure and transfer checks

Chromium WebGPU on SwiftShader matched the Rust reference to within 2.24 × 10⁻⁸ for position and 1.44 × 10⁻⁶ for point velocity (maximum component errors in body units). Of 2,880 observations per foot, the right was unloaded 13 times and the left 375 times. The foot velocity at the pressure point differed from ankle velocity by over 0.01 body units per second in 618 right and 753 left samples.

The stress test starts with room for only two rows and compares the published ground contacts, rigid transforms, hands and 403,200 muscle commands to the complete download and serial recruitment. All matched. At fixed capacity it required additional reads on all 240 submissions. Adaptive sizing fetched extra rows on five submissions, with a peak of 42 rows and a final allowance of 48. The adaptive version downloaded 47,747,456 bytes across 12 actors and 240 ticks, excluding test instrumentation. A full copy would have transferred 62,392,320 bytes. The extra room trades bandwidth for fewer synchronizations. No conclusion about phone frame rates follows from a software adapter.

### Walking with pressure feedback

The 14-body, 1,920-tick test used the pressure controller in f88297ddf with the initial fixed 32-row transfer. The subsequent adaptive readback was checked separately against the full reference above. The minimum smoke checks passed. All five locomotion trials still ended on the ground.

| Course | Loaded steps | Travel before fall (m) | First fall (tick) | Previous fall (22aebf301) |
|---|---:|---:|---:|---:|
| Flat | 10 | 0.494 | 1896 | 1787 |
| Hill 3000021 | 8 | 0.486 | 1628 | 1627 |
| Walk to run 3000021 | 4 | 0.509 | 1036 | 1038 |
| Walk to run 38 | 5 | 0.619 | 1050 | 1055 |
| Walk to run 9124 | 4 | 0.569 | 1048 | 1050 |

The flat walk gained 109 ticks of balance and two steps while losing 0.096 m of travel. Travel includes the beginning of the fall. The hill change was one tick and the run transitions fell 2–5 ticks earlier. The run request began at tick 701 on all three courses. Balance, dance, hands, boxing and squats stayed upright. The backward shove still caused a fall at tick 275 with no successful recovery. Training remains stopped and these results do not justify replacing the public preview.

## Accounting for mass

`rummage/src/d3/mass_motion.rs` returns a row per simulated link, including the small joint carriers. The left forearm and hand now reserve their mirrored mass before fitting the other segments. All twelve bodies retain their prescribed total mass. The optional foot load is a 24 × 10 × 10 cm box centred at the foot mass centre, aligned with its principal axes. Its mass and inertia enter the actual mass matrix. The boot has no separate mesh or collision surface. Changing it during a spin would require modelling an incoming load, so this control starts a new trial.

`ana.state.massMotion` and the anatomy data expose 60 SI rows. Position, linear and angular velocities are available in world axes and relative to the translating, rotating pelvis origin. For a point at offset r from the pelvis, relative linear velocity is Rᵀ(v − v₀ − ω₀ × r). Link inertia is in its principal frame. Energy includes translation and local spin. The displayed bones group short joint carriers by link number. Sum the ledger only once.

`ana.state.momentum` exposes total mass, world COM, linear momentum, angular momentum about the COM, vertical inertia, kinetic energy and the latest external contact angular impulse about the sampled COM. It excludes internal contacts. A separate shove must be accounted for separately. The controller frame retains the three components of angular momentum about the COM at words 88–90 in simulation units. The shader writes a separate 60-row SI ledger on the device each tick. The UI reads the GPU ledger after integration. The parity test additionally samples the pre-integration ledger. Angular momentum includes both the spin of each segment and the motion of its centre about the whole-body COM. Vertical momentum divided by inertia here means Lᵧ / Iᵧ, an equivalent spin rate, which can differ from pelvis yaw rate during articulation.

The secondary tissue solver exposes `await ana.layers.soft.gpu.readMotion()` for the free volume nodes. Four vec4 lanes contain world position with solver mass in w, pelvis-frame position and the two velocities. Positions are differenced in each frame. The rigid mass budget already includes tissue. The secondary solver does not yet return tissue reaction impulses to the skeleton. Its motion cannot be added again to the rigid momentum totals. The [thigh inertia experiment](#thigh-inertia-experiment) provides a separate reduced coupling inside the mechanical solve.

## Rust reference skater checks

Run `cargo test --manifest-path rummage/Cargo.toml --release --features hands --lib mass_motion -- --nocapture`. Only test fixtures specify initial spin or a lifted starting leg. No pose or velocity is prescribed during integration.

At 3 rad/s initial spin in free flight the same hip muscle stimulus for 96 ticks gave the following results. Uniform gravity has zero torque about the COM.

| Right load | Hip flexion at 0.4 s | Iᵧ start → end (kg·m²) | Lᵧ start → end (kg·m²/s) | Equivalent spin at end |
|---|---:|---:|---:|---:|
| 0 kg | 1.562 rad | 1.137 → 2.659 | 3.410 → 3.410 | 1.282 rad/s |
| 3 kg | 1.449 rad | 1.175 → 2.785 | 3.526 → 3.526 | 1.266 rad/s |

The second fixture starts with only the left foot supporting the body and no muscle excitation. Over 24 ticks the integrated ground angular impulse was −0.438 and −0.445 kg·m²/s respectively. The third fixture combines a 3 rad/s spin and a lifted right knee with active hip flexion and knee extension. Only the left foot bore load on all 30 ticks. Both runs received identical excitations. At 125 ms the unloaded knee extended by 39.9° and the weighted knee by 23.5°. Vertical inertia grew from 1.611 to 1.780 without the weight and 1.729 to 1.874 with it. The loaded trial began with more momentum because the starting rate was the same. Comparing rates at identical geometry would require a separate matched-pose experiment.

The old velocity update left 4.41% of initial vertical angular momentum unexplained in the unloaded powered test. The reference solver integrates linear and angular momentum about the COM, including gravity, applied impulses and external contacts. At the new geometry it solves the floating 6×6 mass block for base rates with the articulated rates held at their solved values. This changes no joint rates and never prescribes a spin rate. The remaining vertical angular momentum residual in both trials is below 1e−12 of initial momentum. A separate airborne test checks that a shove enters exactly once at the chest. This does not establish energy conservation, sustained one-leg balance or a skating skill. The surface uses normal shoe friction.

## Studio checks

Build with `bash scripts/build-ana-controller.sh`. Run `node tests/ana-unified.test.js`, `node scripts/ana-motor-webgpu.mjs` and `node scripts/swing-gpu-check.mjs`. The expanded GPU test exercises 14 actors for 1,920 ticks each, reverses batch order every tick and checks identical dancers after an interrupted batch, skipped ticks and slot reuse. The gait test records the first fall tick, forward pelvis displacement up to that point and loaded steps before falling. Pelvis displacement includes the start of the fall. These measurements do not establish sustained locomotion.

The catch step now uses whole-body angular momentum about the COM. The horizontal velocity equivalent of tipping is (−Lz, Lx) divided by mass times COM height above support. Only the emergency step planner uses this correction. Ordinary ankle feedback uses translational velocity. The walk-to-run trial waits until at least one loaded step and double support after the walking lead-in. A reported transition means that the run commands started. It does not establish a running gait.

## GPU mechanical checks

Run `node scripts/ana-motor-webgpu.mjs --mechanics`. The test throws if a live actor calls the CPU integrator, requests a host observation or uploads a second pose. A separate Rust instance receives the same 140 commands for 16 ticks. On Chromium SwiftShader the largest load difference was 0.0275 N and the largest joint-rate error was 0.00154 rad/s. A 24-tick push during 32 ticks produced identical final state and drives at one and eight ticks per submission.

In the GPU flight fixture the right hip starts flexed, the body spins at 3 rad/s and balance feedback remains active in free flight. The table compares ticks 1 and 97. An independent sum uses the Rust link kinematics and principal inertias. Maximum angular momentum drift across all axes was 0.0000207 kg·m²/s. Maximum linear momentum residual after gravity was 0.0002614 kg·m/s.

| Right load | Iᵧ start → end (kg·m²) | Lᵧ start → end (kg·m²/s) |
|---|---:|---:|
| 0 kg | 2.682 → 4.787 | 8.04348 → 8.04347 |
| 3 kg | 4.068 → 7.572 | 12.20174 → 12.20172 |

The starting momenta differ because both trials start at the same angular speed. These trials test conservation. They cannot establish human skating skill.

## Cervical movement and passive joint reactions

The head now has three rotational freedoms. Both sternocleidomastoid and splenius routes act about all three, using the same attachments as the SDF. The controller projects world up into the head frame after flexion and axial rotation. The resulting lateral error informs recruitment. All effort still has to pass through muscle tension and available moment arms.

The working range for side bend is an estimated ±40° in neutral. Turning the head and flexing it reduce that range. Side bend also reduces the available turn. These are approximations for a single joint carrying the head. Seven separate cervical vertebrae, the distinct upper cervical joints, disc translation and deep stabilisers remain unmodelled.

A coupled stop now measures excursion as the joint angle divided by the remaining range fraction. Its elastic reaction uses the gradient of this excursion with respect to *all* contributing angles. The same gradient projects velocity into the damper and distributes implicit resistance. Closing a spread knuckle can therefore load the collateral ligament on both axes. This also applies to the neck, trunk and wrists. `joint_limit_reactions_follow_the_excursion_gradient` checks both signs by finite differences. The implicit stiffness uses the first derivative of the excursion, omitting curvature terms.

The articulated ABI reserves joint 31 for side bend. The additional hand axes now start at 32. Regenerate `hand-table.json` with the hands feature and rebuild the WASM together. Previous packed poses are incompatible. The GPU puts 32 triples of post-step angle and coupled limits into the presentation copy of the terrain region. This reuses display space without touching terrain on the device. The hand report still supplies the full digit chain.

In the WebGPU test two actors received opposite 12 N·s lateral chest impulses after 32 ticks. Their peak side bends over the following half second were −8.41° and +8.47°. The peaks of right minus left cervical excitation were +0.67 and −0.64. These are dimensionless sums across the two routes on each side. The maximum difference between displayed joint triples and the Rust reconstruction was 1.2 × 10⁻⁷ rad.

## Joint checks

The hand model uses the actual right thumb and index carrier frames. The left hand attaches those axes directly. The former passive thumb rest of 28° was beyond the 26° limit and is now estimated at 12°. The former request for 52° of opposition saturated against the same stop. Opposition now increases with measured finger closure. Opening effort fades with knuckle flexion. All corrections go through tendon recruitment.

The same test samples 120 frames each of hand gestures, shadowboxing and dance at 60 Hz. It compares shoulder, elbow, neck, forearm, wrist and digit angles against the model's instantaneous coupled hinge limits. No sampled hinge in these groups exceeded its coupled limit, including the digits on both hands. Excursions between samples remain possible. Soft stops allow small excursions. The hand test also checks flexion of each finger and independent index extension. These checks cannot assess the visual mesh, distinguish every impingement, or validate clinical joint limits. The carpal bones are grouped for dynamics.

The current walking controller resists toe drop through the swing muscles and transfers weight before ramping up the run request. With lateral neck motion enabled the old pressure target let the body tip beyond support during unloading. The updated target retains one quarter of the lateral distance towards the midpoint between the feet. The change only affects requested muscle effort. Stability and stride length still need improvement. Keep training stopped. Before further learning, measure sustained double and single support, toe clearance, side drift and falls on the physical actor. Preserve the hand and momentum tests across any controller change.

Run `node scripts/ana-motor-webgpu.mjs --parity` to check parallel recruitment against a single-lane WGSL sweep in original muscle order. The reference exists only in the test server. It reads identical starting geometry and uses the same solver equations. The test reads the applied commands from the presentation report. On SwiftShader all 403,200 excitations matched exactly over 240 ticks for 12 different bodies with varied strength, boot mass and a common shove. This checks scheduling equivalence and actor isolation. It cannot detect an anatomical error shared by both implementations.

## WebGPU hands and wrists

The thumb base now has an oblique flexion axis on both hands. In the frame of the first metacarpal the transform is Rz(30°) Rx(signed flexion) Rz(−30°), followed by the existing abduction rotation. The zero pose is unchanged by the axis transformation. The proximal phalanx contributes an estimated 5° of fixed roll, down from 30°. The remaining rotation develops with opposition. The hand starts near the passive thumb rest. The tissue gradient, joint Jacobian, contact shapes, direction of the thumb pad and anatomy display use the same axis. These angles are modelling estimates. The saddle still has two independent axes and the model uses estimated tendon leverage.

Closing fingers recruit the wrist extensors progressively using the measured proximal interphalangeal angles. The wrist is free to move if the muscle force is insufficient. In a diagnostic comparison of the new anatomy, leaving a 23 ms smoothing filter on the thumb request produced up to 13.3 mm sample standard deviation of thumb depth over a stationary hold. Reducing that extra delay to 2 ms on the thumb alone kept both sides below 1.1 mm. The current controller uses the shorter request filter for all digit axes. The rest of the controller retains the 23 ms filter. The muscle activation and relaxation time constants remain 25 and 50 ms.

### Hand tissue and drawing

The two historical hypothenar channels remain available for comparison. The active hand volume now suppresses these and the two broad thenar offsets before applying its own muscle stress. The outer palm responds to normalized fibre length from the same tick as the opponens digiti minimi force calculation. For a constant-volume cylindrical approximation, the change of radius is the reference radius times (1/√length ratio − 1). The reference muscle area uses the fitted peak tension divided by an estimated specific tension of 0.30 N/mm². A 36 ms filter passes this offset to a smooth patch on the palmar surface over MC V. The estimate accounts for shortening, with no extra bulge for isometric activation.

In a Chromium SwiftShader test, all 24 hands showed a smaller offset after opening than during either fist hold. The mean GPU channel amplitudes at the three samples were 0.133, 0.024 and 0.138 mm in the reference hand. Vertex weights, scale and pressure affect the final surface. These values measure a local rendering response, not independent tissue mass or direct observations of a person's hand. A separate 16-tick check compared all non-inertial channels with the CPU test reference to within 0.000001 mm.

The transport pass uses 49 channels per hand each physical tick. The inputs are measured knuckle angles, tendon force divided by individual capacity, normal impulses resolved into the local pad or dorsal surface and the [coupled palm coordinate](#palm-inertia). Holosuite enables both palms at initialisation. The motor test harness can keep the full mass rigid for comparison with the Rust reference.

The GPU copies the 98 channels from the last committed snapshot for that actor. A compute pass applies sparse relief and normal gradients to the existing skin buffer used by the regular view, layers and shadow passes. Fine tendon shading uses the same GPU amplitudes. Rest data and influence weights are uploaded at fit time. Reduced motion suppresses the oscillatory displacement in the presentation copy. There is no additional per-frame hand readback. Mesh binding, the render palette and other presentation systems still use JavaScript.

### Reproduction

The following gesture table describes the earlier release controller. Run `node scripts/ana-motor-webgpu.mjs --mechanics` for the current numerical tests. Four holds last 120 ticks each. The depth measurement is the perpendicular distance of the distal thumb pad endpoint to the palm plane, measured in that hand's local frame. The variation column uses population standard deviation over 15 samples during the last quarter second. Wrist bend measures the angle between the forearm and palm long axes. Values are right / left.

| Gesture | Depth (mm) | Depth variation (mm) | Wrist bend |
|---|---:|---:|---:|
| Relax | 50.7 / 50.6 | 0.24 / 0.22 | 7° / 7° |
| Fist | 63.5 / 63.5 | 0.03 / 0.03 | 19° / 19° |
| Open | 62.1 / 62.1 | 0.03 / 0.03 | 5° / 5° |
| Point | 51.0 / 51.0 | 0.18 / 0.18 | 14° / 14° |

Before the changes, the same relaxed sample had thumb depths of 65 / 68 mm. Smaller separation alone cannot establish a healthy hand. Across 12 samples from gestures, dance and boxing, the maximum digit endpoint error of the shared SDF was 0.267 mm and the palm palette origin error was under 0.0002 mm. The distal capsule centre excludes its rounded pad. These checks cover landmarks and bone frames, not the whole skin envelope. A push grouped into eight ticks per submission matched single ticks exactly for the 96 hand channels. The maximum error against a separate surface calculation was below 0.000001 mm for non-inertial channel amplitudes. The lag calculation now uses physical palm velocities instead of differencing display frames.

The first palm-side run (32e1dcbe) left the fingertips 33–62 mm from the palm plane at tick 240. Raising the flexion request at full closure and reducing filter lag narrowed that range to 28–37 mm across both hands. In that intermediate version the thumb still pointed past the fingers, about 118 mm down the long axis from the wrist. Increasing abduction at the base while recruiting both thumb flexors put the endpoint about 96 mm down that axis. In the final sample the middle joints (PIP) of the eight fingers bent by 88–99°. The fitted thumb pad overlaps the nearest index or middle finger capsule by 1.97 mm on each hand. The model permits compression in self-contact. These figures describe one estimated anatomy, with no object in the hand. The test bounds projected pad depths, thumb separation and motion during a hold. At 60 Hz the standard deviation of every distal pad depth was below 0.24 mm on the final quarter second of each hold. It cannot establish that the fingers touch the palm, that tissue does not intersect, or that a fist can take an impact.

### Paired views from 22aebf301

Build with `SHIPPED=1 npm run build -- --outDir /tmp/ana-build`, then run `node scripts/ana-hand-webgpu.mjs /tmp/ana-build /tmp/ana-captures hands --both`. Add `--hardware` to reject software adapters. The following 600 × 620 views came from Chromium WebGPU on SwiftShader. Each row uses the same committed tick for both sides. The camera moves while the simulation is paused. The script checks the transforms after each draw.

| Gesture | Right | Left |
|---|---|---|
| Relax, tick 120 | ![Right palm at rest](hands/oblique/hands-rest-palm-right.png) | ![Left palm at rest](hands/oblique/hands-rest-palm-left.png) |
| Fist, tick 240 | ![Right thumb over fingers](hands/oblique/hands-fist-palm-right.png) | ![Left thumb over fingers](hands/oblique/hands-fist-palm-left.png) |
| Same fist from behind | ![Right wrist and knuckles](hands/oblique/hands-fist-right.png) | ![Left wrist and knuckles](hands/oblique/hands-fist-left.png) |

The thumb now folds over the fingers on each side. A sharp crease persists near the thumb base, the surface looks smooth over the knuckles and there is a gap by the index finger. Inspect the skin weights and the shape of the thumb web in the fitted rest mesh against the moving contact volumes. Avoid camera-specific offsets. Hardware browser performance and phone appearance are untested.

The production bundle built with Vite. The eight Node suites, eight default Rust library tests, 34 hand-enabled library tests and eight hand audit tests passed. In `--parity`, all 403,200 excitations matched the serial WebGPU implementation exactly over 240 ticks on 12 actors, including an anatomy swap and an external impulse. Matching two implementations does not validate anatomy against human motion.

### Weight transfer trial

A trace showed a toe strike above 30 N followed by unloading to under 10 N. The controller used to credit a step immediately. It now accumulates normal impulse for the 65 ms landing interval, capping each sample at body weight. The step counts after prior clearance, mean load above 10% of body weight and final load above 30 N. A scheduled transfer requires the next support foot to carry over 10% of body weight. A reactive catch can still start outside double support.

Diagnostic runs used three actors on the same software adapter. Distances below include toppling before the first recorded fall. The comparison isolates the foot feedback changes with the same revised digit filter. The separate thumb closure change affects gestures and boxing.

| Trial | Flat first fall (tick) | Hill first fall (tick) | Flat / hill travel (m) |
|---|---:|---:|---:|
| Immediate credit | 1497 | 1560 | 0.335 / 0.459 |
| Wait for 18% body weight before ending swing | 1016 | 1016 | 0.319 / 0.321 |
| Begin forward swing acceleration earlier | 1321 | 1358 | 0.107 / 0.062 |
| Check sustained loading and support | 1787 | 1627 | 0.590 / 0.519 |

Only the last change is retained. All four trials fell. The earlier upright eight-second walk remains a stronger stability baseline. Keep training off and leave the public preview unchanged.

### Full cohort at 22aebf301

The 14-actor Chromium run reversed dispatch order every tick for 1,920 ticks at 240 Hz. Balance, dance, shadowboxing, hand gestures and squats remained upright. The large backward impulse caused a fall at tick 275 and the recovery actor failed to stand again. These results passed the existing minimum movement checks. Those checks allow later falls.

| Course | Loaded steps before first fall | Travel before first fall (m) | First fall (tick) |
|---|---:|---:|---:|
| Flat | 8 | 0.590 | 1787 |
| Hill 3000021 | 7 | 0.519 | 1627 |
| Walk to run 3000021 | 4 | 0.526 | 1038 |
| Walk to run 38 | 5 | 0.655 | 1055 |
| Walk to run 9124 | 4 | 0.578 | 1050 |

All three run requests began at tick 701. Falls came earlier than in the previous neck trial below. These are single deterministic trials. The current WIP should not replace the public build. For the next test, inspect lateral capture and real stance loading through loss of support. Keep reporting first-fall time alongside travel and the stricter step count.

## Three-axis neck trial ffee803b

This is a WIP source checkpoint. Training remained off. The isolated Pages build at the time of the test was 2b4463bf. Leave that build in place while walking regresses.

The Chromium SwiftShader run exercised 14 independent actors, reversing dispatch order at each of the 1,920 ticks. All 34 preview tests passed, including both hand and wrist suites. The GPU tissue check agreed with its reference to 0.0001 mm in a turn with asymmetric activation. This is numerical agreement within the tissue model. It says nothing about measured human tissue compliance.

| Course | Run request tick | Loaded steps before first fall | Forward travel before first fall | First fall |
|---|---:|---:|---:|---:|
| Walk | — | 7 | 0.278 m | None in 8 s |
| Hill walk | — | 9 | 0.337 m | None in 8 s |
| Walk to run, 3000021 | 812 | 5 | 0.690 m | 1176 |
| Walk to run, 38 | 808 | 4 | 0.657 m | 1161 |
| Walk to run, 9124 | 828 | 5 | 0.705 m | 1251 |

Compared with the two-axis trial below, the flat walk lost 3 loaded steps and 0.115 m. Hill walking lost 0.107 m and ended with the pelvis at 0.75 m, already descending. Neither walk establishes sustained stability. The running trials fell later in absolute ticks but had later cues too. Forward travel includes toppling. Balance, both squats, hand gestures, shadowboxing and rhythmic movement stayed upright. After the 100 N·s shove Ana fell at tick 275 and did not regain her feet by tick 1920.

Under the three-axis model the previous lateral target led to a fall after four steps. Keeping a quarter of the transfer in reserve delayed that failure. Greater forward effort and earlier transfers led to premature lateral falls in short diagnostic runs. Before changing the controller again, measure centre of pressure, support-foot load and lateral capture error through each transfer. Keep the new anatomical dynamics fixed for the comparison. Use multiple terrain seeds and assess displacement relative to the walking direction. Avoid counting a forward fall as running.

### Rendered hand check

The staged build ran in Chromium SwiftShader at 390 × 750. A 3 kg boot gave a 77 kg total across 49 moving links. All 96 values in the GPU joint report were finite. Switching from hands to walk-to-run and then dance at 1080 × 720 kept GPU control.

For the bilateral check, the browser waited for the flexion angles of all eight non-thumb knuckles to cross the requested thresholds before capturing the canvas. The numbers below are rounded degrees from the presentation sample during each transition. Screenshots follow by a few frames. They are neither synchronised measurements of the silhouettes nor evidence of steady-state joint angles.

| Open | Fist | Relax |
|---|---|---|
| ![Open hands](hands/ffee803b-open.png) | ![Closing hands](hands/ffee803b-closed.png) | ![Relaxing hands](hands/ffee803b-rest.png) |
| Right 4, 8, 9, 9 | Right 83, 85, 87, 87 | Right 23, 22, 37, 25 |
| Left 4, 8, 10, 9 | Left 82, 86, 86, 88 | Left 22, 22, 37, 26 |

The starting knuckles were at 30–43°. Capturing immediately after selecting Open can show the original curl. The later pictures confirm motion but the thumbs still appear widely separated and both wrists look stiff. The low resolution after adaptive quality reduction limits inspection. The next hand audit should compare the thumb base, nail, palm normal and wrist landmarks to the same frame of bone transforms from multiple angles. The first web and thumb contact during closure need separate checks from the limit tests.

## Preview ed9aa493

The 14-actor check ran for 1,920 individual submissions at 240 Hz of body time. Balance, squats, shadowboxing, dance and the hands trial stayed upright. She fell on tick 274 after the 100 N·s shove and failed to stand again.

| Course | Run request tick | Loaded steps before first fall | Forward displacement before first fall | First fall |
|---|---:|---:|---:|---:|
| Walk | — | 10 | 0.393 m | None in 8 s |
| Hill walk | — | 9 | 0.444 m | None in 8 s |
| Walk to run, 3000021 | 786 | 5 | 0.708 m | 1141 |
| Walk to run, 38 | 785 | 5 | 0.703 m | 1136 |
| Walk to run, 9124 | 785 | 5 | 0.724 m | 1138 |

The steps are very short. The walk-to-run displacement includes toppling. These are single trials with identical starting anatomy. In the comparison below both the contact model and the muscle requests changed. The improvement cannot be attributed to GPU execution alone.

On Chromium SwiftShader the instrumented 14-actor run took 212.2 seconds. This measures software emulation with a readback every tick. It gives no hardware or phone frame-rate guarantee. In a separate 390 × 750 Chromium check, the studio reported 49 mass rows and 77 kg with the 3 kg boot. Switching between the squat, hands, hill transition and dance kept GPU control active.

## Historical GPU observation tests

The same `--parity` check takes an independent Rust observation before integration, reorders the actors and compares all fields except the host dispatch metadata. It also compares every field of all 54 link rows across 2,880 actor frames. One runtime changes body and moves its boot from right to left at tick 80. The cohort receives an external shove at tick 125. Topology, activation inputs and the terrain table must agree exactly. In the initial integration check on Chromium SwiftShader the largest capacity difference was 0.001709 N in model units and the largest moment-arm difference was 2.99 × 10⁻⁸ m in model units. The largest absolute difference across all SI link fields was below 0.000020. All 403,200 serial and parallel drives agreed exactly.

Small observation differences can change contact timing and which leg catches a fall. The following historical first-fall measurements use the same 14-actor test. Each cell gives loaded steps followed by the first fall tick out of 1,920. The run cue fired in all three transition trials.

| Trial | Host observation (97a30d74) | GPU observation, Rust mechanics (e628db92) |
|---|---:|---:|
| Walk | 6 / 1197 | 5 / 1062 |
| Hill walk | 5 / 1079 | 6 / 1248 |
| Walk to run, 3000021 | 5 / 1061 | 5 / 1008 |
| Walk to run, 38 | 4 / 930 | 4 / 1000 |
| Walk to run, 9124 | 5 / 1024 | 5 / 1040 |

The 100 N·s recovery trial still falls. Balance, hands, dance, shadowboxing and squats all stayed upright. These results measure the cost of changing numerical precision. They provide no evidence of reliable locomotion.

The 16-lane anatomy pass and the 64-lane trial gave identical 14-actor summaries. The 16-lane run took 74.59 s for eight simulated seconds on SwiftShader. This was slower than the earlier 43.45 s host-observation run, despite reducing per-tick host uploads by 85.6%. CPU contention varies between runs. Measure on a hardware adapter with `--hardware` before drawing conclusions about throughput.
