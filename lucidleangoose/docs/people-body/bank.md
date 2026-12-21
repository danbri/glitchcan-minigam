# Landing across a change of level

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
