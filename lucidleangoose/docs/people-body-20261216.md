# The near people on the shared body engine (2026-12-16)

Owner: "Shared body engine:yes!!!" (to: move the near people, then the foxes, then the normal Squibb onto the shared
body engine). This record covers the first step: the near people. Skill lessons: `skills/goose-crowds` ("The near
people on the body engine"), `skills/whole-body` ("People (bipeds) on the same machinery"), `skills/tetrapods`
("The biped").

## What changed

1. **One biped table.** `src/engine/characters/biped.js` holds the proportions (fractions of the height H), widths
   by build, joint ranges in anatomical degrees, head turn, girths and muscle strengths. `gait.js bodyParams` takes
   its lengths from it, so the near anatomy, the middle program and the far and dot bakes all have the same skeleton.
   `person-anatomy.js PERSON_LIMITS` (the anatomy panel) and `person-field.js HEAD_YAW` read the same table.
   https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/biped.js
2. **The near person on `anatomy.js`.** `src/engine/characters/person-body.js` builds a biped species on the same
   machinery as Crumble and the slow loris: reduced-coordinate limb chains with joint limits, the abduction joint
   (`withAbduction`), Hill muscles (`limbMuscles`, `neckMuscles`), equilibrium-point drive. Arms are the fore limbs,
   legs the hind limbs (thigh, shin, middle of the sole). The planner (`gait.js poseInto`) still decides where each
   foot lands, the swing path, the hands (swing, talk, browse, the crate) and the look; `person-body.js` turns each of
   those goals into joint set points (analytic IK, every joint clamped to its range) and the muscles track them with
   a 9 Hz servo plus feed-forward of the joint load, inertia and viscosity, at 600 substeps a second. The pose that
   is drawn is what the bones did. The head turn is the neck's yaw joint (55 degrees standing, 30 walking).
   https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/person-body.js
3. **Which people get a body.** `system.js nearBody`: the near people largest on screen, at most `lod.bodies`
   (4 at Quest and phone, 12 at desktop; capped at the live near slots of `body.js`). At most two bodies are made a
   frame. A person who has a body keeps it until someone is 25 % larger on screen. Minds, crowd steering, talk and
   carry are unchanged.
4. **The talk-pair test (first task).** `tests/crowd-motion.test.js` failed: "talk pairs over 1.6 m apart: 39 of 77".
   Cause: after commit 1d1fadd1 (gait and step length) one pair stopped 2.3 m apart, both "near enough" (held up by
   others inside their arrive radius of 1.67 and 1.79 m) and never tried again. Fix: a talker who stopped near
   enough, more than 0.6 m from the goal, tries again after 2 s. Commit d493eb22.

## Method

- Walking quality, Node: `node scripts/person-body-measure.mjs --out docs/people-body/walk-measure-20261216.json`
  (8 s of walking, 60 Hz frames; knee angle in stance and swing, planted-foot slide, tracking error of the limb ends
  against the planner, pelvis height error, ms a body).
- Crowd cost, Node: `node scripts/people-body-cpu.mjs` (Titan market crowd at market_1, phone camera, 72 Hz, 60 s
  after 10 s settle, three tiers). `BODIES=0` turns the bodies off in the same build. Before: the same script on
  commit d493eb22.
- Census: `node scripts/bench.mjs --census --tiers quest --only titan-market-day,cw-street --dist <build>`.
- Captures: `node scripts/people-body-browser.mjs` (a lone walker, everyone else hidden, seen from the side, one
  stride as 8 frames; top row the build before, bottom row the build after). Software WebGPU (SwiftShader).

## Numbers

Walking (`docs/people-body/walk-measure-20261216.json`; slide is the planted foot's motion while it bears weight):

| person | knee in stance (p50) | knee swing max | slide p50 / p95 | tracking p50 | ms a body p50 |
| --- | --- | --- | --- | --- | --- |
| adult 1.82 m, 1.3 m/s | 15.5 deg | 60.8 deg | 0.5 / 2.0 cm | 4.4 cm | 0.14 |
| elder 1.71 m, 0.95 m/s | 18.6 deg | 60.5 deg | 0.7 / 1.2 cm | 3.7 cm | 0.13 |
| child 1.22 m, 1.24 m/s | 19.5 deg | 73.0 deg | 1.2 / 7.5 cm | 6.5 cm | 0.15 |
| android 1.9 m, 1.2 m/s | 15.4 deg | 60.2 deg | 0.3 / 1.5 cm | 3.8 cm | 0.13 |

Knees bend in stance (15 to 20 degrees) and swing (60 to 73 degrees); the head yaw stays inside its walking limit
(test `tests/person-body.test.js`). A new body costs 0.3 to 1.6 ms once.

Crowd cost, Node, ms a frame for the whole crowd update (`docs/people-body/cpu-*-20261216.json`):

| tier | before: median / p95 | after, no bodies | after: median / p95 | near people | bodies | ms of the bodies | ms a body |
| --- | --- | --- | --- | --- | --- | --- | --- |
| quest | 3.91 / 4.70 | 4.19 / 5.94 | 4.74 / 5.58 | 10 to 14 | 4 | 0.63 | 0.16 |
| phone | 3.05 / 3.65 | 3.40 / 4.03 | 3.98 / 4.68 | 9 to 12 | 4 | 0.62 | 0.16 |
| desktop | 7.86 / 9.85 | 8.23 / 9.83 | 10.01 / 11.82 | 20 | 12 | 1.83 | 0.15 |

- Near people at the Quest tier: 10 to 14 (the near band budget); 4 of them have a body.
- Budget: `src/engine/budgets.js` gives 5 ms of main-thread JS a frame at Quest. The bodies use 0.63 ms of it
  (13 %). The crowd update alone, in Node on this container, is 4.7 ms median at Quest: the crowd was already near
  the budget before this change (3.9 ms). The Quest runs JS slower than this container. The body count is one number
  (`bodies` in the tier tables of `titan-crowd.js` and `street-crowd.js`); 2 bodies at Quest would halve the cost.
- Census, Quest tier, build after (counts are exact): cw-street and titan-market-day are inside every budget except
  the two known overruns of cw-street (triangles 784957 > 750000, upload 880 KB > 512 KB; both listed as known in
  `budgets.js`; the people do not add triangles or uploads). `docs/people-body/census-quest-after-20261216.md`.
- Census with a CPU profile, titan-market-day at Quest, the build before and the build after: counts identical, no
  budget over; profiled main-thread JS (software, SwiftShader, loaded container: relative only) 25.5 ms before and
  21.8 ms after, so no rise shows above the noise. `docs/people-body/census-titan-market-before-20261216.md`,
  `docs/people-body/census-titan-market-after-20261216.md`. The census camera of this scenario is not close to the
  walkers, so it has few near people; the Node numbers above are the measure of the body cost.

## Before and after

Titan market, a lone walker (deviceScaleFactor 2), top row before (planner pose), bottom row after (body engine):

![Titan market, before and after](img/people-body-titan-20261216.jpg)

https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/people-body-titan-20261216.jpg

London market (deviceScaleFactor 1), same layout:

![London market, before and after](img/people-body-london-20261216.jpg)

https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/people-body-london-20261216.jpg

In both rows the knees bend in stance and swing, the planted foot stays on its spot, and the head faces the walking
direction. The after row is close to the before row by design: the planner's goals did not change; the bones now
reach them through joints with limits and muscles. The difference shows when a goal is out of range (a reach for a
crate past the arm's length, a foot placed too far): the joint stops at its limit instead of stretching.

Live pages (after the next Pages build):
- Titan market: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1&tier=phone
- London market: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?chars=150&view=market

## What is not done

- **Update, second pass (2026-12-16): the legs carry the weight now.** The near people stand and walk on the
  anatomy's stance contact: the trunk is the simulation's in height, pitch and roll, the feet hold (slip median
  2.8 mm), one touchdown a stance, 2 bodies at Quest and phone, 6 on desktop. Record, numbers, CPU and what is still
  wrong (some stance knees, fast walks): `docs/ground-contact-20261216.md`, section 8. The paragraph below is the
  first pass.
- **The legs do not carry the weight.** The trunk is the kinematic root (the planner's pelvis height and pitch) and
  no limb touches the ground in the simulation. A weight-bearing biped on `anatomy.js` sank 8 to 34 cm: one contact
  point a limb at its end, the contact damper taken against any joint rate (it braked the stance hip), and a stiff
  sideways grip. Details in the goose-crowds skill. So a push or a slope does not yet change how a person stands.
- **No pelvis or spine twist.** The anatomy has sagittal chains plus abduction; the planner's hip rotation in the
  horizontal plane is not a joint.
- **The middle and far levels are still posed by the planner.** They share the biped table (proportions, ranges,
  head turn), not the dynamics. A person keeps the same skeleton across levels; the near motion is smoother at a
  joint limit.
- **The anatomy panel** shows the person's skeleton and joint ranges, not the person's muscles.
- **London's 2x capture** was not made (the 1x strip is committed).
- Next steps the owner named: the foxes, then the normal Squibb, on the same engine.
