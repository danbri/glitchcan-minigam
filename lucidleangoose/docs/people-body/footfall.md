# Short forward steps on the Heath

21 December 2026. In a WebGPU browser open [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=footfall&v=heath-footfall-1)
or [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=footfall&v=heath-footfall-1).
The step count increments on landing. The camera follows the hips.
Marks on the sides of the mat stay 25 cm apart in world space.
Tap **Brake** while a shoe is in the air, let the person settle,
then tap **Step**. **Push 5** applies a forward shoulder impulse of
5 N·s at the next physics tick. Try cutting muscle drive in the drawer.
Reset after loss of support.

[Mira2’s SDF legs](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=footfall&model=sdf&focus=legs&v=heath-footfall-1)
· [Eli in splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=eli&solver=avbd&test=footfall&model=splat&focus=legs&v=heath-footfall-1)
· [Download Ana’s walk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/footfall.mp4)

## What drives a step

The [controller](../../src/engine/characters/avbd-step.js) runs at
120 Hz in the spatial [AVBD workgroup](../../src/engine/characters/avbd-frontal.js).
One invocation per body reads the previous contact multipliers and
link positions and velocities. The other lanes use the same result
to update the antagonist demands. The controller has four phases.

1. Transfer weight towards one shoe. Require more than 78% of body
   weight there, less than 16% on the other foot and sufficient progress
   of the projected centre of mass and the forward balance reference.
2. Flex the free knee. Wait until the lowest of four shoe corners
   clears the level floor by 19 mm and load drops below 1% of weight.
3. Advance the flexion target. Steer the free hip from the lateral
   centre of mass projected 320 ms ahead. Limit the requested lateral
   spacing to 109–175 mm. Counter-swing the arms from measured ankle separation.
4. Start extension when the ankle is close enough and the shoe has
   slowed. Count a landing once the foot takes more than 8% of weight
   and the excess bend request is below 0.22 rad. Exchange roles.

The thresholds, gains and rates are hand tuned. The 135 mm request
is a target ankle separation. The actual length, phase duration and
ground reactions emerge from the solve. The controller never writes
a link position, velocity or foot pin. Only the bounded antagonist
pairs supply active torque. They use fixed moment arms, opposing tensions
and joint impedance. The moving bones then drive the tissue columns
and clothing. Tissue deformation has no reaction force on the bones.
Each link has three translations, pitch and roll. The head rides the
trunk. There is no pelvic yaw, articulated toe, muscle volume solve
or vision of the path ahead.

The browser submits elapsed half ticks, physical parameters and user
commands. It reads 192 bytes of status at most once per 70 ms.
The drawing code follows the same pair of GPU body records for the
clothed mesh and the SDF and splat bindings. The ordinary walk, street
scenes and [lateral bank experiment](impulse.md) retain their controllers.

## Measurements

[Twenty seconds from rest after warmup](footfall.csv), Chromium
SwiftShader, same controller and floor. Distance is the forward
translation of the trunk centre. Slip is the largest horizontal
displacement in a single 1/120 s tick of a sole corner carrying over
20 N at both endpoints. It excludes touchdown, liftoff and unloaded
corners. It does not bound total slide over a stance.

| Person | Contacts | Travel | Peak slip | Largest pin gap | Mean sweeps |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ana | 20 | 3.485 m | 0.65 mm | 0.28 mm | 25.30 |
| Mira2 | 21 | 3.828 m | 0.04 mm | 0.46 mm | 24.00 |
| Eli | 20 | 3.478 m | 0.35 mm | 0.23 mm | 26.07 |

[Sixteen independent street profiles](footfall-cast.csv) each took
six steps in six seconds. This checks the profiles in a batch on level
ground. No street rendering or person-to-person contact ran in that test.
Mira and Leon have the same solver parameters and returned identical
numbers. The shared lower limb lengths and controller still make
these people move alike. The shared facial scan is unchanged.

[Eight-second interventions](footfall-perturb.csv) start from the same
state for each person. A 5 N·s forward push at tick 301 changed the
trajectory but all three finished with eight contacts. Starting from
the other foot also worked. They stopped for brake commands at ticks
250, 301 and 375 and took further steps after a restart at tick 601.
Cutting drive at tick 301 lost support 28–30 ticks later. Removing
friction instead produced 19 mm of peak slip and loss at ticks 367–372.
The loss guard freezes a trial at a low trunk or large pitch or roll.
Eli’s passive collapse hit a 28.33 N·s residual at the sweep cap.
The adaptive stopping threshold is not a guarantee at the cap.

