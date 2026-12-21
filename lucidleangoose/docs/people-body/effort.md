# How much can an ankle change a step?

21 December 2026 · [Titan market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&pace=individual&view=pair&v=heath-effort-1) · [Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=individual&view=all&v=heath-effort-1) · [Mira2’s right shin](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=tendon&model=human&focus=legs&rate=85&capture=1&leg=R&shinN=1400&v=heath-effort-1) · [Ankle mechanics](tendon.md)

In Titan, **Ana · 115%** and **Mira2 · 85%** show the requested rate of
change of leg and balance demands. A larger number need not give a faster
walk. The physics clock still runs at 120 Hz of simulated time. Handheld
playback depends on the GPU.

| Titan · Feet | Canary Wharf · All 16 | Mira2 · controls |
|---|---|---|
| ![Ana and Mira2 with solved foot contacts](effort-feet.jpg) | ![Sixteen walkers on the Wharf](effort-wharf.jpg) | ![Ankle controls on a phone-sized viewport](effort-controls.png) |

## What these people can do

* Each person has a free root. Joint forces move the limbs. Sole forces
  support the person. The [street test](effort-plaza.csv) uses straight,
  level lanes with a start delay and a requested stopping distance.
  In both scenes the 16 walkers took 106 steps and settled upright.
  Over 5,686 pressure markers the maximum error against the solved
  contact centres was 0.563 µm. The largest shoe edge error was 0.482 µm.
  These errors measure binding accuracy only. There is no foot-to-foot
  collision or collision with the visible market furniture.
* [Standing and stepping across a bank](bank.md) uses a measured reaction
  at each sole corner. The surface is an analytic profile. The
  [café](../../src/engine/characters/heath-rest.js) knows a seat height and
  supplies a chair force. A missing, narrow or tipped seat cannot be
  detected by that rule. The AVBD walkers do not yet sit or stand up from
  a seat. The separate run animation does not demonstrate AVBD running.
* A physical seat needs a support query shared by the renderer and solver.
  Test a slab, a rounded edge and a narrow tilted surface with the same
  approach. Query distance and outward normal at the soles, pelvis and
  posterior thighs. Solve unilateral reactions with bounded friction. A
  point away from the seat must carry no force. Check total support,
  contact moments, slip, penetration, unloading and balance while rising.
  Remove the seat during descent. Measure whether the controller recovers or loses balance.
  Running has its own test. Show takeoff, a phase with neither foot loaded,
  ballistic centre-of-mass motion, touchdown and repeated recovery.

## Try changing the force

Open [Ana at full strength](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&stride=tendon&model=sdf&focus=legs&capture=1&v=heath-effort-1) or [limit both shins to 900 N](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&stride=tendon&model=sdf&focus=legs&capture=1&shinN=900&v=heath-effort-1).
Tap the menu. Move the calf or shin slider while the leg is loaded.
The controls act on the next physics tick. **Restore limits** leaves the
rate and recovery option alone. The right-foot readout shows force and
leverage. A paused change of view between clothing, SDF and splats
preserved all 1,032 words of solver and pose state in the browser test.

[The solver](../../src/engine/characters/avbd-body.js) accepts four
independent limits in newtons, ordered right calf, right shin, left calf,
left shin. Default 3,400 N throughout. This represents two lumped actuator
paths per ankle. The limits are experimental parameters. They are not
clinical values, individual named muscle strengths or measures of fatigue.
The controls leave the geometry, passive joint stops and contact alone.
They cap tensile force at **every block trial** before forming the moment.
The colour and HUD retain the same absolute reference of 3,400 N, even
when one limit is zero.

[Lean](../../lean/VBD.lean) proves two statements over rationals.
For fixed capacity, clipping demand to the interval from zero to capacity
preserves order and cannot amplify a difference. That permits the original
unclipped slope to bound the clipped law for a frozen linearised route.
With calf derivative a ≤ 0 and shin derivative b ≥ 0, active pitch torque
lies between −b times the shin limit and −a times the calf limit.
The proof leaves out path curvature, passive stops, floating point,
ground contact and global balance.

## When to release the rear foot

Try [Eli with the original lift gate](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=eli&solver=avbd&test=pushoff&stride=tendon&model=human&rate=85&capture=0&v=heath-effort-1) and
[the same request with earlier lift](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=eli&solver=avbd&test=pushoff&stride=tendon&model=human&rate=85&capture=1&v=heath-effort-1).
Both request 85% at full strength. The old rule sometimes held SHIFT
with one foot already unloaded while the body passed the other foot.

[The optional rule](../../src/engine/characters/avbd-step.js) uses the
previous contact forces and the current body state. It projects the
centre of mass ahead by 0.32 s, approximately √(height / gravity) at a
one-metre centre of mass. In a sustained long step, the supporting foot
must carry over 78% of weight and the balance aim must be within 65 mm of
the ankle. The standard gate requires less than 16% on the rear foot
and a lateral projection at most 36 mm towards the midline from support.
Earlier lift allows up to 75 mm towards the midline **only** once the
forward projection has crossed the ankle and the rear foot carries less
than 3%. This includes 31 mm beyond the inside edge of the support pad.
These thresholds are controller choices. They do not guarantee capture.
The same clearance, placement and landing gates still apply.

