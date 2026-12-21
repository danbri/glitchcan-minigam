# Landing across a change of level

[Mira2 downhill](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=bank&rise=-20&v=heath-bank-1) · [Ana uphill](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=bank&rise=10&v=heath-bank-1) · [SDF legs](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=bank&rise=-20&model=sdf&focus=legs&v=heath-bank-1) · [Splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=bank&rise=-20&model=splat&v=heath-bank-1) · [Download MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/bank.mp4)

Press **Stand R**, wait for **Ready**, then **Out 15**. The far side
of the yellow stripes is 20 mm lower in the downhill test. Tap
**Height reflex on** to turn it off and reset the trial. Repeat the
push after the same hold. The toggle changes just the height response.
The [descent and landing controller](impact.md) runs in both trials.
Change the menu to try an uphill landing or a level mat.

The right foot reaches the lower surface first. The left leg needs
to stay bent as the torso rises. At 1.5 s after the push, Mira2's
left knee was at 26.5° with feedback and 5.2° without. Trunk roll was
0.5° and 15.5° respectively. Both had the same peak load of about
3420 N. The effect here is on **recovery after impact**.


## First contact test

On 21 December 2026 the soft recovery from [the level mat](impact.md)
was tested with a centre strip, two 50 mm wide bevels starting 165 mm
either side of the midline, and two outer flats. The terrain stays
fixed. A 15 N·s rightward shoulder impulse after 3 seconds of single
support sends the leading foot across the transition. The eight
corner contacts independently evaluate signed normal gap and a
friction disk in the local tangent plane. All profiles use the same
controller and sole geometry.

The first 26-island Chromium SwiftShader run took 26.67 s with readback.
Both characters cleared the bevel in flight on small drops. After an
initial catch, trying to straighten both knees equally shifted load
onto the lower side. The upper side went light and sometimes lost
contact altogether.

| Height change | Ana after 5 s | Mira2 after 5 s |
| --- | --- | --- |
| 0 mm | 374 / 355 N | 542 / 541 N |
| −10 mm | 492 / 237 N | 938 / 144 N |
| −15 mm | 617 / 112 N | fell |
| −20 mm | fell | fell |
| +10 mm | 252 / 476 N | 246 / 837 N |
| +15 mm | fell | 106 / 976 N |
| +20 mm | fell | fell |

Entries are right and left vertical reactions. On a 30 mm rise Ana
struck the bevel at tick 35, well before the usual tick 51 landing.
Early collisions and failure after landing are different problems.
The initial experiment is reproducible at this file's first commit.

## Height feedback

Estimate the support height of each loaded foot from the vertical
reaction at each corner times that corner's height in the solved pose,
divided by the foot's load. Use the difference only after contact
during absorption or rise with both feet above 3.6% of body weight.
Retain the last reading on unloading. A 1 mm dead band rejects tiny
differences from penetration. This reads no terrain parameter.

If the higher foot is h above the other and the thigh and shin have
lengths a and b, increase squared knee flexion by 2(a+b)h/(ab) as
the body rises. This is a small-angle estimate of the change in
squared hip-to-ankle span. It changes the antagonist length requests
at hip, knee and ankle. The GPU still solves the resulting pose and
contact. Lean checks the algebra of this approximation and the rotation
of the normal and tangent responses. The approximation itself is
biomechanical modelling, beyond those proofs.

The first approximation used a fixed 105 mm coefficient. Ana recovered
on a 20 mm drop at 378 / 351 N and Mira2 at 576 / 506 N. On a partial
footprint the bevel changed the load distribution. Anya still had just
138 N on the lighter foot after five seconds on a 10 mm rise. An early
attempt at a 20 mm/s integral correction upset Mira2 on larger drops.
Waiting until the first half-second of impact is over, reducing that
rate to 5 mm/s, adding leakage and using the actual lengths improved
that result for Anya to 227 N. Her mass centre still drifted at 7 mm/s.
The 48-island run took 47.43 s including diagnostic copies. A 30 mm
rise still tripped Ana. Mira2 sometimes caught the bevel and recovered
without clearing it.

## Regression results

A second set of 56 islands included four level references, four cases
with height feedback off, four stress tests and 44 routine uneven landings.
For each of Ana and Mira2, tests covered a drop of 20 mm and rises of 10
and 15 mm on each side. The 16 street profiles took a 20 mm drop and a
10 mm rise, alternating sides across profiles. They were tested in
isolation. The walking controller and the live café have not changed.

