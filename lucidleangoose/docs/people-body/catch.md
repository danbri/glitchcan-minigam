# Catching a lateral impulse

[Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=catch&v=heath-catch-1) · [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=catch&v=heath-catch-1) · [SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=catch&model=sdf&v=heath-catch-1) · [Splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=catch&model=splat&v=heath-catch-1) · [Slow motion MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/catch.mp4)

Choose **Stand R**. When **Ready** appears, press **Out 15**. Watch
the supporting foot leave its original contact and catch the body.
Use **Reset**, **Stand R** and **In 15** to compare. The raised leg
comes down on its own side. **Stand L** mirrors the trial. The impulse
acts at shoulder height, in N·s. The display shows the centre of mass
relative to the start, with right positive. The mat has 100 mm divisions.

## What decides the movement

The [spatial island](../../src/engine/characters/avbd-frontal.js) is
opt-in via `makeBodyAVBD(device, profiles, 1, {spatial:true})`. Send
`recover:true` each tick with `transfer:1` or `-1` and issue a one-shot
`sideKick` when desired. After recovery the controller favours both
feet until the support request clears. The old transfer page remains
a control. `limitRoll:true` alone enables only the compliant ankle stop.

- The GPU observes previous ground pressure, signed unloading, whole
  body lateral speed and mass position. A simple extrapolation adds
  0.32 s of travel. This approximates the pendulum time scale near 1 m
  height. The response requires single support, speed above 0.1 m/s
  and projection outside a 36 mm band about the supporting foot centre.
  The neutral half sole measures 44 mm. We independently record the
  actual outer toe corner. The extrapolation is a heuristic on level ground.
- For an outward disturbance the loaded leg compresses, extends and
  retracts. Transitions use knee angle, measured unloading, recontact
  and reversal of trunk descent. Hip abductors work towards a foot
  67 mm beyond the projected centre. The trailing leg resists closing
  inside 191 mm spacing. These are bounded demands on muscle pairs.
  Neither foot is placed by the controller. An inward disturbance
  releases the lifted leg instead. The solver never reads a scheduled
  landing time or the impulse command to decide when to react.
- The states, thresholds and muscle reference excursions are authored.
  After absorption the remaining excitation bias fades over 24 ticks.
  The position, speed, flight duration, loads and final support are
  simulated. Pressure readback controls the display and enables buttons.
  It does not supply joint targets. The reference ankle roll stop starts
  at 0.31 rad. Its compliance allows some overshoot.
- Shoulder abductors respond to lateral speed. The mesh, SDF and splat
  bindings use the solved arm angles. A facial effort cue follows
  shoulder abduction. An early rendering also held the eyelids shut
  during the hop. The protective blink now stays with the ball response.
- [Lean](../../lean/VBD.lean) checks translation and reflection of the
  signed gap, the unclamped placement identity and the projected impulse
  equation over rationals. It does not prove the controller stable or
  the float implementation correct.

## First experiments

After three seconds on the right foot, the [transfer control](transfer.md)
lost support 115 ticks after the outward 15 N·s push for Ana and 146 for
Mira2. Ana's right foot rolled 3.22 radians while tracking the edge.
The old model has no passive limit at this ankle axis. With an inward
impulse of the same magnitude, Ana stayed upright and Mira2 lost support
310 ticks later, after a rebound.

A quick plantar push and flexion raised Ana's sole only 5 mm and moved
it about 64 mm before contact. Both characters fell. Adding a passive
roll limit and a countermovement before pushing off gave 19 and 28 mm
of clearance. Both stayed upright for three seconds. The first timed
prototype had peak vertical forces of 3886 N and 3892 N, and still
drifted at 14 and 9 mm/s after landing. The next test replaces its
fixed timing with sensed knee and foot states and checks later drift.
These are WebGPU results on Chromium SwiftShader at 120 simulation Hz.

Pressure sensing alone kept Robin and Ruth extending against the floor
to the point of knee hyperextension. Fourteen of sixteen street profiles
stood through that first recovery test. A second cue to start retraction
below 0.135 rad of bend restored both in an isolated six-profile run.
The 15 N·s limit-only control still toppled at ticks 137 and 147 for Ana
and Mira2. Keeping the ankle within range alone did not restore balance.

## Results with the shoulder response enabled

