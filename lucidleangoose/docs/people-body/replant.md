# When one hop leaves the body tipping

21 December 2026. In a WebGPU browser, try [Eli on a 30 mm rise](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=eli&solver=avbd&test=replant&rise=30&v=heath-margin-1)
or [Mira2 on a 36 mm rise, legs in SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=replant&rise=36&model=sdf&focus=legs&v=heath-margin-1).
Tap **Right trial**. Watch the loaded knee just after the first landing.
Switch **2nd hop** off and repeat. **Left trial** mirrors the test.
[Download the side-by-side recording of Eli](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/replant.mp4) at 0.4× speed. The control pauses at loss of support.

## What initiates the second push

In the [previous trial](clearance.md) Eli can clear the bevel, then
tip over the outer edge of the supporting shoe. A stronger ankle
response delayed the loss from tick 247 to 292 in one experiment.
Two other settings lost support at 279 and 270. The pressure limits
what the ankle can do. The shoe needs another place to land.

The browser sets the direction of weight transfer and delivers a
15 N·s outward shoulder impulse after three seconds of simulation.
[The WebGPU controller](../../src/engine/characters/avbd-frontal.js)
checks support on each 120 Hz tick. It uses measured centre of mass
position z, lateral velocity v, outward direction d (±1) and the
outer heel and toe corners of the loaded shoe. All lengths are metres.

    margin = max(d × heel.z, d × toe.z) − d × (z + 0.32 × v)

A negative margin puts the projected centre beyond the edge.
The fixed 0.32 s horizon approximates a metre-high inverted pendulum.
It ignores angular momentum and assumes the outer edge can carry load,
even when only part of the sole touches the bevel.

After flight, while rising or standing with the same transfer request,
the controller can ask for one more push. The shoe must carry over 70%
of body weight, the body must be moving outward faster than 35 mm/s,
and the margin must be under 8 mm. The loaded knee must be bent over
0.4 rad and at least as much as the opposite knee. Requiring an extra
0.08 rad of bend left Mira2 with 0.1% body weight on her lighter foot at
five seconds and 9.1 mm slip in the 36 mm experiment.

The decision restarts the dip and landing measurements. Positions,
velocities and joint multipliers continue. The same bounded antagonist
forces drive the 11 links with ten joint pins and eight shoe contacts.
There is no second external impulse or prescribed landing point.
The stages and thresholds are authored. The trajectory and contact
forces are solved. This standing proxy lacks a moving spine, articulated
toes and volumetric muscle recruitment. The street walkers still have
their own gait. The [Lean theorem](../../lean/VBD.lean) `outer_margin_frame`
proves reflection with a shifted origin preserves the margin over
rationals. It says nothing about WGSL rounding or stability.

## Paired WebGPU results

[35 pairs](replant.csv) in Chromium on SwiftShader. Tick zero is the
last sample before the push. The [test](../../scripts/heath-replant-check.mjs)
computes the first eligible decision independently from the control,
compares every recorded field until that tick and checks that both
shoes lose load before the second landing. All 27 pairs without a
second push had identical sampled histories. Eight used it and all
eight avoided a fall. One of those exceeded the slip limit. Across the
16 street profiles, each tested on its own on the right at 30 mm, Eli
alone needed the extra push. All 16 held for five seconds.

| Right trial | Eli, 64 kg, 30 mm | Mira2, 110 kg, 36 mm |
|---|---:|---:|
| Control loses support at tick | 247 | 226 |
| Second decision tick | 60 | 75 |
| Margin at decision, mm | −15.48 | −4.62 |
| Second flight, ticks inclusive | 77–95 | 93–105 |
| Peak vertical force before takeoff, N | 3206 | 2917 |
| Peak vertical force over 60 ticks from landing, N | 2738 | 2331 |
| Worst loaded corner slip per tick, mm | 2.31 | 6.23 |
| Lighter foot at five seconds, % body weight | 47.33 | 49.49 |

The left trials held too. From seconds 5 to 20 across both directions,
the lighter foot carried at least 47.26% for Eli and 48.86% for Mira2.
The largest lateral range of a shoe centre was **24.99 mm for Eli** and
**4.67 mm for Mira2**. A low one-tick slip does not guarantee a planted
foot. The trailing shoe can straddle the bevel. The display estimates the
difference in loaded heights, which can be much less than the step.

