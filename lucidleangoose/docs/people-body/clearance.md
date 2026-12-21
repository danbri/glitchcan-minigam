# A shoe can touch the ground on the way up

21 December 2026. Start from [the supported rise](stance-return.md),
commit 16cee920. In a WebGPU browser, [try Ana on the 30 mm rise](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=settle&rise=30&v=heath-rise-1).
Choose Stand R and tap Out 15 after three seconds. These measurements
are for the 15 N·s impulse, from tick zero at 120 Hz.

## Failure trace

The leading shoe touches the bevel at tick 35. Its centre is rising at
0.50 m/s. At tick 36 the right foot carries 182 N, above the threshold
of 20% of body weight. The old controller goes into absorption at 37 and
rise at 38. Neither shoe carries weight at 38. Ana loses support at
tick 127. With Mira2 the first touch is at 43 with the shoe centre
rising at 0.39 m/s. The contact persists and the shoe stays on the bevel.

Waiting to enter absorption until the shoe moves downward let Ana clear
the edge, load it again at tick 47 and recover. In five seconds her
lighter foot reached 44.9% of body weight and her lateral speed fell
to 4.8 mm/s. The still-loaded corner slid 11.3 mm in one tick at the
initial collision. This is worse than the 8 mm limit in the routine
tests. At 28 and 36 mm both characters fell with this change alone.
Requesting another 0.5 rad of knee flexion after the first touch made
both fall at 30 mm. The trials use the same schedule and actual AVBD
contacts throughout. No effort can undo the initial collision.

## Try the new response

[Clothed Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=clearance&rise=30&v=heath-edge-1)
· [Mira2, legs in SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=clearance&rise=30&model=sdf&focus=legs&v=heath-edge-1)
· [Download the MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/clearance.mp4)

Stand R, wait three seconds, then Out 15. The arrow next to Touch
shows the vertical speed of the leading shoe centre at the end of
the first tick with any ground load after flight. A corner can
touch when the centre is still moving up. Tap Clearance to reset
and repeat with the previous response. The two settings use the same
body, surface and impulse. Interaction timing can change the landing.

## What moves the body

This is an opt-in recovery hop from single support in the
[spatial AVBD solver](../../src/engine/characters/avbd-frontal.js).
The 11 links, ten pins, contact solve and 120 Hz clock are unchanged.
The WebGPU workgroup computes the following changes to muscle requests.

1. During retraction, ask for ankle roll to lift the outer edge first.
   Fade the request from 35 N·m to zero as the knee bends from 0.35
   to 0.65 rad. Ramp the lateral hip request up between 0.32 and
   0.44 rad of measured flexion. Actual torque depends on the opposing
   muscle forces. The same response applies over flat ground.
2. Keep solving and counting every contact. To start absorption,
   require downward shoe motion as well as a vertical load above
   20% of body weight. The impact instrument starts at the first
   touch, even an upward brush.
3. At the initial dip, remember the mean height of the supporting
   shoe's four corners weighted by vertical force. After flight, when
   that shoe takes load, compare its new height with the reference.
   Use only upward changes over 1 mm, capped at 45 mm. Blend 24% of
   this estimate into the signed height difference per tick. Reduce
   requested bend in the trailing leg by up to 0.2 rad so it can reach
   the lower surface. With both shoes loaded the simultaneous
   measurement takes precedence. The provisional response ends once
   both carry over 40 N.

The controller reads contact forces and the body's motion. Only the
contact solver and renderer sample the mat profile. JavaScript passes
commands and displays diagnostics. No CPU readback drives the response.
This assumes a fixed takeoff surface and a loaded support foot when the
dip starts. A moving platform could fool the height estimate. A corner
can descend while the shoe centre rises. These gains and thresholds
are experimental. The exercise does not add terrain perception to
walking or teach the street crowd to climb steps.

## Measurements

Same 15 N·s push, right stance, 30 mm rise over 50 mm of run.
Slip is the greatest horizontal travel of a sole corner in one tick
when it carried over 10 N vertically on both ticks. Peak is total
vertical load in the first 60 samples starting with contact. Trial
time is five seconds after the push.

| Body | Response | First tick | Vertical speed (m/s) | Absorb tick | Peak (N) | Slip (mm) | Lighter foot at 5 s (% body weight) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ana | Previous | 35 | +0.50 | 37 | 1,202 | 11.26 | Lost at tick 127 |
| Ana | Clearance | 45 | −0.35 | 47 | 2,465 | 0.29 | 40.3 |
| Mira2 | Previous | 43 | +0.39 | 50 | 2,452 | 8.38 | 43.8 |
| Mira2 | Clearance | 45 | +0.26 | 51 | 1,819 | 0.15 | 47.6 |

