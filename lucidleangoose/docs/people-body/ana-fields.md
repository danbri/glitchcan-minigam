# Ana's anatomical fields

29 December 2026 · Current implementation on `master`. Training remains stopped. [Shared design rule](../one-platform.md#anas-geometry).

## Source and consumers

The rest anatomy belongs to signed distance fields. Solvers and renderers can choose different resolutions. A surface triangle, clothing vertex, tetrahedron, contact proxy or print file cannot redefine the rest anatomy.

| Region | Current input | Derived representation |
|---|---|---|
| Trunk, limbs and feet | `src/engine/characters/skin-shapes.js` and `foot-form.js` | Skin bricks, a rendering cage, sampled fat depth and a fine foot field |
| Face and neck | `public/characters/ana-head.json` and the shared eye centre in `src/engine/ana/model.json` | GPU distance functions, also used at the neck in the offline body field |
| Forearms, wrists and hands | The arm and hand functions in `skin-shapes.js` | One extracted right surface in wrist space, reflected with reversed triangle winding and separate weights for the left. The articulated actor discards the wardrobe arm triangles. |
| Skull, bones and muscles | Sampled fields listed in `model.json` | Material labels, estimated fibres and attachments for the candidate tissue volume |
| Joint registration | Solver rest frames and `scripts/layers/ana-poses.json` | Transport from rest to the moving bones |

The field controls the visible face and neck in the ordinary and layered actor. Old links with the head form flag still work. Opening the compositor or resetting the layer cannot switch to the old face surface. The shadow proxy still uses that surface. The earlier [mesh neck fix](ana-neck.md) documents the previous renderer.

**Outstanding dependencies.** The old fitted face still supplies expression and appearance data, hair anchors and the shadow proxy. Eyes, teeth and the stored sectional head have legacy geometry. Existing bone and muscle grids were converted from reference meshes. Their historical conversion tools still depend on those assets. The wardrobe still stores unused arm slots for index compatibility. The live hand surface follows solver links and passive relief. It cannot establish the accuracy of joint axes, tendon paths, finger contact or nail geometry. Current arm extraction assumes bilateral rest symmetry. A genuinely asymmetric design needs a separate extraction for each side. The active mechanical model still uses separate link properties and collision proxies.

## The role of the tetrahedra

The **rest discretization** can be regenerated. The **running state** has a lifetime of its own. Keep rest coordinates, material regions, fibre directions, bone attachments and quadrature weights separate from current positions, velocities, strain and contact state. A renderer can resample the current deformation without changing the mechanical model. A running remesh would need a conservative state transfer and checks on mass, centre of mass, linear and angular momentum, stored energy and constraint impulses. The body must count mass shared with rigid links exactly once. This interface is still open. There is no live remeshing or new source of actuation in this change.

The rendering prisms are separate from the tissue tetrahedra. The latter cover the trunk and limbs, with cuts at the neck and wrists. Hands and head still need their own treatment. The current candidate has **10,663 nodes, 52,968 tets and 7,248 outer triangles**. The build checks finite positions, normalized attachment weights, positive rest volumes, index capacity, orphan nodes, closed skin and correspondence between the skin and tet boundary. Two builds gave identical decompressed volume data.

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

`src/engine/ana/tissue-drive.js` builds the right and left regional signals from the ordered paths in `rummage/paths.mjs` and the tendon order in `rummage/src/d3/hand.rs`. Both consumers bind the same 40-float buffer. A restarted or released actor supplies zero activation until its next commit. Changing batch order does not change which actor owns a signal. The motor continues to integrate forces from individual paths. The regional means only modulate deformation. Their weights are an estimate, with each path counted once. There are no intrinsic foot actuators in this model. The sinew labels have no direct activation and the hand labels have no supporting tets beyond the wrist cuts.

At setup and after a design change the worker assembles passive stiffness and sparse contributions by muscle group. The surface solver transposes them into rows so one compute invocation owns one matrix coefficient. Each step rebuilds from the passive value. No floating point atomics, accumulation across frames or CPU coefficient upload is needed. For the installed volume this removes a 185,520-byte host write per update (46,380 coefficients), with 741,720 bytes of additional persistent tables on the device. This is a data transfer count. It does not establish a speedup.

**WebGPU checks on SwiftShader.** Two actors with different strengths and intents produced 108 regional values across startup, reordering, omission and release. Maximum absolute error against the CPU calculation from the published pose was 5.96e-8. The active actor had forearm means 0.369 and 0.374. The separate GPU surface checks, including release after contraction, matched the reference within 0.0001 mm. A 22-frame dressed push on the rebuilt app advanced 88 ticks, peaked at 30.7 mm for one point and 9.16 mm RMS, and changed 645 of 31,464 pixels at fixed pose against zero for a still repeat. This is a transfer check. Greater excursion by itself says nothing about perceptual realism.

For the inner volume, 30% recruitment versus passive tissue produced 5.35 mm RMS difference in the reference deep bend. In the same local frame with contact disabled the GPU maximum errors were 0.01 and 0.02 mm. When the passive body was translated by 5 m the RMS error narrowly exceeded 0.1 mm. This translation sensitivity remains open. With contact enabled the existing comparison across two translated, equally recruited bodies reached 16.98 mm maximum discrepancy at individual nodes.

### From the tissue volume to the muscle and organ fields

The live solver now feeds its displacement buffer directly into `src/engine/characters/tissue-lattice.js`. The CPU finds a tetrahedron for each corner once, using the limb-aware rest binding. WebGPU transforms the nodes, interpolates the current deformation, rotates the offset of points outside the volume, blends in the shoulder correction and adds breathing. The muscle field still goes through the existing skin join and inverted-cell checks. Organs use their own bindings on that same volume.

The internal solver warms from the current pose over eight moving updates. It uses the bone transforms alone for the binding until ready. Pausing and changing views at the same tick preserves the state. Moving with the internal view hidden invalidates that state so reopening cannot apply old offsets to a new pose. A non-finite displacement or component of at least 40 cm suppresses the entire displacement field for that actor until the data is valid again.

The presentation rig supplies one world-space palette. On advancing frames the lattice pass normalizes its rows into the actor's own solver buffer and supplies body scale for contact. Every internal substep consumes those rows directly. WebGPU keeps the previous rows and transforms them together with the nodes when the whole volume turns. Warmup still uses host interpolation from the rest pose. A paused view can use its own presentation pose without changing solver history.

The latissimus and its tendon have their own corners on each side. `broad-back.js` fits the rest sheet, trunk weights and rib profile once. `broad-back-gpu.js` computes the humeral insertion relative to the chest, stretch and clearance over the moving scapula. It writes a weighted target per affected corner before lattice placement. It clears the correction when the arm hangs again. This is an estimate for the shape of the field, with no force applied to a link.

The original corner upload was 490,496 bytes and the original readback was 79,440 bytes per internal solve. With direct solver binding, the lattice stage initially used 38,416 bytes per draw. With GPU back glide, drawing both fields takes 8,096 bytes of dynamic lattice inputs for the installed model (168 transforms of 48 bytes, 24 bytes of control and two 4-byte breath inputs). The separate 8,064-byte upload per internal substep also goes away after warmup. These figures exclude persistent bindings, initialization, other solvers and the rest of the renderer. No hardware speedup has been measured.

In Chromium SwiftShader, `scripts/tissue-gpu-check.mjs --lattice` checks actors at 1.06 and 0.93 of reference size. It snapshots the reusable test rig separately for each pose. The maximum component error against CPU binding of the same GPU displacements was 0.477 µm over 24,172 bilateral muscle corners per actor. Each unilateral raise must engage the corresponding correction, leave the opposite side alone, and release on return to rest. The check also covers a twisted trunk, breathing, cold start, a bad displacement and recovery, paused projection, and consecutive whole-body transforms of just one actor. This measures transfer accuracy separately from the solver discrepancies above.

The source of the presentation matrices remains on the CPU. The surface and internal solvers are distinct and neither returns forces to the articulated model. The physical mass of the tissue is already included in the links. Before adding reaction impulses, split the mass budget and verify linear and angular momentum.

```sh
node --test --test-isolation=none tests/tissue-drive.test.js tests/tissue.test.js tests/soft-body.test.js
node scripts/ana-motor-webgpu.mjs --tissue
node scripts/tissue-gpu-check.mjs --lattice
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

Four transverse sections between 110 and 125 mm below each wrist now resolve four fingers. At 110 mm the previous straight field had only two connected groups. The new extracted arm has 7,673 vertices per side. The sampled absolute distance to the right field was 0.041 mm at the 95th percentile and 0.113 mm maximum. This measures extraction accuracy alone.
