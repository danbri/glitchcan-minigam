# Hampstead Heath, Earth −1

The [live balance rig](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html) asks what a body can do when the controller can only excite muscles. The standing trials below start at rest. [Walking, running, lateral shifts and ball strikes](heath-gait.md) include a separate reduced gait solver. All lengths, forces, accelerations and impulses use SI units.

## Anatomy data and permissions

BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). See the [publisher's licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [4.0 is_a OBJ download](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip).

The adapted file [heath-body.bin](../studies/picture-house/heath-body.bin) contains a musculoskeletal subset of that adult reference. We selected 576 anatomical elements, changed axes, fitted the scale to the rig, simplified individual surfaces, recalculated normals, baked local shading and added binding and material identifiers. We used no external skin. The 223,595 vertices and 226,596 triangles belong to the close view only. This reference represents one anatomy. It supplies neither a population distribution nor measured muscle mechanics. The attachments, strengths, pressure response and controller are Lucid Goose approximations.

Regenerate with Node, NumPy, SciPy and fast-simplification 0.2.0 from the lucidleangoose directory. The builder checks the twelve solver endpoints against the unsimplified bone and muscle or tendon vertices. The largest gaps were 0.007 mm and 2.554 mm respectively. These are registration checks. Selecting a nearby vertex does not establish the physiological line of pull or the area of attachment.

```sh
python3 scripts/build-heath-body.py isa_BP3D_4.0_obj_99.zip
```

SHA-256 of the concatenated uncompressed source OBJs used, in archive order, is `6e8718d08ea37383a81a2e346c4293bcb03eac8a3a13b41c5254749d49589787`. The resulting asset is `0c957c1de53f4223d2578348a19bc0b07dc7b1dcc7105751830891ececb357aa`. The publisher's LATEST URL can change. Check the source digest when rebuilding.

## The control boundary

[Enter on Earth −1](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.1658&lat=51.5615&body=earth-1&range=46&heading=334&pitch=20) and tap the screen. The earlier films remain in the [archive](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/).

The only agent action is muscle excitation. A shove is an external impulse. Reset sets initial conditions. The v44 sensing and action design informs this new [GPU kernel](../../src/engine/characters/reflex-balance.js). Each lane owns one body, 74 kg by default. One tick takes 1/240 s of simulated time.

1. Estimate fore-aft balance from segment orientation and speed, support load and path stretch rate. These ideal signals stand in for vestibular, plantar and proprioceptive input. A 12-tick delay separates feedback from recruitment.
2. Convert desired moments to bounded excitation. Activation rises and decays over time. Active tension depends on length and shortening speed. Parallel passive elasticity and damping can pull but cannot push. These effective muscle groups have no separate series tendon state.
3. Each path connects different rigid segments. Circular guides keep the line clear of the joint centre. A path leaves its guide when the direct segment clears it. Account for lateral travel. Tension times signed moment arm supplies equal and opposite moments to the two segments. No desired moment goes into the equations of motion.
4. Solve the coupled foot, shank, thigh and upper body with gravity and external impulses. The ankle translates. Both contact points can lift. Heel and forefoot share a Coulomb friction bound. Resolve sticking together, then use a unilateral solve if necessary. Stop on excessive tilt before a collision would require modelling the rest of the fall.
5. The screen takes state directly from GPU storage. The [binding](../../src/engine/characters/reflex-bind.js) emits splat records for the same pose and force paths. The SDF and splat views are coarse proxies. In the anatomy view the atlas surfaces blend at the joints and change width with length. This is a surface approximation. The reduced tissue model below drives local deformation. Fascial sliding and a full volumetric skin solve remain open.

## Loaded knee

Choose **Knee**, **Force paths**, **½×**, then **Bend both knees**. This adds 0.70 excitation to the knee flexors for one second. The controller still senses the body and recruits opposing muscles. A change in ground reaction follows from acceleration of the mass. The 240 Hz test begins with 8.02° of knee flexion.

| Added excitation | Peak flexion | Hip descent | Foot tilt | Peak load on both feet |
| ---: | ---: | ---: | ---: | ---: |
| 0.40 | 20.20° | 10.5 mm | 0° | 790 N |
| 0.70 | 31.71° | 29.3 mm | 0° | 890 N |
| 1.00 | 46.41° | 65.8 mm | 13.42° | 1,073 N |

For the middle trial, the patellar apex moved 13.4 mm down the femur and the bilateral quadriceps path reached 3.66 kN. These are predictions of the model. They need independent comparison with movement and force measurements. A prolonged flexor pulse against postural feedback is an antagonist test. It is an inefficient way to squat.

We fitted circles to two slices of the posterior femoral condyles on FJ3365. With the builder's axes in mm, select x ≤ 0, y < 447 and |z − 53| or |z − 105| ≤ 6. The mean of the two fitted centres gives the fixed hinge (−5.54, 427.22). FJ3387 vertex 566 and FJ3365 vertex 658 approximate the ends of the extensor route using FJ1441. FJ3366 vertex 194 and FJ3365 vertex 513 approximate the two ends of FJ1444. We selected monoarticular lines to isolate knee action.

The atlas supplies a patella (FJ3381) and no separate patellar ligament. Model a 17.7 mm line from the tibial tuberosity to the apex and a 40.29 mm long axis. The massless patella follows a taut route over a 33 mm guide offset 10 mm anterior and 9 mm distal in the femur. The distal tangent sets the lever. The ligament length error was under 0.002 mm during the three bends. This geometric approximation omits tibial rollback, cartilage contact, patellar tracking out of plane and biarticular muscles.

The first feedback gains amplified sway even at rest. A software sweep tested 128 gain and damping sets under the four shoulder impulses. We retained the original activation time constants and 50 ms feedback delay. The first ankle velocity update lost 1.35 N·s during a frictionless tip. Advancing linear momentum with gravity, floor reaction and external shove, then converting it to ankle velocity using the updated segment directions, removed most of that numerical error.

## Mechanical checks

In **Force paths**, choose **Ankle**, **Knee** or **Hip**. Drag for a side view. The ivory line marks the projected lever. Pulse one group at a time. A straight hip extensor chord lost leverage and reversed direction in deep flexion. The wrapped path retained its sign. The numerical test compares the geometric arm with negative path length change per radian, including the out-of-plane correction. The following are simulation values, without subject calibration.

| Bilateral group | Distal to proximal | Signed arm, mm | Change in joint rate after 25 ms, rad/s |
| --- | --- | ---: | ---: |
| Plantarflexors | Calcaneus to fibula | −64.19 to −42.53 | −0.2140 |
| Dorsiflexors | First metatarsal to tibia | +28.89 to +36.33 | +0.0956 |
| Hip extensors | Femur to posterior pelvis | −56.67 to −36.01 | −0.3883 |
| Hip flexors | Femur to L3 | +34.82 to +63.35 | +0.3375 |
| Quadriceps | Tibial tuberosity through patella to femur | +38.54 to +48.15 | +1.3756 |
| Short head of biceps femoris | Fibular head to femur | −42.82 to −20.89 | −0.3969 |

Each row covers 121 relative angles. Ankle range is −40° to +20°. Hip range is −20° to +100°. Knee range is −115° to +5°, with flexion negative in the kernel and reported positive in the table below. Maximum discrepancy across the 726 samples was 0.0196 mm with a central difference half-step of 0.006 rad. The rate changes use 75 ms excitation pulses of +0.20 against an unpulsed control. With active drive disabled, a hip extensor pulse left every saved state value identical to the passive control. Passive bodies lost support under gravity.

On a frictionless plane, muscle action can move segments relative to each other. The horizontal momentum of the whole body must stay constant unless an external impulse acts. Independently summing each segment mass times its horizontal velocity gave a maximum drift of 0.0002 N·s across the six pulse trials. After a +14 N·s shoulder impulse the largest error was 0.0001 N·s. This includes the numerical integration error up to the tilt limit.

The [recorded run](stance-gpu.json) used Chromium SwiftShader, 64 bodies and 28 conditions with repeated lanes. Apply a horizontal shoulder impulse after two seconds. With feedback, −8 and +8 N·s displaced the centre of mass relative to the ankle by 30.11 and 29.08 mm. Recovery took 1,650 and 1,725 ms respectively. Both failed with frozen drive. Recovery means shank, thigh and trunk remained within 1° of initial tilt and below 0.05 rad/s through the end of six seconds, sampled every 25 ms. At −14 N·s the foot tipped, moving the ankle with it. Zero friction at +14 N·s and the +50 N·s trial both failed. SwiftShader checks behaviour only. Quest performance remains unmeasured.

```sh
node_modules/.bin/esbuild scripts/heath-screen.mjs --bundle --format=esm --minify --outfile=docs/studies/picture-house/reflex.js
CHROMIUM=/usr/bin/chromium node scripts/stance-gpu.mjs
CHROMIUM=/usr/bin/chromium node scripts/heath-screen-smoke.mjs
```

Only the numerical test reads the state back. The screen test disables buffer mapping. The standing model has six sagittal degrees of freedom, both legs together and a single upper body. The frontal model adds lateral load transfer. Walk and Run use independent foot contacts.

## Continuous balance

[Run F](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&form=F) · [Run M](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?demo=1&form=M) · [Adjust tissue depth](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?view=tissue&form=F)

A knee bend and two opposing shoulder impulses repeat without resetting the pose. The [CMU dip](heath-knee-dip.md) provides a reference for timing. No animation clip drives the joints. The two forms share a fitted atlas, contact points and force paths. F is a sculpted variation. Body mass, form and local layer thickness are independent controls. Only mass changes segment inertias.

Both forms start at 74 kg with distinct depth profiles. The drawer remembers the seven local settings separately for each form until reload. The five-cycle regression uses its own fixed depths. On Chromium SwiftShader the exercise ran five consecutive 10.5 s cycles, 12,600 solver ticks in total. At 50 ms sampling intervals the maximum flexion in each cycle was between 31.68° and 31.71°. Fore-aft ankle displacement at each cycle boundary stayed below 0.001 mm. These are numerical stability checks for two-foot support.

Run `python3 scripts/build-heath-envelope.py` after rebuilding the body, with scikit-image 0.25.2 added. The builder closes and smooths the fitted anatomy to make a 54,000-triangle study surface. The face and hands are approximate. The body builder now assigns both femora and both kneecaps by anatomical name.

The [GPU solver](../../src/engine/characters/reflex-tissue.js) couples two layers per region. Each has density, thickness, shear stiffness, damping, displacement and longitudinal strain. Recruitment shortens and stiffens active tissue in the thigh, calf and glutes. Fat is passive. Changes in support velocity drive local inertia. The surface follows these displacements. They do not feed forces back to the skeleton. Local volume preservation applies to the fibre stretch transform only.

During the 74 kg, 0.70 excitation bend, peak thigh displacement was 1.83 mm in the inner layer and 4.59 mm in the outer layer, 25 ms later. Peak outer displacement reached 1.56 mm at the calf, 2.22 mm behind the upper arm, 6.27 mm at the abdomen, 8.62 mm at the glutes, 1.18 mm at the jaw and 4.15 mm at the chest. These are [simulated layer movements](heath-tissue.json), sampled every 25 ms. They still need comparison with measured human motion.

```sh
STANCE_TRACE=/tmp/heath.json CHROMIUM=/usr/bin/chromium node scripts/stance-gpu.mjs
CHROMIUM=/usr/bin/chromium node scripts/heath-tissue.mjs /tmp/heath.json
CHROMIUM=/usr/bin/chromium node scripts/heath-cycle.mjs
node --test --test-isolation=none tests/heath-forms.test.js
```
