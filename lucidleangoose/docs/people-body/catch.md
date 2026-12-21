# Catching a lateral impulse

## First experiments

After three seconds on the right foot, the [transfer control](transfer.md)
lost support 115 ticks after the outward 15 N·s push for Ana and 146 for
Mira2. Ana's fifth link rolled 3.22 radians while tracking the edge.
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
and readback on Chromium SwiftShader. This is a software GPU test. Timing
excludes JS analysis, rendering and pipeline creation.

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
