---
name: whole-body
description: Move a muscle-driven animal of Lucid Goose (lucidleangoose/) by goals, not keyed limb curves - whole-body control on the anatomy (src/engine/characters/whole-body.js over anatomy.js; re-exported by tetrapod.js). Covers the abduction joint and climber's shoulder (withAbduction), the free trunk, holds and reaches as goals, the support polygon and margin gating, the virtual-model weight shift, limb IK (seeds plus damped least squares), the joint servo for fast reaches (swats, Froude-timed), placing a hand, grips on level holds, kinematic yaw turns with remapped grips, and the rooftop stand that runs it (Crumble on One Canada Square, worlds/rooftop-stand-sim.js) with its flyer (flyer.js), flock (flock.js) and minds. Use this when a creature must reach, swat, grab, climb, perch or balance; when a hand does not get to its hold; when a body sags, drifts or falls over during a reach; or when measuring what such a scene costs.
---

# Whole-body control: goals in, muscle activations out

## Routed Ana muscles · 27 December 2026

Read [the work audit and rejected midpoint trial](../../docs/people-body/ana-work.md). The experimental Balance task has `solver=paths` (reference with a per-step audit) and `solver=paths-gpu` (shader, pending browser parity). These are branch options. The ordinary solver and other tasks still use their previous mechanisms.

- Every voluntary moment must come from tension times the signed lever of a named path. A request from a policy or user is input to recruitment. Never add the unachievable remainder to the joint. Leave the camera-facing head transform disabled in strict mode.
- [Mechanical SDF](../../src/engine/characters/muscle-body/osteology.js) stores mm in a link frame. Mirror +Z for the other side. Attachment seeds fit to that field, guides only redirect a path. Do not treat baked voxels as individually named muscles. The display signal flows only from the actuators to older tissue art.
- Test signed derivatives, a single-muscle intervention, a joint torque fault, and a no-strength fall after each change. Account for any push, gravity, energy stored or returned by tissue and contacts, and both positive and net integration errors. Run the Lake and GPU checks in the record. Do not claim numerical passivity from a rational identity.
- Geckospeach reads the maxillary volume and opening from `ana/sinuses.js` on the experimental route. Keep [the full speech notices](../../../third_party/geckospeach/README.md) with the files. The results use one-dimensional acoustics. Keep the Glassvoice reference distinct from imported software.

## AVBD walkers on the Heath · 21 December 2026

For the current WebGPU bodies start at [variation and failures](../../docs/people-body/variation.md), [affordances](../../docs/people-body/affordances.md) and [the session map](../scene-direction/session.md). Earlier rooftop controls below use a different implementation.

* Trace each voluntary action from a sensed quantity to bounded recruitment, tendon pull, joint moment and motion. A line of action through the pivot gives no leverage. Vary angle, check the signed moment arm against the change of path length, and check pull times arm against torque. Test isolated agonist and antagonist pulses, ablation, strength limits and passive range under load. Show the same via points, insertion, axes and solved pads in the anatomy and clothed views. A visible belly of muscle does not establish actuation.
* Inspect `avbd-body.js`, `avbd-frontal.js`, `avbd-step.js` and `avbd-seat.js` in `src/engine/characters/`. The Heath walk runs eleven articulated links per island, a phase controller and bounded drives. The ankle pair has more detailed routes. Volumetric VBD remains a separate experiment. Distinguish sensed, inferred, authored, controlled and cosmetic quantities in any report. Trace segment motion, tension, speed, support, slip, effort, reserves and pain or fatigue proxies individually. Do not label a diagnostic as an interoceptive loop unless it affects the next decision.
* Compare matched states before perturbation. Apply a shoulder impulse once. Sum mass-weighted momentum change and subtract the difference in external support impulse, including drag where applicable. Compare signed pushes over gait phases, swapped masses, step count and time to loss. Fixed travel triggers can mask mass effects. An early forward reach overloaded the ankle. See [the paired measurements](../../docs/people-body/reactions.md).
* Check lateral sway, axial counter-rotation, heel contact, pressure moving to the forefoot, toe flexion, clearance and settling. React to pressure transfer, velocity and capture error. Test asymmetric arm recovery, braking and resumption. A gravity-dependent projection interval around sqrt(height / gravity) is a candidate for the next Titan test. The current 0.32 s assumes Earth. Avoid interleaving contact-surface changes and dual iterations. The unstable stone test injected 21.88 N·s. Freezing the selected top per tick reduced the maximum residual to 0.081 N·s. Both walkers still lost support on every uneven test.
* Detect lost seating from pressure history and descent. Compare return, partial support, complete removal and reflex disabled. The protective arm response changes the forces. Neck pitch has one-way coupling. A startle is not a successful rescue. Require an actual hand load or recovery step before claiming one. Test disappearing supports without passing the edit flag to the reflex.
* For the reported phone judder, check that the photographed hip and the camera follow the same submitted GPU state. Readback is for labels. Log actual step time, browser frame groupings, position in world and camera coordinates, acceleration and planted slip. Check pause, reset and resize. Never hide a slip by filtering just the mesh.

