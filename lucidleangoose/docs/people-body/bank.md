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