The [street controller](../../scripts/heath-ensemble.mjs) expands the
existing individual pace preferences to 85–115% and enables earlier lift
when `pace=individual` is present on a routed walk. The solo control
accepts 70–130%. It scales the rate of forward balance transfer,
swing reach and knee demand after the initial step. It never changes
the simulation time step, contact forces directly or joint positions.

## Results

The same three bodies (Ana, Mira2, Eli) each request 70, 85, 100, 115 and
130% on level ground. Each row below is a separate batch of deterministic
WebGPU simulations. A loss is the solver's upright safety cutoff. It stops
when torso height falls below 0.99 m or absolute pitch exceeds 0.65 rad.
Only the feet can collide with the floor, so the test ends before impact.
A blank speed means loss, a blank landing statistic means no qualifying
interval. An upright failure to take a step counts separately.

| Trial | Walks | Lost support | Landings | Earlier lifts | Ankle samples |
|---|---:|---:|---:|---:|---:|
| [Original, 9 s](effort-control.csv) | 15 | 3 | 130 | 0 | 29,348 |
| [Recovery, 9 s](effort-recovery.csv) | 15 | 0 | 148 | 35 | 32,400 |
| [Original, 20 s](effort-long-control.csv) | 15 | 3 | 286 | 0 | 61,028 |
| [Recovery, 20 s](effort-long.csv) | 15 | 0 | 345 | 72 | 72,000 |
| [Reduced limits, 9 s](effort-limits.csv) | 27 | 1 | 261 | 43 | 57,822 |
| [One path disabled, 9 s](effort-loss.csv) | 12 | 11 | 22 | 12 | 10,386 |

* **Timing.** Ana at 85% and Eli at 85 and 130% lost support under the
  original rule on both durations. With earlier lift the 20 s walks
  completed 20–26 steps each, at just 0.333–0.428 m/s after the first
  two seconds. Eli made almost no speed gain going from 100 to 130%
  (0.3878 to 0.3879 m/s). Mean peak braking rose from 60 to 100 N.
  More urgency can just mean working harder to slow down.
* **Strength.** At 100% over 9 s, reducing both shin limits to 900 N
  increased Ana’s mean foot pitch speed just before ball-of-foot loading
  from 38 to 141 degrees/s. We sample the last interval before the ball
  first exceeds 10 N following heel contact. Mira2 at 115% lost support
  at 6.925 s with these limits. Removing one entire calf or shin path
  at 100% left no successful walk. Eli stayed up with his left shin
  disabled but took zero steps. These stress tests remove a whole
  functional group. They cannot predict how a person with an injury walks.
* **Implementation.** [Double precision reference](../../scripts/heath-tendon-reference.mjs)
  with finite differences of route length versus the GPU, both ankles
  on every tick to loss or completion. Across the six batches the largest
  absolute force discrepancy was 0.286 N or less and the largest moment
  discrepancy was under 0.015 N·m. The reference shares attachment
  geometry with the solver. This checks the implementation, leaving
  anatomical validation open. In a running browser trial, cutting the right
  calf limit brought its pull from 2,553.9 N to zero without resetting.
  The three nominal 20 s traces and loading table matched the prior
  tendon implementation byte for byte on the same software GPU.
* **Cost.** [Four alternating timings](effort-cost.json) of three walkers
  at 85%, warm WebGPU on Chromium with software Vulkan. Median wall time
  per simulated second rose from 587.5 to 608.5 ms. The ranges overlap.
  Timing includes command submission and completion, excludes shader
  compilation, drawing and readback. This gives no phone or Quest frame rate.

## Next test

[Could this particular person sit here and get up again?](affordances.md)
The key observation is that enforcing capacity reveals failure. Improving
the sensory rule changes which actions the same body can complete.

## Reproduce

From `lucidleangoose/` with the project dependencies, Lean and CHROMIUM
set to a WebGPU-capable Chromium executable, run the following commands.
Compare the CSVs with the linked files above. Other GPUs may differ.

```sh
node scripts/build-heath-screen.mjs
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-effort.mjs --control > /tmp/effort-control.csv
node scripts/heath-effort.mjs > /tmp/effort-recovery.csv
node scripts/heath-effort.mjs --long --control > /tmp/effort-long-control.csv
node scripts/heath-effort.mjs --long > /tmp/effort-long.csv
node scripts/heath-effort.mjs --limits > /tmp/effort-limits.csv
node scripts/heath-effort.mjs --loss > /tmp/effort-loss.csv
TABLE=/tmp/titan.csv node scripts/heath-crossing.mjs --individual
TABLE=/tmp/wharf.csv node scripts/heath-crossing.mjs --individual --wharf
cmp /tmp/titan.csv /tmp/wharf.csv
TABLE=/tmp/loading.csv TRACE=/tmp/trace.json node scripts/heath-loading.mjs --tendon
node scripts/heath-tendon.mjs /tmp/trace.json
node scripts/heath-sweep-cost.mjs --effort
HEATH_SHOTS=/tmp/e-street node scripts/heath-streets-smoke.mjs --individual
VIEW=mira2-sdf HEATH_SHOTS=/tmp/e-ankle node scripts/heath-wardrobe-smoke.mjs --effort
```