The [test](../../scripts/heath-catch-check.mjs) batches 38 independent
people. It spends 240 warmup ticks and 540 preparation ticks per person,
then applies the impulse and watches five more seconds. Every step from
the push through tick 600 is copied for checks. The first 38-person
WebGPU run with the shoulder reflex took 27.83 seconds including staging
and readback on Chromium SwiftShader. The final instrumented build took
96.71 seconds while other Chromium renders were running, with the same
trajectory checks. These software GPU timings exclude JS analysis,
rendering and pipeline creation.

| Outward 15 N·s after 3 s on right | Ana | Mira2 |
|---|---:|---:|
| Mass (kg) | 74 | 110 |
| Projected mass centre past outer toe corner, tick 1 (mm) | 24.3 | 1.0 |
| First zero load, first new contact (ticks at 120 Hz) | 31, 51 | 39, 56 |
| Supporting sole clearance (mm) | 37.4 | 27.9 |
| Lateral displacement of supporting foot at 5 s (mm) | 214 | 171 |
| Peak vertical ground force in body weights | 4.50 | 3.40 |
| First 100 ms of vertical ground impulse from contact (N·s) | 172 | 218 |
| Peak shoulder abduction relative to torso (rad, right) | 0.521 | 0.413 |
| Final right and left forces (N) | 386, 343 | 590, 493 |

All 28 outward tests at 12–18 N·s recovered. The sample includes Ana
and Mira2 on either foot, at three times since the initial transfer
request (1.5, 3 or 4.5 seconds), and 16 individual street profiles at
15 N·s alternating sides. The two mirrored 3 s pairs matched to within
1 mm laterally. All 28 showed a distinct flight, then two loaded feet
with less than 5 mm/s final lateral speed. Peak 3D pin error was
0.570 mm or less and maximum penetration was 0.810 mm. Minimum
lateral separation of opposing sole corners was 62.7 mm. The largest
single-tick travel of a corner loaded above 10 N on both ticks was
6.56 mm or less, including slip during takeoff and landing. Peak
vertical load reached 4.85 body weights rounded up. Hard landings
and slip still need work.

Two inward impulses of 15 N·s brought the raised foot down without
the hop. Both 3 N·s pushes left the subjects on one foot. The four
controls with no recovery lost support. The two 30 N·s stress tests
split. Ana crossed the cutoff at tick 179 and Mira2 stayed upright.
Worst absolute impulse residual across all 38 was 0.033 N·s, subtracting
the first tick's lateral ground impulse from mass times change of speed.

## Scope and reproduction

This is a single recovery on a broad level surface, with two rotations
per link. There is no yaw, self-collision or obstacle-aware landing plan.
Corner separation does not guarantee knee, boot or garment clearance.
The muscle pairs use reduced moment arms and the tissue columns still
receive one-way acceleration input. SDF and splats here are anatomy
proxies. No full street walk, Quest 3 performance or equivalence to
Houdini has been established by this experiment. The street profiles
were tested as independent islands. The interactive café and walking
controllers are unchanged.

Run from `lucidleangoose/` with Chromium and FFmpeg available.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-transfer-check.mjs
node scripts/heath-footing-check.mjs
TRACE=/tmp/heath-catch.json node scripts/heath-catch-check.mjs
HEATH_SHOTS=/tmp/heath-check node scripts/heath-wardrobe-smoke.mjs --catch
HEATH_SHOTS=/tmp/heath-film node scripts/heath-wardrobe-smoke.mjs --record-catch
node scripts/heath-catch-film.mjs /tmp/heath-film /tmp/catch.mp4
node scripts/heath-streets-smoke.mjs --ensemble
```

All 54 related tests passed with Chromium enabled, as did the 36
transfer trials, the split-floor checks, Lake VBD and plan verification.
The dressed and splat captures of Ana both reached about 372 N right
and 356 N left at the last display sample. In the opposite direction
Mira2's SDF reached 493 N right and 590 N left. Her 390 × 680 emulated
touch test exercised Stand L, Out 15 and Reset. The splat preview
remains diffuse with visible gaps around the knees. The separate street
smoke test passed both 16-actor views with 578,655 reported triangles
on Titan and 584,371 at the Wharf, including phone controls. It tests
the existing standing scene after the shared shader build.

The movie starts 0.3 simulation seconds before the push and samples
every two solver ticks at 24 fps. Next try a less abrupt landing with
sensed eccentric braking and bound the impulse on sloped or moving
ground before introducing a walking transfer.
