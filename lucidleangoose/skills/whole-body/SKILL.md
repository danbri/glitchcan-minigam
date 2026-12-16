---
name: whole-body
description: Move a muscle-driven animal of Lucid Goose (lucidleangoose/) by goals, not keyed limb curves - whole-body control on the anatomy (src/engine/characters/whole-body.js over anatomy.js; re-exported by tetrapod.js). Covers the abduction joint and climber's shoulder (withAbduction), the free trunk, holds and reaches as goals, the support polygon and margin gating, the virtual-model weight shift, limb IK (seeds plus damped least squares), the joint servo for fast reaches (swats, Froude-timed), placing a hand, grips on level holds, kinematic yaw turns with remapped grips, and the rooftop stand that runs it (Crumble on One Canada Square, worlds/rooftop-stand-sim.js) with its flyer (flyer.js), flock (flock.js) and minds. Use this when a creature must reach, swat, grab, climb, perch or balance; when a hand does not get to its hold; when a body sags, drifts or falls over during a reach; or when measuring what such a scene costs.
---

# Whole-body control: goals in, muscle activations out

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

## Measuring

`node --test --experimental-test-isolation=none tests/rooftop-stand.test.js` (about a minute: two 120 s scenes).
Browser: `node scripts/rooftop-stand-browser.mjs` (captures and per-part costs; software WebGPU: relative only).
