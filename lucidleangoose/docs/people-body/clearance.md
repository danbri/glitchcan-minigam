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