Record, numbers, captures and what failed: `docs/rooftop-stand-20261215.md`. The muscle model: `docs/crumble-c-anatomy-20261215.md`,
`docs/gpu-soft-physics-20261215.md`. Species: the `tetrapods` skill.

## Files

- `src/engine/characters/whole-body.js`: `withAbduction(body)`, `createWholeBody(sim)`, `limbIK`, `weightShares`,
  `supportMargin`, `hull`. No three.js.
- `src/engine/characters/anatomy.js`: the options it relies on - `spec.abduct` (an abduction joint per limb),
  `limb.support` (hold height), `step(dt, { drive, free, force })`, `remapContacts(fn)`.
- `src/engine/characters/flyer.js`: lift, drag, beat thrust, bank-to-turn autopilot (`steer`, `autopilot`), hits.
- `src/engine/flock.js`: boids for any species (separation, alignment, cohesion, goal, avoid, threats, alarm, wind).
- `src/worlds/rooftop-stand-sim.js` (the scene, no drawing), `rooftop-stand.js` (the drawing, cameras, controls),
  `ocs-roof.js` (the pyramid from map.json). Tests: `tests/rooftop-stand.test.js`.

## Switching from walking to a reach

Assign the supporting joint targets to one controller. For the small ape the walking
stance overrides the weight shift and the hand goes on timeout. Use `stance: false`
for the whole-body reach. This leaves the ground contact solver running. Measure the
actual hand landmark. It can miss by several centimetres even when the distal bone
reaches its commanded point. See `src/worlds/crumb-ape-reach.js` and `scripts/ape-reach.mjs`.

Check the margin using limbs that actually bear weight and compare it with the
planner's holds. Check during lift as well as at the end. At low control rates look
at the ground impulses between samples. Before adding a payload, reconcile the mass
the ground supports with `wb.mass`. For models where the solver already supports
the full mass, pass `totalMass` to `createWholeBody`. It subtracts head and limbs
when computing the trunk contribution to the centre of mass. Leave the solver's
mass intact. Older rigs default to adding the masses. The optional bench observer
`sim.solve.onContactStep(h)` runs after the reaction solve and before integration.
See `scripts/ape-support.mjs` and `docs/studies/05-figures/README.md`.

## Which hand is supporting the body?

Record three separate events. A hand can unload before the contact
solver clears its candidate and before the controller asks it to move.
For the Crumb trials, count a pad as loaded when it has a contact and
its vertical reaction exceeds 1% of body weight. Check at each contact
tick. Do not infer the load from the distance to the ground.