**Failures.** At 36 mm Eli still loses balance at tick 107 with either
setting. At 32 mm he recovers but a corner slides 12.02 mm in one tick
against an 8 mm limit. Slip counts a corner only if it carries over
10 N vertically at both ends of the tick. The 13, 14, 16 and 17 N·s trials
at 30 mm did not need another push. Contact with this narrow bevel is
sensitive to where the shoe lands. No general safe height follows.

**Replaying the screen.** Both setups warm up for 240 ticks. The CSV
allows 540 more ticks before the impulse to vary time on one leg.
Its ordinary three-second trial spends 180 of those ticks in quiet
stance. The button starts transfer immediately after warmup.
`--screen` reproduces that schedule, including the 2890 N peak seen in
the Eli movie and the 2332 N peak in the Mira2 left SDF view. All four
button schedules recovered on a second push. At 390 × 680 the touch
test also checked Ana in splats at 30 mm. She needed one hop.

## Lateral impulse check

After the initial shoulder push, only ground contact supplies external
lateral impulse. From the second decision through ten ticks after
touchdown, compute the residual in N·s on the CPU from the GPU outputs.

    e = mass × (v_after − v_before) − sum(ground forces along z) / 120

The [audit](../../scripts/heath-impulse-audit.mjs) advances the 16-sweep
reference. At the start of every measured tick the GPU copies its state,
including the contact multipliers, to two other islands for 32 and 64
sweeps. Each row tests a single step from identical inputs. A 64-sweep
trajectory allowed to evolve on its own could contact a different part
of the bevel. These numbers use the CSV schedule, rightward trials.

| Sweeps | Eli RMS | Eli max | Mira2 RMS | Mira2 max |
|---:|---:|---:|---:|---:|
| 16 | 0.11864 | 0.73386 | 0.04727 | 0.21655 |
| 32 | 0.02350 | 0.10113 | 0.00668 | 0.02614 |
| 64 | 0.00225 | 0.01214 | 0.00101 | 0.00479 |

Eli's largest 16-sweep error at tick 67 corresponds to 11.5 mm/s.
Mira2's largest occurs at tick 93, the first unloaded tick. With 64
sweeps the maximum airborne error is under 0.00013 N·s for both.
The demo still runs 16. Extra iterations reduce the error in these
two windows. Their cost and the effect on a complete run need separate
measurement. Next compare a workgroup-wide convergence check against
fixed budgets on both the 32 mm slip and the 20 s creep.

## Reproduce from lucidleangoose

Use the repo's Lean toolchain and a WebGPU build of Chromium. The
browser fixtures use SwiftShader. The initial 70-island trace took
60.2 s including warmup, readback and full history capture. A repeat
while rendering the movie took 113.6 s. These are software regression
timings. Headset frame time and hardware GPU throughput remain unknown.

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
TABLE=/tmp/replant.csv node scripts/heath-replant-check.mjs
diff -u docs/people-body/replant.csv /tmp/replant.csv
node scripts/heath-replant-check.mjs --screen
node scripts/heath-replant-check.mjs --hold
node scripts/heath-impulse-audit.mjs
TABLE=/tmp/edge.csv node scripts/heath-clearance-check.mjs
diff -u docs/people-body/clearance.csv /tmp/edge.csv
HEATH_SHOTS=/tmp/replant-views node scripts/heath-wardrobe-smoke.mjs --replant
HEATH_SHOTS=/tmp/replant-film node scripts/heath-wardrobe-smoke.mjs --record-bank --replant
node scripts/heath-bank-film.mjs /tmp/replant-film /tmp/replant.mp4 --replant
node scripts/heath-streets-smoke.mjs --ensemble
```

The 48 previous clearance trials reproduced the saved CSV. The 16-person
standing test still responded to individual and collective pushes in
Titan market (578,655 triangles) and switched to Canary Wharf (584,371)
including the phone view. It checks the shared bundle. The second hop
is enabled only in the separate replant study.
