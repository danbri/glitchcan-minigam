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