Ana now lands on the strip and takes a higher peak load. Mira2 still
brushes the bevel. She absorbs the landing on descent and estimates
30.09 mm at the end, up from 23.60 mm in the control. The first height
estimate arrives 21 ticks before shared support for Ana and 33 for
Mira2. Both mirrored pushes give the same event ticks.

[All 48 results](clearance.csv) from the
[WebGPU check](../../scripts/heath-clearance-check.mjs) include four
old controls. Side 1 is right, −1 is left. Hold time is the duration
on one foot before the push. A blank fall tick means the body remained
within the solver's stance bounds. After a fall the last state freezes. All 20 primary cases passed. These cover both
people on both sides at −20, 0, +10 and +30 mm, plus two changes
in push timing for each on the right at +30 mm. Each finished with
over 35% of body weight on the lighter foot, under 15 mm/s lateral
speed and under 2 mm error relative to the strip height. Maximum
single-tick slip in the 20 was 4.99 mm.

The other 24 trials explore failure. At +30 mm, 15 of 16 individual
street profiles met the final support and speed bounds. The 64 kg Eli
lost support at tick 247 despite estimating 29.83 mm. At tick 120
his trailing foot carried just 48 N, by tick 180 it carried none.
At +32 mm Mira2 slipped 9 mm in one tick. At +34 mm she ended on
the bevel, sensing 27.89 mm. At +36 mm she fell at tick 226 and Ana
finished with an unloaded shoe. An upright torso alone is a poor test.
Next measure whether projected lateral momentum exceeds the support
margin while the trailing shoe is reaching down. Test a second step
when a single recovery cannot arrest the drift.

## Longer holds and checks

We repeated the +30 mm push for 20 seconds on each side. From 5 to
20 seconds, in either direction, the minimum load on the lighter foot
was 40.28% of body weight for Ana and 47.59% for Mira2. The larger
lateral range of either shoe centre during this window was 0.12 mm
for Ana and 4.58 mm for Mira2. These are ranges over 15 seconds,
distinct from the one-tick loaded corner slip above.

The [Lean proof](../../lean/VBD.lean) `launch_height_translation`
checks that translating all measured heights by the same amount cancels
in the pressure-weighted difference after clearing the denominators.
It covers exact rational algebra. The GPU trials separately recompute
the expected response from the previous tick's eight corner forces and
positions. The largest one-step discrepancy in the height update was
3.44 × 10⁻⁹ m or less. This checks the filter against the measured
states. It cannot prove that those contacts are physically accurate.

On Chromium with software WebGPU (SwiftShader), a 48-island five-second
run with every tick copied to a diagnostic buffer took 35.33 s, or
66.27 s with concurrent rendering. The 20-second four-island run took
27.39 s during rendering. These include warmup and readback. No headset
or hardware GPU measurement here. Rendering the movie samples two ticks
per frame and plays at 24 fps. The failed trial pauses automatically.
The recorder holds its last rendered frame while the other side finishes.

At 390 × 680 the touch test exercised both directions and the
Clearance toggle. Ana's clothed and splat views reported the same
2,465 N and downward first touch. Mira2's SDF legs showed 1,819 N
and upward first touch on the left. The splats remain too diffuse to
judge sole contact precisely. The old height label clipped on mobile
so we shortened it. The 54 related Node tests and Lean checks passed.

A fresh run reproduced all 48 CSV rows byte for byte. The previous
uneven-ground comparison also passed. The shared shader passed the
16-person AVBD standing test on Titan (578,655 triangles), at Canary
Wharf (584,371) and with phone controls. This checks compatibility.
The new clearance exercise remains a single-body test.

## Reproduction

From `lucidleangoose/` with the [bank test tools](bank.md) installed, run

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node scripts/build-heath-screen.mjs
TABLE=/tmp/edge.csv TRACE=/tmp/edge.json node scripts/heath-clearance-check.mjs
node scripts/heath-clearance-check.mjs --hold
node scripts/heath-bank-check.mjs --settle
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
HEATH_SHOTS=/tmp/edge-views node scripts/heath-wardrobe-smoke.mjs --catch --clearance
HEATH_SHOTS=/tmp/edge-film node scripts/heath-wardrobe-smoke.mjs --record-bank --clearance
node scripts/heath-bank-film.mjs /tmp/edge-film /tmp/clearance.mp4 --clearance
node scripts/heath-streets-smoke.mjs --ensemble
```