All 44 routine trials finished supported on both feet five seconds after
the impulse. The lighter foot carried at least 37.8% of body weight.
Maximum remaining lateral speed was 7.1 mm/s. Minimum separation
between the two sets of contact corners was 53.4 mm. Maximum corner
penetration was 0.81 mm and maximum horizontal slip per tick at a
continuously loaded corner was 4.58 mm. In 21 cases at least one
corner carried more than 5 N of normal load on the bevel itself.

| Rightward test | First touch, tick | First height signal, tick | Final R / L load | Left / right knee |
| --- | ---: | ---: | ---: | ---: |
| Ana down 20 mm | 53 | 58 | 375 / 353 N | 26.0° / 5.4° |
| Ana up 10 mm | 50 | 71 | 370 / 358 N | 5.1° / 18.3° |
| Mira2 down 20 mm | 58 | 64 | 476 / 606 N | 27.5° / 5.3° |
| Mira2 up 10 mm | 54 | 66 | 522 / 561 N | 5.2° / 18.5° |

**Secondary loss of load remains a problem.** Starting after both feet
first exceed 40 N in the landing window, count the longest consecutive
run with either foot under 1 N. In 41 of 44 trials this happened again.
The median run across all 44 was 19 ticks (158 ms). Mira2's 20 mm drop
reached 53 ticks (442 ms) and her higher foot lifted about 18 mm.
Even on the level mat hers unloaded for 41 ticks. Final balance alone
is too weak a criterion. Keep both the five-second outcome and this
duration in the regression test. A further control experiment should
regulate extension against trunk roll and the trailing foot's load.

Moving the push from 3 s to 1.5 s and 4.5 s tested Ana and Mira2
on both sides at −20, +10 and +15 mm. All 24 recovered. At five
seconds the lighter foot carried at least 43.5% of body weight.
A second unloading occurred in 22 of 24 trials, with a median of
21 ticks across all 24. On either side, Mira2's earlier push onto
the 20 mm drop set a new maximum of 56 ticks (467 ms). The test
records separate ceilings of 53 and 56 ticks for these two sets.
These are observed limits. A better controller should lower them.

With height feedback off both characters lost support after the
20 mm drop in both directions. Ana reached the stop threshold at tick
466 and Mira2 at 231 in the rightward test. A red screen freezes
the last pose. The model has no hand or trunk contact to break the fall.

On a **30 mm rise** Ana caught the slope and lost support at tick 127.
Mira2 stopped partway across it and estimated a 24 mm difference.
The feet have four contact points each. A shoe edge between those points
can clip the surface. The ramp has no vertical riser. The next useful
test is detecting the early foot strike and adapting swing clearance
without reading the terrain profile in the controller.

## Reproduction

The test independently checks friction in the local tangent frame,
reconstructs the height signal on the CPU from the preceding eight
contacts and compares pre-response trajectories with feedback on and
off. Maximum height discrepancy was 3.4 × 10⁻⁹ m. This checks arithmetic
against simulated measurements. There is no motion-capture reference.
One early test checked the first crossing by either foot. Robin's free
foot reached the opposite bevel while airborne. The test now checks
crossing by the takeoff foot, with both feet still tested for contact.

The final Chromium SwiftShader run took 116.29 s including full readback
while other graphics tests were running. It gives no Quest frame-rate
estimate. The WebGPU controller runs at 120 simulation steps per second
and 16 AVBD sweeps per step. Only the test reads all poses back. The
demo reports asynchronously. The movie pairs two WebGPU runs of Mira2,
two solver ticks per frame at 24 fps. It checks for identical images in
flight and different images at the end, then holds the last pair.

The 24 timing trials took 43.52 s with full readback. The 68-body
flat control reproduced the prior median force and rebound changes.
The 36 transfers, 54 Node tests and Lean checks passed. Chromium at
390 × 680 exercised the left and right touch controls, the menu, the
height toggle and the dressed, SDF and splat views. The splat proxy
still looks diffuse. The first 16-person street test timed out tapping
Canary Wharf during concurrent rendering. The isolated repeat passed
Titan (578,655 triangles) and Wharf (584,371) including phone controls.

From `lucidleangoose/` with Node, esbuild, Chromium, Playwright, Lean
and FFmpeg available, run

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node scripts/build-heath-screen.mjs
TRACE=/tmp/bank.json node scripts/heath-bank-check.mjs
node scripts/heath-bank-check.mjs --holds
node scripts/heath-impact-check.mjs
node scripts/heath-transfer-check.mjs
node scripts/heath-streets-smoke.mjs --ensemble
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
HEATH_SHOTS=/tmp/bank-views node scripts/heath-wardrobe-smoke.mjs --catch --bank
HEATH_SHOTS=/tmp/bank-film node scripts/heath-wardrobe-smoke.mjs --record-bank
node scripts/heath-bank-film.mjs /tmp/bank-film /tmp/bank.mp4
```
