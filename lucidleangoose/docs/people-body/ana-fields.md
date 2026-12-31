# Ana's anatomical fields

**Current controller.** Holosuite runs the [120-cell muscle CTRNN](ana-clock.md#controller-pseudocode) by default and exclusively. The [joint controller](ana-control-postmortem.md) was deleted. Current practice uses one shared six-body PPO learner. Earlier training commands and results below are historical. See [current owner decisions](../../skills/ana-holosuite/SKILL.md).

30 December 2026 · Current implementation on `master`. Training remains stopped. [Shared design rule](../one-platform.md#anas-geometry).

## Source and consumers

The rest anatomy belongs to signed distance fields. Solvers and renderers can choose different resolutions. A surface triangle, clothing vertex, tetrahedron, contact proxy or print file cannot redefine the rest anatomy.

| Region | Current input | Derived representation |
|---|---|---|
| Trunk, limbs and feet | `src/engine/characters/skin-shapes.js` and `foot-form.js` | Skin bricks, a rendering cage, sampled fat depth and a fine foot field |
| Face and neck | `public/characters/ana-head.json` and the shared eye centre in `src/engine/ana/model.json` | GPU distance functions, also used at the neck in the offline body field |
| Forearms, wrists and hands | The arm and hand functions in `skin-shapes.js` | One extracted right surface in wrist space, reflected with reversed triangle winding and separate weights for the left. The articulated actor discards the wardrobe arm triangles. |
| Intrinsic muscles of both palms | `palm-fields.js` and the tendon table exported from `d3/hand.rs` | WebGPU sweeps the zero sets from moving attachments in both colour and shadow passes |
| Skull, bones and muscles | Sampled fields listed in `model.json` | Material labels, estimated fibres and attachments for the candidate tissue volume |
| Joint registration | Solver rest frames and `scripts/layers/ana-poses.json` | Transport from rest to the moving bones |

The field controls the visible face and neck in the ordinary and layered actor. Old links with the head form flag still work. Opening the compositor or resetting the layer cannot switch to the old face surface. The shadow proxy still uses that surface. The earlier [mesh neck fix](ana-neck.md) documents the previous renderer.

**Outstanding dependencies.** The old fitted face still supplies expression and appearance data, hair anchors and the shadow proxy. Eyes, teeth and the stored sectional head have legacy geometry. Existing bone and muscle grids were converted from reference meshes. Their historical conversion tools still depend on those assets. The wardrobe still stores unused arm slots for index compatibility. The live hand surface follows solver links and passive relief. It cannot establish the accuracy of joint axes, tendon paths, finger contact or nail geometry. Current arm extraction assumes bilateral rest symmetry. A genuinely asymmetric design needs a separate extraction for each side. The active mechanical model still uses separate link properties and collision proxies.

## Hands in the moving actor

Open Holosuite with `?move=hands&layer=muscles&view=right` or `?move=hands&layer=muscles&view=left`. Change the view at the top of the screen to follow either wrist. Use Anatomy to compare Dressed, Muscles and Bones at a paused tick. The same actor supplies all three.

The offline arm extraction had left the transform for the fifth metacarpal at zero. That put the pad on the little-finger side at the scene origin. The neutral fifth ray now starts in the palm frame. It still moves independently in the running solver. The hand owns this field during both arm extraction and trunk or garment cage selection. Maximum absolute error against the full wrist field fell from 5.16 mm to 0.052 mm or less at 334 samples per side. Seven transverse sections test the central wrist separately from the thumb pad.

Each palm has four dorsal and three palmar interossei, four lumbricals, three thenar and three hypothenar bellies, and two heads of adductor pollicis. Long finger flexors and extensors have their bellies in the forearm. The old hand sheets retain their lattice indices but are excluded from both drawing passes. Each of the 38 new fields separates independently in the exploded view.

The solver stores tension, relative fibre length and shortening rate in the same GPU snapshot as the links. Each actor reads its own snapshot. In `palm-gpu.js` the attachment span changes the cross section, relative length changes taper and tension affects colour. Volume compensation is limited to a factor of 0.5 to 2 in area for extreme spans. This draws the response of the existing 13 intrinsic channels per side. It adds no force or mass and never writes a joint pose. Both opponens spans come from the mechanical model. The fitted sites are estimates, as are the origins of the lumbricals on the deep flexor tendons. Several heads share a channel.

**Thumb opposition.** Opponens pollicis runs from the flexor retinaculum region to the radial side of the first metacarpal, 81% along its length. The GPU measures the line between those two attachments in each hand. Shortening is the neutral length minus the current length. The cross product of the insertion offset from the saddle and the unit pull direction gives the moment per unit tension. Projecting this onto each moving saddle axis replaces the former fixed 9 and 10 mm moment arms. The rendered belly uses the same sites. This is a single straight line with no wrapping. The other thumb paths still use fitted leverage.

The Rust test `thumb_opposition_work_matches_both_moving_attachments` compares both leverages against numerical derivatives of length. It also checks the power from the endpoints against joint power with upstream motion, on both hands of 12 bodies at four configurations. In the WebGPU parity run, grouped and serial execution agreed on 432,000 commands. Maximum leverage difference from the reference over 2,880 snapshots was 0.000077 mm.

At rest all 11,172 samples of the canonical palm stayed inside the skin with 0.49 mm minimum clearance. Of these, 436 overlapped a bone field. Deepest overlap was 2.25 mm including the ends and 0.47 mm in the middle 60% of the bellies. The opposite hand mirrors the same rest geometry. This check does not measure soft contact or validate tendon routing through a moving fist. The coarse body volume ends at the wrist, where the [fine hand volumes](#hands-and-wrists) begin.

The placement test reads the GPU's world palette and compares the attachments of opponens digiti minimi and opponens pollicis with independently sampled mechanical endpoints. Over 30 Dance and 30 Push snapshots on each side, the largest distance was 0.00060 mm at scales 0.91 and 1.08. This checks frame alignment only. Across all 90 poses including 30 intermediate Dance frames the 38 muscle spans ranged from 0.676 to 1.076 times rest length, within the volume compensation range. Intermediate Dance samples are excluded from direct endpoint comparisons because the offline replay blends its telemetry along straight lines while the bones turn. The live studio uses the committed GPU frame. Two actors, reversed dispatch order, an idle slot and a released slot produced six matching reports and 108 checks of tissue drive.

The clearance test takes the minimum signed distance over 24 thumb-to-finger phalanx capsule pairs per hand. At tick 144 the 24 hands had 20.05–24.24 mm of space. At the end of Fist the capsules overlapped by 2.64–2.94 mm, which is a limitation of the compliant contacts. At Open the gap reached 21.48–25.72 mm. After the second fist and release it returned to 20.01–24.22 mm. Ana’s right and left gaps at tick 144 changed from 21.247 and 21.228 mm to 21.252 and 21.224 mm. The change in leverage does little to the resting silhouette.

In Chromium with SwiftShader at 390 × 844 the Hands exercise drew 38 palm fields and 38 corresponding shadow instances. These are successive paused steps of the Rest gesture. The thumb looks straight under the curled fingers and appears to touch a fingertip in this projection. Rotate the view to inspect the space between them.

At ticks 151 and 155 the browser probe used the production vertex blend on the live skin and bone buffers. Per hand it selected 586 vertices carried mostly by thumb phalanges and 2,037 carried mostly by finger phalanges. On both sides the projected separation of those sets exceeded 10.98 mm. The closest pair of sampled vertices was 19.02–19.03 mm apart. The two numbers bound the gap between the convex hulls of those samples. They exclude the web and vertices with mixed influences and do not establish clearance throughout the grasp. The probe runs only during testing.

| Hand | Muscles | Dressed |
|---|---|---|
| Left | [Tick 143](captures/7aa122cc5/hand-left-live.png) | [Tick 155](captures/7aa122cc5/hand-left-surface.png) |
| Right | [Tick 147](captures/7aa122cc5/hand-right-live.png) | [Tick 151](captures/7aa122cc5/hand-right-surface.png) |

To reproduce the checks with a WebGPU browser and Node 24, use a fresh build folder.

```sh
node --test tests/palm-fields.test.js tests/wrist.test.js
node scripts/ana-motor-webgpu.mjs --thumbs
node scripts/ana-motor-webgpu.mjs --parity
node scripts/ana-motor-webgpu.mjs --tissue
node scripts/ana-figure-webgpu.mjs
SHIPPED=1 npm run build:holosuite -- --outDir /tmp/ana-palm
node scripts/holosuite-check.mjs /tmp/ana-palm /tmp/ana-palm-check --palms --gesture
```

### Directional finger contact

Open `?move=hands&view=right&gesture=fist` or `?move=hands&view=left&gesture=open`. Changing Motion → Gesture sends an ordinary muscle command and updates the link. A link starts from the normal initial condition. It stores no joint angles.

The earlier measurements above used the same exponential pulp spring on every side of a digit. Phalanx pairs now share the fitted indentation curves used for hand relief. The per-link table specifies 1.85 mm at the end segment, 1.35 mm for other phalanges and 0.65 mm on the back. Multiply by the actor’s hand scale. Blend pad and back by the inward normal in each link’s local frame, reflecting the left hand. For total weighted pad depth A and back depth B, combined compression in reference mm is

    x = A F/(F+3.5) + B F/(F+7)

Both surfaces carry the same normal force F in newtons. Rust and WGSL invert this relation and compute its tangent for the implicit solve, continuing linearly above 14 N. The friction cone and the rest shapes stay unchanged. Other contact types still use their existing laws. These coefficients are estimates. The skin still uses broad pressure regions and a time filter, so these numbers cannot measure actual skin intersections.

Chromium SwiftShader, 12 bodies, both hands, identical commands and strengths. The independent capsule test covers 24 pairs per hand. Force and loaded depth were sampled every eight ticks during each of five 120-tick holds. The 24 extra settling ticks before the first fist were excluded from the force samples.

| Measure | Earlier | Directional |
|---|---:|---:|
| Mean compression after first fist | 2.831 mm | 1.360 mm |
| Maximum sampled loaded depth | 3.377 mm | 1.904 mm |
| Maximum sampled normal force on one pair | 8.65 N | 9.24 N |
| Mean total thumb-to-finger force after first fist | 5.72 N | 7.84 N |
| Mean open clearance | 23.54 mm | 23.54 mm |
| Hands with residual thumb force at release | 0/24 | 0/24 |

The stronger closing load is a tradeoff. Full closure did not improve the resting silhouette. In particular, the side of the index finger can be loaded without much visible indentation. The joint motion and stored energy of a volumetric hand remain separate work.

## The role of the tetrahedra

The **rest discretization** can be regenerated. The **running state** has a lifetime of its own. Keep rest coordinates, material regions, fibre directions, bone attachments and quadrature weights separate from current positions, velocities, strain and contact state. A renderer can resample the current deformation without changing the mechanical model. A running remesh would need a conservative state transfer and checks on mass, centre of mass, linear and angular momentum, stored energy and constraint impulses. The body must count mass shared with rigid links exactly once. This interface is still open. There is no live remeshing or new source of actuation in this change.

The rendering prisms are separate from the tissue tetrahedra. The latter cover the trunk and limbs, with cuts at the neck and wrists. The [neck and head](#neck-face-and-scalp) and [hands](#hands-and-wrists) have finer volumes joined at these cuts. The trunk and limb candidate has **10,663 nodes, 52,968 tets and 7,248 outer triangles**. The build checks finite positions, normalized attachment weights, positive rest volumes, index capacity, orphan nodes, closed skin and correspondence between the skin and tet boundary. Two builds gave identical decompressed volume data.

**Hold the mechanical update.** The two-round reference check reported no inverted tets to two decimal places across seven prescribed motions. The greatest bone-node offsets were 15.7 mm at 150° arm elevation, 83.5 mm in a deep knee bend and 89.0 mm with knees together. The last case retained 84.3 mm of error after settling. These are prescribed solver checks. They do not demonstrate voluntary movement. Investigate attachment compliance, joint clearance and convergence before replacing `ana-tissue.bin`. The current actor still uses the previous volume.

## Passive tissue and clothing

The previous display shader halved lower-body displacement when trouser opacity exceeded 60%. Removing that switch makes the clothed and exposed regions follow the same measured surface. Any future restraint should enter through cloth contact. The visible surface still has a depth limit and tapers at the boundaries of the volume.

The relaxed muscle shear coefficient is now 4,400 Pa and stiffness-proportional damping is 0.0075 s. Fully recruited muscle stays at 10,000 Pa and other soft tissue at 590 Pa. These are simulation settings. The stop check below compares peak regional mean displacement in millimetres at 60 Hz after stopping a downward motion of 0.6 m/s. A trial at 2,600 Pa with softer surrounding tissue left over 0.5 mm of residual motion after 1.5 seconds.

| Setting | Calf | Thigh | Seat | Abdomen |
|---|---:|---:|---:|---:|
| Previous | 8.28 | 17.58 | 22.55 | 22.32 |
| Revised | 8.48 | 17.95 | 22.82 | 22.55 |

The surface model solves small shear displacements on the existing volume. It still lacks pressure-driven bulging, sliding between tissue layers and reaction forces on the bones. The WebGPU stop, asymmetric turn and changed-depth checks matched the CPU reference within 0.0001 mm at the reported precision. This checks the implementation, not biological accuracy.

**Dressed push in Chromium with SwiftShader.** On build `72bd56ad5`, the first 22 samples advanced 88 GPU physics ticks. A push of 50 at sample 13 produced a maximum single-point displacement of 30.1 mm and peak surface RMS of 8.53 mm. At tick 88, restoring the actual simulated offsets after a zero-offset render changed 645 of 31,464 pixels above the RGB difference threshold. Repeating the zero-offset frame changed zero. A longer, 38-sample run with the same material settings and the old trouser switch peaked at 24.8 mm and 5.41 mm RMS. The runs differ in duration. This verifies visible transfer of displacement at a fixed pose. It does not check the quality of draping or naturalness through a motion cycle.

Use the SDF for the rest boundary, sample the moving tissue for garment contact and give the cloth its own mass, seams, bending resistance and friction. Today most of a garment follows four surface nodes per point, with separate motion at the hem. The candidate volume alone barely changes fit. On the starting design, the studio outfit had 254 of 9,981 sampled vertices more than 2 mm inside the body with the existing volume and 247 with the candidate. The orchard outfit went from 507 of 9,798 to 487. Worst penetrations stayed at 23 mm and 17 mm respectively. These are rest checks against the field, without walking or dynamic contact.

```sh
node scripts/garments/follow-check.mjs start
ANA_VOLUME=/tmp/ana-derived/volume.bin node scripts/garments/follow-check.mjs start
node --test tests/soft-body.test.js
node scripts/swing-gpu-check.mjs
N=22 node scripts/soft-body-browser.mjs /tmp/ana-web
```

### Activation on the GPU

The actor now copies all 150 physiological activations from the **last committed GPU pose** into a per-actor storage buffer. The old reduction to 62 joint-direction maxima omitted the left forearm and the newer shoulder routes. That summary is still exported for other presentation code. The two tissue solvers no longer use it.

`src/engine/ana/tissue-drive.js` builds the right and left regional signals from the ordered paths in `rummage/paths.mjs` and the tendon order in `rummage/src/d3/hand.rs`. The wave and bulk passes read one buffer per actor with 40 regional values followed by 12 individual trunk signals and 24 forearm compartment signals. Both passes see the same committed tick. Both use the same GPU storage buffer without a second copy. A restarted or released actor supplies zero activation until its next commit. Changing batch order does not change which actor owns a signal. The motor continues to integrate forces from individual paths. The regional means only modulate deformation. Their weights are an estimate, with each path counted once. There are no intrinsic foot actuators in this model. The sinew labels have no direct activation and the hand labels have no supporting tets beyond the wrist cuts.

**Forearm compartments.** The hand motor controls 35 tendons per side. Thirteen signals are intrinsic to the hand. The other 22 now drive 12 compartments in each forearm. The deep and superficial digital flexors and the common digital extensor each share four signals. Two thumb extensors share a belly. The remaining eight signals drive the long thumb flexor, long thumb abductor, radial and ulnar wrist flexors and extensors, pronator and supinator. A shared compartment receives the mean activation weighted by each tendon’s peak force. The Holosuite overlay reads those same weights before applying its colour scale. This preserves the separate tendon forces at the joints.

Run `node scripts/layers/forearm-bellies.mjs` after changing the reference skeleton or tissue asset. The script reflects left samples into the right frame and takes two weighted section centres for each long belly from the forearm muscle fraction in the SDF-derived tets. Section heights and radial and dorsal offsets are estimates. Both rotators use the existing epicondyle and radius sites. The ten fitted spans are stored in units of elbow-to-carpus length and mirrored once at setup. The two arms keep separate tissue samples, activity and state. At runtime the display tracks these spans on the solved links. Local fibre directions in the material deform with their cells.

For a forearm span with combined peak force $P$ and distance $d$ from a cell centre, use variance $v=0.01^2+P/(4\pi\,300000)$ in square metres. This estimates uncertainty in the fit plus the variance along one axis of a circular muscle cross-section. Rank spans by $(P/v)\exp(-d^2/(2v))$. Normalise the four highest scores per active forearm tet to split its existing muscle volume. The same shares feed the wave and bulk calculations. The SDF labels the whole forearm, so these shares cannot establish individual fascicle boundaries. The model still uses tendon excursion functions for hand joint forces.

**Chest and abdominal wall.** For active stress, the bulk solver distinguishes pectoralis major, pectoralis minor, lower serratus anterior, rectus abdominis and the two obliques on each side. Each of the 2,099 muscle-bearing chest and abdominal tets uses three directions. Attachment sites come from the same SDF paths and fitted shoulder girdle spans as the activation display. The renderer supplies no physical inputs.

The SDF volume identifies regions, without individual fascicle boundaries. At setup, `trunk-fibres.js` measures each cell centre’s distance to the finite spans on that side. For path peak force $P$ in N and distance $d$ in m, estimate the share using $P \exp[-d^2 / (2(0.05^2+P/(300000\pi)))]$ and normalise the three shares to sum to one. The length scale comes from the volume bake neighbourhood. The area estimate assumes 0.30 N/mm² specific tension. The estimates distribute the existing muscle fraction. They add no mass or extra contractile material. The internal and external obliques still share a bulk volume. These straight spans approximate broad, curved sheets.

For unit rest direction $f$, deformation gradient $F$, share $w$, activation $a$, existing muscle volume $V_m$ and fully recruited stress $p$, the active energy per family is

$$E = \frac{p V_m}{2(0.3)} w a \max(0, \|F f\| - 0.7)^2.$$

The GPU sums the force and axial stiffness contributions during vertex descent. The old regional active term is disabled in these cells. Passive stretch resistance uses the baked material direction.

For elastic waves each of these tets uses the same local shares. The muscle portion of its shear modulus is $4400 + 5600 \sum_i w_i a_i$ Pa before scaling by the muscle volume fraction. Both ends of each edge and its diagonal use that mixture, including contributions from fixed neighbours. The wave model remains isotropic. Activating the same fraction of every path recovers the former uniform result. A single path changes the stiffness most where its estimated share is largest. The other regions still use regional activation.

The one-way tissue solve follows the mechanical skeleton. It does not send reaction forces back into the rigid-body integrator.

- `node --test tests/trunk-fibres.test.js tests/activation-paths.test.js` checks the material shares, side and axis of each path. With fixed bones, each of the 12 paths individually shortened its own volume-weighted fibres in the reference solve.
- `node scripts/tissue-gpu-check.mjs --cell` uses a unit simplex in two actors. Equal regional means with opposite active directions produced opposite shears. Peak CPU/GPU position error was 5.96 × 10⁻⁸ m. With the individual signals off, a nonzero regional mean produced no contraction.
- `node scripts/ana-motor-webgpu.mjs --tissue` checks the shared recruitment buffer against committed actor state across changes of batch order, omission and release. The two-actor run checked 336 values in six reports on SwiftShader. The maximum absolute error was 5.96 × 10⁻⁸.
- `node --test tests/forearm-fibres.test.js` checks the channel and side assignments, display sites and weights, conservation of muscle fractions and agreement at uniform effort. The [paired forearm replay](captures/shadowbox/README.md#forearm-recruitment) isolates the surface effect on both sides.
- `node scripts/swing-gpu-check.mjs` starts from a 30° tilt and zero velocity. After eight steps at 60 Hz, the RMS wave displacement of skin nodes touching the tested chest tets was 0.735 mm relaxed, 0.631 mm with pectoralis major alone and 0.728 mm with lower serratus alone. All three trials held the former regional input at ⅓. The RMS **vector difference** between the two contractions was 0.131 mm. This measures the predictor in isolation at 1.02 scale, before bulk and contact corrections. It does not measure a visible change in dressed motion.

At setup and after a design change the worker assembles passive stiffness and sparse contributions by muscle group. The surface solver transposes them into rows so one compute invocation owns one matrix coefficient. Each step rebuilds from the passive value. No floating point atomics, accumulation across frames or CPU coefficient upload is needed. For the installed volume this removes a 185,520-byte host write per update (46,380 coefficients), with 828,776 bytes of persistent wave tables on the device (371,048 bytes of rows and 457,728 bytes of contributions, up 87,056 bytes in total). This is a data transfer count. It does not establish a speedup.

**Earlier WebGPU checks on SwiftShader before adding forearm compartments.** Two actors with different strengths and intents passed 192 comparisons across startup, reordering, omission and release, including all 12 individual trunk signals in each of six reports. Maximum absolute error against the CPU calculation from the published pose was 5.96e-8. The active actor had forearm means 0.374 and 0.375. The separate GPU surface checks, including release after contraction, matched the reference within 0.0001 mm. A 22-frame dressed push on the rebuilt app advanced 88 ticks, peaked at 30.7 mm for one point and 9.16 mm RMS, and changed 645 of 31,464 pixels at fixed pose against zero for a still repeat. This is a transfer check. Greater excursion by itself says nothing about perceptual realism.

For the inner volume, 30% recruitment versus passive tissue produced 5.35 mm RMS difference in the reference deep bend. In the same local frame with contact disabled the GPU maximum errors were 0.01 and 0.02 mm. When the passive body was translated by 5 m the RMS error narrowly exceeded 0.1 mm. This translation sensitivity remains open. With contact enabled the existing comparison across two translated, equally recruited bodies reached 16.98 mm maximum discrepancy at individual nodes.

### From the tissue volume to the muscle and organ fields

The live solver now feeds its displacement buffer directly into `src/engine/characters/tissue-lattice.js`. The CPU finds a tetrahedron for each corner once, using the limb-aware rest binding. WebGPU transforms the nodes, interpolates the current deformation, rotates the offset of points outside the volume, blends in the shoulder correction and adds breathing. The muscle field still goes through the existing skin join and inverted-cell checks. Organs use their own bindings on that same volume.

### Initialising a moving volume

Each actor takes a private snapshot of the 168 reference-scale frames on the device. For the inner volume only, `tissue-start-gpu.js` removes the pelvis transform and interpolates local rotations about the rest joints. It composes those transforms through each limb, carrying the knee with the thigh and the ankle with the shin. The vertebrae and shoulder girdle still use approximate attachment centres. The last pass carries the nodes and their pose history back into the original world frame and clears settling velocities. This process never writes a mechanical link. The older `createTissue().starting()` is an offline comparison using independent bone centres.

Each startup uses 60 settling steps in eight submissions. With 168 frames of 48 bytes each, this removes 483,840 bytes of target matrices from host writes per start. The host supplies a 16-byte interval per batch, solver settings and the rest chain at setup. Solves still require GPU buffer copies. The last snapshot may be behind the live pose if the actor moves rapidly over the eight updates.

**Stress tests in Chromium SwiftShader.** The earlier independent interpolation pulled a constrained node 392 mm off target in the deep bend. With the joint chain, the largest distances from moving targets among held nodes at handoff were 12.92 mm in the deep bend and 9.19 mm in a 150° arm raise. Remaining volumes were 97.64% and 99.76%. These are prescribed poses of the installed volume, distinct from the staged volume below.

`scripts/tissue-gpu-check.mjs --start` checks all 60 samples of each trajectory against independently posed limb joint centres. It also replays identical target matrices through the normal solver, one submission per step. The largest joint-centre and replay errors both rounded to 0.00 mm at 0.01 mm precision. The test interrupts a previous run, changes the live pose after the snapshot, checks the restored world history and then translates the body 3 mm. No cell was inverted at the measured frames and no initial guess was refused. With a separate interpolation of the entire rig, individual contact points can still differ by centimetres. The replay comparison isolates batching.

A prior cell volume fraction near 0.024 could round below that threshold on a rigid change of coordinates, causing rejection even for a translation. The predictor now uses the lower of this threshold and 99.9% of the previous fraction, alongside the other compression tests. This applies to the CPU reference and the shader. The smallest displayed cell after the live step was 1.58% of rest in the bend and 2.38% in the raise. These are severe local distortions despite positive signed volumes. The predictor test does not impose a hard bound on the displayed cells after the elastic and swing passes.

The surface solver uses the controller restart counter to reset its history, including a restart while paused. Speed is no longer used to detect a restart. A long frame limits the elastic integration to 50 ms but keeps the actual elapsed simulation time in the velocity estimate. The standalone surface check covers a 90 ms moving frame after a paused reset.

### Shared tissue displacement

The actor owns one SDF-derived tissue volume in `src/engine/ana/soft-body.js` and `tissue-run.js`. Changing visibility leaves the simulation running. Pause allows projection without advancing time. A restart clears both histories. Over the first eight moving updates the bulk solver settles through 60 poses from a snapshot of the initial rig. During this interval all layers use the elastic prediction.

1. The GPU wave solve computes gravity response, acceleration, elastic stretch and damping. It writes depth-limited displacements in reference metres at the full volume node indices. Fixed nodes have zero wave displacement.
2. The bulk solve transports the volume with the committed bones. It uses two rounds of vertex block descent per substep for passive strain, volume resistance, attachments, contact and recruited fibres. In this path the wave solve owns inertia. The bulk pass omits its inertial term and standalone spring oscillator. It tests the wave offsets on top of the new bulk shape, reducing or rejecting offsets that compress cells excessively.
3. The lattice validates the resulting difference between the displayed and bone-bound nodes. A non-finite component or magnitude of at least 40 cm on any axis suppresses the field for that actor until valid again. A second dispatch publishes the accepted field for the internal SDF corners, skin, clothing ties, Tets and mass-node velocities. GPU submission order carries the result between passes. No host mapping is required for display.

In the coupled path, the predictor rotates the previous displacement relative to the previous blended bone binding and adds it to the new binding. Transporting absolute positions separately by each contributing bone allowed the attachment error to accumulate. The prior bulk residual decays with an estimated 120 ms relaxation time in the coupled predictor. The wave state retains its elastic history. A bone node starts its prediction at its current attachment and has ten times the reference positional stiffness in the block solve. These constraints act inside the tetrahedral solve. They do not set any joint angle or velocity.

In the coupled solve let $J$ be current signed volume divided by rest volume. For $0<J<1$, the quadratic volume penalty $K(1-J)^2/2$ becomes $K(1-J)^2/(2J)$ per unit rest volume. This is a constitutive estimate for compressed tissue. It preserves the stress correction that cancels the shear term at rest. The extra energy, pressure and tangent divided by bulk modulus $K$ are

$$W_+=(1-J)^3/(2J), \quad p_+=(1-J)^2(1+2J)/(2J^2), \quad k_+=J^{-3}-1.$$

All three vanish at rest. At half volume the total pressure from the volume penalty is $1.5K$, previously $K$. Extension, reference mass and the controller are unchanged. See the [bilateral elbow tests](captures/shadowbox/README.md#bilateral-elbow-compression) for the measured tradeoff with attachment drift.

The distributed tether also now adds its isotropic stiffness to all three diagonal entries. Previously its second entry went into the xz coupling, so rotating the same cell changed the result.

Before vertex descent, corners of a compressed cell can move along the gradients of $J$. The correction minimizes a weighted sum of squared displacements in the linearization, using mass plus the time step squared times attachment stiffness. This lets a free corner move more than a strongly attached one. Shared corners average incident corrections and each contribution is limited to 8 mm before the next gradient calculation. The coupled bulk line search targets 32% of rest volume. The wave pass aims to leave at least 30%, or 60% of the bulk volume if larger. A cell below the target can recover gradually. These are numerical safeguards. A cell at 30% has still lost 70% of its volume.

The experimental passive attachment term has energy $G V (|x-b|/d)^6 / (6s^4)$. Here $b$ is the local support point described below, $d$ the rest support length (falling back to the depth at rest), $s=0.28$ the shear crossover strain and $G V$ the sum of incident shear moduli times their shares of volume. It opposes excessive shear without adding small-strain stiffness at rest. It has no learned drive. This is an estimate of connective restraint and has no calibrated anatomical fibre directions.

This is a split approximation. The wave history remains independent of the bulk correction. The inversion checks limit new damage and do not guarantee a physiologically credible cell shape. Surface and muscle bindings interpolate the same displacements at different points. Skin fitting, breath, and scapular glide can add local differences. The standalone reference checks below still exercise each component separately.

The predictor first tries to keep the same 32% reserve as the bulk line search. If local projection is still iterating after nine passes, it progressively reduces the reserve to 8% by pass 16. The existing bound against losing more than 70% of the previous volume in one prediction still applies. A fixed reserve of 32% caused the whole body to backtrack for a few cells on fast reversals. In the rejected build some firm nodes lagged over 500 mm behind their targets. The change applies only to tissue prediction. All voluntary motion still comes from the muscle controller.

Run `node scripts/tissue-gpu-check.mjs --cell` for the two-body single-cell tests. They compare the first Newton step against analytic compression and extension, test the wave guard and a resting neighbour, rotate a sheared cell, then project a sliding corner with a strongly held base. The rotation discrepancy fell from 0.675 mm to below the reporting precision on SwiftShader.

### Passive supports at a folded joint

At Shadowbox tick 72 the raw bone blend alone inverts 17 right-arm and 16 left-arm tetrahedra. These are reference positions. The physical nodes have their own elastic solve. A tether centred on an inverted reference can pull a node back into a fold as the volume forces try to free it.

The coupled WebGPU solver builds a second set of **passive support points** for the nonlinear connective tissue force and its wave tangent. The authored SDF, tetrahedral topology, masses, skeletal weights, attachment forces on held nodes, contact surfaces, controller and render bindings stay unchanged. The projection does not write simulated positions or velocities. All consumers still use the same accepted displacement measured from the original bone blend.

Two parallel passes start afresh from that blend each substep. For a tetrahedron with signed volume ratio $J$, let $g_i$ be its gradient with respect to corner $i$, $d_i$ its support depth and $m_i$ its lumped mass. Use compliance $c_i=d_i^2/m_i$ at free corners and zero at held ones. For deficit $e=\max(0,0.5-J)$ the local linear correction is

$$\Delta_i=\frac{e c_i g_i}{\sum_k c_k\lVert g_k\rVert^2}.$$

This minimises the mass-weighted squared change in relative shear for one linearised constraint. Ignore degenerate gradients. At each node sum $e\Delta_i$ over its incident cells and divide by the larger of 0.5 and the total deficit. This fades in the response continuously. Limit total adjustment from the original binding to a quarter of the shear crossover length, $0.07d_i$. The half-volume onset and the two-pass budget are estimates. Neither is an enforcement threshold. Folds can remain in the reference, especially around embedded bone points.

The first pass writes the buffer slot later used for contact normals. The second writes the slot reserved for the standalone oscillator's current binding velocity, which the coupled path does not consume. No extra storage binding, node allocation, CPU transfer or work proportional to the number of rendered layers is required. This adds two dispatches per coupled substep. Phone cost is unmeasured.

### Controller and attachment checks

Run `node scripts/tissue-gpu-check.mjs --live-star` with Chromium WebGPU. Each 1/30 s frame advances the production motor through eight 240 Hz ticks. The committed links, shoulder frames, recruitment, tetrahedra and lattice are the same GPU passes as the actor. Only the test maps buffers for measurements. The short run samples 22 times between ticks 72 and 1,448. Two half frames on the second return exercise a change of cadence. Add `--compression` to trace the cells with the smallest bulk and displayed volumes. Each trace follows the same four corners through the previous state, plain bone binding, bulk solve and final wave correction. The counters report how many cells are below half volume in each of the last two stages.

- Arm displacement is the largest Euclidean difference from the bone-bound position of a volume node classified as upper arm or forearm. The bone column is the maximum over firm nodes throughout the body.
- The corner check compares 1,017 lattice corners on each side with each corner's own weighted bone binding. Read this before skin clearance and cell repair. The check does not measure the final ray intersection. The live test fails at 35 mm arm displacement, 2 mm firm attachment slip, 20 mm 95th percentile or 30 mm maximum corner displacement. The solver must also report zero refused predictions, a minimum sampled volume ratio of at least 0.299 and total volume within 5% of rest. These engineering limits guard against regressions. Passing them does not establish anatomical accuracy.

### Star stretch measurements on SwiftShader

The following measurements are for the earlier build `07bd92c01`. There were two independent errors. First, the bulk predictor transported absolute positions again at each step, allowing drift from the moving bone. Second, interpolating absolute positions of nearby tetrahedra imposed their bone weights on the muscle lattice. A corner at a fold could follow a different part of the body. Now each corner starts with its own skeletal binding and adds only the interpolated displacement of its neighbours in world axes, scaled once. Both sides use independent bone weights.

These maxima in millimetres cover the same seven samples, 0.30–2.03 s. The comparisons isolate the two changes in development builds. They are not measurements taken from the original screenshots.

| Measurement | Before | After |
|---|---:|---:|
| Firm attachment slip anywhere in the volume | 43.48 | 0.86 |
| Right arm volume displacement | 94.38 | 24.38 |
| Left arm volume displacement | 50.99 | 18.55 |
| Right arm corner displacement after fixing transport | 80.88 | 21.64 |
| Left arm corner displacement after fixing transport | 92.40 | 21.08 |

The smallest sampled signed volume ratio was 0.153. Total volume was 99.74–100.98% of rest. Severe local compression remains possible even without a sampled inversion. The test measures the onset of the movement. Add `--extended` for continuous integration through ticks 9,428, 10,772 and 12,332. The extended test targets the observed simulation times. Controller state and frame cadence may differ from the phone session.

The [extended measurements](captures/07bd92c01/star.csv) on build `07bd92c01` cover 59 observations through tick 12,332 without a restart. Peak firm attachment slip reached 1.25 mm. Peak arm corner displacements stayed within the maxima measured over the first seven samples. At the three reported times the readings were as follows.

| Tick | Seconds | Right corner peak (mm) | Left corner peak (mm) | Minimum signed volume ratio |
|---:|---:|---:|---:|---:|
| 9,428 | 39.28 | 7.82 | 4.76 | 0.497 |
| 10,772 | 44.88 | 7.57 | 6.40 | 0.570 |
| 12,332 | 51.38 | 7.77 | 6.01 | 0.520 |

No sampled cell inverted. The minimum local ratio at tick 10,808 was **0.083**, while total volume was 99.55% of rest. This motivated tracing individual cells before changing tissue softness. The [phone-sized captures](holosuite.md#what-the-webgpu-checks-show) are from a separate render check early in the cycle.

The separate `--shared` diagnostic uses prescribed reference rotations, a 1.12 scale actor, 25% uniform muscle loading and 3% surface shortening. It includes a stationary start, a half-second arm raise, a hold, three quick reversals, pause and reset. It cannot certify controller stability. With the new compression energy and adaptive predictor it also samples every frame of the first rapid descent and ascent. The minimum sampled volume fraction was 0.208, peak firm-node displacement was 6.92 mm and there were no refused predictions. The synthetic test requires a minimum of 0.20, less than 15 mm of firm-node slip, less than 60 mm of arm displacement, total volume within 5% of rest and zero refused predictions.

### Compression and the shoulder blade

Source `e280b7ff2`. Run `node scripts/tissue-gpu-check.mjs --live-star --compression --extended`. The [motion and attachment readings](captures/e280b7ff2/star.csv) sample 60 times through tick 12,332. The [compression trace](captures/e280b7ff2/compression.csv) identifies the worst cells at each observation. The controller, posture and voluntary drive were unchanged. This test reads the simulation buffers, without rendering or restarting the actor.

| Tick | Previous minimum J | New minimum J | Previous firm slip (mm) | New firm slip (mm) |
|---:|---:|---:|---:|---:|
| 728 | 0.107 | 0.320 | 1.25 | 1.40 |
| 736 | 0.075 | 0.320 | 1.28 | 1.51 |
| 9,428 | 0.497 | 0.512 | 0.16 | 0.19 |
| 10,772 | 0.570 | 0.647 | 0.19 | 0.19 |
| 10,808 | 0.083 | 0.320 | 1.10 | 1.40 |
| 12,332 | 0.520 | 0.542 | 0.19 | 0.20 |

Tick 736 is an extra sample. Its previous values come from a separate first-cycle run. The other rows use the previous 59-sample series. The change trades some firm-node slip for less local collapse. Peak absolute velocity component of the sampled mass nodes was 1.39 m/s in both series. Across all 60 observations no sampled cell was inverted and the cumulative refused count stayed at zero. Minimum displayed volume ratio was 0.300. Total volume ranged from 99.56% to 101.05% of rest. Whole-body volume alone would have missed the problem.

At tick 736 the four corners of right shoulder cell 12219 would give a negative signed volume ratio of −0.118 if they exactly followed their bindings. Three nodes (2542, 2433, 2473) are held by the chest and one (2619) by the scapula. Each has nominal attachment stiffness 40,000 N/m. The SDF volume builder groups both bones with the trunk, leaving tetrahedra across the moving interface. A local guard can prevent inversion while leaving excessive compression and attachment strain. The next anatomical issue is relative sliding between scapula and rib cage, with contact and tissue mass preserved. Tissue corrections here do not feed a reaction back into the articulated motor.

Separate Chromium checks rendered the [raised arms](captures/e280b7ff2/muscle-raised.png) at tick 340 and [return](captures/e280b7ff2/muscle-lowered.png) at tick 699. They used the production build at 390 × 844 with `scripts/holosuite-check.mjs --fibres --raise`. Both elbows fit. The raised view crops fingers at the edges. The facial bundles are simplified, and the hands lack full muscle coverage. These frames cannot verify the later pictures or phone performance.

### Scapula against the ribs

Source `af65788be`. Checking the muscle lattice alone missed a mechanical error. During Star stretch, at tick 736 the right shoulder blade went **2.61 mm into the rib SDF** and the left went 2.48 mm into it. The tissue solver had to reconcile all four attachments of some tetrahedra while their bones overlapped.

- `node scripts/layers/scapular-contact.mjs` derives two contact constraints per side from `ana-body-bones.bin` and the two joint pivots in `bone-rig.json`. Each blade uses 55,762 linearly interpolated SDF zero crossings. The blade mirrors, while the chest uses its full asymmetric field. The estimated clearance margin is one blade voxel (1 mm). Rebuild the controller after rebaking. The fitted rows are stored in `muscle-body/scapular-contact.json` with the other derived mechanical data.
- For the current pair of parallel hinge axes the relative surface clearance depends on clavicle elevation $e$ and scapular upward rotation $u$. A scan from −8° to 31° finds the minimum elevation on each sampled slice. Two linear inequalities approximate this boundary. For each row the gap is $g=e+a u-b$ in radians. `tests/scapular-contact.test.js` samples the SDF again at half degrees omitted from the fit.
- `contacts-gpu.js` solves the unilateral row $[1,a]$ against the articulated mass matrix alongside ground and joint contacts. The admissible normal speed at step length $h$ is at least $-\max(0,g)/h$. The interval always contains zero. The impulse cannot power separation or prevent tangential motion along that row. In a compressed initial state it resists further closing and supplies no positional bias. Voluntary torques still require muscle tension.
- Each actor has its own state, mass matrix and eight model words at offsets 7912–7919. The controller needs no per-frame CPU contact calculation. The Rust reference reads the same table. The angular fit assumes Ana's shoulder proportions under uniform scaling. Refit after changing rib shape, axes or relative pivot locations. The model still lacks independent protraction and posterior tilt. Unilateral contact alone cannot keep a raised blade close to the ribs.

The [94 paired observations](captures/af65788be/scapula.csv) cover every eighth tick from 8 to 752 in two continuous WebGPU runs. Columns prefixed `previous_` use `888dd1ee5`. Run `node scripts/tissue-gpu-check.mjs --live-star --scapula` to check the current controller alone. The diagnostic transforms each SDF sample using the real shoulder and chest palette matrices. It does not infer distance from the two angular constraints. Positive distances saturate at the 4.5 mm rib field band.

| Measurement | Right before | Right after | Left before | Left after |
|---|---:|---:|---:|---:|
| Frames with negative distance | 22 | 0 | 21 | 0 |
| Minimum sampled distance (mm) | −2.606 | 0.991 | −2.485 | 1.103 |
| Peak clavicle elevation (°) | 13.05 | 12.25 | 13.04 | 12.32 |
| Peak blade upward rotation (°) | 10.30 | 10.22 | 10.30 | 10.21 |

`node scripts/ana-motor-webgpu.mjs --stops` runs eight independent WebGPU shoulder trials with varied boot loads before the 106 wrist, hand and neck trials. At contact the largest residual was below 3 × 10⁻⁹ rad. The maximum disagreement between integrated angle and velocity times step was below 6 × 10⁻⁹ rad for those shoulder trials. The Rust test also checks the response of the trunk. No tissue mass, tetrahedron, grip policy or controller weight changed.

The [extended tissue run](captures/af65788be/star.csv) adds tick 120 to the previous series. All 61 observations through 51.38 s met the existing thresholds. No sampled inversion, bone overlap or refused prediction occurred. Peak firm attachment slip fell from 1.51 to 0.84 mm. At tick 736 the worst displayed volume ratio rose from 0.320 to 0.777, and at 10,808 it rose from 0.320 to 0.776. At ticks 9,428, 10,772 and 12,332 the ratios were 0.725, 0.665 and 0.686. This is a local improvement on the return. The minimum over the entire series was still only **0.301** on the raise. The peak sampled absolute velocity component changed from 1.39 to 1.32 m/s. Maximum arm corner displacements changed from 21.63 to 21.77 mm right and 20.35 to 20.60 mm left.

The production build at 390 × 844 shows the [raise at tick 336](captures/af65788be/muscle-raised.png) and [return at tick 696](captures/af65788be/muscle-lowered.png). The wide view still crops fingertips. These are software WebGPU checks. They do not establish phone performance or anatomical validity across all motion.

Two older CPU exercise checks in `tests/ana-stretch.test.js` fail on both builds. Chair at level 4 and seed 304000 earns credit where the test expects zero. The seed 38 circuit falls during Walk at tick 8,632 before and tick 8,752 after. The joint-count check now covers the 56 hand, forearm and girdle axes and verifies clearance on both sides during the continuous flow. No training was run.

### One layer rig per actor

After validation, the motor copies all 60 solved link records from the GPU report into persistent storage indexed by actor slot. Each record contains origin, rotation rows, angular velocity and linear velocity. A batch can change order, and drawing can overlap the next solve without using an uncommitted result. The first frame and restart use the seeded pose until a step commits.

`src/engine/ana/figure-gpu.js` reads that snapshot and writes the primary skinning matrices and the four measured shoulder frames in one workgroup before layer expansion. Slots 0–109 include the two independent hands, thumb and knuckle frames and distributed arm twist. Slots 253–255 hold the elbow midpoints and belt. The intervening skin slots are untouched. These transforms place the derived surfaces and clothing. They never change the physical links or command a joint.

`node scripts/ana-figure-webgpu.mjs --live` checks 60 dance and push poses at two display scales against the garment and hand reference. On Chromium SwiftShader the largest absolute matrix component difference was 6.57 × 10⁻⁷. The live check compares all link origins and rotations with the published state of two actors across reordered and pending steps and rejects a pre-restart pose. This checks agreement with the reference. Anatomical accuracy requires separate validation.

`src/engine/characters/layer-rig-gpu.js` reads the 110 primary frames in the existing figure buffer. A 64-thread workgroup expands them to 168 frames, including 24 vertebrae, 23 discs, the neck and five paired transforms (clavicle, scapula, ulna, radius and patella). A change of rest proportions rebuilds the disc weights and joint centres. The live actor supplies the measured shoulder frames. The clavicle carries the acromioclavicular centre before the scapula turns. Pose files without measured shoulders still use the reference fallback for those four matrices.

The workgroup builds derived poses in reference metres before applying body size. Previously the reference extracted rotations from a scaled matrix and emitted unit-length bases for some derived bones. That lost the body's scale. The reference now normalizes and restores size too. The surface solver reads the normalized GPU buffer. The internal tissue and bone passes read the world buffer. `bone-placement.js` mirrors the stored right-side fields and writes the 90 bone and cartilage draw records. Explode only changes those display records. The settled pose, volume, swing and muscle paths remain untouched.

The head bake counts down from C1 to C7. The body counts up from L5, so these fields use `v:24` through `v:18`. The head pass reads the same world frames before shadow and colour rendering. The mandible composes the head frame with the jaw rows already in the face uniform. Only a change of separation uploads inspection paths. The head and torso use the same rotation about each posed field centre.

The physical head link now pivots at the mean of six rest disc centres between T1 and C2. The prior base-of-neck pivot concentrated 93.5% of a height-matched bend at T1/C7. The shared rig estimates the C1/C2 pivot from the two field centres in the head bake. C1 follows the skull. C1/C2 takes half the relative axial twist. Six equal-compliance steps below C2 share the remaining rotation and translation needed to meet the physical pivot. The solver still has one three-axis neck. There are no independent cervical muscle solves, facet constraints or skull-on-atlas nod in this approximation.

After changing the head skin, skull or body bones, run `node scripts/layers/cervical.mjs` and rebuild the unified controller with `bash scripts/build-ana-controller.sh`. After a pivot change run `node scripts/garments/mesh-file.mjs` to refresh the wardrobe cache for that controller. The fitter searches sampled zero crossings in the published SDF bricks near anatomical estimates. It projects both sides separately, fits paired skull and T1 insertions about the cervical midline, and rejects a bilateral residual above 1.5 mm or a drift over 3 mm from the paired seed. The manubrial origins follow the sternum. A lower neck guide estimated from the skin lies 18% of the way inward toward the pivot. These are fitted routes for force generation. The guide and muscle footprints need anatomical validation. Run `node scripts/layers/cervical.mjs --check` to detect stale data.

With the reference pose and ±45° axial turns the two transforms at the C1/C2 pivot agreed within 0.001 mm. The maximum distance between the two images of a lower cervical disc centre dropped from 2.36 and 2.53 mm to 0.41 and 0.40 mm respectively. At 30° forward bend the gap fell from 4.30 to 0.37 mm. For a compound turn of [22,20,25] degrees it fell from 5.02 to 0.60 mm in the offline poser. This measures joint registration. Checking clearance between bone surfaces requires a separate test.

`node scripts/layer-rig-gpu-check.mjs --motion` compares both buffers with two simultaneous actors (0.91 and 1.08 scale) and two shoulder input formats. It adds regular samples and the worst frame from three 180-frame task replays at 60 Hz to 12 static poses, for 132 actor/pose combinations in total. It checks 168 matrices, 90 SDF records including mirrored fingers, rib expansion, separation and reassembly, and 11 head records including a changing jaw, the skull, seven neck bones, skin and the seam lookup. These tolerances measure implementation agreement. They do not measure anatomical accuracy.

The maximum lower cervical discrepancy in these three-second reference runs was 0.04 mm during Dance, 0.76 mm during Dance with a shove, and 1.06 mm after a shove from standing. The former pivot gave 1.23, 6.60 and 6.71 mm. Each shove uses size 24 along [-1, 0.5] at frame 30. C1/C2 stayed within 0.001 mm. On SwiftShader the largest component difference from the CPU placement code was 1.20e-6 across matrices, 9.54e-7 across skeletal records and 7.16e-7 across head records. See [neck impacts](ana-momentum.md#neck-impacts) for the separate six-second unified WebGPU trials.

On advancing frames the lattice pass normalizes its rows into the actor's own solver buffer and supplies body scale for contact. Every internal substep consumes those rows directly. WebGPU keeps the previous rows and transforms them together with the nodes when the whole volume turns. Warmup still uses host interpolation from the rest pose. A paused view can use its own presentation pose without changing solver history.

The latissimus and its tendon have their own corners on each side. `broad-back.js` fits the rest sheet, trunk weights and rib profile once. `broad-back-gpu.js` computes the humeral insertion relative to the chest, stretch and clearance over the moving scapula. It writes a weighted target per affected corner before lattice placement. It clears the correction when the arm hangs again. This is an estimate for the shape of the field, with no force applied to a link.

### One surface for skin and muscle clearance

The signed distance functions in `skin-shapes.js` remain the modeling input. On first use and after a shape edit, `surfaceBinding()` in `suit-body.js` compiles the existing rest field and its attachment rules. The actor owns a separate set of WebGPU buffers. Before the first mechanical step, on restart, and for offline checks, `poseSuit()` can still produce a field on the host.

On a committed step, `surface-gpu.js` reads the normalized figure matrices and both measured shoulder frames. Its four compute dispatches do the following.

1. Carry the sweeps, cones, ellipsoids and local surface relief. The scapula, collar and upper arm contribute separately to the shoulder contour.
2. Integrate 21 section frames on each of the spine, both knees and both elbows. Midpoint integration and endpoint correction keep the curve attached to both bones. The section width estimates local volume compensation.
3. Reduce 582 bounding samples over those five regions. Include baked fingers and toes in the bounds even when the field uses a separate detailed brick for the extremity.
4. Finish the whole-body bounds and the two head and chest transforms. Copy the result to each requested GPU consumer with its own visibility mask. Both muscle clearance and the outside surface receive the current breath. The old join call put a constant true in the breath argument and ignored the value passed after it.

For the current body this replaces a host upload of 24,064 bytes for muscle clearance and 24,160 bytes for each drawn outer field with one 32-byte control block per frame that needs any of these fields. Rest data, transfer inside GPU memory, other shader controls and the existing physics report are separate. There is no measured device speedup. The posed field still uses a geometric approximation for tissue folds. It imposes no joint torque or prescribed limb motion.

`node scripts/ana-figure-webgpu.mjs --live` checks the field against the host calculation for 60 motion samples and 16 additional poses including a changed body shape. In Chromium SwiftShader the peak regional bounding coordinate difference was 0.00428 mm and the peak centreline coordinate difference was 0.00126 mm. The skin and muscle copies agree exactly apart from the mask. Use `scripts/holosuite-check.mjs` with `--dressed` or `--tissue` on a production build to detect host uploads after startup.

### Transfer accounting

The original corner upload was 490,496 bytes and the original readback was 79,440 bytes per internal solve. Direct solver binding and GPU back glide reduced the lattice inputs to 8,096 bytes. Sharing the expanded world buffer removes 8,064 of those bytes. The remaining 32 bytes are one control block and two breath inputs. The live figure pass also replaces host writes of 113 matrices and a 208-byte shoulder packet, saving 5,632 bytes of host uploads per posed frame. It copies 4,320 bytes within GPU memory per actor commit and again on placement. Bone placement takes a 16-byte control block in place of 7,200 bytes of draw records. Changing the separation amount also sends the inspection rotations. These figures exclude rest data, startup and unrelated passes. No phone speedup has been measured.

In Chromium SwiftShader, `scripts/tissue-gpu-check.mjs --lattice` checks actors at 1.06 and 0.93 of reference size. It snapshots the reusable test rig separately for each pose. The maximum component error against CPU binding of the same GPU displacements was 0.596 µm over 24,172 bilateral muscle corners per actor. Each unilateral raise must engage the corresponding correction, leave the opposite side alone, and release on return to rest. The check also covers a twisted trunk, breathing, cold start, a bad displacement and recovery, paused projection, and consecutive whole-body transforms of just one actor. This measures transfer accuracy separately from the solver discrepancies above.

The host still reads the display report and reconstructs a parallel reference pose for fitting, culling and inspection. Face and hair inputs also involve the CPU. The shared displacement field does not return forces to the articulated model. The physical mass of the tissue is already included in the links. Before adding reaction impulses, split the mass budget and verify linear and angular momentum.

```sh
node --test --test-isolation=none tests/tissue-drive.test.js tests/tissue.test.js tests/soft-body.test.js
node scripts/ana-motor-webgpu.mjs --tissue
node scripts/ana-figure-webgpu.mjs --live
node scripts/layer-rig-gpu-check.mjs --motion
node scripts/tissue-gpu-check.mjs --start
node scripts/tissue-gpu-check.mjs --lattice
node scripts/tissue-gpu-check.mjs --shared
node scripts/tissue-gpu-check.mjs --live-star
node scripts/tissue-gpu-check.mjs
node scripts/swing-gpu-check.mjs
```

### Attachment convergence on the candidate

The reference check now measures the peak distance to the moving attachment target for each of 1,446 constrained nodes. These include sliding attachments and the cut caps. The last column restricts the maximum to bone nodes with firmness at least 0.99 and no directional correction. All distances are millimetres. Each prescribed pose lasts 120 frames including 60 at rest in the final pose.

| Pose | Solver rounds | Peak | 95th percentile | Nodes over 10 mm | Firm peak |
|---|---:|---:|---:|---:|---:|
| Deep knee bend | 2 | 83.5 | 46.19 | 372 | 82.58 |
| Deep knee bend | 6 | 46.4 | 3.61 | 28 | 46.41 |
| Deep knee bend | 12 | 24.3 | 2.19 | 13 | 24.05 |
| Knees together | 2 | 89.0 | 47.43 | 367 | 88.96 |
| Knees together | 6 | 33.6 | 3.06 | 25 | 31.00 |

All seven two-round runs and these higher-round repeats had zero inverted cells, checked by exact count. At twelve rounds the worst node in the deep bend was 4514 on the femur, but a firmly attached shin node still missed by 24 mm. At six rounds the worst firm node was 4809 on the left shin. Check the joint clearance, contact constraints and the local convergence of the volume solve there. A higher fixed iteration count alone has not resolved the problem. These are CPU reference measurements on the staged volume.

```sh
POSE='knee bend$|pressed' node scripts/layers/volume-check.mjs /tmp/ana-derived/volume.bin scripts/layers/ana-poses.json 6
POSE='knee bend$' node scripts/layers/volume-check.mjs /tmp/ana-derived/volume.bin scripts/layers/ana-poses.json 12
```

## Rebuild and verify

From `lucidleangoose`, use Node 24, Python 3.12 with NumPy, SciPy, scikit-image, trimesh, pymeshlab and tetgen, and a C compiler. Use a new output folder. The generator writes only to the output and temporary folders.

```sh
python3 scripts/layers/derive-ana.py /tmp/ana-derived
node scripts/layers/volume-check.mjs /tmp/ana-derived/volume.bin scripts/layers/ana-poses.json 2
python3 scripts/sdf-body/hand-surface.py --check
```

Add `--organs` to the first command for the experimental organ fit. Check the output before installing any files. The reviewed skin, arms and feet correspond to `public/characters/ana-{skin,arms,feet}.bin`. Record the matching `derived.json` as `scripts/layers/ana-derived.json`. The stored volume hash identifies the candidate only. After a change in shared shape numbers also regenerate the garment caches with `node scripts/sdf-body/cage.mjs 34 suit` and `node scripts/sdf-body/cage.mjs 34 underwear`. Garment clearance is measured after sampling the geometry. The skin bake takes no clothes or face mesh.

```sh
node --test --test-isolation=none tests/ana-derived.test.js tests/clothes-mesh.test.js tests/hand-tissue.test.js tests/neck-join.test.js tests/suit-body.test.js
SHIPPED=1 npm run build -- --outDir /tmp/ana-web
node scripts/ana-hand-webgpu.mjs /tmp/ana-web /tmp/ana-hands hands --both
node scripts/ana-hand-webgpu.mjs /tmp/ana-web /tmp/ana-neck star --neck --active
```

## WebGPU checks

Chromium with SwiftShader. The captures below cover the back of each hand in Relax and Fist at reduced render resolution. The script froze the live state at ticks 120 and 240 and checked the links after each camera change. This was a development build before the refreshed cache stamps. These captures do not cover palm-side contact, phone hardware or speed. A wrist prominence and incomplete fist closure are still visible. The [rear neck check](field-check/neck.png) shows the analytic head with hair hidden. A hairline colour seam remains.

| Exercise | Right | Left |
|---|---|---|
| Relax | ![Right hand relaxed](field-check/hands-rest-right.png) | ![Left hand relaxed](field-check/hands-rest-left.png) |
| Fist | ![Right fist](field-check/hands-fist-right.png) | ![Left fist](field-check/hands-fist-left.png) |

Four transverse sections between 110 and 125 mm below each wrist now resolve four fingers. At 110 mm the previous straight field had only two connected groups. The new extracted arm has 7,673 vertices per side. The sampled absolute distance to the right field was 0.041 mm at the 95th percentile and 0.176 mm maximum after fitting the hypothenar pad over the pisiform. This measures extraction accuracy alone.

### What the Holosuite Tets layer measures

Holosuite draws exposed faces of the live tetrahedra. Each triangle shows the signed edge strain with greatest magnitude after articulation. Blue is near rest, mint is stretch and amber is compression. Colour saturates at 20%. It includes the effect of joint motion. Use the signed cell volumes in the solver tests to diagnose inversion.

The original [volume generator](../../scripts/layers/volume.py) intersects the skin field with cut planes in [Ana's build job](../../scripts/layers/ana-job.json). It cuts the neck at 1.47 m and the wrists at 0.885 m beyond 0.17 m to either side. The 22 mm nominal spacing can exceed the width of a finger. The face has a separate tetrahedral interpolation cage for the head distance field, described in [Body SDF](body-sdf.md). That cage supplies no elastic mass or strain. The visible cervical bones and skull are rigid fields. The finer tissue volumes below join the three cuts.

#### Neck, face and scalp

[head-volume.py](../../scripts/layers/head-volume.py) samples the same analytic head and trunk SDF on a 2 mm grid. It remeshes the outer surface and uses the signed bone fields to recover clearance lost during sampling. A second surface closes the foramina of the cranium to exclude the vault. This inner envelope is approximate. It reserves about 4.7 mm of scalp in the source grid where the two surfaces approach. The refined tissue contains 19,592 tetrahedra and 5,619 nodes, occupying 2.484 L at rest. The skull remains rigid. The jaw and spine have separate attachments, but there are no separate cavities for those bones, the airway or the mouth.

The 33 vertices of the trunk cap supply the same four bone weights and live displacement on the GPU. Holosuite leaves out the internal triangles and shares the 19 rim indices. The display shows exterior strain. It cannot show the depth of an attachment or prove that all the underlying structures clear one another.

[head-volume.js](../../src/engine/ana/head-volume.js) solves in the head frame. It pins the inside to the cranium and gives the outer surface spring targets from the jaw, the seven cervical transforms and relative movement of nearby facial landmarks. Four sweeps over independent groups of vertices minimise a rotation-invariant energy with a penalty for volume change and a steeper penalty near collapse. A line search limits changes in signed volume. This limits individual updates and cannot guarantee a valid initial deformation in an arbitrary pose.

The Tets layer loads this volume on demand. The solve is quasistatic. It follows the motor and face inputs and adds no inertia or forces to them. Its boundary positions drive this inspection only. The detailed Skin view still samples the head field with its own interpolation cage. The two surfaces can differ, especially at the eyes and lips. The facial inputs still include host work.

**Checks.** At rest the minimum clearance at sampled corners, edge midpoints and triangle centres was 0.77 mm against the nine rigid fields. On Chromium SwiftShader the 17 controlled trials included turns to ±55°, nods to ±30°, tilts to 30°, jaw opening, cheek movement, repetition and scale factors 0.86 and 1.14. No inverted cells were found. Total volume ranged from 94.27% to 103.70% of rest. The maximum error at the neck join was below 0.001 mm. Individual cells ranged from 13% to 211% of rest volume. Large local deformation still needs attention.

Rebuild with the same Python libraries as the hands, plus Node and GCC. Run from `lucidleangoose` after rebuilding the trunk volume, skull fields or facial landmarks.

```sh
python3 scripts/layers/head-volume.py public/characters/ana-head-volume.bin
node --test --test-isolation=none tests/head-volume.test.js tests/hand-volume.test.js
node scripts/head-volume-check.mjs
SHIPPED=1 npm run build:holosuite -- --outDir /tmp/ana-hsuite
node scripts/holosuite-check.mjs /tmp/ana-hsuite /tmp/ana-check --tets --head
node scripts/tissue-gpu-check.mjs --live-box --head
```

The Holosuite check reads posed world coordinates from the production GPU buffer during Expression. The longer Shadowbox check keeps the face at rest while the motor, torso tissue and neck move. Its arm and scapula checks remain independent of the head checks.

The production build at 390 × 844 in Chromium SwiftShader had zero inverted head and neck cells at ticks 0, 4 and 8. Total volume was 100.52–100.56% of rest. These early frames show continuity at the base of the neck. Small patches of bone break through the coarser torso and foot surfaces, notably at the sternum and shoulder. The Tets display leaves them visible for diagnosis.

| Expression, tick 4 | Whole body, tick 8 |
|---|---|
| ![Tissue surface across the face, scalp and neck](field-check/tets-face-step.png) | ![Joined tissue boundary with finer cells at both hands and the head](field-check/tets-neck.png) |

[Shadowbox measurements](field-check/box-neck.csv) at 240 ticks per second used the same source as `7af9a03cb` on Chromium SwiftShader with `--live-box --head`. All 20 sampled head volumes were within 0.45% of rest, with zero inverted cells. Minimum cell volume ratios were 0.7770 at tick 1972 and 0.8554 at tick 2572. These measurements isolate neck motion with the expression held neutral. The replay still failed the arm checks. Free arm tissue crossed 35 mm in 11 samples. The muscle corner checks failed on the right in 16 and left in 10. Peak corner distances at the two reported ticks were 31.63 and 32.97 mm on the right, 30.30 and 26.69 mm on the left.

#### Hands and wrists

[hand-volume.py](../../scripts/layers/hand-volume.py) fills the same SDF-derived hand surfaces used by Skin. It mirrors the straight hand once and preserves each forearm's own cap triangles. There are 26,487 cells on the right and 26,515 on the left, with median sampled edges of 3.83 and 3.84 mm. The two interior caps are omitted from the drawing. The transition triangles reuse the forearm node indices. The remaining surface points read the same live vertex positions, six link weights and forearm displacement as Skin.

[hand-volume.js](../../src/engine/ana/hand-volume.js) solves the hand tissue on WebGPU before skeletal articulation. Each hand has 13 intrinsic activation channels driving 19 muscle heads. The other 22 channels drive forearm muscles. [palm-material.js](../../src/engine/ana/palm-material.js) uses the same spindle axes, radii and motor indices as the displayed palm. During preparation, the GPU samples each cell at four symmetric points, each 1/√5 of the way from the centroid to a corner. Each point belongs to the covering spindle with the smallest normalised radius, or stays passive if uncovered.

Each evaluation reads the committed actor's GPU activation buffer. For fibre direction **f** and displacement gradient ∇u, the stretch is λ = |(I + ∇u)**f**|. Each occupied sample contributes tensile energy (V/4) a P max(0, λ − 0.7)² / 0.6, with rest cell volume V, activation a and estimated peak stress P = 150 kPa. The fibre stops pulling below 70% length. This replaces the two broad palm bulges in the local surface pass. Knuckle, long tendon, pressure and inertial targets remain coupled through area-weighted boundary springs. The solver uses two sweeps, small-strain passive elasticity with estimated shear modulus 3.5 kPa and Poisson ratio 0.4, and a signed-volume limiter. Graph colouring separates simultaneous vertex updates. The cofactor transports normals.

This is a quasistatic correction to a hand envelope that includes the space occupied by bones. Each palm link shares its existing mass with a [passive pad coordinate](ana-momentum.md#palm-inertia) which reacts against the skeleton. The fine cells have no additional mass and do not return their full stress through the wrist. The wrist shares positions with the forearm and fixes relative correction to zero. Interior nodes are solved in material coordinates. The volume bound applies there and does not guarantee non-inversion after finger articulation.

The bone field generator previously used joint-end normals to round long, sparsely sampled phalanges. The ring and little finger shafts extended about 3.2 and 3.0 mm outside the straight hand field. The hand bake now limits rounding displacement to half a grid cell, reserves an estimated 0.75 mm at each articulating surface and leaves the frame centres and segment lengths unchanged. The heel of the outer palm pad extends over the pisiform. This fit does not introduce a cartilage simulation.

##### Hand fit comparison

The same Holosuite mobile viewport and Star stretch ticks on Chromium SwiftShader. Both columns use the fine volumes. The first uses the original rigid fields and palm pad. The second uses the revised bone fit and SDF pad. The protruding finger bone surfaces disappear at these two instants. These early frames do not test the full range of motion.

| Hand | Initial volume | After fitting |
|---|---|---|
| Right, tick 8 | ![Right hand before fitting](field-check/tets-right-before.png) | ![Right hand after fitting](field-check/tets-right-fit.png) |
| Left, tick 12 | ![Left hand before fitting](field-check/tets-left-before.png) | ![Left hand after fitting](field-check/tets-left-fit.png) |

##### Checks on the shipped caches

- Every resting cell had positive volume. The combined boundary was closed. Sampling triangle corners, edge midpoints and face centres against the rigid hand fields gave minimum clearance 0.497 mm on both sides.
- The 32 sampled wrist and digit interfaces had resting gaps of 0.1 to 1.7 mm. The 12 archived poses still showed overlap at the right wrist (0.3 mm), index and middle knuckles (1.5 and 1.0 mm) and thumb MCP (1.1 mm). Worst overlap fell from 2.7 to 1.5 mm in this set. These archived poses are separate from live WebGPU trials.

Run `node scripts/hand-volume-check.mjs` to reproduce the Chromium SwiftShader checks.

* At 35% activation, driving each channel separately shortened all 38 targeted heads by 1.96–5.66% averaged over their samples. The peak surface changes across the 26 trials ranged from 0.012 to 0.538 mm. The opposite hand and the wrist seam had zero relative displacement. Unloading returned the tissue to rest.
* Pressure and surface targets alone moved the material by up to 1.63 mm right and 1.59 mm left. With every signal at full effort as well, peak displacements reached 3.80 and 2.81 mm. Extreme cell volume ratios approached both numerical limits (0.32 and 1.70). This stress test does not establish physiological volume conservation.

Run `node scripts/hand-volume-check.mjs --cycle` for the paired test. The WebGPU motor runs 120 ticks per gesture. At each hold, evaluate the same sample twice with the same joint state, tendon targets, pressure and inertia. Only the second evaluation includes active stress in the palm. The table shows the peak difference on the surface before articulation. Wrist angles compare the radius and palm axes. Pad gaps measure the thumb against the index and middle finger capsules, with negative gaps indicating overlap.

| Gesture | Surface R / L (mm) | Wrist R / L (°) | Pad gap R / L (mm) |
|---|---|---|---|
| Rest | 0.164 / 0.138 | 6.65 / 6.64 | 26.20 / 26.12 |
| Fist | 0.518 / 0.334 | 18.86 / 18.86 | -0.18 / -0.18 |
| Open | 0.225 / 0.284 | 4.17 / 4.17 | 35.12 / 35.12 |
| Rest again | 0.164 / 0.135 | 6.35 / 6.36 | 26.61 / 26.60 |

The coupled palm with shear stiffness alone changed total volume by +1.538% right and +1.553% left in Fist. Including compression reduced this to +0.969% and +0.974%. The previous fixed-mass hand with a visual spring measured +0.773% and +0.781%, so some extra expansion remains. Eight cells per hand had a volume ratio below 0.34 or above 1.68, about 0.0015% and 0.0004% of the respective hand volumes at rest. A blue or red activation overlay cannot establish the amount of muscle shortening. Run `node scripts/holosuite-check.mjs dist/holosuite /tmp/ana-palm --tets --hands --activation` to compare the activation inputs of the overlay and tissue solver on the same frames.

##### Activation over the hand volumes

At ticks 4 and 8 all 150 activation values matched exactly between the overlay and the palm solver on Chromium SwiftShader. These are two successive steps in Hands → Rest, with a camera change between them. They show the activation signal over the strain colours. They do not show the later Fist hold.

| [Right hand, tick 4](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=hands&layer=tets&view=right&activation=1) | [Left hand, tick 8](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=hands&layer=tets&view=left&activation=1) |
|---|---|
| ![Right palm and forearm with activation](field-check/palm-activation-right.png) | ![Left palm and forearm with activation](field-check/palm-activation-left.png) |

Rebuild from `lucidleangoose` with NumPy, SciPy, scikit-image, PyMeshLab, trimesh and TetGen installed. Omit `--hands` to regenerate every rigid body field when changing the shared rig.

```sh
node scripts/layers/body-bones.mjs --hands
python3 scripts/sdf-body/hand-surface.py public/characters/ana-arms.bin
python3 scripts/layers/hand-volume.py public/characters/ana-hand-volume.bin
node scripts/garments/mesh-file.mjs
node scripts/garments/start-file.mjs
node --test --test-isolation=none tests/hand-volume.test.js tests/body-bones.test.js
node scripts/layers/bones-check.mjs scripts/layers/ana-poses.json --hands
node scripts/hand-volume-check.mjs
SHIPPED=1 npm run build:holosuite -- --outDir /tmp/ana-hsuite
node scripts/holosuite-check.mjs /tmp/ana-hsuite /tmp/ana-check --tets --hands
```

### Earlier linear standing and rising practice

Historical results below used a separate linear policy. The executable trainer and the Action now use [recurrent training](#training-the-holosuite-ctrnn).

Holosuite, the [walking and support checks](holosuite.md#foot-support-in-motion) and practice now create actors with the same `studioActor` defaults. Both palm pads contribute inertia. The optional thigh degree of freedom starts off. New paired rows record `palmInertia: true`. Compare a candidate and its reference with the same mechanics. The 52707385571 results below predate this coupling.

The practice task has no walking trials. Its leg adjustments are shared bilaterally, with a change of sign on mirrored axes. The underlying controller still has independent legs, but this residual cannot independently load a stance leg and unload the opposite leg. It also has no gait phase or intended direction input. Its scores therefore give little evidence about walking or dancing.

A shared linear Gaussian policy reads 18 values and requests eight bounded effort adjustments every 24 physics ticks. The WebGPU controller filters these requests and allocates muscle recruitment. During the protective phase of a fall the adjustments are disabled. The offline optimiser takes five clipped PPO passes per rollout with a separate linear value estimate. The candidate checkpoint includes both sets of weights. A resumed run starts a new episode.

Read `episodes.jsonl` in actor order (quiet, shove, fall). Every 15 decisions the trainer saves `candidate.json`. For complete 9 s trials, compare **reference** and **candidate** rows with the same seed and id, and use the corresponding `paired-ID.json`. The two replay trials use identical held-out impulses with exploration off. Stable, down, rising and longest are counts of 100 ms samples. The speed field is a sum over those observations. Rows marked `headHz: 240` use the peak summed normal head-to-floor load over every integration step. Older runs sampled a contact list every eight ticks, which can miss short impacts. Never compare across these protocols. A stand after a fall requires ten consecutive stable samples after the hip dropped below 40 cm with more than 10% of body weight supported away from the feet during recovery. Check actual height, support, motion and safety on independent trials before considering a candidate for deployment. The workflow cannot install weights.

The practice-only contact shader accumulates normal impulses for the head against the floor into report word 4095. Each action interval starts a fresh maximum. This uses the same solver forces and requires no extra readback. The screen flags a higher peak head load, a loss of stable samples or stable streak, extra time down, loss of an existing recovery, increased quiet or shove speed beyond 5%, or a failed get-up. A clean pair still requires independent validation.

The [first local comparison](captures/stability-314159/episodes.jsonl) used the final action gate to credit a decision. The [second](captures/stability-314159/interval.jsonl) credited decisions that were active for any part of their interval. Both used the old contact sampling. Each got 90/90 stable observations in quiet stance and 82/90 in the shove episode, including the six observations before the impulse. The reference had the same counts. Maximum hip heights during recovery were 0.232 m for the reference, 0.254 m for the first trial and 0.234 m for the second. None stood back up. The second recorded 4,993 N against a sampled reference peak of 326 N. Sampling only every eighth step cannot resolve peak safety. The first new every-tick practice run already registered 4,766 N on the falling actor. These are simulated normal loads, with no injury calibration.

The CPU reference also fails `tests/ana-rise.test.js` on the supported seat case. Both the pre-contact-change Wasm and its replacement ended in phase 6 (still down) after 2,400 ticks. The supported seat expectation remains in place.

### Shadowbox under deep elbow flexion

Replay with `node scripts/tissue-gpu-check.mjs --live-box --compression`. This drives the live WebGPU motor, palette, waves, tetrahedra and muscle corners. It follows eight-tick batches, splitting around the requested observations. Results below are SwiftShader measurements before the final render and skin clearance. A matching tick on a phone can have a different display cadence.

Before the change the initial pose was frozen for eight display submissions as the articulated skeleton kept moving. At tick 72 a firm attachment was 427.58 mm adrift. By tick 248 there had been 45 refused steps. Scheduling the complete rest continuation against the first snapshot reduced the tick 72 error to 65.96 mm. A second issue remained. Bone blending can invert cells on the inside of the elbow, and resetting the previous volume correction at each sliding attachment made the solver backtrack the entire step.

The coupled predictor transports the last accepted correction through bone rotation with a 120 ms relaxation time. It allows 32 more indirect projection rounds before global backtracking, aims four percentage points above the volume reserve and permits stretched cells to return to rest. The passive sixth-power shear energy now equals linear shear in force at 32% strain. That threshold is an experimental model parameter. The wave guard gets one further attenuation attempt before discarding a correction. The articulated body receives no pose updates from this solver. Startup now queues more work on the first active frame. Phone frame time remains unmeasured.

[Shadowbox measurements](captures/shadowbox/box.csv) · [Star stretch control](captures/shadowbox/star.csv)

| Tick | Firm attachment max, mm | Right muscle corner max, mm | Left muscle corner max, mm | Minimum volume ratio |
| --- | ---: | ---: | ---: | ---: |
| 72 | 0.78 | 33.29 | 27.24 | 0.302 |
| 1972 | 1.51 | 31.63 | 30.30 | 0.307 |
| 2572 | 0.85 | 32.97 | 26.69 | 0.304 |

All 22 Star samples passed. Shadowbox had zero refused steps through tick 2580. **This earlier version failed the deformation checks.** The [subsequent full run](captures/shadowbox/README.md) passed the 20 sample times. Eleven of twenty samples exceeded 35 mm for free arm tissue. Sixteen right and ten left muscle samples exceeded 30 mm at one or more corners. The 95th percentiles stayed below 20 mm. At 2572 the largest right-arm displacement was node 1162, 48.09 mm from a rest attachment. The bulk correction was 38.15 mm and the wave contribution 1.68 mm in a different direction. Review the fold geometry and the sliding interface against the humerus and forearm before increasing stiffness further.

### Two completed GitHub practice streams

[Actions run 52707385571](https://github.com/danbri/glitchcan-minigam/actions/runs/52707385571) used source `04bf3584d`, before the every-tick head-load instrument. It completed 398 and 432 updates across the two streams, with 16,312 and 17,727 active decisions respectively. [Paired results](captures/stability-52707385571/pairs.csv) include only completed 9 s comparisons with matching pushes and checkpoint update numbers. Each pair evaluates a different checkpoint on one held-out set of impulses. These counts measure the course of learning. A fixed candidate still needs independent evaluation.

| Measure across 137 pairs | Reference | PPO |
| --- | ---: | ---: |
| Quiet stable samples | 12,330 | 12,330 |
| Shove episode stable samples | 7,435 | 7,511 |
| Shove episodes entering recovery | 51 | 50 |
| Mean maximum hip height while rising | 244 mm | 246 mm |
| Sustained stands after a fall | 0 | 0 |

Shove stability improved in 23 pairs, was unchanged in 102 and regressed in 12. The old sampled peak head load in the fall trial increased in 60 pairs. No policy qualified. Two research checkpoints are retained in the same directory for follow-up. Seed 1280 trial 59 went from 77 to 79 stable shove samples and seed 1551 trial 66 went from 73 to 77. These were selected after seeing the results and neither recovered from the floor. They must be assessed from fresh impulses with the new contact measurement. No runtime loads them.

Standing alone was already at the ceiling of the sampled metric. More informative milestones for recovery are sustained off-head support, a stable seat, weight on the feet and clearance of the pelvis. The backward fall needs practice reaching these intermediate states before an upright bonus can differentiate policies.

### Arm support and deep flexion candidate

The source build now resolves passive shear lengths at 451 free arm nodes against the humerus, radius and ulna SDFs. Rebuild the extra array on the existing rest volume with `python3 scripts/layers/arm_support.py /tmp/ana-tissue.bin` from `lucidleangoose`. Compare with `public/characters/ana-tissue.bin`. Regenerate this array after changing the rest volume or bone fields. Topology, mass, skeletal weights and wave distances are unchanged. Exterior muscle sites sample the closest compatible tetrahedron face, edge or vertex by distance in metres. Their skeletal binding still supplies the rest offset.

See the [Shadowbox comparisons and elbow stress test](captures/shadowbox/README.md) for the separate measurements of support alone and the newer GPU predictor. The published Holosuite build has not been updated with this candidate.

### Contact search and setup cost

The WebGPU skin contact pass groups 16 nearby surface nodes in rest space. After each predictor step the GPU recomputes world bounds using the solved positions and each actor's scale. A group is skipped only if the shortest distance to its box exceeds the closest candidate so far, with a rounding margin. Self-contact still uses the rest-space and limb exclusions. Equal distances use actor and node order. This adds two vec4 rows per group, 4,448 bytes per actor for 2,212 surface nodes.

Run `node scripts/tissue-gpu-check.mjs --contact` to check two bodies at rest. The test prints digests of the contact planes and all final node positions for comparing builds on the same backend. On Chromium SwiftShader both digests matched the exhaustive search at `6a40c9ed4` in all three cases. Times are single-step observations including readback, with other work running. They do not predict phone frame rates.

| Second scale | Initial separation | Contacts per body | Exhaustive | Grouped |
| --- | ---: | ---: | ---: | ---: |
| 1.00 | 120 mm | 0 / 0 | 1,446 ms | 735 ms |
| 1.00 | −12 mm | 6 / 7 | 1,931 ms | 369 ms |
| 0.92 | −12 mm | 4 / 4 | 2,098 ms | 423 ms |

The one-time rest binding search also reuses limb distributions and exterior face candidates. Across 12,086 muscle corners on each side, the tetrahedron indices, weights and confidence buffers were byte-identical to the earlier two-pass search. One Node run took 845 ms for both sides, down from 3,834 ms. This is preparation on the CPU. The per-step deformation and contact search run on WebGPU.

### Velocity coverage of the bulk volume

The WebGPU motion field now follows all 4,965 nodes of the trunk and limb volume in original tetrahedral node order. The wave integrator still has 4,114 independent nodes. The other 851 follow the bone binding and the **accepted** compliant displacement from the bulk solve. Previously their positions were available to the renderer but their velocity records were missing from this field.

The SDF-derived rest volume assigns 64.3310 kg by density and volume, including 12.8123 kg at attached nodes. These reference masses are already represented by segment masses. Adding them to the rigid body again would double count them. This diagnostic does not model reaction forces on the skeleton, fit density to each actor or count the separate head and hand detail volumes as new masses.

For each actor, `gpu.motion` exposes its storage buffer, the first vec4 index and the node count. Four consecutive arrays hold world positions with reference kilograms in w, pelvis-relative positions, world velocities and pelvis-relative velocities. Differencing in each frame includes transport and removes rigid motion in the pelvis frame. Restart clears old velocities. `readMotion()` is test readback in the same full-volume order.

Run `node --test tests/tissue-mass.test.js` for the mass partition and `node scripts/swing-gpu-check.mjs` for the GPU comparison, including rigid translation, rotation, slow frames and reset. [Replay checks](captures/shadowbox/README.md) compare the motion field against the accepted bulk positions.


### Tissue loading during a lean

The standing SDF already includes sag under gravity. When a bone rotates, the support implicit in that rest shape rotates with it. Subtract the standing acceleration in its new orientation from world gravity. For a rotation R from the rest pose into the world, the residual is `9.81 (R e_y − e_y)` m/s². Each node takes the weighted sum over its supporting bones. In the coupled WebGPU run only the wave predictor applies this force. The standalone bulk solver needs it when that predictor is absent.

Previously both WebGPU passes and both JavaScript references read row Y of R. That gives the inverse rotation. CPU and GPU agreed while the lateral load was reversed. A stationary body tilted toward +X by 30° now gets a residual of (+4.905, −1.314, 0) m/s². The isolated reference predictor moved the mean torso surface +4.10 mm along X after eight 1/60 s steps, previously −4.10 mm. The corresponding WebGPU measurement at 1.02 scale was +4.18 mm. This measures the wave proposal before volume and contact corrections.

- `node --test tests/tissue-gravity.test.js` checks both signs along X and Z on the SDF volume.
- `node scripts/swing-gpu-check.mjs` checks the sign and angle of the torso response independently of CPU agreement.
- `node scripts/tissue-gpu-check.mjs --cell` checks the acceleration for two differently oriented actors in the same WebGPU dispatch.
- `node scripts/tissue-gpu-check.mjs --live-box --head --compression` also reports chest and abdomen activation and RMS surface movement. The sample regions are anterior trunk nodes within 150 mm of the midline and 0.95 to 1.40 m above the floor in the rest shape, divided at 1.20 m. These are measurement regions only. Bulk is relative to skeletal binding, wave is the accepted change from bulk, and combined is the vector sum before computing RMS.

### Wave response under load

The bulk solve includes a nonlinear restoring force where tissue shears away from its skeletal support. Previously the wave displacement bypassed that resistance and was only checked for cell compression. The GPU now applies the local tangent of that same restoring force to the wave before the cell checks. Let u be the bulk offset divided by the support depth and the crossover strain. In units of the local linear shear stiffness, the added force is proportional to `|u|⁴ u`. Its derivative contributes `k = |u|⁴` across the strain direction and `5k` along it. The wave components are divided by `1 + k` and `1 + 5k` respectively. This leaves an unstretched node unchanged. The test with two actors verifies both components and the relaxed neighbour.

The crossover strain is an estimate shared by predictor mobility, bulk energy and wave response. It was lowered from 0.32 to 0.28 after the corrected gravity exposed a large excursion during the first punch. At tick 248 the peak displacement of a right-arm muscle corner was 32.19 mm with the gravity correction alone, 30.14 mm with incremental resistance and 28.97 mm after the change of strain in a new run. This frame was used for tuning. The test limit stayed at 30 mm.

This remains a local small-signal approximation. It leaves the internal wave history independent of the volume correction. The response does not supply reaction impulses to the skeleton. These limits matter when interpreting a bounce or a fall.

### Continuous-time feedback and curriculum design

Holosuite runs one continuous-time recurrent neural network (CTRNN) for every live motion. [Open Body](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?stance=1) for monitoring. The default [stance weights](../../src/engine/ana/stance.json) come from local stream 4239 at update 35. Linear policy checkpoints are incompatible.

**What runs now.** [ctrnn-gpu.js](../../src/engine/ana/ctrnn-gpu.js) exports the exact input order, joint indices and weight layout. The 438 floats are 6 × 47 input weights, 6 × 6 recurrent weights, 6 biases, 6 time constants and an 18 × 6 output projection. Each batch shares the weights. Every body retains independent hidden values, filtered commands and held sensory values through dispatch reordering. A fresh actor loads its own posture profile and clears transient state. Both brain and body commit only after the submission passes validation. The optional monitor copies a 79-float slice into the ordinary display transfer for the visible Body tab.

The motor reads current joint feedback for all 82 axes, muscle activity and capacity for all 150 paths, prior path tension, length and velocity, centre of mass, spin, trunk and pelvis orientation, sole loads and slip, contacts, four passive tissue modes, recent excitation in four groups, task and swing side. These are pooled features. The path power estimate covers the first 72, whose length rates have linear units. Tendon rates are normalized to fibre length. There is no cardiovascular, respiratory or metabolic model. The mechanical signals cannot establish physiological fatigue.

[retina-gpu.js](../../src/engine/ana/retina-gpu.js) constructs a 16 × 12 image at 20 Hz in reference time using the head transform and the GPU chamber buffer. It shades terrain and highlights visible spheres. A fixed convolutional filter bank pools visual salience and contrast to four values. This camera omits the actor's own occlusion, clothing and water. The policy sees neither the object coordinates nor spectator view. Two signals encode the horizontal wind projected into head coordinates. A decaying impulse at the loudest recent sphere impact supplies a distance-attenuated level and direction. This is a synthetic sound cue without a microphone or acoustic propagation solver. The room supplies one snapshot per displayed frame. Body dynamics and recurrent updates continue at the physics cadence.

The first twelve bounded outputs modulate joint feedback before recruitment. Six further outputs allow independent arm requests while rising. They also request independent trunk and leg effort, with larger gains and coupled shoulder and elbow requests during get-up attempts. The initial tick bootstraps on reflex input. Protective impact bracing suppresses the added effort. The existing feedback laws and task cues, including the rise sequence, remain part of this controller. They have no independent actuator path. Only excitation enters the muscle solver. The recurrent layer has no authority over pose, velocity, ground reaction or joint constraints. Run `node scripts/ana-motor-webgpu.mjs --brain` and `node scripts/holosuite-check.mjs dist/holosuite /tmp/ana-ctrnn --trained` for the seven-body and phone checks.

**For future training**

**Reference state.** Start from a supported quiet trial for each body. Record settled height, body tilt, load split, mean activation, usable activation reserve and the variation in these signals across repeated starts. The rest pose alone is insufficient. A steady pose can have substantial isometric tension with almost zero external work. Test both no disturbance and a distribution of small impulses. Keep the knees, hips, ankles and trunk free to move. Never restore coordinates during a trial.

**Units.** The solver already uses a 74 kg body reference. For dimensionless policy inputs use a fixed reference length L per body (one metre times the actor scale), gravity g and measured total mass M. Divide positions relative to the support centre by L, speed by √(gL), ground reactions by Mg, moment requests by MgL, and impulse by M√(gL). Multiply angular velocity by √(L/g). Use physical units once, or use the corresponding reference units throughout. A boot changes mass distribution and inertia even at a matched normalized push. Preserve a terrain normal and local heading. Never center the inputs on a moving average of the current trial, which would hide a slow fall.

**Recurrent update.** The current update at each physics tick is

```
target = tanh(W_in observation + W_rec h + bias)
h_next = h + (1 - exp(-dt / tau)) * (target - h)
request = bounded_scale * tanh(W_out h_next)
```

The initial time constants range from 40 to 220 ms in body time. This integration treats the target as frozen for one tick. A bounded hidden state does not establish closed-loop stability. Compare the seed with a zero projection before exploring new weights. Preserve the passive fall and muscle-off gates. The network may ask for effort only. Contact impulses, tendon force, momentum, joint constraints and integration stay in the mechanical solver.

**Recurrent PPO.** Roll out contiguous sequences with per-actor episode boundaries. Record the initial hidden state, observations, sampled actions, old log probabilities and value targets. Recompute recurrence through each sequence with a warm-up prefix during optimization. Keep memory across ordinary task changes and clear it on reset. Do not shuffle individual ticks or reuse the linear policy's checkpoints as recurrent weights. Use the likelihood of the sampled policy command, before deterministic allocation. Keep the optimizer separate from inference.

| Stage | Evidence to collect before increasing difficulty |
| --- | --- |
| Quiet balance and nudges | Settle without stepping for small disturbances. Measure trunk and whole-body effort, peak activation, head load, sway and slip. Include the passive control. |
| Weight transfer | Unload either foot on cue, hold briefly and return. Verify measured pressure, trunk tilt and velocity at the return. |
| Protective step | Vary push time, impulse and direction. Require successful arrest and sustained support. Report onset latency only alongside success. |
| Walking | Require alternating loaded supports, forward travel, a commanded stop and no fall. Track lateral drift and slip. Vary slopes only after level trials pass. |
| Mixed activity | Interleave walking, stretching, dance and defence. Retest quiet balance and direction changes. Score meaningful movement, not just survival. |

At every stage compare fixed candidates with the baseline on the same unseen conditions. Keep prior exercises in the mix. Vary proportions, load, strength and terrain separately before combining them. A promotion needs retained performance on the easier exercises. Standing and floor transitions have training code. The later stages remain proposed.

### Training the Holosuite CTRNN

Run the manual **Ana stability PPO** workflow on master for two independent streams or use Chromium with Playwright from `lucidleangoose`.

```sh
node --test tests/ana-ctrnn.test.js tests/ana-stability.test.js
node scripts/ana-stability-ppo.mjs --recover /tmp/ana-1 45 123
node scripts/ana-stability-ppo.mjs --recover /tmp/ana-2 45 456 /tmp/ana-1/candidate.json
```

Each stream starts with the expanded Holosuite weights unless given an `ana-ctrnn-v1` or `ana-ctrnn-v2` checkpoint. The optimizer also stores a separate linear value estimate and curriculum counters. A restart uses new episodes and zero initial neural state. Supply a fresh seed and output directory. To evaluate a saved actor in the ordinary batch, pass `validate(checkpoint).actor` as `weights` to `motorBatch` and set `monitor:true` on the studio actors.

The practice browser instruments the live WebGPU controller. It adds independent Gaussian noise (σ = 0.55) to the twelve readouts before the bounded effort nonlinearity, request filter and muscle recruitment. Falling still suppresses the residual. All observations, hidden updates, inference, muscle recruitment, contact and physical integration run on WebGPU. The host saves checkpoints and performs the offline PPO update. It never drives a body from the replay.

The tape holds 47 sensors, hidden state before and after, raw sampled actions, and the tick and physical measurements for each actor. The trainer retains the sampled innovations for the old likelihood. Tick zero lacks a preceding head and force frame and is excluded. Every 144 ticks (0.6 s) the trainer replays each sequence from its recorded initial state. It stops before optimization for a hidden or sampled-command discrepancy of 0.0001 or more. The four clipped PPO passes differentiate through the sequence, including log time constants. History is detached at rollout boundaries. There is no extra warm-up prefix yet. The critic uses the last observation as an approximate cutoff bootstrap and zero at episode end.

**First curriculum stage.** Each 3 s episode has quiet stance and opposite lateral impulses with randomized onset, magnitude and a small fore-aft component. Visual distractors vary independently of the impulses. All three actors use the same body proportions and moving palm masses. Measure speed, foot support, tilt, non-foot support, slip, falls, peak head load and the RMS and maximum activation of the 72 proximal paths. The reward charges for motion, effort and losing support. The fixed comparison is the default CTRNN checkpoint with exploration disabled. Reference and candidate see the same fresh test conditions. These comparisons guide the curriculum, so reserve separate trials for final evaluation.

Read `episodes.jsonl` in quiet, positive lateral, negative lateral order. Impulse onset is in blocks of 24 ticks. The initial lateral range is 5–9 N·s. Two consecutive passing pairs raise both bounds by 1 N·s up to 13–17 N·s. The screen requires higher mean reward and rejects falls, recovery, head contact, lost steady time or excessive motion, slip or effort relative to the seed. See `compare` for tolerances. A pair tests one checkpoint under three conditions. Passing it does not qualify a checkpoint for deployment.

The latest resumable state is `candidate.json`. Each completed comparison also saves `paired-ID.json`, with a `screened-ID.json` copy for passes. Actions retains the two artifacts for 30 days. No automatic installation. Long stance, new anatomies, larger pushes, walking, grip retention and rising need independent trials.

#### Check a training artifact

Run these commands from `lucidleangoose` after downloading a complete stream. The report verifies the actor version, update and sample counts, paired disturbances and screen results. Each output line is JSON. The means describe a succession of different policies within that stream. Evaluate any selected checkpoint on its own.

```sh
node scripts/ana-ctrnn-report.mjs /tmp/ana-1 /tmp/ana-2
node scripts/ana-motor-webgpu.mjs --brain --checkpoint /tmp/ana-1/paired-0.json
node scripts/ana-motor-webgpu.mjs --equilibrium --checkpoint /tmp/ana-1/paired-0.json
node scripts/ana-motor-webgpu.mjs --support --checkpoint /tmp/ana-1/paired-0.json
```

`--brain` uses seven recurrent actors and checks duplicate empty scenes, vision, sound, wind, state isolation and a backward nudge. All three commands use the ordinary controller with frozen weights and no training shader.

#### First recurrent checkpoint, local smoke test

The [first 2,157 decisions](captures/standing/ctrnn-4239/first.jsonl) produced [five PPO updates](captures/standing/ctrnn-4239/paired-0.json). This local smoke run used fixed distractors on opposite sides for the pushed actors. The Actions run randomizes their placement independently. The first pair had no falls but failed the reward screen. In particular the positive-side nudge brought both actors to peak activation of 1 on at least one path. This is an integration test checkpoint.

The saved weights also ran in [seven ordinary actors](captures/standing/ctrnn-4239/frozen.json) with the practice code absent. On Chromium SwiftShader all seven, including the control, stayed up without a step for 5 s under a 7 N·s backward nudge. The six recurrent actors reached a maximum late speed below 0.34 mm/s. Moving the distractor between sides changed maximum path activation by 0.00906 in absolute units. This verifies the sensor-to-muscle path and checkpoint transfer. It gives no evidence of a better recovery policy.

#### Muscle release with a frozen policy

[Try the 35-update checkpoint](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?stance=1). Body → Reflex → Muscle release controls the allocation experiment. Tap **Apply and stand**. The default is now 0.25. Set zero for the original allocation. The following measurements predate the additional recurrent gain on every joint.

This local practice session used fixed distractor sides and increased the disturbance range according to update count. Four of eight complete comparisons passed. The [selected pair](captures/standing/ctrnn-4239/trial-6.jsonl) used the original allocation during learning and comparison. The GitHub run independently samples the distractors and requires two consecutive passes before increasing the range.

The six bounded recruitment sweeps started at the last activation. Near equilibrium a large pair of opposing tensions can already satisfy the request. In slow, upright double support during Balance, the release setting starts each proximal path a fraction of the way toward its feasible lower activation bound. The fraction tapers to zero from 0.01 to 0.055 reference m/s. The solver still requests the original effort and enforces the same activation rates and capacities. The change leaves the 78 distal paths, motion modes and protective fall logic alone.

Run from `lucidleangoose` on WebGPU Chromium.

```sh
actor=docs/people-body/captures/standing/ctrnn-4239/paired-6.json
node scripts/ana-motor-webgpu.mjs --reserve --checkpoint "$actor"
node scripts/ana-motor-webgpu.mjs --reserve-stress --checkpoint "$actor"
```

[Five-second trials](captures/standing/ctrnn-4239/reserve.jsonl) sampled the final half-second at 30 Hz. All 14 settled without stepping. RMS is over 72 proximal paths. Opposed moment sums the smaller of positive and negative absolute moment totals at each axis, averaged over samples in reference N·m. Net is the sum of absolute residual moments from those muscles. These are diagnostics across axes, not mechanical work.

| Reference body | Release | RMS | Peak | Opposed | Net |
|---|---:|---:|---:|---:|---:|
| Quiet | 0 | 9.59% | 33.54% | 99.1 | 73.4 |
| Quiet | 0.25 | 5.66% | 20.68% | 57.0 | 78.5 |
| Lateral +6.95 N·s | 0 | 21.77% | 98.84% | 224.4 | 74.0 |
| Lateral +6.95 N·s | 0.25 | 5.66% | 20.69% | 57.0 | 78.4 |
| Lateral −6.95 N·s | 0 | 21.60% | 98.79% | 212.8 | 74.0 |
| Lateral −6.95 N·s | 0.25 | 5.65% | 20.68% | 57.0 | 78.4 |

The lateral gastrocnemius was the peak path after side pushes at zero release. Opposed moment fell substantially, while net moment increased slightly. This is an allocator result at fixed weights. It does not measure how much PPO improved the policy.

[Six-second challenges](captures/standing/ctrnn-4239/shoves.jsonl) paired four directions at each of 18, 26 and 34 N·s. At 18 the policy settled in three directions at zero release, all four at 0.25. The successful backward catch began swinging at 433 ms. At both higher impulses every actor fell. Early swing by itself does not meet the 250 ms recovery goal. Each condition was run once on SwiftShader.

### Get-up practice

The manual GitHub workflow uses `--recover`. Without that flag the same trainer practises stance only. The recovery batch includes quiet balance, both lateral nudges and two larger disturbances for nine seconds. Capture occurs every tick. Screen a frozen actor against the shipped checkpoint with noise off. Match the impulses, onset and distractors. Evaluation starts on the feet and never branches.

1. Establish a fall through low hip and centre of mass plus ground support outside the feet. Keep the protective reflex during impact.
2. Reward clearing the head and bringing the trunk upright. A seat requires pelvic ground load, low hips, a raised unloaded head, trunk up component above 0.6 and speed below 0.48 m/s for 48 consecutive ticks.
3. Reward transferring weight to both feet under the body and lifting the pelvis. A seated actor gains more for extending under load than for staying seated.
4. Require 240 consecutive ticks of upright, slow, elevated support on both feet without significant other support. The actor must still meet the condition at the end. A direct rise without the seat gets movement credit but fails this particular sequence.

During learning the first actor also performs a squat. Practice can branch for three more seconds from the loaded squat and the best available intermediate recovery states. A bookmark preserves a complete committed GPU snapshot, including motion, contact history, activations, sensors and cell state. Repeated attempts receive new exploration. A practice group can restore a seat into identical actors in the same rollout. The starting observations and hidden states must agree. These bookmarks are temporary. The model and critic are saved to disk. Inspect `practice` and `branches` in the log to distinguish rehearsal from continuous trials.

Early milestones increase cumulative return. A smooth rise can earn credit for a loss of measured kinetic energy coincident with an increase in gravitational potential. This proxy cannot prove causal energy transfer. Absolute proximal muscle power, excessive activation, abrupt changes in acceleration, spin and head load incur costs. The energy measure excludes distal tendon work. An actor must also retain quiet stance and nudge performance to pass screening. No training run installs its own weights.

### Continuing recovery practice

An archived pair of streams can be resumed with the numeric GitHub run
ID in the workflow's optional `resume_run` field. Each worker loads its
own `captures/ctrnn-<run>/stream-<number>-latest.json` from this directory.
A missing or invalid checkpoint fails the job. Leave the input empty
to start both workers from the shipped actor. A resumed stream keeps its
actor, critic, counters and curriculum, and gets a new disturbance seed.
`origin.json` records the initial counters so the audit can separate new
samples from inherited ones. Every frozen reference still runs the
shipped weights on the same motor code as the candidate.

In the next curriculum, PPO normalizes advantages separately during
balance and recovery. After grounding, the trace decay parameter rises
from 0.985 to 0.998 to let later foot contacts credit earlier efforts.
`riseAt` marks the first active recovery command after grounding.
`plantedAt` requires at least 100 ms of uninterrupted support above
5% body weight on each foot after sitting, with the head clear and
trunk up component above 0.38. This is an intermediate measure. Feet
can remain too far ahead for useful weight transfer. `loadedAt` and
the final one-second upright requirement are unchanged. Training
bookmarks favour the current load and duration of support, so a roll
after losing contact gets less practice than an opportunity to push.

### Standing streams on GitHub

[Run 52838503938](https://github.com/danbri/glitchcan-minigam/actions/runs/52838503938) completed before the change to mandatory recurrence, the default release setting and the rise curriculum. The streams used the hand-set seed as reference. Both downloaded artifacts passed the paired report checks.

| Seed | Updates | Active decisions | Completed comparisons | Passed |
|---|---:|---:|---:|---:|
| 2289 | 555 | 239,427 | 110 | 4 |
| 2560 | 984 | 424,497 | 196 | 25 |

The [retained files](captures/ctrnn-52838503938/) include each latest resumable state, last passing checkpoint and its matched trials, and stream summaries. Quiet effort vetoed 106 comparisons for seed 2289 and 87 for seed 2560. A pass covers only one small set of conditions. These checkpoints have not replaced the local actor.

### Passive midrange joint resistance

The WebGPU actor now uses one aggregate elastic profile for each of 26
axes. These cover the three trunk axes, both shoulders and elbows, both
hips, knees and ankles, and the three neck axes. Existing coupled limits,
scapular restraint, hand ligaments, tendon elasticity and joint damping
remain separate. Relax all muscles removes voluntary strength. It cannot
turn off the passive mechanics. An unsupported body can still fall.

The reference coefficients in `rummage/src/d3/passive.rs` estimate the
combined effect of joint capsules, discs and stretched tissue. The trunk
still has one mechanical joint between pelvis and chest, even though the
display distributes its motion along the vertebrae. This does not resolve
individual ligaments, discs, tissue injury, or resting neural tone.

For displacement x in radians from passive rest, b is half the travel
towards that side's uncoupled limit, with a 0.05 rad minimum. The elastic
moment is −x(k + c x²/(b² + x²)). The energy is

    E = (k x² + c (x² − b² log(1 + x²/b²))) / 2

Its gradient is continuous through rest. Holding the travel fixed on
each side keeps the spring independent of neighbouring axes. The
implicit integrator uses the curvature bound k + 9c/8. For a step dx
the discrete work (moment − bound dx) dx plus the change in stored
energy is nonpositive, including when the step crosses neutral. This is
a local passivity check. It is not a proof about the entire integrator.

`node scripts/ana-motor-webgpu.mjs --passive` compares pairs with identical
muscle control, changing only these new entries before model upload.
It samples every eight ticks and compares the GPU's pre-integration
energy against an independent calculation. A decrease in stored energy
can be dissipated. It does not measure useful work in getting up.

### First staged recovery streams

[GitHub run 52853591941](https://github.com/danbri/glitchcan-minigam/actions/runs/52853591941)
used the body **before** midrange elasticity. The two streams made 196
and 320 updates from 349,235 decisions in total. The 24 paired screens
included 48 held-out recovery attempts per treatment. Both the reference
and the candidates achieved three supported seats, zero foot-loading
milestones after sitting and zero completed rises. No comparison passed.
The [resumable candidates and results](captures/ctrnn-52853591941/) are
for analysis only. Live weights did not change. The immediate curriculum
bottleneck is holding a seat and transferring load onto the feet.

The first six matched pairs ran on Chromium software WebGPU. In the
two active recovery trials, the largest sampled absolute trunk angle
across the three axes went from 59.5° to 55.4° and 67.9° to 48.2°.
Neither actor got up. In the strength-off trial the largest angle
increased from 16.3° to 33.3°. The passive model stored up to 2.64 J
while all 72 proximal path forces were zero after the switch. These
are different landing trajectories, not a controlled measurement of
stiffness. Both configurations stayed up in quiet balance, the lateral
7 N s nudge and the star stretch. One pair per scenario cannot establish
a recovery rate or impact safety.

### First runs with elastic joints and an early seated transition

[Run 52874330381](https://github.com/danbri/glitchcan-minigam/actions/runs/52874330381)
trained two streams on `e9930d96b` for 80 updates each, totalling
109,432 active decisions. Each frozen comparison started from standing.
There were six comparisons with two held-out falls apiece. These are
screens of successive candidates, not 12 tests of one final policy.

| Weights | Supported seat | Foot transfer | Extension | Held stand |
| --- | ---: | ---: | ---: | ---: |
| Shipped weights on the same motor | 2/12 | 1/12 | 0/12 | 0/12 |
| PPO candidates | 1/12 | 0/12 | 0/12 | 0/12 |

No candidate passed. In stream 1 the seat lasted 123 ticks versus 60
in the matched slower fall, but peak head load increased from zero to
172 N. Stream 2 lost the reference's foot transfer. The
[checkpoints](captures/ctrnn-52874330381/) preserve training state for
experiments. They have no role in the preview. Each stream's final
training update came after its last completed paired screen.

### Keeping support during a seated lean

A forward lean can turn the chest toward the floor while the pelvis
and both feet are still supporting the body. The old timeout restarted
a prone roll from this position. Once the feet catch in a supported
seat, the GPU now requests a tuck and a forward reach through the same
muscle allocator. The knee sensors cover deep bends in this phase.
The floor retry waits until upright support is lost. The hip height,
distance and foot load required for extension are unchanged.

A [local diagnostic](captures/ctrnn-52874330381/local-seat.json) ran six
backward shoves from standing for nine seconds on Chromium software
WebGPU, with the shipped actor and no exploration. In the slower
−38 N·s case the longest continuous supported seat increased from 118
to 1,086 ticks (0.49 to 4.53 seconds). Both feet supported more than
5% body weight each for 963 consecutive ticks. Peak head contact fell
from 332 N to zero. An intermediate experiment retaining the old retry
had a 6.6 kN head impact. The other five peak loads were unchanged
and still reached 5.33 kN. This is a controller change tested during
development. The shoves were used to guide the change, so these results
cannot estimate generalisation or the effect of PPO. No actor stood.

### Head contact in the seated transfer

`headN` measures the peak of the summed normal force on the head
from the floor. A reading of zero can coexist with substantial force
against a thigh. Training now records `selfHeadN` independently, with
both orders of a body contact included. It checks every mechanical tick,
retaining both peaks over each 24-tick block. In practice only, this
uses the neural peak word and the spare word at the end of the report.
The full neural readout remains on the PPO tape. The reward charges
both kinds of head load and the paired screen rejects increases in
either peak. Only reports with the same measurements can be paired.

The recovery reflex now requests earlier knee flexion, a less flexed
neck and more room between the knees while entering a seat. A
[development comparison](captures/ctrnn-52874330381/clearance.json)
on Chromium software WebGPU used the same standing weights and four
paired shoves. In the two slower seated landings, head-to-body peaks
fell from 1,089 to 345 N and from 787 to 119 N. Both crossed the
foot-loading score threshold. Neither lifted the pelvis into extension.
Continuous bilateral support was shorter in both trials, and proximal
muscle work rose in the slower case. In the other two falls one peak
was unchanged and the other decreased. No trial ended standing.
These contact estimates are model outputs, not clinical injury measures.
The trials informed development and do not establish a PPO gain.

### Reward for unloading the pelvis

The earlier floor reward paid 0.8 per tick for maintaining a seat and
removed it at the instant of losing pelvic contact. A small loaded lift
could therefore return less than staying still. After a held seat, the
reward now takes the greater of pelvic support and foot support, with
extra credit for moving the load onto both feet while lifting the hips.
The contact and height thresholds for the final stand are unchanged.

`liftedAt` marks 100 ms of uninterrupted support with at least 10% body
weight on each foot, less than 1.5% on the pelvis, hips above 15 cm,
trunk up component above 0.5, head clear of the floor and the horizontal
centre of mass within 35 cm of the middle of the soles. A momentary
`loadedAt` or `liftedAt` alone cannot qualify the controller.

A stronger elbow extension request with the shoulders reaching down
reduced head contact in the −38 N·s development fall but made the
−42 N·s case worse. It shortened the latter's uninterrupted sole
support from 918 to 411 ticks and increased head-to-body force from
119 to 158 N. That change was discarded.

### Continuing from the first elastic-body checkpoints

[GitHub run 52877468662](https://github.com/danbri/glitchcan-minigam/actions/runs/52877468662)
used `31946ccff`, before the head-clearance and unloading changes.
Both workers resumed from update 80 and reached 280. The new work was
271,884 active decisions and 400 PPO updates. The 18 matched screens
included 36 held-out falls per treatment across successive checkpoints.

| Weights | Supported seat | Foot transfer | Extension | Held stand |
| --- | ---: | ---: | ---: | ---: |
| Reference | 4 | 0 | 0 | 0 |
| Candidates | 3 | 1 | 0 | 0 |

[Stream 2 at update 200](captures/ctrnn-52877468662/stream-2-paired-5.json)
held bilateral support for 1,009 ticks (4.20 seconds) in a slower fall.
Its peak loading score was 0.466. The pelvis never reached extension.
The [matched trials](captures/ctrnn-52877468662/stream-2-trial-5.jsonl)
also show a lower recovery reward for the harder fall. None of the
18 comparisons passed. Stream 1 exceeded the quiet effort budget in
all nine comparisons. Both latest checkpoints are archived separately.

For a split experiment use `resume_run=52877468662` and
`resume_candidate=stream-2-paired-5.json`. Stream 2 continues that
candidate. Stream 1 starts from the shipped weights. The two streams
draw different training and evaluation seeds. Compare each candidate
only to its own matched reference. With no candidate specified both
workers still resume their respective latest checkpoints.

After this run, training episodes with a saved seat allow three
three-second attempts instead of one. Each restores the same complete
device snapshot and explores new muscle requests. Every trajectory
ends before a restore and the log records the attempt number. Only
uninterrupted evaluations qualify for comparisons.

### Deep hip flexion and the get-up trials

At hip angles (flexion, abduction, internal rotation) of (1.98, 0.09,
0.63) rad the straight gluteus maximus route crossed the hip axis. Its
9 mm flexion lever meant contracting it helped fold the hip. A posterior
route around an estimated 38 mm radius in the pelvis gives a 37 mm
extension lever there. It still uses the authored attachments. The
distal tangent accounts for abduction and rotation as well as flexion.
The upright route stays straight. The JS, Rust and both GPU solvers
use the same path length and its derivatives. The wrap estimates
leverage, without simulating tissue sliding over the femoral head.

[Six paired WebGPU falls](captures/gluteal-wrap.json) compare the
old route on c0c1585dc with this change. Each actor used the shipped
weights, no exploration, an empty scene and nine seconds of uninterrupted
rise mode. The impulse came after 0.8 seconds. Both variants had three
supported seats, two sustained bilateral foot plants, zero sustained
lifts and zero recoveries. The two planted cases held longer after the
change, but their peak transfer scores dropped from 0.479 and 0.515
to 0.378 and 0.487. Head loads also rose in several trials. Correcting
leverage alone did not improve recovery. No weights were replaced.

### Comparing three efforts from one seat

When a practice fall reaches a seat, the lateral-shove trials have
already ended. Their GPU lanes now join the original seated actor for
three seconds. All three start from the same device snapshot with the
same scene. Training checks the first observation and recurrent state.
Each lane samples its own temporally correlated exploration. The actor
compares each advantage to the mean of the other two at equal elapsed
time. The critic retains the absolute return. This replaces three
serial attempts under different policies with one parallel group.

The local WebGPU check used the shipped actor for a six-second lead-in
and a -38, +1 N·s impulse. It retained a seat at five seconds. Five PPO
updates on the practice branches processed 3,600 active decisions
across the five lanes. Maximum recurrent replay error stayed below
0.000001 during those updates. All three seat attempts had zero ticks
of supported lift. These data check the training mechanism only.

The report separates completed practice groups from held-out falls.
Highest supported hip (m) and minimum pelvic pressure as a fraction of
body weight are independent extrema. Only concurrent support, clearance
and lift held for 100 ms count towards the lift milestone.

### Serial replay on the earlier hip model

[GitHub run 52883761350](https://github.com/danbri/glitchcan-minigam/actions/runs/52883761350)
used c0c1585dc, before the hip wrap and parallel branch comparisons.
[Worker 1](captures/ctrnn-52883761350/stream-1-summary.json) trained
from the shipped weights for 370 updates. [Worker 2](captures/ctrnn-52883761350/stream-2-summary.json)
continued from update 200 to 418. Together they added 403,065 active
decisions. Eleven seated practice starts produced three completed
efforts apiece. None showed even a single tick satisfying all lift
conditions. The 22 completed matched screens gave these counts across
successive checkpoints.

| Treatment | Falls | Supported seat | Both feet | Transfer | Lift | Standing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reference | 44 | 3 | 1 | 0 | 0 | 0 |
| Candidates | 44 | 4 | 3 | 1 | 0 | 0 |

The [update 270 candidate](captures/ctrnn-52883761350/stream-2-paired-2.json)
held both feet for 1,045 ticks (4.35 s), with a peak transfer score
of 0.451. Its [paired record](captures/ctrnn-52883761350/stream-2-trial-2.jsonl)
shows higher head load and a lower reward in the stronger fall.
No checkpoint passed. The shipped weights remain unchanged.

### Contact capacity when bracing with both hands

One seated palm-support experiment exceeded the old 126-row limit
during the landing. The replay reached 139 simultaneous constraints.
A contact inside the search margin can be unloaded. The solver now
allows 192 rows with a five-word cache entry (key, normal impulse and
world tangent impulse) for every row. The small mirror retains its
126-row layout. When the solver exceeds that size, even a full mirror
omits zero-impulse rows. Overflow still fails the proposed tick if more
than 192 rows need solving or more than 126 carry impulse. The transfer
counters distinguish sampled constraint and reported contact peaks.

Run `node scripts/ana-motor-webgpu.mjs --parity`. The serial test variant
fills the solver with extra unloaded rows ahead of the real contacts to
exercise the last slots and the next warm start. With Chromium SwiftShader
the reference reached 192 constraints, the ordinary solve peaked at 109,
and the compact mirror peaked at 38. The 12 actors matched for 2,880
poses and all 432,000 muscle commands. This removes one failure mode of
practice. No arm-support probe was installed as a movement policy.

### Independent recovery arm effort in CTRNN v2

The previous recurrent outputs modulated the shoulders and elbows
through the hip and knee channels. The same six cells now also receive
right hand, left hand and pelvic floor loads in body weights, clipped at
one. These are impulses from the preceding solve. Touching the other
arm or thigh cannot register as ground support. Six readouts independently
modulate shoulder flexion, elbow flexion and girdle elevation on each
side during recovery. Every request goes through muscle recruitment.
The protective landing and ordinary standing paths suppress those six
readouts. PPO excludes their samples from the likelihood while suppressed.

The shipped v1 checkpoint retains all of its original coefficients.
Loading it adds zeros for the three new input columns, six arm readouts
and three critic features. The controller, optimizer and display share
the same dimensions. The gradient check includes transitions into and
out of active arm control with correlated exploration.

A local five-minute Chromium WebGPU wiring run resumed the archived
update 270 candidate with seed 615. Thirteen updates used 8,504 new
active decisions. All 18 added input weights and 36 readout weights
changed. Worst replay error was 1.38e-6. The deadline interrupted
the first training episode before any paired screen. These are
implementation checks only. The public checkpoint is unchanged.

A frozen intermediate v2 actor (update 278) also ran in the ordinary
seven-body WebGPU check for 1,200 ticks per body. The actor order
alternated every dispatch. All remained standing through the 7 N·s
nudge. The measured peak change in activation between the two visual
targets was 0.0362. This test exercises balance and sensory wiring.

### Distinguishing seated lift from finger loading

A separate local mechanics probe began with the shipped actor after
a (−38, +1) N·s shove. From the resulting seated state it varied
muscle requests for reaching down behind the hips, extending the elbow,
depressing the shoulder girdle and pushing through the knees. These
requests were experimental inputs to recruitment, never installed.
At 60 Hz three of eight first attempts and all eight follow-ups had
six or more successive samples with both soles loaded, the pelvis off
the floor and hip height above 0.15 m. The highest supported sample
was 0.191 m. The body then tipped over. In the three first attempts,
the final hand loads were 356, 339 and 367 N, all on the digits.
These are neither PPO outcomes nor evidence of a safe support strategy.

The training trace now separates impulses on the digits of each hand
from the combined palm and carpal links. A conservative training
threshold penalizes digital floor load above 15% of body weight on
either side during an active rise. Such a sample interrupts the lift
counter. A continuous 100 ms overload fails a paired screen. This is
a heuristic to reject finger-supported lifts, not a clinical injury
threshold. Palm assistance is measured separately with both soles
loaded. Holding the palms down gives no reward on its own.

### Longer efforts from a held seat

Each qualifying practice seat now supplies three bouts of three
simultaneous efforts lasting three seconds each. They use the same
saved GPU state and fresh noise. The first uses the original 50 ms
time constant and a fresh sample every 100 ms block. The next two
use 200 and 400 ms time constants and continue the noise across
dispatches until the 600 ms policy update. Each bout ends the
return estimate before restoring. All actions are newly sampled
under the current policy. The report counts the seat once. Frozen
reference and candidate falls still run uninterrupted for nine
seconds without exploration or any restored state.

The first local replay started with the shipped weights, a (−38, +1)
N·s impulse and a 4.8 s unperturbed policy lead-in. Training started
only after the bookmark. With seed 839 all three bouts completed, for
15 updates and 10,800 decisions across the five lanes. Six of nine
seated efforts reached concurrent foot support. The highest supported
hip was 91 mm and the smallest concurrent seat load was 43% of body
weight. None lifted. This initial test predates the split finger trace.
A separate full training episode with that trace (seed 8439) completed
20 updates and 13,548 decisions, with worst replay error 1.15e-6.
Neither training fall reached a held seat in that episode.

The seed 839 replay was repeated with identical finger-load scoring
in both arms of a local experiment. The alternative attenuated opposing
shoulder and elbow position feedback as the corresponding neural drive
increased, preserving the damping term. Both used the same fall and
noise draws, with 15 updates each. Palm hold is the longest continuous
coincidence of palm or carpal load and both feet after sitting.

| Feedback | Efforts | Any concurrent sole support | Peak supported hip | Minimum seat fraction | Palm hold | Sustained lifts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Committed | 9 | 6 | 91.0 mm | 0.435 | 9 ticks | 0 |
| Less opposing feedback | 9 | 5 | 95.2 mm | 0.425 | 15 ticks | 0 |

Neither condition reached 100 ms of palm assistance or excessive
finger loading. The alternative lost one supported effort and produced
no lift. It remains outside the controller. This is one repeated
training start, with no inference about recovery from other falls.

### Parallel recovery practice on the revised hips, before the arm expansion

[Run 52886403517](https://github.com/danbri/glitchcan-minigam/actions/runs/52886403517)
trained commit 431623327 with v1 on both workers. [Worker 1](captures/ctrnn-52886403517/stream-1-summary.json)
made 207 updates from the shipped policy and [worker 2](captures/ctrnn-52886403517/stream-2-summary.json)
added 200 to the earlier update 200 candidate. That is 275,751 new
active decisions. Both workers finished. Worst replay error was below
2e-6. In training, 24 of 36 efforts from 12 seats reached concurrent
sole support. The highest supported hip was 97.3 mm. Minimum seat
pressure reached zero on one effort, without a sustained lift.

Nineteen complete frozen pairs each included two falls per controller.
These totals span successive checkpoints and are separate from practice.

| Treatment | Falls | Held seat | Both feet | Transfer | Sustained lift | Standing |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reference | 38 | 4 | 4 | 1 | 0 | 0 |
| Candidates | 38 | 3 | 2 | 0 | 0 | 0 |

* [Update 60](captures/ctrnn-52886403517/stream-1-paired-2.json)
  held both soles for 990 ticks vs 823. Peak head load rose from 2,230
  to 3,281 N in the harder [paired fall](captures/ctrnn-52886403517/stream-1-trial-2.jsonl).
* [Update 320](captures/ctrnn-52886403517/stream-2-paired-5.json)
  reduced peak head load from 4,117 to 3,039 N in the harder fall,
  but minimum seat load during support in the other fall rose from
  18% to 50% of body weight. It also exceeded the quiet effort limit
  in the [same comparison](captures/ctrnn-52886403517/stream-2-trial-5.jsonl).

Neither is a replacement for the public checkpoint. The first
[v2 GitHub run](https://github.com/danbri/glitchcan-minigam/actions/runs/52895575051)
uses 8efa3da6e, starting fresh and from the older update 270 transfer
checkpoint, respectively. No v1 result measures the new arm outputs.

### Hip and knee flexor leverage through a deep fold

With 1.98 rad of hip flexion, 0.09 rad of abduction and 0.63 rad
of internal rotation the old iliacus line had a −5 mm flexion arm.
At 145° knee flexion the semimembranosus had a −6 mm flexion arm.
Increasing either tension there opposed the requested bend.

The iliacus now approaches the lesser trochanter from a higher,
more medial pelvic guide and passes anterior to the joint in extension.
The opposite winding sign reuses the gluteal tangent calculation, with
an estimated 18 mm effective radius. This is a path approximation.
The semimembranosus insertion is projected farther medially on the
posterior tibial plateau SDF. The corresponding arms are now +28 and
+4 mm. Neither adjustment changes strength or joint limits. The
mirrored geometry, neutral lengths, direction of pull and mechanical
work are checked across the range, including abduction and rotation.

[Matched WebGPU measurements](captures/hip-knee-flexors.json) used the
same frozen weights in each model. In the separate standing check,
both settled after the same four of twelve shoves. Each model reached
three seats, two sustained foot plants and zero lifts in six backward
falls. Both soles now held after the −51 N·s fall, but lost support in
the −42 N·s trial. Peak head-to-floor load fell from 2,175 N to zero
at −51 N·s and rose from zero to 1,926 N at −45 N·s. The best transfer
score dropped from 0.487 to 0.429. The changes correct reversed
leverage. Recovery and head safety remain unresolved.

### Choosing a landing for repeated practice

A local comparison on the earlier hip and knee geometry used the
same −38, +1 N·s landing, seed 839 and nine attempts per version.
An extra bounded PPO step on the six arm readouts raised their
combined weight norm from 0.022 to 0.443 after 15 updates. Mean
reward fell from 1.4145 to 1.3980, the mean longest simultaneous
foot plant shortened from 142 to 128 ticks, and peak head contact
with the body rose from 281 to 330 N. Neither version lifted.
The trainer retains the ordinary joint update.

Recovery batches now add a third fall to the quiet stance, two
lateral nudges and two existing falls. This extra body receives a
backward impulse of 36–52 N·s with a lateral component of up to
3 N·s. During training it runs without exploration until a supported
seat or halfway through the nine seconds. Those decisions inform
the critic and recurrent history but receive no actor credit. No
input identifies the extra body. Both frozen policies see the same
additional fall drawn independently of training. All three falls
must pass. Archived two-fall comparisons remain readable.

The trainer now chooses the seat for repeated practice after
observing the entire fall. It prioritizes a sustained supported lift,
then sustained transfer, then a sustained bilateral plant, breaking
ties with the instantaneous score of the saved state. Sustained
finger overload ranks last. The original head-load exclusion still
applies when saving states. All three bouts use the same choice.
The report keeps the historical peak transfer count and separately
counts 100 ms above 0.45 without excess finger loading. A transfer
alone earns no credit as a completed rise.

Two local WebGPU runs with seed 10509 produced identical statistics
through the full training fall before replay. The former choice
held both soles for one tick. The other held them for 94 ticks.
In the first three parallel attempts from the former seat, none
reached bilateral support and peak floor load at the head was 615 N.
From the newly selected seat all three reached support. The peak
floor load at the head was zero, but head contact with the body
reached 207 N. The lightest measured pelvic support with both soles
loaded was 40.7% of body weight. No attempt lifted. This comparison
preceded the separate sustained transfer counter. It measures a change
in which state receives training, not a policy gain on unseen falls.

### First two v2 workers on GitHub

[Run 52895575051](https://github.com/danbri/glitchcan-minigam/actions/runs/52895575051)
used 8efa3da6e, before the revised flexor geometry and third fall.
[Worker 1](captures/ctrnn-52895575051/stream-1-summary.json) made
265 updates from the public weights. [Worker 2](captures/ctrnn-52895575051/stream-2-summary.json)
added 210 to update 270. The workers processed 326,829 new active
decisions. The maximum recurrent replay error was below 0.000002.

| Across 18 matched comparisons | Falls | Seats | Both feet planted | Peak transfer above 0.45 | Lift | Stable stand |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Public weights | 36 | 2 | 1 | 0 | 0 | 0 |
| Training candidates | 36 | 3 | 1 | 0 | 0 | 0 |

The archived [update 340](captures/ctrnn-52895575051/stream-2-paired-2.json)
reduced the minimum pelvic load during bilateral support from 40.2%
to 32.6% of body weight in [one fall](captures/ctrnn-52895575051/stream-2-trial-2.jsonl).
The longest plant shortened from 4.42 to 3.15 seconds and peak head
contact with the body rose from 218 to 303 N. Quiet effort also
failed screening. Two other candidates overloaded the fingers.
No paired comparison passed. Keep update 340 for diagnosis and
return to the earlier update 270 for continued transfer practice.

### Wrist extension during support

A [WebGPU mechanics probe](captures/seat-hand-support.json) compared
24 efforts from one seat after a −51, +1 N·s impulse. It varied
forearm turning effort, shoulder rotation effort and wrist extension
through the muscle recruitment path. The stronger wrist extension
cue reduced the average peak load summed across the digits from
143 to 113 N. Palm or carpal contact also became rarer, occurring in
two of twelve efforts versus nine of twelve. The lower finger load
therefore does not establish better support. At the 60 Hz sampling
rate the hip stayed below 0.113 m and the pelvis still carried at
least 42.7% of body weight in every effort. No probe was installed.
These repeated efforts measure one landing only.

### Get up after a fall in Holosuite

Fall and Get up previously each scheduled a −100 N·s shove after
0.6 seconds. Changing the intent reset the timer. Selecting Get up
after a fall could therefore shove the grounded body again.

Both modes now share one disturbance. Switching before the push
preserves its remaining delay. After the push, switching changes the
recovery intent without replaying the impact. A manual shove supersedes
the pending automatic one. Starting Get up on a body that is already
down skips the disturbance. Restart begins a new trial.

Run the ordinary WebGPU controller without the PPO shader patches with
`node scripts/ana-motor-webgpu.mjs --get-up --seed 2511`. Pass
`--checkpoint FILE` to substitute a frozen trained actor. All seven
bodies run the full nine seconds. The first three exercise a fresh
Get up, a passive Fall followed by Get up at ground contact, and the
same change after two more seconds on the ground. The four other
bodies receive independently varied impulses. The seed controls their
direction, magnitude and timing. The three demo cases share a shove,
so their outcomes are related.

The check reads the production contact report and observations at
240 Hz. It uses the training milestone definitions for seated support,
foot loading, lift and the final second of stable standing. It
checks the number of disturbances and the transition into recovery.
A successful run of the test harness can report zero recoveries.
The workflow saves `get-up.json` for each final checkpoint.
Only uninterrupted trials count. These results do not install weights.

### Lumbar extension during recovery

The straight longissimus thoracis route loses leverage in deep flexion.
Run `node scripts/ana-lumbar-study.mjs` to sweep both sides through
bend −20° to 70°, lean ±30° and twist ±40° at 5° intervals. At
70° bend, −20° lean and 40° twist one side actually pulls into flexion
(−6.8 mm extension moment arm). Posterior guides with 32 mm and 42 mm
radii kept the worst sampled arm at +22.4 mm and +28.4 mm respectively.
The tests check these experimental paths on private model copies.

[Matched WebGPU trials](captures/lumbar-leverage.json) used the same
weights for all three bodies. Each settled after 4 of 12 standing
perturbations. Neither guide produced a lift or recovery in six backward
falls or seven studio trials. The 42 mm guide improved foot support
after a −45 N·s shove but sustained excess finger loading for 30 ticks
after a −51 N·s shove. On the standard studio fall, peak simulated
head contact rose from 3.46 kN to 5.62 kN (32 mm) or 5.04 kN (42 mm).
These are solver estimates. Both variants were rejected. The loss of
lumbar leverage in the shipped body remains open.

### Paired recovery trials, run 52901530922

[Two GitHub workers](https://github.com/danbri/glitchcan-minigam/actions/runs/52901530922)
completed 473 additional PPO updates (378,208 samples). Across 16
frozen comparisons each side received the same 48 falls. Candidates
held 15 seats versus 16 for the reference, planted both feet 12 times
each side and sustained one transfer each. Five candidates' fall trials
used palms while both feet were planted, versus none for the reference.
Sustained finger overload occurred in zero candidate trials and two
reference trials. Neither side lifted the pelvis into a supported rise
or stood up. Some individual trials increased head impacts. No pair passed.

In [stream 1 comparison 8](captures/ctrnn-52901530922/stream-1-trial-8.jsonl)
the −46.2 N·s fall reached 31 ticks of transfer after 240 updates.
The feet still sat 29.5 cm from the centre of mass at closest approach
and the supported hip never rose above 9.1 cm. Peak head contact with
the floor dropped from 1383 N to zero but head contact with the body
increased from zero to 297 N. The [checkpoint](captures/ctrnn-52901530922/stream-1-paired-8.json)
is for continued practice only. The two latest checkpoints and
comparison summaries are in the same directory.

### Training from a settled fall

During passive Fall the WebGPU recovery clock used to run right through
the first fold or roll. The settling interval now saturates at 1.5 s
until the user or training episode requests a rise. Switching away
during an attempt pauses its clock. This changes no joint positions,
velocities, contact forces or actor parameters.

One in three training episodes now delays the hard fall's Get up
request for 1.6–2.6 s from observed grounding. The actor keeps its
physical state, contact history and recurrent state. Frozen comparisons
continue to request recovery from the outset. The report separates
completed delayed episodes from practice branches and checks that
waiting never consumes the active movement.

On a WebGPU timing check with seed 10509 the hard fall landed by
1.5 s. After 2.5 more seconds the shader clock read 1.5000 s, then
1.50417 s on the first requested tick. The following 1.4 s produced
336 active ticks. This partial rollout verifies timing only.

The seven ordinary studio trials at seed 2511 still produced zero
recoveries with the shipped weights. Six result rows were identical.
For the delayed request the longest finger overload went from four
ticks to three, with no other change in recorded milestones.

### Practice the handoff into sitting

The best supported seat can occur several seconds after Ana starts
to sit. Replaying only that state misses the actions that determined
where her hands and heels landed. During PPO, save the last whole
100 ms block before the 200 ms seated hold qualifies. Use this state
only if the same uninterrupted hold actually led to the selected seat,
with Get up already requested and no substantial head load. The three
parallel efforts in the first bout now start there. The later two bouts
retain the best supported state. A missed or interrupted approach
falls back to the previous training schedule.

Each branch retains the physical contact history and recurrent state.
Milestone timestamps stay on the original clock. Plant, transfer, lift,
finger overload and palm assistance durations start afresh in the
repetition. Formerly a branch could inherit a long plant from its parent.
The audit verifies the source timestamp and reports the entry efforts
separately. No bookmark is used in the paired comparisons.

On the local WebGPU pilot with seed 10509, the ordinary controller's
first three repetitions started at 2.2 s, ahead of the later 7.8 s
bookmark. All three reached a seat and planted both feet for at least
100 ms. None lifted. A second run testing an experimental change to
the loading reflex completed 30 PPO updates and 24,498 decisions with
a maximum replay error of 1.12e−6. All three early attempts sat but
none planted for 100 ms. All six later attempts found foot support.
No attempt stood. These pilots are checks on the curriculum and
instrumentation. They selected different seated bodies for practice.

### Knee extension as Ana starts to sit up

Run `node scripts/ana-motor-webgpu.mjs --seat-sweep --seed 3991`
with an optional `--checkpoint FILE`. Eight ordinary studio actors
receive one impulse each, stratified across the 36–52 N·s band with
independent timing and lateral components. Every trial runs the full
nine seconds. The sweep and the standard Get up check both report the
initial bend and greatest loss of bend in each knee during the first
350 ms following a held seat. Angles are in radians. Trials without a
seat remain in the denominator.

[Eight matched trials per version](captures/seat-entry-sweep.json)
used the shipped weights. Four early landings reached a seat before
the recovery roll started. The foot-loading effort interpolated from
an earlier cue with nearly straight legs. The worse knee in each of
those four trials lost 1.09–1.20 rad of flexion. Three approaches were
tested with the same impulses and full muscle mechanics.

* Skipping this interpolation for an early seat cut the largest loss
  to 0.010 rad. On the strongest shove it also increased head-floor
  contact from zero to 4.35 kN and finger overload from 1 to 54 ticks.
* Requiring two loaded feet and momentum towards them before skipping
  the interpolation gave identical recorded results to the reference.
* Keeping the gradual transition and damping while suppressing the
  extension error reduced the largest loss to 0.343 rad. One trial's
  continuous bilateral foot support fell from 1,211 to 65 ticks and
  finger overload rose from 2 to 25 ticks. Two head impacts increased.

All three changes were withheld. The knee reversal remains in the live
controller. None of these trials resulted in a supported lift or stand.

### Delayed requests, run 52907590297

[Two workers](https://github.com/danbri/glitchcan-minigam/actions/runs/52907590297)
trained from 550b5943b, before seat-entry replay. They added 644 PPO
updates on 520,289 active decisions. All eight completed training
falls with delayed Get up activated the recovery controller. None sat.
Across 21 frozen comparisons, both candidates and reference reached
21 held seats in 63 falls. Candidates reached 9 bilateral foot plants
against 13 for the reference. Each group had one sustained transfer.
Sustained finger overload occurred in one candidate and three reference
trials. Neither side lifted or stood. No candidate passed.

[Worker 1 at update 470](captures/ctrnn-52907590297/stream-1-paired-7.json)
sustained transfer for 25 ticks on a −40.6 N·s backward shove and held
both feet for 1,026 ticks. Its [matched forward fall](captures/ctrnn-52907590297/stream-1-trial-7.jsonl)
increased simulated head-floor contact from zero to 1,221 N.
The checkpoint is retained for practice only. The [first](captures/ctrnn-52907590297/stream-1-get-up.json)
and [second](captures/ctrnn-52907590297/stream-2-get-up.json) final
checkpoints also ran seven studio trials each, without exploration.
None of the 14 trials ended standing. These final checkpoints differ
from the intermediate update 470.

### Can the muscles produce the requested seated effort?

[Recruitment probe](captures/transfer-recruitment.json) on ff8daebe9.
Four studio bodies received single impulses after 0.8 s with the default
controller, no exploration and no replay. For the first two, the probe
sampled the final half-second of six seconds at 240 Hz. Each number
below is a mean moment in N·m. The positive limit sums each muscle's
current capacity times its positive moment arm on this axis. It ignores
activation delays and competition across joints. Recruited moment is
the filtered request minus the residual after the bounded muscle solve.
It excludes passive and contact forces.

| Backward impulse | Axis | Request | Positive limit | Recruited |
| --- | --- | ---: | ---: | ---: |
| 51 N·s | Hip 17 | 135 | 54 | 23 |
| 51 N·s | Knee 20 | 226 | 117 | 22 |
| 51 N·s | Hip 23 | 31 | 40 | −18 |
| 38 N·s | Knee 26 | 104 | 77 | −12 |

Even an individually feasible request can oppose the net pull when
muscles cross several axes. Four experimental variants repeated the
first two falls during the seated effort. One clipped requests on axes
0–28 to their instantaneous limits. Two compressed the reflex with a
tanh at 100% or 60% of that capacity before adding the neural offsets
and clipping. The last clipped only axes 17–28. None lifted. On the
51 N·s shove, clipping only the legs shortened uninterrupted bilateral
support from 647 to 147 ticks. None of these rules shipped.

### Seated effort in the unified recurrent controller

V3 adds four signed readouts of the existing six cells, one for each
hip and knee. The 47 inputs and 18 earlier outputs stay in place.
Upgrading v1 or v2 sets the new 24 weights to zero. The resulting
actor has 462 coefficients. During the seated fold, each new output
can offset up to the original positive position term in either
direction. The old gain, velocity damping, request filter, anatomical
muscle solve and load gate for pushing up stay in force.

The first two seated practice bouts explore the whole actor. In the
last bout the three matched bodies explore only the new readouts.
Other requests still respond to the body through the same network.
The PPO likelihood skips the deterministic channels and inactive
decisions. The four rows get an independent gradient norm budget for
this exercise. The other bodies continue their ordinary training.
The paired audit counts the ticks when modulation is enabled and
reports its largest absolute coefficient before multiplication by
the positive position term. This measures controller use. It does
not establish that a muscle generated more force or that Ana rose.

To keep a landing policy fixed, pass `--recover --transfer-only` to
`scripts/ana-stability-ppo.mjs`, or select one worker with the
`transfer_stream` workflow input. This limits exploration and actor
updates to the last 24 coefficients throughout training. The critic
can still learn. Batches without enabled decisions count as zero
updates. The report compares all 438 frozen coefficients in every
paired and final checkpoint with the starting actor. As usual the
checkpoint loads directly into the single studio controller.

A local training run with seed 10509, exploring all outputs without
the focused last bout, completed 30 updates on 24,495 decisions.
The upgraded default actor gave byte-identical reports to v2 across
eight ordinary nine-second studio falls with sweep seed 3991. Seven
reached sitting, five planted both feet for 100 ms, none lifted.
The trained pilot reached six seats and two plants. One previously
clear landing produced 4.1 kN of simulated head contact. This pilot
was rejected. The isolated exercise tests whether training just the
four new rows can preserve the approach to a seated transfer.

[Matched studio reports and practice counts](captures/ctrnn-transfer-pilots.json)
include the second pilot, trained with `--recover --transfer-only`
on seed 10509. Four of 30 batches had no eligible decision. The
remaining 26 updates used 11,246 decisions with maximum replay error
1.36e−6 or less. All 438 frozen actor coefficients were identical.

On sweep seed 3991 this preserved every seat timestamp and the five
sustained plants. The longest transfer grew from 16 to 20 ticks, still
below the 24-tick criterion. In the seventh fall the longest finger
overload rose from two ticks to 44 (183 ms). This fails the safety
screen. Neither pilot produced a sustained lift or recovery. The new
readouts remain zero by default.

### Seat-entry practice on GitHub, run 52913841195

[Two workers](https://github.com/danbri/glitchcan-minigam/actions/runs/52913841195)
trained v2 at ff8daebe9, before the transfer outputs. They added
521 updates on 415,492 active decisions. The [resumed worker](captures/ctrnn-52913841195/stream-1-summary.json)
planted both feet in 4 of 21 early seat rehearsals. The
[fresh worker](captures/ctrnn-52913841195/stream-2-summary.json)
did so in 14 of 21. The 42 rehearsals came from 14 landings. None
transferred weight for 100 ms. All seven delayed training requests
activated recovery, but none reached sitting.

In 18 frozen comparisons, candidates sat in 14 of 54 falls against
13 for the reference, planted in 3 against 6 and had 3 sustained
finger overloads against zero. Neither side sustained transfer,
lifted or stood. The [first](captures/ctrnn-52913841195/stream-1-get-up.json)
and [second](captures/ctrnn-52913841195/stream-2-get-up.json)
final actors recovered in zero of 14 additional studio trials.
Neither stream qualified. Both v3 workers will start from the shipped
actor, with one restricted to seated transfer. Each uses its own seed
and matched reference. Cross-worker totals are descriptive.

### When to practise bringing the feet in

A [diagnostic on three GPU bookmarks](captures/recovery-foot-approach.json)
compared the same bilateral muscle efforts before and after foot contact.
It started with the shipped actor on 60f107e74. Each effort lasted 1.6 s.
In order, the records show the unperturbed control followed by pairs
of trials with 0.2, 0.3 and 0.4 s of initial effort. The first phase
requested trunk and hip extension and knee flexion. Each pair tried
opposite shoulder directions. The second phase requested a forward
fold. All requests passed through the existing muscle allocator.

After a −38 N·s shove the horizontal distance between the centre of
mass and foot midpoint was closing by 24 cm per 100 ms. One effort
held the transfer score for 126 ticks. Repeating it in the same seat
after the feet settled gave zero ticks. On a −51 N·s landing the same
effort overloaded the fingers for 44 ticks. None of these diagnostic
efforts produced a lift. No sequence was installed.

During the middle bout of seat practice the trainer now saves the
fastest inward movement after sitting and before sustained loading,
while the pelvis is still supported. It replays the entire mechanical
and neural state. Without such a sample it uses the previous supported
bookmark. The three peers explore independently. Within each peer the
matching flexion and extension innovations on both sides have correlation
0.8. The PPO log likelihood and gradient use the inverse pair covariance
as well as the temporal correlation. The noise is absent during evaluation.

### Pelvic pressure and moving ground

[Twenty-four diagnostic trials](captures/recovery-ground-height.json)
used the shipped controller and experimental terrain in a private WebGPU
test. A downhill grade extended 0.95 m behind the level starting area.
A second set used a level perch 12, 20 or 28 cm high with a 32 cm ramp
to the lower surface. Values are grade ratios or perch heights in metres.
Each impulse was applied 0.8 s after standing. Hold lengths are 240 Hz
ticks. These surfaces were used to test the measurements only.

On the 20% grade, the −38 N·s trial held the transfer score for 1,138
ticks. Its longest uninterrupted shift was only 16 ticks. A shift requires
the usual bilateral support and clear head with twice the lighter sole
load above pelvic load and no finger overload. This is conservative for
uneven stances. The reward now scales foot support credit by this load
share and rewards sustained unloading. A shift does not count as a lift.

Two ramp trials met the old 100 ms clearance rule. At their highest
qualifying samples the pelvis was still about 5 cm below its seated
world height. The training trace and studio audit now keep the ground
height. Hip lift must clear both the seated and current floor. Kinetic
energy credit uses the change in world centre of mass height. Replaying
all 24 traces removed both false lifts. None ended standing.

Use `--recover --rise-only` or the GitHub `rise_stream` input to train
the six recovery arm and four transfer rows together while preserving
the 402 actor coefficients used for ordinary balance. The earlier
`--transfer-only` option freezes 438 coefficients. Choose different
workers for the two restrictions. The audit verifies frozen prefixes
at each paired checkpoint and at the end. All modes load the same
WebGPU controller with no runtime switch for the training restriction.

### Bringing the feet in, local WebGPU comparisons

[Four PPO pilots and a frozen reference](captures/ctrnn-approach/sweeps.json)
used the same eight nine-second seat trials (seed 3991). Training seed
10509 supplied one landing for repeated seat practice per pilot. Each
pilot started from the default. The first two predate the pelvic pressure
reward and shift measurement. Holds require 24 consecutive ticks at
240 Hz. A plant, a transfer score and a lift are separate measurements.

| Practice | PPO updates | Sat | Planted | Transferred | Lifted | Recovered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Default | 0 | 7 | 5 | 0 | 0 | 0 |
| Inward approach, independent noise | 30 | 7 | 3 | 0 | 0 | 0 |
| Paired noise added | 30 | 8 | 3 | 0 | 0 | 0 |
| Pelvic load reward added | 26 | 7 | 5 | 0 | 0 | 0 |
| Same reward, only ten recovery outputs trained | 27 | 7 | 5 | 1 | 0 | 0 |

The [restricted actor](captures/ctrnn-approach/rise-only.json) preserved
the first 402 actor coefficients. It sustained the transfer score for
32 ticks on the first shove, up from 16. The separate load shift rose
from 25 to 30 ticks. Peak supported hip height stayed below 10 cm.
On the eighth shove its longest foot plant fell from 1,294 to 62 ticks.
On the sixth its peak head contact rose from 2,058 to 2,268 N.
Keep this checkpoint for comparison only.

The [studio Get up tests](captures/ctrnn-approach/get-up.json) at
9e6b436a7 used seed 9183. Both actors sat once in seven trials and
recovered zero times. Neither reached sitting in the three variants
of the Holosuite shove, including the delayed request. These trials
are nine simulated seconds each. Reproduce from lucidleangoose with

```sh
node scripts/ana-motor-webgpu.mjs --get-up --seed 9183
node scripts/ana-motor-webgpu.mjs --get-up --seed 9183 --checkpoint docs/people-body/captures/ctrnn-approach/rise-only.json
```

### First v3 GitHub trials, run 52919967900

[Both workers](https://github.com/danbri/glitchcan-minigam/actions/runs/52919967900)
started from the shipped weights at 60f107e74, before the inward
approach practice and pelvic load reward. Each ran 24 comparisons
of frozen checkpoints with the default on three falls each. The two
workers used different seeds. Counts below compare each to its own
reference. They include successive checkpoints of the same policy.

| Worker | Updates | Decisions | Sat | Planted | Transferred | Lifted | Recovered |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [All weights](captures/ctrnn-52919967900/stream-1-summary.json) | 708 | 552,327 | 26 → 21 | 21 → 12 | 1 → 1 | 0 → 0 | 0 → 0 |
| [Four transfer outputs](captures/ctrnn-52919967900/stream-2-summary.json) | 399 | 128,038 | 20 → 20 | 12 → 12 | 1 → 2 | 0 → 0 | 0 → 0 |

The extra transfer on [worker 2 at update 49](captures/ctrnn-52919967900/stream-2-paired-1.json)
lasted exactly 100 ms. In that [matched fall](captures/ctrnn-52919967900/stream-2-trial-1.jsonl)
minimum pelvic load during support actually increased from 26.6% to
34.9% of body weight. Training repetitions from saved seats produced
17 sustained transfers in 198 attempts on worker 2, alongside eight
finger overloads. None of the 18 delayed training requests reached
sitting. Final studio checks for [worker 1](captures/ctrnn-52919967900/stream-1-get-up.json)
and [worker 2](captures/ctrnn-52919967900/stream-2-get-up.json) recorded
zero recoveries in 14 attempts. No checkpoint qualified for deployment.
