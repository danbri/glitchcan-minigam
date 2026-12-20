# Hampstead Heath, Earth −1

The [live balance rig](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html) asks what a body can do when the controller can only excite muscles. Each test starts at rest. All lengths, forces, accelerations and impulses use SI units.

## Anatomy data and permissions

BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). See the [publisher's licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [4.0 is_a OBJ download](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip).

The adapted file [heath-body.bin](../studies/picture-house/heath-body.bin) contains a musculoskeletal subset of that adult reference. We selected 576 anatomical elements, changed axes, fitted the scale to the rig, simplified individual surfaces, recalculated normals, baked local shading and added binding and material identifiers. We used no external skin. The 216,790 vertices and 214,217 triangles belong to the close view only. This reference represents one anatomy. It supplies neither a population distribution nor measured muscle mechanics. The attachments, strengths, pressure response and controller are Lucid Goose approximations.

Regenerate with Node, NumPy, SciPy and fast-simplification 0.2.0 from the lucidleangoose directory. The builder checks the eight solver endpoints against the unsimplified bone and muscle or tendon vertices. The largest gaps were 0.007 mm and 2.554 mm respectively. These are registration checks. Selecting a nearby vertex does not establish the physiological line of pull or the area of attachment.

```sh
python3 scripts/build-heath-body.py isa_BP3D_4.0_obj_99.zip
```

SHA-256 of the concatenated uncompressed source OBJs used, in archive order, is `6e8718d08ea37383a81a2e346c4293bcb03eac8a3a13b41c5254749d49589787`. The resulting asset is `1a3a1d753281ffe74a53af95e80f581859e140c2c40f7e5c50f4ff45f162cf0f`. The publisher's LATEST URL can change. Check the source digest when rebuilding.

## The control boundary

[Enter on Earth −1](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.1658&lat=51.5615&body=earth-1&range=46&heading=334&pitch=20) and tap the screen. The earlier films remain in the [archive](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/).

The only agent action is muscle excitation. A shove is an external impulse. Reset sets initial conditions. The v44 sensing and action design informs this new [GPU kernel](../../src/engine/characters/reflex-balance.js). Each lane owns a 74 kg body. One tick takes 1/240 s of simulated time.

1. Estimate fore-aft balance from segment orientation and speed, support load and path stretch rate. These ideal signals stand in for vestibular, plantar and proprioceptive input. A 12-tick delay separates feedback from recruitment.
2. Convert desired moments to bounded excitation. Activation rises and decays over time. Active tension depends on length and shortening speed. Parallel passive elasticity and damping can pull but cannot push. These effective muscle groups have no separate series tendon state.
3. Each path connects different rigid segments. Circular guides keep the line clear of the joint centre. A path leaves its guide when the direct segment clears it. Account for lateral travel. Tension times signed moment arm supplies equal and opposite moments to the two segments. No desired moment goes into the equations of motion.
4. Solve the coupled foot, leg and upper body with gravity and external impulses. The ankle translates. Both contact points can lift. Heel and forefoot share a Coulomb friction bound. Resolve sticking together, then use a unilateral solve if necessary. Stop on excessive tilt before a collision would require modelling the rest of the fall.
5. The screen takes state directly from GPU storage. The [binding](../../src/engine/characters/reflex-bind.js) emits splat records for the same pose and force paths. The SDF and splat views are coarse proxies. In the anatomy view the atlas surfaces blend at the joints and change width with length. This is a surface approximation. There is no volumetric tissue, fascial sliding, fat or skin solve.

## Mechanical checks

In **Force paths**, choose **Ankle** or **Hip**. Drag for a side view. The ivory line marks the projected lever. Pulse one group at a time. A straight hip extensor chord lost leverage and reversed direction in deep flexion. The wrapped path retained its sign. The numerical test compares the geometric arm with negative path length change per radian, including the out-of-plane correction. The following are simulation values, without subject calibration.

| Bilateral group | Distal to proximal | Signed arm, mm | Change in joint rate after 25 ms, rad/s |
| --- | --- | ---: | ---: |
| Plantarflexors | Calcaneus to fibula | −64.19 to −42.53 | −0.0220 |
| Dorsiflexors | First metatarsal to tibia | +28.89 to +36.33 | +0.0101 |
| Hip extensors | Femur to posterior pelvis | −56.67 to −36.01 | −0.1703 |
| Hip flexors | Femur to L3 | +34.82 to +63.35 | +0.1481 |

Each row covers 121 relative angles. Ankle range is −40° to +20°. Hip range is −20° to +100°. Maximum discrepancy across the 484 samples was 0.0196 mm with a central difference half-step of 0.006 rad. The rate changes use 75 ms excitation pulses of +0.20 against an unpulsed control. With active drive disabled, a hip extensor pulse left every saved state value identical to the passive control. Passive bodies lost support under gravity.

On a frictionless plane, muscle action can move segments relative to each other. The horizontal momentum of the whole body must stay constant unless an external impulse acts. Independently summing each segment mass times its horizontal velocity gave a maximum drift of 0.0426 N·s across the four pulse trials. After a +14 N·s shoulder impulse the largest error was 0.0239 N·s. This includes the numerical integration error up to the tilt limit.

The [recorded run](stance-gpu.json) used Chromium SwiftShader, 64 bodies and 21 conditions with repeated lanes. Apply a horizontal shoulder impulse after two seconds. With feedback, −8 and +8 N·s displaced the centre of mass relative to the ankle by 29.37 and 27.15 mm. Recovery took 975 and 1,300 ms respectively. Both failed with frozen drive. Recovery means both leg and trunk remained within 1° of initial tilt and below 0.05 rad/s through the end of six seconds, sampled every 25 ms. At −14 N·s the foot tipped, moving the ankle with it. Zero friction at +14 N·s and the +50 N·s trial both failed. SwiftShader checks behaviour only. Quest performance remains unmeasured.

```sh
node_modules/.bin/esbuild scripts/heath-screen.mjs --bundle --format=esm --minify --outfile=docs/studies/picture-house/reflex.js
CHROMIUM=/usr/bin/chromium node scripts/stance-gpu.mjs
CHROMIUM=/usr/bin/chromium node scripts/heath-screen-smoke.mjs
```

Only the numerical test reads the state back. The screen test disables buffer mapping. The current model has five sagittal degrees of freedom, both legs together, straight knees and a single upper body. Before a step, separate the knee and test a moving patella, quadriceps, hamstrings and calf against load. Require signed arms, muscle-only action, passive controls and support forces again.