## Cost and scope

[Wall time](../../scripts/heath-sweep-cost.mjs) in ms for one simulated
second of Ana, Mira2 and Eli together. Restore the same state for
each repeat within a policy after three seconds of walking. Check
the physics clock of every body before and after timing so an early
freeze cannot count as a speed improvement. Samples include dispatch,
command uploads and waiting for the queue. They exclude drawing,
compilation and readback.

| Sweep policy | Four samples in ms | Median in ms |
| --- | --- | ---: |
| 16 | 367, 231, 419, 257 | 312 |
| 32 | 607, 687, 490, 462 | 548.5 |
| 64 | 1041, 996, 874, 897 | 946.5 |
| Adaptive | 604, 522, 435, 408 | 478.5 |

The adaptive policy is the one used for the longer contact tests.
The short timing window alone cannot establish that a cheaper policy
works over 20 seconds. These are software Vulkan results. Hardware
GPU throughput, mobile frame time, VR comfort and parity with a
production muscle solver remain unmeasured.

## Failed attempts

The first Ana test with a 160 mm request crossed her free shoe
towards the support leg. At tick 120 the shoe centres were only
108 mm apart. She lost support after one landing. A fixed spread
of 187 mm also failed. At tick 138 she touched down with her
centre still on the previous side. The new leg took most of the
weight before her mass could cross and she fell back. It is
possible to lift both shoes in turn and still fail the transfer.

[Lean](../../lean/VBD.lean) checks the signed landing aim in the unclamped region
and its mirror symmetry. These identities concern the control
input. The foot itself can miss the aim.

A faster controller that allowed swing at 10 mm clearance fell after
nine landings with Eli at a 130 mm request. At 158 mm both Eli and Ana
fell after three contacts. Keep those as challenges for a longer stride.
The first brake controller stopped then rolled over several seconds
later. More ankle damping during the stop kept both feet loaded.
Restart initially assumed support on the right and failed for Ana and
Eli. Select the forward shoe if the ankles differ by over 35 mm.

## Checks

[Replay](../../scripts/heath-footfall-batch.mjs) compared four seconds
of one tick per dispatch with mixed batches of 1 to 21 half ticks.
Ana and Mira2 each landed four times. All 2,016 floats per checkpoint
matched at 84 checkpoints, including the published body and tissue state.
The first touch trial caught the hip display reading a motor slot.
The display now reads the actual hip from posture. At the same test
frame Mira2’s mesh and SDF both reported 0.3682 m at the hip, two
landings and 1,038.5 N under the right foot. Front and oblique views
show that the skirt can hide the moving knee. The analytical leg shapes
and translucent splats are coarse diagnostics. Clothing and the drawn
soles can differ from the four corners used for contact.

## Reproduce

From `lucidleangoose/`, with Chromium WebGPU and the repository Lean
toolchain available, use the following commands. `TABLE` selects a CSV
destination for the numeric trials. The traces use independent bodies.
The film samples five solver ticks per frame.

```sh
export CHROMIUM=/usr/bin/chromium
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
node scripts/heath-footfall.mjs
node scripts/heath-footfall.mjs --perturb
node scripts/heath-footfall.mjs --cast
node scripts/heath-footfall-batch.mjs
node scripts/heath-sweep-cost.mjs --footfall
HEATH_SHOTS=/tmp/views node scripts/heath-wardrobe-smoke.mjs --footfall
HEATH_SHOTS=/tmp/walk node scripts/heath-wardrobe-smoke.mjs --footfall --record
ffmpeg -framerate 24 -i /tmp/walk/step%03d.jpg -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -movflags +faststart /tmp/footfall.mp4
```

For a new caller use `makeBodyAVBD(device, profiles, 1, {spatial:true,
walking:true, sweeps:'adaptive'})`. Give each actor a `stepLength` in
metres, initially 0 for warmup and then 0.135. Set it to 0 to brake.
A negative `transfer` chooses left support from parallel feet.
The forward variant currently accepts level ground only.


## Next test

The current 0.17–0.19 m/s is a cautious exercise. First measure the
heel and toe loads through the whole stance and the actual shoe pitch
at liftoff. Try an articulated toe and a trailing ankle push controlled
by load and projected mass. Compare longer steps on the same three
bodies, both starts, varied brake points and zero drive. Keep the
short-step trial reproducible. Validate actual stride timing against
recorded walks before using it for the street crowd.