The default reach checks the margin inside the planned holds. Set
`reach.support` to `'measured'` to check the remaining loaded pads or
`'both'` to require both tests. The latter recovered four stopped lifts
in the study. It does not keep a hand planted during a shift. The
controller can still start the reach when the hand leaves contact or
the wait expires. Optional `reach.commit` keeps the first go decision
until the reach object changes or disappears. Reuse that object while
adjusting its target. See `scripts/ape-release.mjs` and the
[contact timeline](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/plate.html#release).

## A force at the hand

For a stance solve, bind `createSegmentLoad(sim, { limb, segment, t, offset }, evaluate)`
from `src/engine/characters/segment-load.js` to a point in the segment frame.
Assign the active list to `sim.solve.loads`. The solver supplies position and
velocity before contact at each substep. Write the force **on the limb** in
actor coordinates to `load.force` in the callback, in newtons. Clear the force
when released. Each object owns its equal and opposite reaction. Do not also
pass it as a force at the trunk. A positive external load uses JᵀF. A motor
trying to oppose that load would request the opposite torque.

Verify with `tests/segment-load.test.js`. The finite difference in work at the
actual offset must agree with the change in joint rate, on both sides and
for abduction, pitch and roll. The foot solver's friction point is different.

## How a goal becomes motion (no keyed curves)

1. Goals (actor frame): `holds {limb: [x, y, z]}`, `reach {limb: {point, time, wait}}`, `crouch`, `rear`, `lean`,
   `look`, `neck`, `surface(x, z)`.
2. Balance: the support polygon of the limbs that keep holding; the trunk's desired place moves the centre of mass
   over its middle BEFORE a limb lets go (a reach waits up to `wait` s for a 0.35 m margin).
3. A virtual spring-damper on the trunk's place (period 1.4 to 1.6 s) gives a horizontal force; it and each hold's
   weight share go through J^T into joint torques (feed-forward).
4. IK per limb (three-segment hinge chain plus abduction) gives set points; stance limbs aim from the DESIRED trunk pose
   (so they push the trunk there), moving limbs from the ACTUAL pose.
5. A reach with `time` adds a joint servo (stiffness from the period 2 x time); anatomy.js turns every wanted torque
   into activation of the muscles that can give it (Hill force-length limits capacity).

## Rules learned (each cost a run)

- A free trunk needs the weight-shift force, not just a moved set point: with set points only, 2 s moved him 0.3 m of
  1.5. The VMC force moved him 1.2 m in 2 s.
- Aim a moving limb from where the trunk IS. Aimed from the desired pose, hands landed 1 to 1.7 m off their holds.
- A stance foot cannot slide to a new hold (its friction anchor holds it): move it by a regrip (lift, reach, place).
- A hold is a level line (a cladding joint), not a point: keep the grip where it landed along it.
- Turning: the anatomy has no yaw; turn the actor frame slowly (0.3 rad/s), rotate trunk place, velocity and
  `remapContacts` by the opposite angle, then regrip limbs far from their places. Turn in steps of at most 35
  degrees, and only with all four holding; a body that tracked a circling flyer regripped every second and fell.
- Regrip only when the other three keep a 0.5 m margin; choose the limb whose lifting leaves the most margin.
- Swat at the last moment the hand can still be there (forecast minus hand travel under 0.12 s): long forecasts of a
  turning flyer miss by 15 to 30 m.
- A flyer's guidance must separate the turn from the speed: a velocity error toward a point behind it asks for a brake,
  and the flyer stalls in the turn.
- The contact layer is 2.5D: give flying bodies a height (`y`) and parts with lo/hi around it.
- Tracking filter gains are per step, not per second: an alpha-beta-gamma filter at 60 Hz with gamma 0.04 and 0.4 m
  of view noise put the acceleration estimate on its clamp (30 m/s2) every frame, and swats started 1 s early. Use
  0.35 / 0.05 / 0.002 and clamp at 15 m/s2 (velocity error 2.9 m/s on a 37 m/s dive).
- A swat from a hand on a hold is too slow: the arm is at full length on the roof and must swing 15 to 20 m. Raise a
  guard first (a reach to 0.7 of the arm towards where the flyer will be in 0.6 s, held while the dive lasts); the
  strike from the guard is short. Hits went from 0 in 10 runs to about 1 in 4 swats.
- Count the radii: the hand meets the flyer when he passes within the arm plus the hand's and his body's radii; aim at
  the point of the reach nearest to him, not only at points inside the arm.
- A sweep, not a stab: past the planned moment, keep the reach goal on the predicted place (or the nearest point of
  the reach) until the swing ends.
- A held flyer pushed out of the roof by the hard constraint is not a crash: count crashes only in flight.

- A reach to the edge of the arm's range comes out as a straight, locked arm (IK puts the elbow at 0 to 10 degrees
  at 0.99 of the arm): it reads as a log. Give the reach a shape as goals: `reach.bend` (least elbow flexion: the
  IK's limit moves in) and `reach.wrist` (the wrist joint's target in place of the hand's absolute attitude). A
  strike that winds up (elbow 1.1 rad, wrist back 0.55) and opens to elbow 0.55 / wrist +0.35 at the planned moment
  (minimum-jerk in age / time) measured 25 to 40 degrees of elbow and 20 of wrist at full reach, for 0.95 of the
  arm's length. `reach.whip` sets the servo pace from shoulder to wrist (proximal-to-distal).
- A perch on a steep face (One Canada Square's pyramid leans 53 degrees): holds far down the face put the feet out
  of the hind limbs' reach (7.7 m), the contacts landed 2 to 3 m off their holds, and the regrip loop ran 20 times a
  minute. A level body on level holds round its own height, its frame offset from the apex (and orbiting it as he
  turns), is stable: trunk 2 m under the apex and 4 m off its axis, all four holding 91 % of the time. Measure
  `all four holding` and regrips per minute before you change a perch.
- A creature that must be batted must come near: a flock's avoid margin grows with speed (4 + 0.8 x speed: 19 m at
  19 m/s), so a 9 m sphere round the body kept gulls 17 m from a hand. Mobbing passes (`flock.seek`, a tight margin,
  no shying from threats during the pass) bring them to 5 m of the head; a hand that starts on a hold still moved
  only 2 m in 0.85 s toward a gull, so bats stay rare.
- The fire pass in gpu-fire.js reads `shadow` as "the jet is drawn" (`power = shadow ? pose.fire : 0`): a placed
  scene that passed `shadow: false` (meaning no ground shadow) drew no flame at all. Use `ground: false` for no
  ground glow.
- Goals do not always need whole-body.js: the fox (`src/worlds/fox-body.js`) sends its fight moves straight to
  anatomy.js as `pose`, `look`, `alert`, `force`, `body.tone` and per-limb `support`. Use whole-body.js when the trunk
  is free and limbs hold places; use the anatomy's inputs when the body is on the treadmill under another layer that
  decides where it is (the fight's point masses). See the tetrapods skill, "The fox".

- Squibb's legs are not on whole-body.js yet (they are keyed by flight-pose.js and gait.js); his wings are the
  muscle model on every flight (docs/squibb-anatomy-20261215.md 11.3, 11.5). A paused driver must hold the
  character's clock too (`held`, tetrapods skill "Paused means frozen").
- A change to a flyer's attitude must not change the rooftop measures: with Squibb's pitch kept as an attitude
  (flyer.js `f.trim`) the 10 runs were identical to before (docs/rooftop/measure-pitch-20261216.json).

## Measuring

`node --test --experimental-test-isolation=none tests/rooftop-stand.test.js` (about a minute: two 120 s scenes).
`node scripts/rooftop-stand-measure.mjs [--runs 10] [--out f.json]`: grazes, swats, hits, the arm at full reach,
the perch, the gulls' nearest approach to a hand, cost per step (results in `docs/rooftop/`).
Browser: `node scripts/rooftop-stand-browser.mjs` (captures and per-part costs; software WebGPU: relative only).

## People (bipeds) on the same machinery (2026-12-16)

`src/engine/characters/person-body.js` drives a person's anatomy with this file's pattern without its balance layer:
IK set points within the joint limits (`chainIK`, the `limbIK` seed without the refinement: exact, no allocation),
`drive.angle` with a joint servo `drive.pd`, and feed-forward torques. The trunk is kinematic and no limb bears
weight (why: the goose-crowds skill, "The near people on the body engine"; `docs/people-body-20261216.md`).

## Stance contact (2026-12-16; `docs/ground-contact-20261216.md`)

`anatomy.js` has an opt-in contact solver, `body.contact.solve` (options or `true`); without it the old penalty
springs run unchanged. The fox (`FOX_SOLVE`) and Crumble (`CRUMBLE_SOLVE`) use it by default; the people (`PERSON_SOLVE`) since the
second pass. The loris now uses `LORIS_SOLVE` with equal weight shares (see `docs/loris-grip-20261216.md`). Measure with `scripts/stance-contact.mjs` (slip over the stride, touchdowns a stance, sag) and
`scripts/fox-slip.mjs --sim`; test `tests/ground-contact.test.js`.
- **A foot holds only when contact, muscles and swing agree.** The constraint alone (projected Gauss-Seidel,
  friction cone, an anchor in the ground's frame) held the paw but the muscles, still chasing the CPG, pushed it out
  of the cone. Three parts were needed: the contact as a constraint; stance set points from damped least squares in
  the trunk frame (the end stays where it is, the trunk height and pitch are corrected, a null-space pull to the CPG
  angles); and a swing path that lands the foot at ground speed (a Hermite with the ground's velocity at both ends).
  Leave out one and the foot slides again (the eight removed fox fixes in the tetrapods skill each did one part).
- **Solve the normal first, then friction.** A 3x3 block solve per contact dropped all three impulses when its
  normal came out negative: a foot 4 cm in the ground got no force and the body sank. Scalar normal (`λn ≥ 0`), then
  the 2x2 tangential rows clamped to `μ λn`.
- **Soft normal, from the pad's spring-damper.** A hard normal (Baumgarte push-out) made a standing body chaotic.
  The implicit spring-damper as compliance (`γ = 1/(h (c + h k))`, target `k pen / (c + h k)`; `soft.k`, `soft.c`)
  is stable, but the trunk still rings without extra trunk damping (`trunkDamping`: 20 fox since the strength change, 3 Crumble). Open.
- **Speculative contact stops the bounce.** A foot that will reach the ground in this substep is a contact now; it
  stops at the surface and does not go in and spring out. Touchdowns a stance: Crumble 1.0, the fox's trot 1.0 to 1.1.
- **Never ask a holding end up** (`press: 0`): a height correction that lifts a stance foot unloads it, and an
  unloaded late-stance foot drags. Weight share `sin(π phase / D)^profile`, divided by the support share of the cycle.
- **Standing needs a horizontal hold.** With the gait level under 0.1 the stance targets also hold each end at its
  neutral place; without it a free standing body drifted under a small push.
- **No null in number fields.** `j.stance = null` then numbers boxed every store (allocation 560 to 800 KB a frame);
  NaN is the "none" value, tested with `x === x`. And `undefined === undefined` is true: guard the stance branch with
  `solveOpts` too, or the spring path reads a stance target that does not exist.
- **Measure several species together.** Run `node scripts/anatomy-chromium.mjs mixed` and the
  `person` and `fox` controls in separate processes. Check motion hashes in the same runtime.
  A different object layout for each species can cost more in combination. Read mass, length and
  splay once per outer step, after drive inputs, so edits between steps reach both contact solvers.
  See [the fixed actor test](../../docs/anatomy-allocation-20261216.md#chromium-with-the-same-actors).
- **Name clash**: in `createFoxBody` an inner `function solve` was hoisted over a `solve` option, so the option did
  nothing. The option is `contactSolve` inside.
- Kept off (each measured no better or worse): `release` (end the stance when the load goes; it helped the simulated
  paw but broke the drawn paw's clock), `blend`, `clear`/`retract` (CPG level), `vmc`, `vertical`, `predict`,
  `swingNull`, `legDamping`, `accept`.
- **Cost**: about 1.7 to 2 times the springs (fox 0.17 to 0.37 ms, Crumble 0.17 to 0.28 ms a frame in Node; 7 pack
  foxes 1.17 to 1.94 ms). 3 iterations are enough for the fox and Crumble.
- **Not yet built on this file's support polygon**: the stance controller keeps the trunk over the feet itself.
- **The ground's motion under the frame (second pass, section 7).** `step(dt, { ..., turn, drift, pivot })`: the
  anchor and the tangential target move with `v = (-vx - turn (z - pz), -speed - vz + turn (x - px))`. Pass the
  frame's real turn and drift (the people: the root's move and the pelvis's sway; the fox: its yaw rate), or a held
  foot is carried round with the body in a turn. A limb with no abduction joint gets only the along-body part: a
  planar leg cannot follow the sideways part, and asking it made the fox's paw skid and land again (1.11 to 1.67
  touchdowns). The fox has abduction now (`RED_FOX.abduct`, strength 2 body weights): slow turning trot 0.23 to
  0.10 of the stride (size 1); size 4 0.42 to 0.31 (still far off: 1.6 rad/s in Froude time).
- **Sole points** (`limb.sole`: `{ length, offset, prefer }` on the last segment): the contact is on the lowest point,
  with a hysteresis; on a roll the anchor moves to the new point and the end's velocity is not updated that substep.
- **Whole-body drive and the stance controller**: on a stance joint the drive gives no angle and no torque; with
  `solve.servo` its servo aims at the stance set point; the null-space goal is the drive's angle (the planner's).
- **Height control (`vmc`) with the goal's motion**: `heightV` (and `heightA`) feed the goal's rate forward; the
  people use `heightV` only (`heightA` made 7 cm dips). On the fox `vmc` made the gallop's sag worse (16 to 19 %).
- **Fox gallop sag is muscle strength** (section 9): at a stance share of 0.28 the feed-forward asks more than the
  agonists can give in 23 % of the stance samples. Trunk damping or solver settings only move it from 14 % to 6 %.
  Since 2026-12-16 (record `docs/fox-body-20261216.md` section 8) the fox's elbow, carpus, knee and hock take their
  strength from the gallop's sourced weight share and the skeleton's levers with a named reserve factor 2: sag at
  4.5 m/s 14 % to 2.2 %, but simulated gallop slip stays 0.06 to 0.11 with 1.2 to 1.6 touchdowns. The rest is stance
  control, not strength: a paw that is late to land is handed to the CPG's stance command, which lifts it again.
- **`m.gain` (anatomy.js, optional, default 1)**: scales one muscle's tone and reflexes in its activation, so a
  muscle made stronger keeps the reflex stiffness it was tuned with (the fox sets it from `spec.muscle.reflexAt`).
  Without it, the stronger fox bounced at the walk and trot. Every muscle record carries the field: a field on some
  records only made the hot loop polymorphic (anatomy time x2, +0.9 MB a frame).
- **`withAbduction` cost on the solver**: one more joint, two muscles and one more column a leg: +0.11 ms a fox
  (seven pack foxes 2.22 to 3.01 ms median, `docs/fox-body/strength/bench/`). Abductor strength 6 (the default) made
  the fox's drawn slow trot bounce; 2 does not.
- Tried and dropped (2026-12-16): a "seek" stance option (a stance end with no contact keeps reaching down along the
  swing's last target): it removed the second touchdown in one trace but not on average.


### Stance handover and turns (fox, docs/fox-body-20261216.md §9)

- A foot can touch in late swing, or remain above ground when the clock enters stance. Use `accept` for the
  first and `landing` (extension command in body weights) for the second. Never include an airborne limb in
  the weight sum. `liftForce` in body weights decays over `liftTime` seconds through the chain at lift-off.
  These are muscle requests. Check flight, standing and the friction cone when changing them.
- Predict the mid-stance foot on the turning arc with `foothold` in both simulation and drawing. Limit stance
  duration to the reach across the turn. Mirror the entire rest-plus-offset before world placement. A misplaced
  mirror can look correct on a straight track. Test both turn signs.

### The swing's ringing and the measure (fox, docs/fox-body-20261216.md §10)

- **Count the swing's ringing, not only the slip.** Count reversals of the swing end's height (3 mm hysteresis)
  per limb cycle. The slip measure does not see them: §9 had 3.5 a cycle at 0.5 m/s with good slip.
  `docs/fox-body/stance/evalone.mjs` prints slip, touchdowns and ringing over six seeds.
- **Swing damping belongs to the gait.** `swingDamping` 2 ends the ringing in the walk and trot, but it slows the
  gallop's short swing (4/9 gallop slip 0.11 to 0.26). The fox's GAITS table carries it (2, 2, 0, 0) and `setGait`
  writes it into `sim.solve`. Any solver option that helps one gait and hurts another goes in the gait table.
- **The contact system is chaotic: compare six seeds or more.** A third-digit change moved a three-seed score from
  0.074 to 0.099. Random search scores are selection bias until re-run on more seeds. A single drawn fight run
  (`fox-slip --fight`) moves 10 % between equal options.
- **Sample faster than the event.** At 60 Hz the slip measure missed short lift-off scuffs that 120 Hz saw.
- **A plan the leg cannot reach is a scuff.** A swing path that asks the paw past `swingReach` drags it.
- Do not switch branches in a checkout while a background run loads files from it: a search ran on the old
  `anatomy.js` for minutes after a `git checkout`.
- Tried and not merged (branch `wip/fox-stance`, 38f7c6d, deleted): a touchdown phase reset, a swing joint servo
  and a reflex scale for each phase. Worse slip than §9 in 9 of 10 cases.

### Rolling on a yielding pad

Check the visible surface under a planted limb and the forces on it. A fixed sphere carried
weight with 48 mm of daylight beneath Crumble's knuckles at frame 246. See the
[hand study](../../docs/visual-studies.md#study-03--a-hand-on-the-paving) and run
`node scripts/crumble-contact.mjs` to compare both hands, both levels of detail and the
720 Hz landing impulse. Use `--pace=0.5`, `--pace=1.5` and `--gaits` to stress the same asset.

- One offset `sole` gives the rotating centre in both swing and stance. Fit it to loaded
  poses over a range of angles. Scale all lengths with the animal, keeping the angle.
- Positive `padTravel` enables the yielding approach. Include rotation at the compressed
  tangent in the contact velocity, joint Jacobian and trunk lever arm. A centre can move
  while skin holds. Moving the centre alone increased apparent slip on both hands.
- Mark only the deformable end shapes with `pad: true`. The display can take up the
  penetration up to the travel limit. Leave the joints where the solver put them.
- Preserve the ordinary approach for rigid contacts. A global change raised one adult's
  median travel from 23 to 181 mm. Check all 84 rows of `node scripts/person-body-measure.mjs --roll`.
- Distinguish time in contact, time under load and travel of a piece of skin. The first
  hand held contact while losing its entire load for 23.6 ms. Comparing fresh surface
  minima confuses roll and slide. Transport the previous point in the knuckle frame.

### Entering a walk

Prepare a moving animal at its entry speed before the first visible frame. For Crumble,
keep the two seconds of preparation and ramp over the final three quarters of a stride.
Test the first 20 ms of each plant, restart and an abrupt start separately. The first
tick after a stop can get worse even when total slide falls. Run
`node scripts/crumble-patrol-contact.mjs` and the same command with `--stress`.
See [the patrol measurements](../../docs/crumble-patrol-20261216.md).

Measure both ends of a four-limbed body through a stop. Run
`node scripts/crumble-patrol-contact.mjs --minute`. Compare when the hands arrive,
the longest loaded rear slide, the force on restart and each loss of load within
one contact. Reducing a single pair's slide can move the problem to the other end.
Check 60, 72 and 90 Hz. A kerb response that helped at 60 Hz failed badly at 90 Hz.

Use `node scripts/crumble-patrol-contact.mjs --stops` to count ticks when a single
foot carries the body. At the second stop Crumble had 3 mm of rear slide and
spent 1.68 s on one foot. Check the end of swing when travel stops. The phase
can freeze while the gait level still calls for swing.

### Check a stop away from the usual phase

For Crumble, run `node scripts/crumble-patrol-contact.mjs --stops` and
`node scripts/crumble-cues.mjs` after changing the last step or arm lift.
The latter covers eight starting phases, a second request at 1.95 s and
a return from a pose held below eight pixels. Compare load after each
restart. Check both rear forces while the hands are up. A contact candidate
can carry zero load. Check the phase at frame 105 before accepting a change
that passes all three scheduled stops. See [the rejected swing change](../../docs/crumble-patrol-20261216.md#a-challenge-at-any-point-in-a-stride).

## Changing scale or adding effort

Run `node scripts/crumb-scale.mjs` and `node scripts/crumb-effort.mjs` from
lucidleangoose. Compare the worst stance with the mean. The stance proxy
measures the spread of near-ground samples. For a load, also inspect solver
impulses and relative pad velocity. Check the nominal support mass against
the baked field, encounter and street collision mass. Test the policy with
the effort observation hidden and visible under the same request. Log peak
load and recovery as well as speed. See [the experiments and sources](../../docs/physical-characters-20261216.md).
